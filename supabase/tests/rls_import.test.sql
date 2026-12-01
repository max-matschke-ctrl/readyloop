-- pgTAP: RLS, RPCs und Unveränderlichkeit Inkrement I4a (BE-34). Ausführen mit `supabase test db` (Gate G-5a).
-- Lokal ohne pgTAP laufen dieselben Fälle (und mehr) über tests/sql/rls-szenario-i4a.sql (RL_TEST_PG).
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

-- Testdaten als Service (RLS umgangen)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'adm@test.example'),
  ('22222222-2222-2222-2222-222222222222', 'sif@test.example'),
  ('33333333-3333-3333-3333-333333333333', 'ver-a@test.example'),
  ('44444444-4444-4444-4444-444444444444', 'prf@test.example'),
  ('55555555-5555-5555-5555-555555555555', 'ver-b@test.example');
insert into public.organisation (id, name) values ('00000000-0000-0000-0000-0000000000a1', 'Testbetrieb');
insert into public.standort values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'Werk');
insert into public.bereich values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', 'Lager', 'lager_logistik'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', 'Produktion', 'werkstatt_fertigung');
insert into public.mitgliedschaft (id, organisation_id, benutzer_id, anzeigename, rolle, aktiv) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000a1', '11111111-1111-1111-1111-111111111111', 'Admin', 'admin', true),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000a1', '22222222-2222-2222-2222-222222222222', 'Sifa', 'sifa', true),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000a1', '33333333-3333-3333-3333-333333333333', 'VER A', 'verantwortlicher', true),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-0000000000a1', '44444444-4444-4444-4444-444444444444', 'Prüfer', 'pruefer', true),
  ('00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-0000000000a1', '55555555-5555-5555-5555-555555555555', 'VER B', 'verantwortlicher', true);
insert into public.bereich_verantwortung (organisation_id, mitgliedschaft_id, bereich_id) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-0000000000c1');
insert into public.geraet (id, organisation_id, bereich_id, bezeichnung, inventarnummer, geraetegruppe, kategorie) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Leiter', 'L-001', 'sonstiges', 'wechselnd'),
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c2', 'Kran', 'P-001', 'sonstiges', 'ortsgebunden');

select set_config('rl.imp', '{"organisation_id":"00000000-0000-0000-0000-0000000000a1","quelle":"datei","dateiname":"inventar.xlsx","datei_typ":"xlsx","datei_groesse":1234,"datei_sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","zeilen_gesamt":2}', true);
select set_config('rl.lager', '[
  {"zeile_nr":2,"geraet":{"bereich_id":"00000000-0000-0000-0000-0000000000c1","bezeichnung":"Stehleiter","inventarnummer":"L-500","geraetegruppe":"sonstiges","kategorie":"wechselnd"},
   "pruefarten":[{"katalog_schluessel":null,"bezeichnung":"Wiederkehrende Prüfung","letzte_pruefung":"2026-03-12","letzte_pruefung_herkunft":"import"}]},
  {"zeile_nr":3,"geraet":{"bereich_id":"00000000-0000-0000-0000-0000000000c1","bezeichnung":"Hubwagen","inventarnummer":"L-501","geraetegruppe":"sonstiges","kategorie":"wechselnd"},
   "pruefarten":[{"katalog_schluessel":null,"bezeichnung":"Wiederkehrende Prüfung","letzte_pruefung":null,"letzte_pruefung_herkunft":"unbekannt"}]}]', true);
select set_config('rl.gemischt', '[
  {"zeile_nr":2,"geraet":{"bereich_id":"00000000-0000-0000-0000-0000000000c1","bezeichnung":"Stehleiter","inventarnummer":"L-500","geraetegruppe":"sonstiges","kategorie":"wechselnd"},
   "pruefarten":[{"katalog_schluessel":null,"bezeichnung":"Wiederkehrende Prüfung","letzte_pruefung":null,"letzte_pruefung_herkunft":"unbekannt"}]},
  {"zeile_nr":3,"geraet":{"bereich_id":"00000000-0000-0000-0000-0000000000c2","bezeichnung":"Kran","inventarnummer":"P-500","geraetegruppe":"sonstiges","kategorie":"ortsgebunden"},
   "pruefarten":[{"katalog_schluessel":null,"bezeichnung":"Wiederkehrende Prüfung","letzte_pruefung":null,"letzte_pruefung_herkunft":"unbekannt"}]}]', true);

