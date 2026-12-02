-- Readyloop Inkrement 5: Foto zum Mangel und NFC-Ereignis (BE-65, F-94–F-96).
-- Grundlage: docs/requirements.md §3j (F-86–F-97), §5 (mangel_foto), §6 „RLS I5“; docs/backlog.md §19 BE-65, Vertrag §20.
-- Grundsätze:
--   * Mangel-Fotos sind unveränderlich. Einzige Änderung: einmaliges „Entfernen“ durch ADM über die RPC
--     mangel_foto_entfernen (setzt entfernt_*; die Datei löscht der Server danach per service_role über die Storage-API).
--     Danach markiert der Server (nur service_role, RPC mangel_foto_datei_geloescht) die gelöschte Datei
--     (datei_geloescht_am); bis dahin sieht der ADM „Datei konnte nicht gelöscht werden“ und kann es erneut versuchen.
--     Jede andere Änderung und jedes DELETE wird per Trigger abgewiesen, auch für service_role.
--   * Sehen wie den Mangel (app.sieht_mangel spiegelt mangel_select): ADM, SIF, VER im Bereich, PRF über die
--     zugewiesene Prüfart des Mangels. MA nie, anon nie. Entfernte Fotos: Zeile sichtbar (Grund), Datei nicht.
--   * Anhängen über die RPC mangel_foto_anlegen (security definer): Rollen mit mangel.bearbeiten im Geltungsbereich,
--     Mangel nicht behoben – oder der Erfasser des Mangels binnen 15 Minuten (MA/PRF beim Melden, ohne Leserecht).
--     ≤ 3 nicht entfernte Fotos je Mangel (Trigger, Sperre auf dem Mangel).
--   * Kein direkter Upload (wie Q-104 bei Dokumenten): Der Server prüft Signatur, Abmessungen, entfernt Metadaten und
--     legt die bereinigte Datei per service_role im privaten Bucket `mangel_fotos` ab. authenticated hat dort kein
--     INSERT – sonst ließe sich die Metadaten-Entfernung (EXIF/GPS) mit einem direkten Upload umgehen. Die RPC
--     verlangt, dass die Datei unter dem abgeleiteten Pfad mit der angegebenen Größe vorliegt.
--   * NFC: nur das Ereignis nfc_beschrieben über die RPC nfc_beschrieben_protokollieren (ohne URL und Token, F-96).

-- =====================================================================
-- Ereignis-Typen (F-96): alle bisherigen + mangel_foto_hinzugefuegt, mangel_foto_entfernt, nfc_beschrieben
-- =====================================================================

alter table public.ereignis drop constraint ereignis_typ_check;
alter table public.ereignis add constraint ereignis_typ_check check (typ in (
  'geraet_angelegt', 'frist_freigegeben', 'nachweis_erfasst', 'pruefer_zugewiesen', 'gbu_dokument_gesetzt',
  'geraet_verschoben', 'betriebsstatus_geaendert', 'anlass_erfasst', 'anlass_aufgehoben', 'mangel_erfasst',
  'mangel_kenntnis', 'mangel_behoben', 'bereich_gespeichert', 'mitglied_gespeichert',
  'zuordnung_geaendert', 'etikett_erneuert', 'erinnerung_einstellung_gespeichert', 'geraete_importiert',
  'ki_import_eingestellt', 'export_erstellt',
  'stammdaten_geaendert', 'aufbewahrung_eingestellt', 'dokument_hochgeladen',
  'mangel_foto_hinzugefuegt', 'mangel_foto_entfernt', 'nfc_beschrieben'));

-- =====================================================================
-- Hilfsfunktionen
-- =====================================================================

-- Spiegelt die Policy mangel_select (20261126000000_inkrement2.sql).
create or replace function app.sieht_mangel(p_mangel uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.mangel m
    where m.id = p_mangel
      and (
        app.hat_rolle(m.organisation_id, array['admin', 'sifa'])
        or app.verantwortet_geraet(m.geraet_id)
        or (m.geraet_pruefart_id is not null and app.ist_zugewiesen(m.geraet_pruefart_id))
      )
  );
