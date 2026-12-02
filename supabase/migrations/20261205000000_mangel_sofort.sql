-- Readyloop Inkrement I4d: Sofortmeldung gefährlicher Mangel (BE-50)
-- Grundlage: docs/requirements.md §3h (F-74 bis F-78), §5 (mail_versand/erinnerung_posten Änderung I4d), §6 „RLS I4“;
-- docs/backlog.md §16.2 BE-50. Frühere Migrationen bleiben unverändert.
-- Grundsätze:
--   * Sofort-Versände haben keinen Lauf (lauf_id null ⇔ art 'mangel_sofort'); je Mangel und Empfänger ein eigener Versand.
--     Die Regel „eine Mail je Empfänger und Tag“ gilt nur noch für die Lauf-Arten (partieller Unique-Index, F-77).
--   * Reservierung nur über die service_role-RPC mangel_sofort_reservieren: Sperre je Posten-Schlüssel (Idempotenz) und
--     je Organisation (höchstens 30 Sofort-Versände je Stunde, Q-97). Keine Zählung je Person (R-45).
--   * Keine neue Policy: authenticated liest mail_versand/erinnerung_posten weiterhin nur über mail_protokoll (ADM/SIF);
--     mail_protokoll liefert in_summe und bei mangel_sofort den Empfänger bereits (Migration I3, unverändert).
--   * Kein Ereignis für den Versand (F-78, wie F-42).

-- =====================================================================
-- mail_versand: lauf_id optional, Art mangel_sofort, Eindeutigkeit nur für Lauf-Arten
-- =====================================================================

alter table public.mail_versand alter column lauf_id drop not null;
alter table public.mail_versand add constraint mail_versand_lauf_nur_ohne_sofort
  check ((art = 'mangel_sofort') = (lauf_id is null));
alter table public.mail_versand drop constraint mail_versand_art_check;
alter table public.mail_versand add constraint mail_versand_art_check
  check (art in ('frist_digest', 'pruefer_woche', 'ma_hinweis', 'mangel_sofort'));

-- Unique (organisation_id, empfaenger_benutzer_id, lauf_datum) → partieller Index nur für Lauf-Arten.
do $$
declare
  v_name text;
begin
  select c.conname into v_name
  from pg_constraint c
  where c.conrelid = 'public.mail_versand'::regclass and c.contype = 'u'
    and pg_get_constraintdef(c.oid) = 'UNIQUE (organisation_id, empfaenger_benutzer_id, lauf_datum)';
  if v_name is null then
    raise exception 'mail_versand: Unique-Constraint (organisation_id, empfaenger_benutzer_id, lauf_datum) nicht gefunden';
  end if;
  execute format('alter table public.mail_versand drop constraint %I', v_name);
end;
$$;
create unique index mail_versand_lauf_je_tag on public.mail_versand (organisation_id, empfaenger_benutzer_id, lauf_datum)
  where art <> 'mangel_sofort';
create index mail_versand_sofort_stunde on public.mail_versand (organisation_id, erstellt_am)
  where art = 'mangel_sofort';

-- =====================================================================
-- erinnerung_posten: Art mangel_sofort, Stufe gefaehrlich
-- =====================================================================

alter table public.erinnerung_posten drop constraint erinnerung_posten_art_check;
alter table public.erinnerung_posten add constraint erinnerung_posten_art_check
  check (art in ('frist', 'pruefer_woche', 'ma_hinweis', 'mangel_sofort'));
alter table public.erinnerung_posten drop constraint erinnerung_posten_stufe_check;
alter table public.erinnerung_posten add constraint erinnerung_posten_stufe_check
  check (stufe ~ '^(v[1-9][0-9]{0,2}|e_(verantwortlicher|sifa|admin)|woche|nicht_verwenden|gefaehrlich)$');
alter table public.erinnerung_posten add constraint erinnerung_posten_sofort_stufe
  check ((art = 'mangel_sofort') = (stufe = 'gefaehrlich'));
-- Prüfart: Pflicht bei frist/pruefer_woche, leer bei ma_hinweis, optional bei mangel_sofort (freier Mangel am Gerät).
do $$
declare
  v_name text;
begin
  select c.conname into v_name
  from pg_constraint c
  where c.conrelid = 'public.erinnerung_posten'::regclass and c.contype = 'c'
    and pg_get_constraintdef(c.oid) like '%ma_hinweis%geraet_pruefart_id IS NULL%';
  if v_name is null then
    raise exception 'erinnerung_posten: Check (art = ma_hinweis) = (geraet_pruefart_id is null) nicht gefunden';
  end if;
  execute format('alter table public.erinnerung_posten drop constraint %I', v_name);
