-- pgTAP: Foto zum Mangel und NFC-Ereignis Inkrement 5 (BE-65). Ausführen mit `supabase test db` (Gate G-5c).
-- Lokal ohne pgTAP laufen dieselben Fälle (und mehr) über tests/sql/rls-szenario-i5.sql (RL_TEST_PG).
begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

-- Testdaten als Service (RLS umgangen)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'adm@test.example'),
  ('22222222-2222-2222-2222-222222222222', 'sif@test.example'),
  ('33333333-3333-3333-3333-333333333333', 'ver@test.example'),
  ('34343434-3434-3434-3434-343434343434', 'verp@test.example'),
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
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000a1', '22222222-2222-2222-2222-222222222222', 'Sina Sifa', 'sifa', true),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000a1', '33333333-3333-3333-3333-333333333333', 'Vera Verantwortlich', 'verantwortlicher', true),
  ('00000000-0000-0000-0000-0000000000d7', '00000000-0000-0000-0000-0000000000a1', '34343434-3434-3434-3434-343434343434', 'Pia Produktion', 'verantwortlicher', true),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-0000000000a1', '44444444-4444-4444-4444-444444444444', 'Paul Prüfer', 'pruefer', true),
  ('00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-0000000000a1', '55555555-5555-5555-5555-555555555555', 'Petra Prüferin', 'pruefer', true),
  ('00000000-0000-0000-0000-0000000000d6', '00000000-0000-0000-0000-0000000000a1', '66666666-6666-6666-6666-666666666666', 'Mia Mitarbeiter', 'mitarbeiter', true);
