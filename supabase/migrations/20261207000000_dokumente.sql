-- Readyloop Inkrement I4e: Betriebsanleitung je Gerät (BE-58, F-84).
-- Grundlage: docs/requirements.md §5 (geraet_dokument), §6 „RLS I4“; docs/backlog.md §16.3 BE-58.
-- Grundsätze:
--   * Dokumente sind unveränderlich und nicht löschbar (Q-102) – UPDATE/DELETE per Trigger verboten, auch für service_role.
--   * Höchstens 10 je Gerät; nicht an ausgemusterten Geräten (F-80); nur PDF bis 10 MB (Bucket und Check).
--   * Lesen wie die Geräteakte (app.sieht_geraet: ADM/SIF, VER im Bereich, PRF mit zugewiesener Prüfart); MA und anon nie.
--   * Datei im privaten Bucket `dokumente`, Pfad {organisation_id}/{geraet_id}/{dokument_id}.pdf. Kein direkter Upload
--     (Q-104): Der Server prüft PDF-Signatur, Größe und SHA-256 und legt die Datei mit service_role ab; danach legt
--     die RPC geraet_dokument_anlegen (security definer, Rollenprüfung ADM/VER-Bereich) die Zeile an. authenticated
--     hat weder Storage-INSERT im Bucket noch INSERT auf geraet_dokument. Verwaiste Dateien ohne Zeile sind
--     unschädlich (nur über die Zeile lesbar).

-- =====================================================================
-- Tabelle geraet_dokument
-- =====================================================================

create table public.geraet_dokument (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisation (id),
  geraet_id uuid not null,
  art text not null default 'betriebsanleitung' check (art in ('betriebsanleitung')),
  titel text not null check (length(trim(titel)) between 3 and 200),
  dateiname text not null check (length(trim(dateiname)) between 1 and 200),
  groesse integer not null check (groesse between 1 and 10485760),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  pfad text not null,
  hochgeladen_von uuid references auth.users (id),
  hochgeladen_von_name text not null default 'System',
  hochgeladen_am timestamptz not null default now(),
  foreign key (geraet_id, organisation_id) references public.geraet (id, organisation_id),
  constraint geraet_dokument_pfad check (pfad = organisation_id::text || '/' || geraet_id::text || '/' || id::text || '.pdf')
);
create index on public.geraet_dokument (organisation_id, geraet_id);

alter table public.geraet_dokument enable row level security;

revoke all on public.geraet_dokument from anon;
revoke insert, update, delete, truncate on public.geraet_dokument from authenticated;
grant select on public.geraet_dokument to authenticated;

-- Nur SELECT-Policy. Anlegen ausschließlich über public.geraet_dokument_anlegen (Q-104: kein direkter Upload).
create policy geraet_dokument_select on public.geraet_dokument
  for select to authenticated using (app.sieht_geraet(geraet_id));

-- Stempel, Grenze je Gerät (Sperre gegen parallele Uploads), nicht ausgemustert (F-80).
create or replace function app.geraet_dokument_pruefen()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is not null and new.hochgeladen_von is distinct from auth.uid() then
    raise exception 'hochgeladen_von muss der angemeldete Benutzer sein' using errcode = '42501';
  end if;
  perform 1 from public.geraet g where g.id = new.geraet_id for update;
  if exists (select 1 from public.geraet g where g.id = new.geraet_id and g.betriebsstatus = 'ausgemustert') then
    raise exception 'Das Gerät ist ausgemustert.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.geraet_dokument d where d.geraet_id = new.geraet_id) >= 10 then
    raise exception 'Höchstens 10 Dokumente je Gerät' using errcode = '23514';
  end if;
  new.hochgeladen_von := auth.uid();
  new.hochgeladen_von_name := app.akteur_name(new.organisation_id);
  new.hochgeladen_am := now();
  return new;
end;
$$;

