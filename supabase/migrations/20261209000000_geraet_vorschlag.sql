-- Readyloop: Geräte-Vorschlag durch Mitarbeiter
-- Entscheidung Max: Mitarbeiter schlagen am Handy ein Gerät VOR; Verantwortlicher/Admin nimmt an oder lehnt ab.
-- Kein Mitarbeiter legt direkt ein Gerät an. Frühere Migrationen bleiben unverändert.
-- Grundsätze:
--   * Schreiben nur über die RPCs geraet_vorschlag_anlegen (MA, VER, ADM), geraet_vorschlag_annehmen und
--     geraet_vorschlag_ablehnen (je ADM, VER im Bereich). authenticated hat kein INSERT/UPDATE/DELETE auf der Tabelle;
--     kein anon.
--   * Sehen: der Vorschlagende nur eigene; ADM alle der Organisation; VER Vorschläge seiner Bereiche.
--   * Kein Löschen. Entscheiden ist ein einmaliger Übergang offen -> angenommen | abgelehnt (Trigger); danach ist die
--     Zeile unveränderlich und hält Entscheider, Zeitpunkt, Grund bzw. das angelegte Gerät fest.
--   * Annehmen ist EINE Transaktion (RPC geraet_vorschlag_annehmen): Vorschlag sperren (for update), Recht und Status
--     offen prüfen, Gerät über den bestehenden Pfad public.geraet_anlegen anlegen (security invoker: RLS auf geraet und
--     geraet_pruefart gilt; Prüfarten ohne Frist; Fristen nur aus freigegebenen Katalogeinträgen bzw. GBU-Freigabe, nie
--     geraten), dann Status und geraet_id setzen. Eine zweite, gleichzeitige Annahme wartet auf die Sperre, sieht danach
--     'angenommen' und bricht ab, ohne ein Gerät anzulegen.
--   * Das Gerät-Ereignis geraet_angelegt entsteht wie bisher per Trigger; es gibt keine neuen Ereignistypen.
--   * Foto (Typenschild, höchstens eines): der Server prüft Signatur und Abmessungen, entfernt EXIF/GPS (src/server/bild.ts)
--     und legt die bereinigte Datei per service_role im privaten Bucket `geraet_vorschlag_fotos` ab. authenticated hat dort
--     kein INSERT, damit die Bereinigung nicht umgangen werden kann.

-- =====================================================================
-- Tabelle geraet_vorschlag
-- =====================================================================