$$;

-- F-94: mangel.bearbeiten (ADM, SIF, VER im Bereich) bei nicht behobenem Mangel, oder Erfasser binnen 15 Minuten.
create or replace function app.darf_mangel_foto_anhaengen(p_mangel uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.mangel m
    where m.id = p_mangel
      and m.status <> 'behoben'
      and (
        app.hat_rolle(m.organisation_id, array['admin', 'sifa'])
        or (app.hat_rolle(m.organisation_id, array['verantwortlicher']) and app.verantwortet_geraet(m.geraet_id))
        or (m.erfasst_von = auth.uid() and m.erfasst_am >= now() - interval '15 minutes'
            and app.ist_mitglied(m.organisation_id))
      )
  );
$$;

-- =====================================================================
-- Tabelle mangel_foto
-- =====================================================================

create table public.mangel_foto (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisation (id),
  geraet_id uuid not null,
  mangel_id uuid not null references public.mangel (id),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  groesse integer not null check (groesse between 1 and 4194304),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  breite integer not null check (breite between 32 and 10000),
  hoehe integer not null check (hoehe between 32 and 10000),
  pfad text not null,
  hochgeladen_von uuid references auth.users (id),
  hochgeladen_von_name text not null default 'System',
  hochgeladen_am timestamptz not null default now(),
  entfernt_am timestamptz,
  entfernt_von uuid references auth.users (id),
  entfernt_von_name text,
  entfernt_grund text,
  datei_geloescht_am timestamptz,
  foreign key (geraet_id, organisation_id) references public.geraet (id, organisation_id),
  constraint mangel_foto_megapixel check (breite::bigint * hoehe <= 40000000),
  constraint mangel_foto_pfad check (
    pfad = organisation_id::text || '/' || geraet_id::text || '/' || mangel_id::text || '/' || id::text || '.'
           || case mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' else 'webp' end
  ),
  constraint mangel_foto_entfernt check (
    (entfernt_am is null) = (entfernt_grund is null)
    and (entfernt_am is null) = (entfernt_von_name is null)
    and (entfernt_grund is null or length(trim(entfernt_grund)) between 10 and 500)
  ),
  constraint mangel_foto_datei_geloescht check (datei_geloescht_am is null or entfernt_am is not null)
);
create index on public.mangel_foto (mangel_id);
create index on public.mangel_foto (organisation_id, geraet_id);

alter table public.mangel_foto enable row level security;

revoke all on public.mangel_foto from anon;
revoke insert, update, delete, truncate on public.mangel_foto from authenticated;
grant select on public.mangel_foto to authenticated;

-- Nur SELECT-Policy (auch entfernte Zeilen: Anzeige „Foto entfernt am … – Grund“). Schreiben nur über die RPCs.
create policy mangel_foto_select on public.mangel_foto
  for select to authenticated using (app.sieht_mangel(mangel_id));

-- BEFORE INSERT: Organisation/Gerät aus dem Mangel, Stempel, ≤ 3 nicht entfernte je Mangel (Sperre auf dem Mangel).
create or replace function app.mangel_foto_pruefen()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  m public.mangel;
begin
  select * into m from public.mangel where id = new.mangel_id for update;
  if not found then
    raise exception 'Mangel nicht gefunden' using errcode = '23503';
  end if;
  if auth.uid() is not null and new.hochgeladen_von is distinct from auth.uid() then
    raise exception 'hochgeladen_von muss der angemeldete Benutzer sein' using errcode = '42501';
  end if;
  if (select count(*) from public.mangel_foto f where f.mangel_id = new.mangel_id and f.entfernt_am is null) >= 3 then
    raise exception 'Höchstens 3 Fotos je Mangel' using errcode = '23514';
  end if;
  new.organisation_id := m.organisation_id;
  new.geraet_id := m.geraet_id;
  new.hochgeladen_von := auth.uid();
  new.hochgeladen_von_name := app.akteur_name(m.organisation_id);
  new.hochgeladen_am := now();
  new.entfernt_am := null;
  new.entfernt_von := null;
  new.entfernt_von_name := null;
  new.entfernt_grund := null;
  new.datei_geloescht_am := null;
  return new;