end;
$$;
alter table public.erinnerung_posten add constraint erinnerung_posten_pruefart_je_art check (case art
  when 'ma_hinweis' then geraet_pruefart_id is null
  when 'mangel_sofort' then true
  else geraet_pruefart_id is not null end);
create index erinnerung_posten_schluessel on public.erinnerung_posten (schluessel) where art = 'mangel_sofort';

-- =====================================================================
-- mangel.erfasst_rolle (F-76): Rolle des Melders zum Meldezeitpunkt – die Sofortmail nennt die Rolle statt des Namens.
-- Gesetzt beim INSERT aus der Mitgliedschaft von auth.uid(); danach unveränderlich. null = unbekannt (ohne Sitzung
-- erfasst bzw. Bestand ohne Mitgliedschaft) → Mail nennt „Mitglied des Betriebs“. Bestand: Rolle zum Migrationszeitpunkt.
-- =====================================================================

alter table public.mangel add column erfasst_rolle text
  check (erfasst_rolle is null or erfasst_rolle in ('admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'));

update public.mangel m set erfasst_rolle = ms.rolle
from public.mitgliedschaft ms
where ms.organisation_id = m.organisation_id and ms.benutzer_id = m.erfasst_von and m.erfasst_rolle is null;

create or replace function app.mangel_erfasst_rolle()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    new.erfasst_rolle := (select ms.rolle from public.mitgliedschaft ms
                          where ms.organisation_id = new.organisation_id and ms.benutzer_id = auth.uid());
  else
    new.erfasst_rolle := old.erfasst_rolle;
  end if;
  return new;
end;
$$;

create trigger mangel_erfasst_rolle before insert or update on public.mangel
  for each row execute function app.mangel_erfasst_rolle();
revoke execute on function app.mangel_erfasst_rolle() from public, anon;

-- =====================================================================
-- erinnerung_lauf_starten (F-36, F-77): zusätzlich hängende Sofort-Versände (> 15 Min.) → fehler/abgebrochen
-- =====================================================================

create or replace function public.erinnerung_lauf_starten(p_datum date, p_ausloeser text, p_erzwingen boolean)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v public.erinnerung_lauf;
begin
  if p_datum is null or p_ausloeser is null or p_ausloeser not in ('vercel_cron', 'pg_cron', 'manuell') then
    raise exception 'Datum und gültiger Auslöser erforderlich' using errcode = '22023';
  end if;
  update public.erinnerung_lauf set status = 'fehler', beendet_am = now()
  where status = 'laeuft' and gestartet_am < now() - interval '15 minutes';
  update public.mail_versand mv set status = 'fehler', fehler_code = 'abgebrochen', status_am = now()
  where mv.status = 'vorbereitet'
    and exists (select 1 from public.erinnerung_lauf l where l.id = mv.lauf_id and l.status <> 'laeuft');
  -- I4d (F-77): Sofort-Versände ohne Lauf, die seit über 15 Minuten „vorbereitet“ sind
  update public.mail_versand mv set status = 'fehler', fehler_code = 'abgebrochen', status_am = now()
  where mv.status = 'vorbereitet' and mv.lauf_id is null and mv.art = 'mangel_sofort'
    and mv.erstellt_am < now() - interval '15 minutes';
  if not coalesce(p_erzwingen, false)
     and exists (select 1 from public.erinnerung_lauf
                 where lauf_datum = p_datum and status = 'fertig' and ausloeser <> 'manuell') then
    return jsonb_build_object('ergebnis', 'bereits_gelaufen');
  end if;
  if exists (select 1 from public.erinnerung_lauf where status = 'laeuft') then
    return jsonb_build_object('ergebnis', 'laeuft');
  end if;
  begin
    insert into public.erinnerung_lauf (lauf_datum, ausloeser) values (p_datum, p_ausloeser) returning * into v;
  exception when unique_violation then
    return jsonb_build_object('ergebnis', 'laeuft');
  end;
  return jsonb_build_object('ergebnis', 'gestartet', 'lauf', jsonb_build_object(
    'id', v.id, 'lauf_datum', v.lauf_datum, 'ausloeser', v.ausloeser, 'status', v.status,
    'gestartet_am', v.gestartet_am, 'beendet_am', v.beendet_am));
end;
$$;

-- =====================================================================
-- erinnerung_versand_reservieren (F-36): nur Lauf-Arten; Konflikt über den partiellen Index
-- =====================================================================