create trigger geraet_dokument_pruefen before insert on public.geraet_dokument
  for each row execute function app.geraet_dokument_pruefen();
create trigger geraet_dokument_unveraenderlich before update or delete on public.geraet_dokument
  for each row execute function app.verbiete_aenderung();

-- Ereignis dokument_hochgeladen (F-84): dokumentId, art, titel, dateiname.
create or replace function app.geraet_dokument_ereignis()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
  values (new.organisation_id, new.geraet_id, 'dokument_hochgeladen', auth.uid(), new.hochgeladen_von_name,
          jsonb_build_object('dokumentId', new.id, 'art', new.art, 'titel', new.titel, 'dateiname', new.dateiname));
  return new;
end;
$$;

create trigger geraet_dokument_ereignis after insert on public.geraet_dokument
  for each row execute function app.geraet_dokument_ereignis();

-- =====================================================================
-- Storage: privater Bucket für Dokumente. Pfad {organisation_id}/{geraet_id}/{dokument_id}.pdf
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dokumente', 'dokumente', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

-- Lesen nur über die Dokument-Zeile mit derselben Sichtlogik wie geraet_dokument_select.
create policy dokumente_select on storage.objects
  for select to authenticated using (
    bucket_id = 'dokumente'
    and exists (
      select 1 from public.geraet_dokument d
      where d.pfad = objects.name and app.sieht_geraet(d.geraet_id)
    )
  );

-- Keine INSERT-Policy (Q-104): Dateien legt nur der Server nach der PDF-Prüfung mit service_role ab.
-- Keine UPDATE-/DELETE-Policies auf storage.objects für den Bucket: Dokumente sind unveränderlich (Q-102).

-- =====================================================================
-- RPC geraet_dokument_anlegen (F-84, Q-104): nach serverseitiger Prüfung und Ablage der Datei.
-- Rolle wie bisher die INSERT-Policy: ADM oder VER mit Verantwortung für den Bereich des Geräts.
-- Die Datei muss im Bucket unter dem abgeleiteten Pfad liegen und die angegebene Größe haben.
-- Stempel, Grenze, Ausmusterung und Ereignis wie bisher über die Trigger.
-- =====================================================================

create or replace function public.geraet_dokument_anlegen(
  p_id uuid, p_geraet uuid, p_titel text, p_dateiname text, p_groesse integer, p_sha256 text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  g public.geraet;
  v_pfad text;
begin
  if auth.uid() is null or p_id is null then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  select * into g from public.geraet where id = p_geraet;
  if not found or not (app.hat_rolle(g.organisation_id, array['admin'])
                       or (app.hat_rolle(g.organisation_id, array['verantwortlicher'])
                           and app.verantwortet_bereich(g.bereich_id))) then
    raise exception 'Gerät nicht gefunden oder keine Berechtigung' using errcode = '42501';
  end if;
  v_pfad := g.organisation_id::text || '/' || g.id::text || '/' || p_id::text || '.pdf';
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'dokumente' and o.name = v_pfad
      and (o.metadata ->> 'size') ~ '^[0-9]+$' and (o.metadata ->> 'size')::bigint = p_groesse
  ) then
    raise exception 'Die Datei fehlt oder passt nicht zur Angabe.' using errcode = '23514';
  end if;
  insert into public.geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von)
  values (p_id, g.organisation_id, g.id, p_titel, p_dateiname, p_groesse, p_sha256, v_pfad, auth.uid());
  return p_id;
end;
$$;

-- =====================================================================
-- Rechte
-- =====================================================================

revoke execute on function app.geraet_dokument_pruefen() from public, anon;
revoke execute on function app.geraet_dokument_ereignis() from public, anon;
revoke execute on function public.geraet_dokument_anlegen(uuid, uuid, text, text, integer, text) from public, anon;
grant execute on function public.geraet_dokument_anlegen(uuid, uuid, text, text, integer, text) to authenticated;