end;
$$;

create trigger mangel_foto_pruefen before insert on public.mangel_foto
  for each row execute function app.mangel_foto_pruefen();

-- BEFORE UPDATE: nur zwei einmalige Übergänge, jeweils aus der zugehörigen RPC (readyloop.kontext), sonst P0001 –
-- auch für service_role:
--   (1) mangel_foto_entfernen: entfernt_* null → gesetzt. Stempel aus der Sitzung, Grund aus dem Kontext.
--   (2) mangel_foto_datei_geloescht: datei_geloescht_am null → now(), nur bei entferntem Foto; sonst nichts.
create or replace function app.mangel_foto_aenderung()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  k jsonb := app.kontext();
begin
  if (k ->> 'fotoId') is distinct from old.id::text
     or (new.id, new.organisation_id, new.geraet_id, new.mangel_id, new.mime, new.groesse, new.sha256, new.breite,
         new.hoehe, new.pfad, new.hochgeladen_von, new.hochgeladen_von_name, new.hochgeladen_am)
        is distinct from
        (old.id, old.organisation_id, old.geraet_id, old.mangel_id, old.mime, old.groesse, old.sha256, old.breite,
         old.hoehe, old.pfad, old.hochgeladen_von, old.hochgeladen_von_name, old.hochgeladen_am) then
    raise exception 'Mangel-Fotos sind unveränderlich' using errcode = 'P0001';
  end if;
  if k ->> 'rpc' = 'mangel_foto_entfernen' and old.entfernt_am is null then
    new.entfernt_am := now();
    new.entfernt_von := auth.uid();
    new.entfernt_von_name := app.akteur_name(old.organisation_id);
    new.entfernt_grund := k ->> 'grund';
    new.datei_geloescht_am := null;
    return new;
  end if;
  if k ->> 'rpc' = 'mangel_foto_datei_geloescht' and old.entfernt_am is not null and old.datei_geloescht_am is null then
    new.entfernt_am := old.entfernt_am;
    new.entfernt_von := old.entfernt_von;
    new.entfernt_von_name := old.entfernt_von_name;
    new.entfernt_grund := old.entfernt_grund;
    new.datei_geloescht_am := now();
    return new;
  end if;
  raise exception 'Mangel-Fotos sind unveränderlich' using errcode = 'P0001';
end;
$$;

create trigger mangel_foto_aenderung before update on public.mangel_foto
  for each row execute function app.mangel_foto_aenderung();
create trigger mangel_foto_kein_loeschen before delete on public.mangel_foto
  for each row execute function app.verbiete_aenderung();

-- Ereignisse (F-96): mangel_foto_hinzugefuegt {mangelId, fotoId, groesse}, mangel_foto_entfernt {mangelId, fotoId, grund}.
create or replace function app.mangel_foto_ereignis()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
    values (new.organisation_id, new.geraet_id, 'mangel_foto_hinzugefuegt', auth.uid(), new.hochgeladen_von_name,
            jsonb_build_object('mangelId', new.mangel_id, 'fotoId', new.id, 'groesse', new.groesse));
  elsif old.entfernt_am is null and new.entfernt_am is not null then
    insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
    values (new.organisation_id, new.geraet_id, 'mangel_foto_entfernt', auth.uid(), new.entfernt_von_name,
            jsonb_build_object('mangelId', new.mangel_id, 'fotoId', new.id, 'grund', new.entfernt_grund));
  end if;
  return new;
end;
$$;

create trigger mangel_foto_ereignis after insert or update on public.mangel_foto
  for each row execute function app.mangel_foto_ereignis();

-- =====================================================================
-- Storage: privater Bucket mangel_fotos. Pfad {organisation_id}/{geraet_id}/{mangel_id}/{foto_id}.{jpg|png|webp}
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mangel_fotos', 'mangel_fotos', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Lesen nur über eine nicht entfernte Foto-Zeile mit der Sicht des Mangels.
create policy mangel_fotos_select on storage.objects
  for select to authenticated using (
    bucket_id = 'mangel_fotos'
    and exists (
      select 1 from public.mangel_foto f
      where f.pfad = objects.name and f.entfernt_am is null and app.sieht_mangel(f.mangel_id)
    )
  );

