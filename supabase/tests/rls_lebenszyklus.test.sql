-- pgTAP: Lebenszyklus Inkrement I4e (BE-56). Ausführen mit `supabase test db` (Gate G-5b).
-- Lokal ohne pgTAP laufen dieselben Fälle (und mehr) über tests/sql/rls-szenario-i4e.sql (RL_TEST_PG).
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- Testdaten als Service (RLS umgangen)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'adm@test.example'),
  ('22222222-2222-2222-2222-222222222222', 'sif@test.example'),
  ('33333333-3333-3333-3333-333333333333', 'ver@test.example'),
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
  ('00000000-0000-0000-0000-0000000000d6', '00000000-0000-0000-0000-0000000000a1', '66666666-6666-6666-6666-666666666666', 'Mia Mitarbeiter', 'mitarbeiter', true);
insert into public.bereich_verantwortung (organisation_id, mitgliedschaft_id, bereich_id) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000c1');
insert into public.geraet (id, organisation_id, bereich_id, bezeichnung, inventarnummer, geraetegruppe, kategorie) values
  ('00000000-0000-0000-0000-000000004e01', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Stehleiter', 'L-008', 'leiter', 'wechselnd'),
  ('00000000-0000-0000-0000-000000004e02', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Auffanggurt', 'L-009', 'psa', 'personenbezogen'),
  ('00000000-0000-0000-0000-000000004e03', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c2', 'Kran', 'P-008', 'kran', 'ortsgebunden'),
  ('00000000-0000-0000-0000-000000004e04', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Hubwagen', 'L-010', 'stapler', 'wechselnd');
insert into public.geraet_pruefart (id, organisation_id, geraet_id, bezeichnung) values
  ('00000000-0000-0000-0000-000000004e11', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004e01', 'Leiterprüfung');
insert into public.mangel (id, organisation_id, geraet_id, beschreibung, schwere, termin, verantwortlich_id) values
  ('00000000-0000-0000-0000-000000004e21', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004e01', 'Stufe wackelt', 'gering',
   current_date + 90, '33333333-3333-3333-3333-333333333333');
update public.geraet set zugeordnet_an = '66666666-6666-6666-6666-666666666666' where id = '00000000-0000-0000-0000-000000004e02';
insert into public.uebernahme (organisation_id, geraet_id, benutzer_id, benutzer_name) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004e01', '66666666-6666-6666-6666-666666666666', 'Mia Mitarbeiter'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004e04', '66666666-6666-6666-6666-666666666666', 'Mia Mitarbeiter');

select ok(pg_get_constraintdef((select oid from pg_constraint where conname = 'ereignis_typ_check')) like '%stammdaten_geaendert%'
  and pg_get_constraintdef((select oid from pg_constraint where conname = 'ereignis_typ_check')) like '%export_erstellt%',
  'Ereignistypen I4e und export_erstellt erlaubt');
select ok(not has_function_privilege('anon', 'public.geraet_ausmustern(uuid, text)', 'execute'), 'anon darf nicht ausmustern');

-- VER (Lager)
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select throws_ok($$update public.geraet set betriebsstatus = 'ausgemustert' where id = '00000000-0000-0000-0000-000000004e04'$$,
  '42501', null, 'direktes Update auf ausgemustert → 42501');
select throws_ok($$select public.geraet_ausmustern('00000000-0000-0000-0000-000000004e03', 'Kran wird verschrottet')$$,
  '42501', null, 'VER mustert Produktion-Gerät aus → 42501');
select lives_ok($$select public.geraet_ausmustern('00000000-0000-0000-0000-000000004e01', 'Holm verbogen, Leiter verschrottet')$$,
  'VER mustert Lager-Gerät mit Übernahme aus');
select lives_ok($$select public.geraet_ausmustern('00000000-0000-0000-0000-000000004e02', 'Gurtband eingerissen, entsorgt')$$,
  'VER mustert zugeordnetes Gerät aus');
select throws_ok($$select public.geraet_reaktivieren('00000000-0000-0000-0000-000000004e02', 'Doch noch brauchbar')$$,
  '42501', null, 'VER geraet_reaktivieren → 42501');
select throws_ok($$select public.geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e04', '{"kategorie":"ortsgebunden"}', false)$$,
  '22023', null, 'Kategorie wechselnd → ortsgebunden ohne Bestätigung bei offener Übernahme → 22023');
select throws_ok($$insert into public.mangel (organisation_id, geraet_id, beschreibung, schwere, termin, verantwortlich_id)
  values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004e01', 'Noch ein Mangel', 'gering', current_date + 90,
          '33333333-3333-3333-3333-333333333333')$$,
  'P0001', 'Das Gerät ist ausgemustert.', 'Mangel erfassen am ausgemusterten Gerät → P0001');
select lives_ok($$update public.mangel set status = 'in_bearbeitung', verantwortlich_id = '33333333-3333-3333-3333-333333333333'
  where id = '00000000-0000-0000-0000-000000004e21'$$, 'Mangel-Kenntnis am ausgemusterten Gerät erlaubt');

-- SIF
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select throws_ok($$insert into public.aufbewahrung_einstellung (organisation_id, nachweis_aufbewahrung_jahre)
  values ('00000000-0000-0000-0000-0000000000a1', 10)$$, null, null, 'SIF schreibt aufbewahrung_einstellung → Fehler');

-- ADM
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select lives_ok($$insert into public.aufbewahrung_einstellung (organisation_id, nachweis_aufbewahrung_jahre)
  values ('00000000-0000-0000-0000-0000000000a1', 10)$$, 'ADM setzt 10 Jahre');
select lives_ok($$select public.geraet_reaktivieren('00000000-0000-0000-0000-000000004e02', 'Versehentlich ausgemustert')$$,
  'ADM nimmt Ausmusterung zurück');

reset role;
select is((select zugeordnet_an from public.geraet where id = '00000000-0000-0000-0000-000000004e01'), null, 'Zuordnung bleibt leer');
select is((select ende_art from public.uebernahme where geraet_id = '00000000-0000-0000-0000-000000004e01'), 'beendet_verwaltung',
  'Übernahme beendet (beendet_verwaltung)');
select is((select daten ->> 'uebernahmeBeendet' from public.ereignis
           where geraet_id = '00000000-0000-0000-0000-000000004e01' and typ = 'betriebsstatus_geaendert'), 'true',
  'Ereignis mit uebernahmeBeendet');
select is((select count(*)::int from public.ereignis
           where geraet_id = '00000000-0000-0000-0000-000000004e02' and typ = 'zuordnung_geaendert'), 1, 'Zuordnung gelöst → Ereignis');
select is((select betriebsstatus || '|' || (ausgemustert_am is null)::text from public.geraet
           where id = '00000000-0000-0000-0000-000000004e02'), 'ausser_betrieb|true', 'Rücknahme → außer Betrieb');
select throws_ok($$insert into public.nachweis (organisation_id, geraet_id, geraet_pruefart_id, pruefdatum, ergebnis, pruefumfang,
  pruefer_name, unterschrift_im_pdf, pdf_pfad, pdf_sha256)
  values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004e01', '00000000-0000-0000-0000-000000004e11',
          current_date, 'ohne_maengel', 'Leiter', 'Prüfer', true,
          '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004e01/00000000-0000-0000-0000-000000004e11/x.pdf',
          repeat('e', 64))$$,
  'P0001', 'Das Gerät ist ausgemustert.', 'Nachweis am ausgemusterten Gerät → P0001 (auch Service)');
select is((select daten ->> 'neu' from public.ereignis where typ = 'aufbewahrung_eingestellt'), '10', 'Ereignis aufbewahrung_eingestellt');

select * from finish();
rollback;