create or replace function public.erinnerung_versand_reservieren(p_versand jsonb, p_posten jsonb)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid := coalesce((p_versand ->> 'id')::uuid, gen_random_uuid());
  v_org uuid := (p_versand ->> 'organisation_id')::uuid;
  v_lauf uuid := (p_versand ->> 'lauf_id')::uuid;
  v_datum date := (p_versand ->> 'lauf_datum')::date;
  v_art text := p_versand ->> 'art';
  v_empf uuid := (p_versand ->> 'empfaenger_benutzer_id')::uuid;
  v_anzahl int := coalesce(jsonb_array_length(p_posten), 0);
begin
  if v_org is null or v_empf is null or v_anzahl = 0 then
    raise exception 'Versand braucht Organisation, Empfänger und Posten' using errcode = '22004';
  end if;
  if v_art is null or v_art not in ('frist_digest', 'pruefer_woche', 'ma_hinweis') then
    raise exception 'Nur Lauf-Arten; Sofortmeldungen über mangel_sofort_reservieren' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_posten) e where e ->> 'art' = 'mangel_sofort') then
    raise exception 'Sofort-Posten nur über mangel_sofort_reservieren' using errcode = '22023';
  end if;
  if not exists (select 1 from public.erinnerung_lauf l where l.id = v_lauf and l.lauf_datum = v_datum and l.status = 'laeuft') then
    raise exception 'Kein laufender Lauf für dieses Datum' using errcode = '55000';
  end if;
  if not app.aktives_mitglied_mit_rolle(v_org, v_empf, app.rollen_fuer_mailart(v_art)) then
    raise exception 'Empfänger ist kein aktives Mitglied mit passender Rolle' using errcode = '23514';
  end if;
  if exists (select 1 from jsonb_array_elements(p_posten) e
             where e ? 'organisation_id' and (e ->> 'organisation_id')::uuid is distinct from v_org) then
    raise exception 'Posten gehören zu einer anderen Organisation' using errcode = '23514';
  end if;

  insert into public.mail_versand (id, organisation_id, lauf_id, lauf_datum, art, empfaenger_benutzer_id, posten_anzahl)
  values (v_id, v_org, v_lauf, v_datum, v_art, v_empf, v_anzahl)
  on conflict (organisation_id, empfaenger_benutzer_id, lauf_datum) where art <> 'mangel_sofort' do nothing;
  if not found then
    return false;
  end if;

  insert into public.erinnerung_posten (id, organisation_id, versand_id, schluessel, art, stufe, geraet_id,
    geraet_pruefart_id, bereich_id, bezug_datum, rolle, empfaenger_benutzer_id, in_summe)
  select coalesce((e ->> 'id')::uuid, gen_random_uuid()), v_org, v_id, e ->> 'schluessel', e ->> 'art', e ->> 'stufe',
    (e ->> 'geraet_id')::uuid, (e ->> 'geraet_pruefart_id')::uuid, (e ->> 'bereich_id')::uuid,
    (e ->> 'bezug_datum')::date, e ->> 'rolle', v_empf, coalesce((e ->> 'in_summe')::boolean, false)
  from jsonb_array_elements(p_posten) e;
  return true;
end;
$$;

-- =====================================================================
-- RPC mangel_sofort_reservieren (F-77): 'ok' | 'bereits' | 'limit'
-- p_versand: { id, organisation_id, lauf_datum, empfaenger_benutzer_id }   (art = 'mangel_sofort', lauf_id = null)
-- p_posten:  [{ id, schluessel, geraet_id, geraet_pruefart_id, bereich_id, bezug_datum, rolle }]
--            schluessel = 'mangel:{mangelId}:{empfaengerId}'; art/stufe werden gesetzt ('mangel_sofort'/'gefaehrlich')
-- =====================================================================

