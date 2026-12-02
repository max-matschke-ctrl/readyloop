-- pgTAP: Betriebsanleitung Inkrement I4e (BE-58). Ausführen mit `supabase test db` (Gate G-5b).
-- Lokal ohne pgTAP laufen dieselben Fälle (und mehr) über tests/sql/rls-szenario-dokumente.sql (RL_TEST_PG).
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- Testdaten als Service (RLS umgangen)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'adm@test.example'),
  ('33333333-3333-3333-3333-333333333333', 'ver@test.example'),
  ('44444444-4444-4444-4444-444444444444', 'prf@test.example'),
  ('55555555-5555-5555-5555-555555555555', 'prf2@test.example'),
  ('66666666-6666-6666-6666-666666666666', 'ma@test.example');
insert into public.organisation (id, name) values ('00000000-0000-0000-0000-0000000000a1', 'Testbetrieb');
insert into public.standort (id, organisation_id, name) values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'Werk');
insert into public.bereich (id, organisation_id, standort_id, name, einsatzort) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', 'Lager', 'lager_logistik'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', 'Produktion', 'werkstatt_fertigung');
insert into public.mitgliedschaft (id, organisation_id, benutzer_id, anzeigename, rolle, aktiv) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000a1', '11111111-1111-1111-1111-111111111111', 'Anna Admin', 'admin', true),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000a1', '33333333-3333-3333-3333-333333333333', 'Vera Verantwortlich', 'verantwortlicher', true),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-0000000000a1', '44444444-4444-4444-4444-444444444444', 'Paul Prüfer', 'pruefer', true),
  ('00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-0000000000a1', '55555555-5555-5555-5555-555555555555', 'Petra Prüferin', 'pruefer', true),
  ('00000000-0000-0000-0000-0000000000d6', '00000000-0000-0000-0000-0000000000a1', '66666666-6666-6666-6666-666666666666', 'Mia Mitarbeiter', 'mitarbeiter', true);
insert into public.bereich_verantwortung (organisation_id, mitgliedschaft_id, bereich_id) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000c1');
insert into public.geraet (id, organisation_id, bereich_id, bezeichnung, geraetegruppe, kategorie) values
  ('00000000-0000-0000-0000-000000004f01', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Hebebühne', 'sonstiges', 'ortsgebunden'),
  ('00000000-0000-0000-0000-000000004f02', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c2', 'Presse', 'sonstiges', 'ortsgebunden');
insert into public.geraet_pruefart (id, organisation_id, geraet_id, bezeichnung, zugewiesener_pruefer_id) values
  ('00000000-0000-0000-0000-000000004f11', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004f01', 'Prüfung', '44444444-4444-4444-4444-444444444444');

select ok((select relrowsecurity from pg_class where oid = 'public.geraet_dokument'::regclass), 'RLS an');
select is((select public from storage.buckets where id = 'dokumente'), false, 'Bucket dokumente privat');

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select lives_ok($$insert into public.geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von)
  values ('00000000-0000-0000-0000-00000000df01', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004f01',
          'Betriebsanleitung', 'anleitung.pdf', 2097152, repeat('a', 64),
          '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/00000000-0000-0000-0000-00000000df01.pdf',
          '33333333-3333-3333-3333-333333333333')$$, 'VER Lager lädt für Lager hoch');
select throws_ok($$insert into public.geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von)
  values ('00000000-0000-0000-0000-00000000df02', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004f02',
          'Betriebsanleitung', 'presse.pdf', 100, repeat('a', 64),
          '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f02/00000000-0000-0000-0000-00000000df02.pdf',
          '33333333-3333-3333-3333-333333333333')$$, '42501', null, 'VER für Produktion → Fehler');
select throws_ok($$delete from public.geraet_dokument where id = '00000000-0000-0000-0000-00000000df01'$$, null, null, 'DELETE → Fehler');

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select is((select count(*)::int from public.geraet_dokument), 1, 'PRF mit zugewiesener Prüfart liest');
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';
select is((select count(*)::int from public.geraet_dokument), 0, 'PRF ohne Zuweisung: 0 Zeilen');
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}';
select is((select count(*)::int from public.geraet_dokument), 0, 'MA: 0 Zeilen');

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select lives_ok($$insert into public.geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von)
  select x.id, '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004f01', 'Anleitung ' || x.n, 'teil.pdf', 100,
         repeat('b', 64), '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/' || x.id || '.pdf',
         '11111111-1111-1111-1111-111111111111'
  from (select gen_random_uuid() as id, n from generate_series(1, 9) n) x$$, 'zehn Dokumente erlaubt');
select throws_ok($$insert into public.geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von)
  values ('00000000-0000-0000-0000-00000000df11', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000004f01',
          'Anleitung elf', 'elf.pdf', 100, repeat('b', 64),
          '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/00000000-0000-0000-0000-00000000df11.pdf',
          '11111111-1111-1111-1111-111111111111')$$, '23514', null, 'elftes Dokument → Fehler');

reset role;
select is((select count(*)::int from public.ereignis where typ = 'dokument_hochgeladen'), 10, 'Ereignis je Dokument');

select * from finish();
rollback;