insert into public.bereich_verantwortung (organisation_id, mitgliedschaft_id, bereich_id) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d7', '00000000-0000-0000-0000-0000000000c2');
insert into public.geraet (id, organisation_id, bereich_id, bezeichnung, geraetegruppe, kategorie) values
  ('00000000-0000-0000-0000-000000005f01', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Regalbediengerät', 'sonstiges', 'ortsgebunden'),
  ('00000000-0000-0000-0000-000000005f02', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c2', 'Säge', 'sonstiges', 'ortsgebunden');
insert into public.geraet_pruefart (id, organisation_id, geraet_id, bezeichnung, zugewiesener_pruefer_id) values
  ('00000000-0000-0000-0000-000000005f11', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000005f01', 'Prüfung', '44444444-4444-4444-4444-444444444444');
insert into public.mangel (id, organisation_id, geraet_id, geraet_pruefart_id, beschreibung, schwere, termin, verantwortlich_id, erfasst_von) values
  ('00000000-0000-0000-0000-000000005d01', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000005f01', '00000000-0000-0000-0000-000000005f11', 'Hydraulik undicht', 'erheblich', current_date + 30, '33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-000000005d03', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000005f01', null, 'Schild fehlt', 'gering', current_date + 90, '33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111');
update public.mangel set status = 'behoben', behoben_am = current_date, behoben_durch = 'Haustechnik', behebung = 'Schild ersetzt'
  where id = '00000000-0000-0000-0000-000000005d03';
-- Server legt bereinigte Dateien ab (service_role; hier als Plattform).
insert into storage.objects (bucket_id, name, metadata)
select 'mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/' || m || '/00000000-0000-0000-0000-0000000e50' || lpad(n::text, 2, '0') || '.jpg',
       '{"size": 1000}'::jsonb
from generate_series(1, 9) n, unnest(array['00000000-0000-0000-0000-000000005d01', '00000000-0000-0000-0000-000000005d03', '00000000-0000-0000-0000-000000005d04', '00000000-0000-0000-0000-000000005d05']) m;

select ok((select relrowsecurity from pg_class where oid = 'public.mangel_foto'::regclass), 'RLS an');
select is((select public from storage.buckets where id = 'mangel_fotos'), false, 'Bucket mangel_fotos privat');

-- MA meldet Mangel und legt binnen 15 min ein Foto an
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}';
insert into public.mangel (id, organisation_id, geraet_id, beschreibung, schwere, termin, erfasst_von) values
  ('00000000-0000-0000-0000-000000005d04', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000005f01', 'Rad blockiert', 'erheblich', app.heute() + 30, '66666666-6666-6666-6666-666666666666'),
  ('00000000-0000-0000-0000-000000005d05', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000005f01', 'Licht defekt', 'gering', app.heute() + 90, '66666666-6666-6666-6666-666666666666');
select lives_ok($$select public.mangel_foto_anlegen('{"id":"00000000-0000-0000-0000-0000000e5001","mangelId":"00000000-0000-0000-0000-000000005d04","mime":"image/jpeg","groesse":1000,"sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","breite":1600,"hoehe":1200}')$$,
  'MA hängt binnen 15 min Foto an');
select is((select count(*)::int from public.mangel_foto), 0, 'MA liest keine Foto-Zeilen');
select throws_ok($$select public.mangel_foto_anlegen('{"id":"00000000-0000-0000-0000-0000000e5002","mangelId":"00000000-0000-0000-0000-000000005d01","mime":"image/jpeg","groesse":1000,"sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","breite":1600,"hoehe":1200}')$$,
  '42501', null, 'MA an fremdem Mangel → 42501');
reset role;
set local session_replication_role = replica;
update public.mangel set erfasst_am = now() - interval '16 minutes' where id = '00000000-0000-0000-0000-000000005d05';
set local session_replication_role = origin;
select is((select count(*)::int from public.ereignis where typ = 'mangel_foto_hinzugefuegt' and akteur_id = '66666666-6666-6666-6666-666666666666'), 1, 'Ereignis mit MA als Akteur');
set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}';
select throws_ok($$select public.mangel_foto_anlegen('{"id":"00000000-0000-0000-0000-0000000e5003","mangelId":"00000000-0000-0000-0000-000000005d05","mime":"image/jpeg","groesse":1000,"sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","breite":1600,"hoehe":1200}')$$,
  '42501', null, 'MA nach 16 min → 42501');

-- VER Lager
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select throws_ok($$insert into public.mangel_foto (id, organisation_id, geraet_id, mangel_id, mime, groesse, sha256, breite, hoehe, pfad)
  values ('00000000-0000-0000-0000-0000000e5004', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000005f01', '00000000-0000-0000-0000-000000005d01',
          'image/jpeg', 1000, repeat('a', 64), 1600, 1200, '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d01/00000000-0000-0000-0000-0000000e5004.jpg')$$,
  '42501', null, 'direkter INSERT → Fehler');
select lives_ok($$select count(public.mangel_foto_anlegen(jsonb_build_object('id', '00000000-0000-0000-0000-0000000e50' || lpad(n::text, 2, '0'), 'mangelId', '00000000-0000-0000-0000-000000005d01',
  'mime', 'image/jpeg', 'groesse', 1000, 'sha256', repeat('a', 64), 'breite', 1600, 'hoehe', 1200))) from generate_series(4, 6) n$$, 'VER Lager legt drei Fotos an');
select throws_ok($$select public.mangel_foto_anlegen(jsonb_build_object('id', '00000000-0000-0000-0000-0000000e5007', 'mangelId', '00000000-0000-0000-0000-000000005d01',
  'mime', 'image/jpeg', 'groesse', 1000, 'sha256', repeat('a', 64), 'breite', 1600, 'hoehe', 1200))$$, '23514', null, 'viertes Foto → Fehler');
select throws_ok($$select public.mangel_foto_anlegen(jsonb_build_object('id', '00000000-0000-0000-0000-0000000e5008', 'mangelId', '00000000-0000-0000-0000-000000005d03',
  'mime', 'image/jpeg', 'groesse', 1000, 'sha256', repeat('a', 64), 'breite', 1600, 'hoehe', 1200))$$, '42501', null, 'behobener Mangel, VER nachreichen → 42501');
select is((select count(*)::int from public.mangel_foto where mangel_id = '00000000-0000-0000-0000-000000005d01'), 3, 'VER Lager liest Lager-Fotos');

set local request.jwt.claims = '{"sub":"34343434-3434-3434-3434-343434343434","role":"authenticated"}';
select is((select count(*)::int from public.mangel_foto), 0, 'VER Produktion: 0 Zeilen');
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select is((select count(*)::int from public.mangel_foto where mangel_id = '00000000-0000-0000-0000-000000005d01'), 3, 'PRF mit Zuweisung liest');
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';
select is((select count(*)::int from public.mangel_foto), 0, 'PRF ohne Zuweisung: 0 Zeilen');

-- Entfernen
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select throws_ok($$select public.mangel_foto_entfernen('00000000-0000-0000-0000-0000000e5004', 'Person erkennbar')$$, '42501', null, 'SIF entfernt → 42501');
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select lives_ok($$select public.mangel_foto_entfernen('00000000-0000-0000-0000-0000000e5004', 'Person erkennbar')$$, 'ADM entfernt');
select throws_ok($$select public.mangel_foto_entfernen('00000000-0000-0000-0000-0000000e5004', 'Person erkennbar')$$, '23514', null, 'zweites Entfernen → Fehler');
select is((select entfernt_grund from public.mangel_foto where id = '00000000-0000-0000-0000-0000000e5004'), 'Person erkennbar', 'Zeile bleibt mit Grund');

-- NFC
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select lives_ok($$select public.nfc_beschrieben_protokollieren('00000000-0000-0000-0000-000000005f01', true)$$, 'VER Lager protokolliert NFC');
select throws_ok($$select public.nfc_beschrieben_protokollieren('00000000-0000-0000-0000-000000005f02', true)$$, '42501', null, 'VER fremder Bereich → 42501');

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select lives_ok($$select public.geraet_ausmustern('00000000-0000-0000-0000-000000005f02', 'Säge wird verschrottet')$$, 'ADM mustert Säge aus');
select throws_ok($$select public.nfc_beschrieben_protokollieren('00000000-0000-0000-0000-000000005f02', true)$$, 'P0001', null, 'ausgemustertes Gerät → Fehler');

-- Unveränderlich, auch für service_role
reset role;
set local role service_role;
select throws_ok($$update public.mangel_foto set sha256 = repeat('b', 64) where id = '00000000-0000-0000-0000-0000000e5005'$$, 'P0001', null, 'UPDATE als service_role → Fehler');
select throws_ok($$delete from public.mangel_foto where id = '00000000-0000-0000-0000-0000000e5005'$$, '42501', null, 'DELETE als service_role → Fehler');
select throws_ok($$update public.mangel_foto set datei_geloescht_am = now() where id = '00000000-0000-0000-0000-0000000e5004'$$, 'P0001', null, 'datei_geloescht_am direkt → Fehler');
select lives_ok($$select public.mangel_foto_datei_geloescht('00000000-0000-0000-0000-0000000e5004')$$, 'service_role markiert gelöschte Datei');
select ok((select datei_geloescht_am is not null from public.mangel_foto where id = '00000000-0000-0000-0000-0000000e5004'), 'Datei als gelöscht markiert');
reset role;
select is((select count(*)::int from public.ereignis where typ = 'mangel_foto_entfernt'), 1, 'Ereignis mangel_foto_entfernt');
select is((select (daten ->> 'schreibgeschuetzt') from public.ereignis where typ = 'nfc_beschrieben'), 'true', 'Ereignis nfc_beschrieben ohne URL/Token');

select * from finish();
rollback;