-- Keine INSERT-Policy (kein direkter Upload, siehe Kopf): Dateien legt nur der Server nach Prüfung und Bereinigung
-- mit service_role ab. Keine UPDATE-Policy (unveränderlich). Keine DELETE-Policy für authenticated: Entfernen löscht
-- der Server mit service_role nach der RPC mangel_foto_entfernen.

-- =====================================================================
-- RPC mangel_foto_anlegen (F-94): nach serverseitiger Prüfung, Bereinigung und Ablage der Datei.
-- p_foto: { id, mangelId, mime, groesse, sha256, breite, hoehe }
-- =====================================================================

create or replace function public.mangel_foto_anlegen(p_foto jsonb)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  m public.mangel;
  v_id uuid := app.uuid_oder_null(p_foto ->> 'id');
  v_mangel uuid := app.uuid_oder_null(p_foto ->> 'mangelId');
  v_mime text := p_foto ->> 'mime';
  v_groesse integer;
  v_pfad text;
begin
  if auth.uid() is null or v_id is null or v_mangel is null then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  select * into m from public.mangel where id = v_mangel;
  if not found or not app.darf_mangel_foto_anhaengen(m.id) then
    raise exception 'Mangel nicht gefunden oder keine Berechtigung' using errcode = '42501';
  end if;
  if v_mime is null or v_mime not in ('image/jpeg', 'image/png', 'image/webp') then
    raise exception 'Nur JPEG, PNG oder WebP' using errcode = '23514';
  end if;
  if (p_foto ->> 'groesse') !~ '^[0-9]{1,9}$' or (p_foto ->> 'breite') !~ '^[0-9]{1,6}$' or (p_foto ->> 'hoehe') !~ '^[0-9]{1,6}$' then
    raise exception 'Ungültige Angaben zum Foto' using errcode = '23514';
  end if;
  v_groesse := (p_foto ->> 'groesse')::integer;
  v_pfad := m.organisation_id::text || '/' || m.geraet_id::text || '/' || m.id::text || '/' || v_id::text || '.'
            || case v_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' else 'webp' end;
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'mangel_fotos' and o.name = v_pfad
      and (o.metadata ->> 'size') ~ '^[0-9]+$' and (o.metadata ->> 'size')::bigint = v_groesse
  ) then
    raise exception 'Die Datei fehlt oder passt nicht zur Angabe.' using errcode = '23514';
  end if;
  insert into public.mangel_foto (id, organisation_id, geraet_id, mangel_id, mime, groesse, sha256, breite, hoehe, pfad, hochgeladen_von)
  values (v_id, m.organisation_id, m.geraet_id, m.id, v_mime, v_groesse, p_foto ->> 'sha256',
          (p_foto ->> 'breite')::integer, (p_foto ->> 'hoehe')::integer, v_pfad, auth.uid());
  return v_id;
end;
$$;

-- =====================================================================
-- RPC mangel_foto_entfernen (F-95, Q-114): nur ADM, Grund 10–500, einmalig.
-- =====================================================================