create table public.geraet_vorschlag (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisation (id),
  bereich_id uuid not null,
  bezeichnung text not null check (length(trim(bezeichnung)) between 2 and 120),
  hersteller text check (hersteller is null or length(hersteller) between 1 and 120),
  typ text check (typ is null or length(typ) between 1 and 120),
  seriennummer text check (seriennummer is null or length(seriennummer) between 1 and 120),
  inventarnummer text check (inventarnummer is null or length(inventarnummer) between 1 and 60),
  foto_mime text check (foto_mime in ('image/jpeg', 'image/png', 'image/webp')),
  foto_groesse integer check (foto_groesse between 1 and 4194304),
  foto_sha256 text check (foto_sha256 ~ '^[0-9a-f]{64}$'),
  foto_breite integer check (foto_breite between 32 and 10000),
  foto_hoehe integer check (foto_hoehe between 32 and 10000),
  foto_pfad text,
  vorgeschlagen_von uuid not null references auth.users (id),
  vorgeschlagen_von_name text not null,
  vorgeschlagen_am timestamptz not null default now(),
  status text not null default 'offen' check (status in ('offen', 'angenommen', 'abgelehnt')),
  geraet_id uuid,
  entschieden_von uuid references auth.users (id),
  entschieden_von_name text,
  entschieden_am timestamptz,
  ablehn_grund text check (ablehn_grund is null or length(ablehn_grund) between 1 and 500),
  foreign key (bereich_id, organisation_id) references public.bereich (id, organisation_id),
  foreign key (geraet_id, organisation_id) references public.geraet (id, organisation_id),
  constraint geraet_vorschlag_foto_ganz check (
    (foto_mime is null) = (foto_groesse is null) and (foto_mime is null) = (foto_sha256 is null)
    and (foto_mime is null) = (foto_breite is null) and (foto_mime is null) = (foto_hoehe is null)
    and (foto_mime is null) = (foto_pfad is null)
  ),
  constraint geraet_vorschlag_foto_megapixel check (foto_breite is null or foto_breite::bigint * foto_hoehe <= 40000000),
  constraint geraet_vorschlag_foto_pfad check (
    foto_pfad is null
    or foto_pfad = organisation_id::text || '/' || id::text || '.'
                   || case foto_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' else 'webp' end
  ),
  constraint geraet_vorschlag_entscheidung check (
    (status = 'offen' and geraet_id is null and entschieden_von_name is null and entschieden_am is null and ablehn_grund is null)
    or (status = 'angenommen' and geraet_id is not null and entschieden_von_name is not null and entschieden_am is not null
        and ablehn_grund is null)
    or (status = 'abgelehnt' and geraet_id is null and entschieden_von_name is not null and entschieden_am is not null)
  )
);
create index on public.geraet_vorschlag (organisation_id, status, vorgeschlagen_am desc);
create index on public.geraet_vorschlag (vorgeschlagen_von);
create index on public.geraet_vorschlag (bereich_id);
create unique index geraet_vorschlag_geraet_eindeutig on public.geraet_vorschlag (geraet_id) where geraet_id is not null;

alter table public.geraet_vorschlag enable row level security;

revoke all on public.geraet_vorschlag from anon;
revoke insert, update, delete, truncate on public.geraet_vorschlag from authenticated;
grant select on public.geraet_vorschlag to authenticated;

-- Sichtbarkeit (Policy und Storage): Vorschlagender (mit Recht zum Vorschlagen), ADM, VER im Bereich.
create or replace function app.sieht_geraet_vorschlag(p_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.geraet_vorschlag v
    where v.id = p_id
      and (
        (v.vorgeschlagen_von = auth.uid() and app.hat_rolle(v.organisation_id, array['mitarbeiter', 'verantwortlicher', 'admin']))
        or app.hat_rolle(v.organisation_id, array['admin'])
        or (app.hat_rolle(v.organisation_id, array['verantwortlicher']) and app.verantwortet_bereich(v.bereich_id))
      )
  );
$$;

create policy geraet_vorschlag_select on public.geraet_vorschlag
  for select to authenticated using (app.sieht_geraet_vorschlag(id));

-- BEFORE INSERT: Stempel erzwingen, immer offen, keine Entscheidungsfelder.
create or replace function app.geraet_vorschlag_pruefen()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is not null and new.vorgeschlagen_von is distinct from auth.uid() then
    raise exception 'vorgeschlagen_von muss der angemeldete Benutzer sein' using errcode = '42501';
  end if;
  new.status := 'offen';
  new.geraet_id := null;
  new.entschieden_von := null;
  new.entschieden_von_name := null;
  new.entschieden_am := null;
  new.ablehn_grund := null;
  new.vorgeschlagen_am := now();
  new.vorgeschlagen_von_name := app.akteur_name(new.organisation_id);
  return new;
end;
$$;
create trigger geraet_vorschlag_pruefen before insert on public.geraet_vorschlag
  for each row execute function app.geraet_vorschlag_pruefen();