create or replace function public.mangel_sofort_reservieren(p_versand jsonb, p_posten jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid := coalesce(app.uuid_oder_null(p_versand ->> 'id'), gen_random_uuid());
  v_org uuid := app.uuid_oder_null(p_versand ->> 'organisation_id');
  v_empf uuid := app.uuid_oder_null(p_versand ->> 'empfaenger_benutzer_id');
  v_datum date;
  v_anzahl int;
  v_schluessel text;
  e jsonb;
begin
  if v_org is null or v_empf is null or jsonb_typeof(p_posten) is distinct from 'array' then
    raise exception 'Sofort-Versand braucht Organisation, Empfänger und Posten' using errcode = '22004';
  end if;
  v_anzahl := jsonb_array_length(p_posten);
  if v_anzahl < 1 or v_anzahl > 10 then
    raise exception 'Sofort-Versand: 1 bis 10 Posten' using errcode = '22023';
  end if;
  if p_versand ? 'art' and p_versand ->> 'art' is distinct from 'mangel_sofort' then
    raise exception 'Sofort-Versand: Art muss mangel_sofort sein' using errcode = '22023';
  end if;
  if p_versand ? 'lauf_id' and jsonb_typeof(p_versand -> 'lauf_id') is distinct from 'null' then
    raise exception 'Sofort-Versand hat keinen Lauf' using errcode = '22023';
  end if;
  begin
    v_datum := (p_versand ->> 'lauf_datum')::date;
  exception when others then
    raise exception 'Sofort-Versand: Meldedatum ungültig' using errcode = '22023';
  end;
  if v_datum is null then
    raise exception 'Sofort-Versand: Meldedatum fehlt' using errcode = '22023';
  end if;
  if not app.aktives_mitglied_mit_rolle(v_org, v_empf, array['admin', 'sifa', 'verantwortlicher']) then
    raise exception 'Empfänger ist kein aktives Mitglied mit passender Rolle' using errcode = '23514';
  end if;
  -- Schlüssel 'mangel:{mangelId}:{empfaengerId}': Empfänger = Versand, Mangel gehört zu Organisation und Gerät des Postens.
  for e in select x from jsonb_array_elements(p_posten) x loop
    v_schluessel := e ->> 'schluessel';
    if v_schluessel is null
       or v_schluessel !~ '^mangel:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or split_part(v_schluessel, ':', 3)::uuid <> v_empf then
      raise exception 'Sofort-Posten: Schlüssel ungültig' using errcode = '22023';
    end if;
    if (e ? 'organisation_id' and app.uuid_oder_null(e ->> 'organisation_id') is distinct from v_org)
       or not exists (
         select 1 from public.mangel m
         where m.id = split_part(v_schluessel, ':', 2)::uuid and m.organisation_id = v_org
           and m.geraet_id = app.uuid_oder_null(e ->> 'geraet_id')
       ) then
      raise exception 'Sofort-Posten gehört nicht zu dieser Organisation' using errcode = '23514';
    end if;
  end loop;

  -- Sperren: je Schlüssel (sortiert, Idempotenz), dann je Organisation (Stundenlimit).
  perform pg_advisory_xact_lock(hashtext(s.schluessel))
  from (select distinct x ->> 'schluessel' as schluessel from jsonb_array_elements(p_posten) x order by 1) s;
  if exists (
    select 1
    from public.erinnerung_posten p
    join public.mail_versand v on v.id = p.versand_id
    where p.art = 'mangel_sofort'
      and p.schluessel in (select x ->> 'schluessel' from jsonb_array_elements(p_posten) x)
      and v.status in ('vorbereitet', 'versendet', 'zugestellt', 'bounce', 'beschwerde')
  ) then
    return 'bereits';
  end if;
  perform pg_advisory_xact_lock(hashtext('readyloop_mangel_sofort:' || v_org::text));
  if (select count(*) from public.mail_versand v
      where v.organisation_id = v_org and v.art = 'mangel_sofort' and v.erstellt_am > now() - interval '1 hour') >= 30 then
    return 'limit';
  end if;

  insert into public.mail_versand (id, organisation_id, lauf_id, lauf_datum, art, empfaenger_benutzer_id, posten_anzahl)
  values (v_id, v_org, null, v_datum, 'mangel_sofort', v_empf, v_anzahl);
  insert into public.erinnerung_posten (id, organisation_id, versand_id, schluessel, art, stufe, geraet_id,
    geraet_pruefart_id, bereich_id, bezug_datum, rolle, empfaenger_benutzer_id, in_summe)
  select coalesce(app.uuid_oder_null(x ->> 'id'), gen_random_uuid()), v_org, v_id, x ->> 'schluessel', 'mangel_sofort',
    'gefaehrlich', (x ->> 'geraet_id')::uuid, (x ->> 'geraet_pruefart_id')::uuid, (x ->> 'bereich_id')::uuid,
    coalesce((x ->> 'bezug_datum')::date, v_datum), x ->> 'rolle', v_empf, false
  from jsonb_array_elements(p_posten) x;
  return 'ok';
end;
$$;

revoke execute on function public.erinnerung_lauf_starten(date, text, boolean) from public, anon, authenticated;
revoke execute on function public.erinnerung_versand_reservieren(jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.mangel_sofort_reservieren(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.erinnerung_lauf_starten(date, text, boolean), public.erinnerung_versand_reservieren(jsonb, jsonb),
  public.mangel_sofort_reservieren(jsonb, jsonb) to service_role;