create or replace function public.mangel_foto_entfernen(p_foto uuid, p_grund text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  f public.mangel_foto;
  v_grund text := trim(coalesce(p_grund, ''));
begin
  if auth.uid() is null then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  select * into f from public.mangel_foto where id = p_foto for update;
  if not found or not app.hat_rolle(f.organisation_id, array['admin']) then
    raise exception 'Foto nicht gefunden oder keine Berechtigung' using errcode = '42501';
  end if;
  if f.entfernt_am is not null then
    raise exception 'Das Foto wurde bereits entfernt.' using errcode = '23514';
  end if;
  if length(v_grund) not between 10 and 500 then
    raise exception 'Bitte einen Grund mit 10 bis 500 Zeichen angeben.' using errcode = '23514';
  end if;
  perform set_config('readyloop.kontext',
    jsonb_build_object('rpc', 'mangel_foto_entfernen', 'fotoId', f.id, 'grund', v_grund)::text, true);
  update public.mangel_foto set entfernt_am = now(), entfernt_grund = v_grund, entfernt_von_name = '' where id = f.id;
  perform set_config('readyloop.kontext', '', true);
end;
$$;

-- =====================================================================
-- RPC mangel_foto_datei_geloescht (F-95): nur service_role. Der Server ruft sie auf, nachdem er die Datei eines
-- entfernten Fotos aus dem Bucket gelöscht hat. Einmalig; bei nicht entferntem Foto 23514. Kein Ereignis (das
-- Entfernen ist bereits protokolliert).
-- =====================================================================

create or replace function public.mangel_foto_datei_geloescht(p_foto uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  f public.mangel_foto;
begin
  select * into f from public.mangel_foto where id = p_foto for update;
  if not found then
    raise exception 'Foto nicht gefunden' using errcode = '23503';
  end if;
  if f.entfernt_am is null then
    raise exception 'Das Foto ist nicht entfernt.' using errcode = '23514';
  end if;
  if f.datei_geloescht_am is not null then
    return;
  end if;
  perform set_config('readyloop.kontext',
    jsonb_build_object('rpc', 'mangel_foto_datei_geloescht', 'fotoId', f.id)::text, true);
  update public.mangel_foto set datei_geloescht_am = now() where id = f.id;
  perform set_config('readyloop.kontext', '', true);
end;
$$;

-- =====================================================================
-- RPC nfc_beschrieben_protokollieren (F-88, F-96, Q-118): ADM oder VER des Bereichs, Gerät nicht ausgemustert.
-- Schreibt genau ein Ereignis nfc_beschrieben { schreibgeschuetzt } – ohne URL und ohne Token.
-- =====================================================================

create or replace function public.nfc_beschrieben_protokollieren(p_geraet uuid, p_schreibgeschuetzt boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  g public.geraet;
begin
  if auth.uid() is null then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  select * into g from public.geraet where id = p_geraet;
  if not found or not (app.hat_rolle(g.organisation_id, array['admin'])
                       or (app.hat_rolle(g.organisation_id, array['verantwortlicher'])
                           and app.verantwortet_bereich(g.bereich_id))) then
    raise exception 'Gerät nicht gefunden oder keine Berechtigung' using errcode = '42501';
  end if;
  if g.betriebsstatus = 'ausgemustert' then
    raise exception 'Das Gerät ist ausgemustert.' using errcode = 'P0001';
  end if;
  insert into public.ereignis (organisation_id, geraet_id, typ, akteur_id, akteur_name, daten)
  values (g.organisation_id, g.id, 'nfc_beschrieben', auth.uid(), app.akteur_name(g.organisation_id),
          jsonb_build_object('schreibgeschuetzt', coalesce(p_schreibgeschuetzt, false)));
end;
$$;

-- =====================================================================
-- Rechte
-- =====================================================================

revoke execute on function app.sieht_mangel(uuid) from public, anon;
grant execute on function app.sieht_mangel(uuid) to authenticated; -- Policies mangel_foto_select, mangel_fotos_select
revoke execute on function app.darf_mangel_foto_anhaengen(uuid) from public, anon;
revoke execute on function app.mangel_foto_pruefen() from public, anon;
revoke execute on function app.mangel_foto_aenderung() from public, anon;
revoke execute on function app.mangel_foto_ereignis() from public, anon;
revoke execute on function public.mangel_foto_anlegen(jsonb) from public, anon;
grant execute on function public.mangel_foto_anlegen(jsonb) to authenticated;
revoke execute on function public.mangel_foto_entfernen(uuid, text) from public, anon;
grant execute on function public.mangel_foto_entfernen(uuid, text) to authenticated;
revoke execute on function public.mangel_foto_datei_geloescht(uuid) from public, anon, authenticated;
grant execute on function public.mangel_foto_datei_geloescht(uuid) to service_role;
revoke execute on function public.nfc_beschrieben_protokollieren(uuid, boolean) from public, anon;
grant execute on function public.nfc_beschrieben_protokollieren(uuid, boolean) to authenticated;