-- BEFORE UPDATE: nur der einmalige Übergang offen -> angenommen (aus geraet_vorschlag_annehmen) bzw. offen -> abgelehnt
-- (aus geraet_vorschlag_ablehnen), erkannt am readyloop.kontext; alle anderen Spalten unveränderlich – auch für service_role.
create or replace function app.geraet_vorschlag_aenderung()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  k jsonb := app.kontext();
begin
  if (k ->> 'vorschlagId') is distinct from old.id::text
     or old.status <> 'offen'
     or not ((k ->> 'rpc' = 'geraet_vorschlag_annehmen' and new.status = 'angenommen')
             or (k ->> 'rpc' = 'geraet_vorschlag_ablehnen' and new.status = 'abgelehnt'))
     or (new.id, new.organisation_id, new.bereich_id, new.bezeichnung, new.hersteller, new.typ, new.seriennummer,
         new.inventarnummer, new.foto_mime, new.foto_groesse, new.foto_sha256, new.foto_breite, new.foto_hoehe,
         new.foto_pfad, new.vorgeschlagen_von, new.vorgeschlagen_von_name, new.vorgeschlagen_am)
        is distinct from
        (old.id, old.organisation_id, old.bereich_id, old.bezeichnung, old.hersteller, old.typ, old.seriennummer,
         old.inventarnummer, old.foto_mime, old.foto_groesse, old.foto_sha256, old.foto_breite, old.foto_hoehe,
         old.foto_pfad, old.vorgeschlagen_von, old.vorgeschlagen_von_name, old.vorgeschlagen_am) then
    raise exception 'Geräte-Vorschläge sind unveränderlich' using errcode = 'P0001';
  end if;
  new.entschieden_von := auth.uid();
  new.entschieden_von_name := app.akteur_name(old.organisation_id);
  new.entschieden_am := now();
  return new;
end;
$$;
create trigger geraet_vorschlag_aenderung before update on public.geraet_vorschlag
  for each row execute function app.geraet_vorschlag_aenderung();
create trigger geraet_vorschlag_kein_loeschen before delete on public.geraet_vorschlag
  for each row execute function app.verbiete_aenderung();

-- =====================================================================
-- Storage: privater Bucket geraet_vorschlag_fotos. Pfad {organisation_id}/{vorschlag_id}.{jpg|png|webp}
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('geraet_vorschlag_fotos', 'geraet_vorschlag_fotos', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy geraet_vorschlag_fotos_select on storage.objects
  for select to authenticated using (
    bucket_id = 'geraet_vorschlag_fotos'
    and exists (
      select 1 from public.geraet_vorschlag v
      where v.foto_pfad = objects.name and app.sieht_geraet_vorschlag(v.id)
    )
  );
-- Keine INSERT-/UPDATE-/DELETE-Policy: Dateien legt nur der Server nach Prüfung und Bereinigung mit service_role ab.

-- =====================================================================
-- RPC geraet_vorschlag_anlegen
-- p_vorschlag: { id, bereichId, bezeichnung, hersteller, typ, seriennummer, inventarnummer,
--                foto: null | { mime, groesse, sha256, breite, hoehe } }
-- =====================================================================

create or replace function public.geraet_vorschlag_anlegen(p_vorschlag jsonb)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid := app.uuid_oder_null(p_vorschlag ->> 'id');
  v_bereich uuid := app.uuid_oder_null(p_vorschlag ->> 'bereichId');
  b public.bereich;
  f jsonb := case when jsonb_typeof(p_vorschlag -> 'foto') = 'object' then p_vorschlag -> 'foto' else null end;
  v_mime text;
  v_groesse integer;
  v_pfad text;
begin
  if auth.uid() is null or v_id is null or v_bereich is null then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  select * into b from public.bereich where id = v_bereich;
  if not found or not app.hat_rolle(b.organisation_id, array['mitarbeiter', 'verantwortlicher', 'admin']) then
    raise exception 'Bereich nicht gefunden oder keine Berechtigung' using errcode = '42501';
  end if;
  if f is not null then
    v_mime := f ->> 'mime';
    if v_mime is null or v_mime not in ('image/jpeg', 'image/png', 'image/webp') then
      raise exception 'Nur JPEG, PNG oder WebP' using errcode = '23514';
    end if;
    if (f ->> 'groesse') !~ '^[0-9]{1,9}$' or (f ->> 'breite') !~ '^[0-9]{1,6}$' or (f ->> 'hoehe') !~ '^[0-9]{1,6}$' then
      raise exception 'Ungültige Angaben zum Foto' using errcode = '23514';
    end if;
    v_groesse := (f ->> 'groesse')::integer;
    v_pfad := b.organisation_id::text || '/' || v_id::text || '.'
              || case v_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' else 'webp' end;
    if not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'geraet_vorschlag_fotos' and o.name = v_pfad
        and (o.metadata ->> 'size') ~ '^[0-9]+$' and (o.metadata ->> 'size')::bigint = v_groesse
    ) then
      raise exception 'Die Datei fehlt oder passt nicht zur Angabe.' using errcode = '23514';
    end if;
  end if;
  insert into public.geraet_vorschlag (id, organisation_id, bereich_id, bezeichnung, hersteller, typ, seriennummer,
    inventarnummer, foto_mime, foto_groesse, foto_sha256, foto_breite, foto_hoehe, foto_pfad, vorgeschlagen_von,
    vorgeschlagen_von_name)
  values (v_id, b.organisation_id, b.id, p_vorschlag ->> 'bezeichnung',
          nullif(p_vorschlag ->> 'hersteller', ''), nullif(p_vorschlag ->> 'typ', ''),
          nullif(p_vorschlag ->> 'seriennummer', ''), nullif(p_vorschlag ->> 'inventarnummer', ''),
          v_mime, v_groesse, f ->> 'sha256', (f ->> 'breite')::integer, (f ->> 'hoehe')::integer, v_pfad,
          auth.uid(), 'System');
  return v_id;
