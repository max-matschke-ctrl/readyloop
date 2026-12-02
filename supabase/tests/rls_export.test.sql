-- pgTAP: Export-Protokoll Inkrement I4c (BE-46). Ausführen mit `supabase test db` (Gate G-5b).
-- Lokal ohne pgTAP laufen dieselben Fälle (und mehr) über tests/sql/rls-szenario-i4c.sql (RL_TEST_PG).
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- Testdaten als Service (RLS umgangen)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'adm@test.example'),
  ('22222222-2222-2222-2222-222222222222', 'sif@test.example'),
  ('33333333-3333-3333-3333-333333333333', 'ver@test.example'),
  ('44444444-4444-4444-4444-444444444444', 'prf@test.example'),
  ('66666666-6666-6666-6666-666666666666', 'ma@test.example');
insert into public.organisation (id, name) values ('00000000-0000-0000-0000-0000000000a1', 'Testbetrieb');
insert into public.standort (id, organisation_id, name) values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'Werk');
insert into public.bereich (id, organisation_id, standort_id, name, einsatzort) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', 'Lager', 'lager_logistik'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', 'Produktion', 'werkstatt_fertigung');
insert into public.mitgliedschaft (id, organisation_id, benutzer_id, anzeigename, rolle, aktiv) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000a1', '11111111-1111-1111-1111-111111111111', 'Anna Admin', 'admin', true),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000a1', '22222222-2222-2222-2222-222222222222', 'Sina Sifa', 'sifa', true),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000a1', '33333333-3333-3333-3333-333333333333', 'Vera Verantwortlich', 'verantwortlicher', true),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-0000000000a1', '44444444-4444-4444-4444-444444444444', 'Paul Prüfer', 'pruefer', true),
  ('00000000-0000-0000-0000-0000000000d6', '00000000-0000-0000-0000-0000000000a1', '66666666-6666-6666-6666-666666666666', 'Mia Mitarbeiter', 'mitarbeiter', true);
insert into public.bereich_verantwortung (organisation_id, mitgliedschaft_id, bereich_id) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000c1');

select ok(pg_get_constraintdef((select oid from pg_constraint where conname = 'ereignis_typ_check')) like '%export_erstellt%',
  'Ereignistyp export_erstellt erlaubt');
select ok(not has_function_privilege('anon', 'public.export_protokollieren(uuid, jsonb)', 'execute'), 'anon darf nicht protokollieren');

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select lives_ok($$select public.export_protokollieren('00000000-0000-0000-0000-0000000000a1',
  '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":[],"geraete":1,"pruefarten":1,"nachweise":0,"mitAusgemusterten":false}')$$,
  'SIF protokolliert');

set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select lives_ok($$select public.export_protokollieren('00000000-0000-0000-0000-0000000000a1',
  '{"format":"bericht","stichtag":"2026-01-15","bereichIds":["00000000-0000-0000-0000-0000000000c1"],"geraete":1,"pruefarten":1,"nachweise":0,"mitAusgemusterten":false}')$$,
  'VER eigener Bereich');
select throws_ok($$select public.export_protokollieren('00000000-0000-0000-0000-0000000000a1',
  '{"format":"bericht","stichtag":"2026-01-15","bereichIds":["00000000-0000-0000-0000-0000000000c2"],"geraete":1,"pruefarten":1,"nachweise":0,"mitAusgemusterten":false}')$$,
  '42501', null, 'VER fremder Bereich → 42501');

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select throws_ok($$select public.export_protokollieren('00000000-0000-0000-0000-0000000000a1',
  '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$,
  '42501', null, 'PRF → 42501');

set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}';
select throws_ok($$select public.export_protokollieren('00000000-0000-0000-0000-0000000000a1',
  '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$,
  '42501', null, 'MA → 42501');

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select throws_ok($$select public.export_protokollieren('00000000-0000-0000-0000-0000000000a1',
  '{"format":"csv","stichtag":"2026-01-15","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$,
  '22023', null, 'Format unbekannt → 22023');
select throws_ok($$insert into public.ereignis (organisation_id, typ, akteur_id, akteur_name)
  values ('00000000-0000-0000-0000-0000000000a1', 'export_erstellt', '11111111-1111-1111-1111-111111111111', 'Anna Admin')$$,
  '42501', null, 'Ereignis nicht direkt schreibbar');

reset role;
select is((select count(*) from public.ereignis where typ = 'export_erstellt'), 2::bigint, 'zwei Exporte protokolliert');
select ok((select bool_and(geraet_id is null and akteur_id is not null) from public.ereignis where typ = 'export_erstellt'),
  'ohne Gerät, mit Akteur');
select throws_ok($$update public.ereignis set daten = '{}' where typ = 'export_erstellt'$$, null, null, 'Ereignis unveränderlich');

select * from finish();
rollback;
