-- pgTAP: Sofortmeldung gefährlicher Mangel Inkrement I4d (BE-50). Ausführen mit `supabase test db` (Gate G-5b).
-- Lokal ohne pgTAP laufen dieselben Fälle (und mehr) über tests/sql/rls-szenario-i4d.sql (RL_TEST_PG).
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

-- Testdaten als Service (RLS umgangen)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'adm@test.example'),
  ('22222222-2222-2222-2222-222222222222', 'sif@test.example'),
  ('33333333-3333-3333-3333-333333333333', 'ver@test.example'),
  ('66666666-6666-6666-6666-666666666666', 'ma@test.example');
insert into public.organisation (id, name) values ('00000000-0000-0000-0000-0000000000a1', 'Testbetrieb');
insert into public.standort (id, organisation_id, name) values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'Werk');
insert into public.bereich (id, organisation_id, standort_id, name, einsatzort) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', 'Lager', 'lager_logistik');
insert into public.mitgliedschaft (id, organisation_id, benutzer_id, anzeigename, email, rolle, aktiv) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000a1', '11111111-1111-1111-1111-111111111111', 'Anna Admin', 'adm@test.example', 'admin', true),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000a1', '22222222-2222-2222-2222-222222222222', 'Sina Sifa', 'sif@test.example', 'sifa', true),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000a1', '33333333-3333-3333-3333-333333333333', 'Vera Verantwortlich', 'ver@test.example', 'verantwortlicher', true),
  ('00000000-0000-0000-0000-0000000000d6', '00000000-0000-0000-0000-0000000000a1', '66666666-6666-6666-6666-666666666666', 'Mia Mitarbeiter', 'ma@test.example', 'mitarbeiter', true);
insert into public.geraet (id, organisation_id, bereich_id, bezeichnung, geraetegruppe, kategorie) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Leiter', 'leiter', 'wechselnd');
insert into public.geraet_pruefart (id, organisation_id, geraet_id, bezeichnung) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000e1', 'Wiederkehrende Prüfung');
insert into public.mangel (id, organisation_id, geraet_id, beschreibung, schwere, termin, erfasst_von) values
  ('00000000-0000-0000-0000-000000004d01', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000e1', 'Holm gebrochen', 'gefaehrlich',
   (now() at time zone 'Europe/Berlin')::date, '66666666-6666-6666-6666-666666666666');
insert into public.erinnerung_lauf (id, lauf_datum, ausloeser) values ('00000000-0000-0000-0000-00000000e401', '2030-06-03', 'manuell');

select ok(not has_function_privilege('authenticated', 'public.mangel_sofort_reservieren(jsonb, jsonb)', 'execute'), 'authenticated darf RPC nicht');
select is((select count(*) from pg_policies where tablename in ('mail_versand', 'erinnerung_posten')), 0::bigint, 'keine Policy auf Versand/Posten');

set local role service_role;
select is(public.erinnerung_versand_reservieren(
  '{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_id":"00000000-0000-0000-0000-00000000e401","lauf_datum":"2030-06-03","art":"frist_digest","empfaenger_benutzer_id":"33333333-3333-3333-3333-333333333333"}',
  '[{"schluessel":"frist:a","art":"frist","stufe":"v30","geraet_id":"00000000-0000-0000-0000-0000000000e1","geraet_pruefart_id":"00000000-0000-0000-0000-0000000000f1","bereich_id":"00000000-0000-0000-0000-0000000000c1","bezug_datum":"2030-07-01","rolle":"zustaendig"}]'),
  true, 'Lauf-Versand');
select is(public.erinnerung_versand_reservieren(
  '{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_id":"00000000-0000-0000-0000-00000000e401","lauf_datum":"2030-06-03","art":"frist_digest","empfaenger_benutzer_id":"33333333-3333-3333-3333-333333333333"}',
  '[{"schluessel":"frist:b","art":"frist","stufe":"v30","geraet_id":"00000000-0000-0000-0000-0000000000e1","geraet_pruefart_id":"00000000-0000-0000-0000-0000000000f1","bereich_id":"00000000-0000-0000-0000-0000000000c1","bezug_datum":"2030-07-01","rolle":"zustaendig"}]'),
  false, 'zweiter Lauf-Versand gleicher Empfänger/Tag → false');
select is(public.mangel_sofort_reservieren(
  '{"id":"00000000-0000-0000-0000-00000000e4a1","organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"33333333-3333-3333-3333-333333333333"}',
  '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d01:33333333-3333-3333-3333-333333333333","geraet_id":"00000000-0000-0000-0000-0000000000e1","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"zustaendig"}]'),
  'ok', 'Sofort-Versand am selben Tag zusätzlich');
select is(public.mangel_sofort_reservieren(
  '{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"33333333-3333-3333-3333-333333333333"}',
  '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d01:33333333-3333-3333-3333-333333333333","geraet_id":"00000000-0000-0000-0000-0000000000e1","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"zustaendig"}]'),
  'bereits', 'gleicher Schlüssel → bereits');
select lives_ok($$select public.erinnerung_versand_status('00000000-0000-0000-0000-00000000e4a1', 'fehler', 2, null, 'netzwerk')$$, 'Status fehler');
select is(public.mangel_sofort_reservieren(
  '{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"33333333-3333-3333-3333-333333333333"}',
  '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d01:33333333-3333-3333-3333-333333333333","geraet_id":"00000000-0000-0000-0000-0000000000e1","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"zustaendig"}]'),
  'ok', 'nach fehler erneut ok');
select throws_ok($$select public.mangel_sofort_reservieren(
  '{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"66666666-6666-6666-6666-666666666666"}',
  '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d01:66666666-6666-6666-6666-666666666666","geraet_id":"00000000-0000-0000-0000-0000000000e1","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"zustaendig"}]')$$,
  '23514', null, 'Mitarbeiter ist kein Empfänger');

reset role;
insert into public.mail_versand (organisation_id, lauf_datum, art, empfaenger_benutzer_id, posten_anzahl)
select '00000000-0000-0000-0000-0000000000a1', '2030-06-03', 'mangel_sofort', '11111111-1111-1111-1111-111111111111', 1 from generate_series(1, 28);
set local role service_role;
select is(public.mangel_sofort_reservieren(
  '{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"22222222-2222-2222-2222-222222222222"}',
  '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d01:22222222-2222-2222-2222-222222222222","geraet_id":"00000000-0000-0000-0000-0000000000e1","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"kopie"}]'),
  'limit', '31. Sofort-Versand in der Stunde → limit');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select throws_ok($$select public.mangel_sofort_reservieren('{}', '[]')$$, '42501', null, 'authenticated ruft RPC → Fehler');
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select ok((select (public.mail_protokoll('00000000-0000-0000-0000-0000000000a1', '2030-06-03', '2030-06-03', null, 'mangel_sofort') -> 'posten' -> 0) ? 'in_summe'),
  'mail_protokoll liefert in_summe');
select ok((select public.mail_protokoll('00000000-0000-0000-0000-0000000000a1', '2030-06-03', '2030-06-03', null, 'mangel_sofort') -> 'versand' -> 0 ->> 'empfaenger_name' is not null),
  'mail_protokoll zeigt den Empfänger der Sofortmeldung');

select * from finish();
rollback;