end;
$$;

-- =====================================================================
-- Entscheiden: Sperre + Recht + Status in einer Hilfsfunktion (security definer, liest auch ohne Sicht per RLS).
-- Die Zeilensperre hält bis zum Ende der aufrufenden Transaktion.
-- =====================================================================

create or replace function app.geraet_vorschlag_sperren(p_id uuid)
returns public.geraet_vorschlag language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v public.geraet_vorschlag;
begin
  if auth.uid() is null then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  select * into v from public.geraet_vorschlag where id = p_id for update;
  if not found
     or not (
       app.hat_rolle(v.organisation_id, array['admin'])
       or (app.hat_rolle(v.organisation_id, array['verantwortlicher']) and app.verantwortet_bereich(v.bereich_id))
     ) then
    raise exception 'Vorschlag nicht gefunden oder keine Berechtigung' using errcode = '42501';
  end if;
  if v.status <> 'offen' then
    raise exception 'Der Vorschlag wurde bereits entschieden.' using errcode = '23514';
  end if;
  return v;
end;
$$;

-- Status angenommen setzen. Nur für ein Gerät derselben Organisation, das in dieser Transaktion angelegt wurde
-- (angelegt_am = Transaktionszeit now()); so lässt sich kein bestehendes Gerät nachträglich verknüpfen.
create or replace function app.geraet_vorschlag_annahme_setzen(p_id uuid, p_geraet uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v public.geraet_vorschlag := app.geraet_vorschlag_sperren(p_id);
begin
  if p_geraet is null or not exists (
    select 1 from public.geraet g
    where g.id = p_geraet and g.organisation_id = v.organisation_id and g.angelegt_am = now()
  ) then
    raise exception 'Gerät nicht gefunden' using errcode = '23503';
  end if;
  perform set_config('readyloop.kontext',
    jsonb_build_object('rpc', 'geraet_vorschlag_annehmen', 'vorschlagId', v.id)::text, true);
  update public.geraet_vorschlag
     set status = 'angenommen', geraet_id = p_geraet, ablehn_grund = null, entschieden_von_name = ''
   where id = v.id;
  perform set_config('readyloop.kontext', '', true);
end;
$$;

-- =====================================================================
-- RPC geraet_vorschlag_annehmen: ADM, VER im Bereich des Vorschlags; einmalig; eine Transaktion.
-- p_geraet, p_pruefarten wie public.geraet_anlegen (snake_case); organisation_id kommt aus dem Vorschlag.
-- Der Bereich des Geräts darf vom Vorschlag abweichen, die RLS von geraet_anlegen verlangt dafür das Recht.
-- =====================================================================

create or replace function public.geraet_vorschlag_annehmen(p_id uuid, p_geraet jsonb, p_pruefarten jsonb)
returns uuid language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  v public.geraet_vorschlag;
  v_geraet uuid;
begin
  -- 1. sperren (zweiter Aufruf wartet hier und scheitert danach am Status), Recht, offen
  v := app.geraet_vorschlag_sperren(p_id);
  if jsonb_typeof(p_geraet) is distinct from 'object' then
    raise exception 'Ungültige Geräteangaben' using errcode = '23514';
  end if;
  -- 2. Gerät über den bestehenden Pfad (RLS: ADM oder VER im Zielbereich; Prüfarten ohne Frist)
  v_geraet := public.geraet_anlegen(p_geraet || jsonb_build_object('organisation_id', v.organisation_id), p_pruefarten);
  -- 3. Vorschlag verknüpfen
  perform app.geraet_vorschlag_annahme_setzen(v.id, v_geraet);
  return v_geraet;
end;
$$;

-- =====================================================================
-- RPC geraet_vorschlag_ablehnen: ADM, VER im Bereich des Vorschlags; einmalig; p_grund optional (höchstens 500 Zeichen).
-- =====================================================================

create or replace function public.geraet_vorschlag_ablehnen(p_id uuid, p_grund text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v public.geraet_vorschlag := app.geraet_vorschlag_sperren(p_id);
  v_grund text := nullif(trim(coalesce(p_grund, '')), '');
begin
  if v_grund is not null and length(v_grund) > 500 then
    raise exception 'Der Grund darf höchstens 500 Zeichen haben.' using errcode = '23514';
  end if;
  perform set_config('readyloop.kontext',
    jsonb_build_object('rpc', 'geraet_vorschlag_ablehnen', 'vorschlagId', v.id)::text, true);
  update public.geraet_vorschlag
     set status = 'abgelehnt', geraet_id = null, ablehn_grund = v_grund, entschieden_von_name = ''
   where id = v.id;
  perform set_config('readyloop.kontext', '', true);
end;
$$;

-- =====================================================================
-- Rechte auf Funktionen
-- =====================================================================

revoke execute on function app.sieht_geraet_vorschlag(uuid) from public, anon;
grant execute on function app.sieht_geraet_vorschlag(uuid) to authenticated; -- Policies geraet_vorschlag_select, geraet_vorschlag_fotos_select
revoke execute on function app.geraet_vorschlag_pruefen() from public, anon;
revoke execute on function app.geraet_vorschlag_aenderung() from public, anon;
revoke execute on function public.geraet_vorschlag_anlegen(jsonb) from public, anon;
grant execute on function public.geraet_vorschlag_anlegen(jsonb) to authenticated;
-- Hilfsfunktionen: authenticated braucht sie, weil geraet_vorschlag_annehmen als security invoker läuft (Schema app ist
-- nicht über die API erreichbar; beide prüfen Recht und Status selbst).
revoke execute on function app.geraet_vorschlag_sperren(uuid) from public, anon;
grant execute on function app.geraet_vorschlag_sperren(uuid) to authenticated;
revoke execute on function app.geraet_vorschlag_annahme_setzen(uuid, uuid) from public, anon;
grant execute on function app.geraet_vorschlag_annahme_setzen(uuid, uuid) to authenticated;
revoke execute on function public.geraet_vorschlag_annehmen(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.geraet_vorschlag_annehmen(uuid, jsonb, jsonb) to authenticated;
revoke execute on function public.geraet_vorschlag_ablehnen(uuid, text) from public, anon;
grant execute on function public.geraet_vorschlag_ablehnen(uuid, text) to authenticated;