-- VER A (Lager)
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select throws_ok($$select public.geraete_importieren(current_setting('rl.imp')::jsonb, current_setting('rl.gemischt')::jsonb)$$,
  '42501', null, 'VER Lager mit einer Zeile in Produktion → Fehler, alles abgebrochen');
select is((select count(*) from public.geraet_import), 0::bigint, 'nach Fehler keine Importzeile');
select lives_ok($$select public.geraete_importieren(current_setting('rl.imp')::jsonb || '{"id":"00000000-0000-0000-0000-00000000aa41"}', current_setting('rl.lager')::jsonb)$$,
  'VER Lager importiert 2 Geräte in Lager');
select throws_ok($$insert into public.geraet_import (organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von)
  values ('00000000-0000-0000-0000-0000000000a1', 'datei', 'x.csv', 'csv', 1, repeat('b', 64), 1, 1, '33333333-3333-3333-3333-333333333333')$$,
  '42501', null, 'VER: Import-Zeile direkt (ohne RPC) → 42501');
select is((public.import_dubletten('00000000-0000-0000-0000-0000000000a1', array['l 001'], '{}') -> 'inventarnummern' -> 0 ->> 'wert'),
  'l001', 'import_dubletten: Leerzeichen und Bindestriche ignoriert (l 001 = L-001)');
select is((public.import_dubletten('00000000-0000-0000-0000-0000000000a1', array[' l-001 '], '{}') -> 'inventarnummern' -> 0 ->> 'geraet_id'),
  '00000000-0000-0000-0000-0000000000e1', 'import_dubletten: L-001 mit geraet_id (eigener Bereich)');
select ok((public.import_dubletten('00000000-0000-0000-0000-0000000000a1', array['P-001'], '{}') -> 'inventarnummern' -> 0) = '{"wert":"p-001","geraet_id":null}'::jsonb,
  'import_dubletten: P-001 existiert, ohne geraet_id (fremder Bereich)');

reset role;
select is((select count(*) from public.geraet where import_id = '00000000-0000-0000-0000-00000000aa41'), 2::bigint, '2 Geräte mit import_id');
select is((select count(*) from public.ereignis where typ = 'geraet_angelegt' and daten ->> 'importId' = '00000000-0000-0000-0000-00000000aa41'),
  2::bigint, 'je Gerät geraet_angelegt mit importId');
select is((select count(*) from public.ereignis where typ = 'geraete_importiert' and geraet_id is null), 1::bigint, 'ein geraete_importiert');
select is((select count(*) from public.geraet_pruefart gp join public.geraet g on g.id = gp.geraet_id
  where g.import_id = '00000000-0000-0000-0000-00000000aa41' and gp.frist_monate is not null), 0::bigint, 'Import setzt keine Frist');

-- Prüfer und Sifa
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select throws_ok($$select public.import_dubletten('00000000-0000-0000-0000-0000000000a1', array['L-001'], '{}')$$,
  '42501', null, 'import_dubletten als PRF → 42501');
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select throws_ok($$select public.geraete_importieren(current_setting('rl.imp')::jsonb, current_setting('rl.lager')::jsonb)$$,
  '42501', null, 'SIF ruft geraete_importieren → Fehler');

-- Sicht
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';
select is((select count(*) from public.geraet_import), 0::bigint, 'VER B liest Import von VER A nicht');
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is((select count(*) from public.geraet_import), 1::bigint, 'ADM liest alle Importe');

-- Unveränderlich, auch für service_role
reset role;
set local role service_role;
select throws_ok($$update public.geraet_import set dateiname = 'x.xlsx'$$, '42501', null, 'UPDATE geraet_import → Fehler');
select throws_ok($$delete from public.geraet_import$$, '42501', null, 'DELETE geraet_import → Fehler');

select * from finish();
rollback;
