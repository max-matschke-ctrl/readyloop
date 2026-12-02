-- Szenario Inkrement 5 (Foto zum Mangel, NFC-Ereignis, BE-65) für tests/migration-inkrement5.test.ts (läuft nach I1–I4e).
-- Jede Zeile: "<Fall> (erw. <Erwartung>): <Ergebnis>". Spiegelt supabase/tests/rls_mangel_foto.test.sql (pgTAP, Gate G-5c).
\set ON_ERROR_STOP 1
reset role;
set request.jwt.claim.sub = '';
\pset tuples_only on
\pset format unaligned

-- Kürzel: Org A a1 (Lager c1, Produktion c2), Org B a2. a1: ADM Katrin 1111, SIF Jens 2222, VER Marco 3333 (Lager),
-- PRF Tobias 4444, PRF Paul 6666, MA Mia c1c1. a2: Admin B 7777. Neu: VER Petra e5e5 (Produktion).
-- Geräte: 5f01 Regalbediengerät (Lager, Prüfart 5f11 Tobias), 5f02 Säge (Produktion), 5f03 Altpresse (Lager, wird ausgemustert).
-- Mängel: 5d01 an 5f01 (Prüfart 5f11), 5d02 an 5f02, 5d03 an 5f01 (wird behoben), 5d06 an 5f03.
insert into auth.users values ('e5e5e5e5-e5e5-e5e5-e5e5-e5e5e5e5e5e5','verp');
insert into mitgliedschaft (id, organisation_id, benutzer_id, anzeigename, rolle) values
 ('00000000-0000-0000-0000-000000000d51','00000000-0000-0000-0000-0000000000a1','e5e5e5e5-e5e5-e5e5-e5e5-e5e5e5e5e5e5','Petra','verantwortlicher');
insert into bereich_verantwortung (organisation_id, mitgliedschaft_id, bereich_id) values
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000d51','00000000-0000-0000-0000-0000000000c2');
insert into geraet (id, organisation_id, bereich_id, bezeichnung, inventarnummer, geraetegruppe, kategorie) values
 ('00000000-0000-0000-0000-000000005f01','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Regalbediengerät','L-801','sonstiges','ortsgebunden'),
 ('00000000-0000-0000-0000-000000005f02','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c2','Säge','P-801','sonstiges','ortsgebunden'),
 ('00000000-0000-0000-0000-000000005f03','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Altpresse','L-802','sonstiges','ortsgebunden');
insert into geraet_pruefart (id, organisation_id, geraet_id, bezeichnung, zugewiesener_pruefer_id) values
 ('00000000-0000-0000-0000-000000005f11','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000005f01','Wiederkehrende Prüfung','44444444-4444-4444-4444-444444444444');
insert into mangel (id, organisation_id, geraet_id, geraet_pruefart_id, beschreibung, schwere, termin, verantwortlich_id, erfasst_von) values
 ('00000000-0000-0000-0000-000000005d01','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000005f01','00000000-0000-0000-0000-000000005f11','Hydraulik undicht','erheblich',current_date + 30,'33333333-3333-3333-3333-333333333333','11111111-1111-1111-1111-111111111111'),
 ('00000000-0000-0000-0000-000000005d02','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000005f02',null,'Schutzhaube gerissen','gefaehrlich',current_date,'e5e5e5e5-e5e5-e5e5-e5e5-e5e5e5e5e5e5','11111111-1111-1111-1111-111111111111'),
 ('00000000-0000-0000-0000-000000005d03','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000005f01',null,'Schild fehlt','gering',current_date + 90,'33333333-3333-3333-3333-333333333333','11111111-1111-1111-1111-111111111111'),
 ('00000000-0000-0000-0000-000000005d06','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000005f03',null,'Öl tritt aus','gering',current_date + 90,'33333333-3333-3333-3333-333333333333','11111111-1111-1111-1111-111111111111');
update mangel set status = 'behoben', behoben_am = current_date, behoben_durch = 'Haustechnik', behebung = 'Schild ersetzt' where id = '00000000-0000-0000-0000-000000005d03';
-- Server legt bereinigte Dateien ab (service_role; hier als Plattform).
insert into storage.objects (bucket_id, name, metadata) values
 ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d01/00000000-0000-0000-0000-0000000e5001.jpg', '{"size": 1000}'), ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d01/00000000-0000-0000-0000-0000000e5002.jpg', '{"size": 1000}'), ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d01/00000000-0000-0000-0000-0000000e5003.jpg', '{"size": 1000}'), ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d01/00000000-0000-0000-0000-0000000e5004.jpg', '{"size": 1000}'), ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d01/00000000-0000-0000-0000-0000000e5005.jpg', '{"size": 1000}'),
 ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f02/00000000-0000-0000-0000-000000005d02/00000000-0000-0000-0000-0000000e5011.jpg', '{"size": 1000}'), ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f02/00000000-0000-0000-0000-000000005d02/00000000-0000-0000-0000-0000000e5012.jpg', '{"size": 1000}'), ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d03/00000000-0000-0000-0000-0000000e5031.jpg', '{"size": 1000}'), ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f03/00000000-0000-0000-0000-000000005d06/00000000-0000-0000-0000-0000000e5061.jpg', '{"size": 1000}'),
 ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d04/00000000-0000-0000-0000-0000000e5041.jpg', '{"size": 1000}'), ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d05/00000000-0000-0000-0000-0000000e5051.jpg', '{"size": 1000}'), ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d01/00000000-0000-0000-0000-0000000e5009.png', '{"size": 1000}');

\echo '== Struktur'
select 'RLS an auf mangel_foto (erw. true): ' || q($$select relrowsecurity from pg_class where oid = 'public.mangel_foto'::regclass$$);
select 'Neue Ereignistypen im Check (erw. true): ' || q($$select pg_get_constraintdef(oid) like '%mangel_foto_hinzugefuegt%' and pg_get_constraintdef(oid) like '%mangel_foto_entfernt%' and pg_get_constraintdef(oid) like '%nfc_beschrieben%' and pg_get_constraintdef(oid) like '%dokument_hochgeladen%' and pg_get_constraintdef(oid) like '%geraet_angelegt%' from pg_constraint where conname = 'ereignis_typ_check'$$);
select 'Nur SELECT-Policy auf mangel_foto (erw. SELECT): ' || q($$select cmd from pg_policies where tablename = 'mangel_foto'$$);
select 'authenticated ohne INSERT/UPDATE/DELETE (erw. false|false|false): ' || has_table_privilege('authenticated', 'public.mangel_foto', 'INSERT')::text || '|' || has_table_privilege('authenticated', 'public.mangel_foto', 'UPDATE')::text || '|' || has_table_privilege('authenticated', 'public.mangel_foto', 'DELETE')::text;
select 'Bucket privat, 4 MB, drei Bildtypen (erw. false|4194304|{image/jpeg,image/png,image/webp}): ' || q($$select public || '|' || file_size_limit || '|' || allowed_mime_types::text from storage.buckets where id = 'mangel_fotos'$$);
select 'Storage-Policies mangel_fotos nur SELECT (erw. SELECT): ' || q($$select cmd from pg_policies where tablename = 'objects' and policyname like 'mangel_fotos%'$$);
select 'RPCs security definer (erw. true|true|true): ' || q($$select string_agg(prosecdef::text, '|' order by proname) from pg_proc where proname in ('mangel_foto_anlegen', 'mangel_foto_entfernen', 'nfc_beschrieben_protokollieren')$$);
select 'anon darf RPCs nicht (erw. false|false|false): ' || has_function_privilege('anon', 'public.mangel_foto_anlegen(jsonb)', 'execute')::text || '|' || has_function_privilege('anon', 'public.mangel_foto_entfernen(uuid, text)', 'execute')::text || '|' || has_function_privilege('anon', 'public.nfc_beschrieben_protokollieren(uuid, boolean)', 'execute')::text;
select 'authenticated darf RPCs (erw. true|true|true): ' || has_function_privilege('authenticated', 'public.mangel_foto_anlegen(jsonb)', 'execute')::text || '|' || has_function_privilege('authenticated', 'public.mangel_foto_entfernen(uuid, text)', 'execute')::text || '|' || has_function_privilege('authenticated', 'public.nfc_beschrieben_protokollieren(uuid, boolean)', 'execute')::text;
select 'Hilfsfunktionen ohne anon (erw. false|false|false): ' || has_function_privilege('anon', 'app.sieht_mangel(uuid)', 'execute')::text || '|' || has_function_privilege('anon', 'app.darf_mangel_foto_anhaengen(uuid)', 'execute')::text || '|' || has_function_privilege('authenticated', 'app.darf_mangel_foto_anhaengen(uuid)', 'execute')::text;
select 'Hilfsfunktionen security definer (erw. true|true): ' || q($$select string_agg(prosecdef::text, '|' order by proname) from pg_proc where proname in ('sieht_mangel', 'darf_mangel_foto_anhaengen')$$);

\echo '== Anlegen (F-94)'
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER INSERT direkt (erw. FEHLER): ' || t($$insert into mangel_foto (id, organisation_id, geraet_id, mangel_id, mime, groesse, sha256, breite, hoehe, pfad) values ('00000000-0000-0000-0000-0000000e5001','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000005f01','00000000-0000-0000-0000-000000005d01','image/jpeg',1000,repeat('a',64),1600,1200,'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d01/00000000-0000-0000-0000-0000000e5001.jpg')$$);
select 'VER Storage-Upload direkt (erw. FEHLER): ' || t($$insert into storage.objects (bucket_id, name) values ('mangel_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d01/00000000-0000-0000-0000-0000000e5008.jpg')$$);
select 'VER RPC ohne abgelegte Datei (erw. 23514): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5008','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'VER RPC mit falscher Größe (erw. 23514): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5001','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',999,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'VER RPC mit GIF (erw. 23514): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5001','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/gif','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'VER RPC Mime passt nicht zur Endung (erw. 23514): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5009','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'VER legt Foto an Lager-Mangel an (erw. OK): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5001','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'Stempel und Pfad (erw. Marco|33333333-3333-3333-3333-333333333333|true|00000000-0000-0000-0000-000000005f01|00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000005f01/00000000-0000-0000-0000-000000005d01/00000000-0000-0000-0000-0000000e5001.jpg): ' || q($$select hochgeladen_von_name || '|' || hochgeladen_von || '|' || (hochgeladen_am is not null) || '|' || geraet_id || '|' || pfad from mangel_foto where id = '00000000-0000-0000-0000-0000000e5001'$$);
select 'Ereignis mangel_foto_hinzugefuegt (erw. 00000000-0000-0000-0000-000000005d01|00000000-0000-0000-0000-0000000e5001|1000|Marco|00000000-0000-0000-0000-000000005f01): ' || q($$select (daten ->> 'mangelId') || '|' || (daten ->> 'fotoId') || '|' || (daten ->> 'groesse') || '|' || akteur_name || '|' || geraet_id from ereignis where typ = 'mangel_foto_hinzugefuegt' and daten ->> 'fotoId' = '00000000-0000-0000-0000-0000000e5001'$$);
select 'VER an Produktions-Mangel (erw. 42501): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5011','mangelId','00000000-0000-0000-0000-000000005d02','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'VER an behobenem Mangel (erw. 42501): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5031','mangelId','00000000-0000-0000-0000-000000005d03','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'Zweites Mal dieselbe ID (erw. 23505): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5001','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
set request.jwt.claim.sub = 'e5e5e5e5-e5e5-e5e5-e5e5-e5e5e5e5e5e5';
select 'VER Produktion an Produktions-Mangel (erw. OK): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5011','mangelId','00000000-0000-0000-0000-000000005d02','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF (sieht, bearbeitet nicht) an Lager-Mangel (erw. 42501): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5002','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF an Lager-Mangel (erw. OK): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5002','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA meldet Mangel (erw. OK 1): ' || t($$insert into mangel (id, organisation_id, geraet_id, beschreibung, schwere, termin, erfasst_von) values ('00000000-0000-0000-0000-000000005d04','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000005f01','Rad blockiert','erheblich',app.heute() + 30,'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1')$$);
select 'MA hängt binnen 15 min Foto an (erw. OK): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5041','mangelId','00000000-0000-0000-0000-000000005d04','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'MA liest keine Foto-Zeilen (erw. 0): ' || q($$select count(*) from mangel_foto$$);
select 'MA liest keine Dateien (erw. 0): ' || q($$select count(*) from storage.objects where bucket_id = 'mangel_fotos'$$);
select 'MA an fremdem Mangel (erw. 42501): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5003','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'MA meldet zweiten Mangel (erw. OK 1): ' || t($$insert into mangel (id, organisation_id, geraet_id, beschreibung, schwere, termin, erfasst_von) values ('00000000-0000-0000-0000-000000005d05','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000005f01','Licht defekt','gering',app.heute() + 90,'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1')$$);
reset role;
set request.jwt.claim.sub = '';
select 'Ereignis mit MA als Akteur (erw. mangel_foto_hinzugefuegt|Mia Muster): ' || q($$select typ || '|' || akteur_name from ereignis where daten ->> 'fotoId' = '00000000-0000-0000-0000-0000000e5041'$$);
set session_replication_role = replica;
update mangel set erfasst_am = now() - interval '16 minutes' where id = '00000000-0000-0000-0000-000000005d05';
set session_replication_role = origin;
set role authenticated;
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA nach 16 min (erw. 42501): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5051','mangelId','00000000-0000-0000-0000-000000005d05','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM drittes Foto (erw. OK): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5003','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'Viertes Foto (erw. 23514): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5004','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
select 'ADM mustert Altpresse aus (erw. OK): ' || c($$select geraet_ausmustern('00000000-0000-0000-0000-000000005f03', 'Altpresse wird verschrottet')$$);
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER reicht am ausgemusterten Gerät nach (erw. OK): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5061','mangelId','00000000-0000-0000-0000-000000005d06','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);

\echo '== Lesen (F-95)'
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER Lager liest Lager-Fotos (erw. 3|3): ' || q($$select (select count(*) from mangel_foto where mangel_id = '00000000-0000-0000-0000-000000005d01') || '|' || (select count(*) from storage.objects where bucket_id = 'mangel_fotos' and name like '%00000000-0000-0000-0000-000000005d01%')$$);
select 'VER Lager liest keine Produktions-Fotos (erw. 0|0): ' || q($$select (select count(*) from mangel_foto where mangel_id = '00000000-0000-0000-0000-000000005d02') || '|' || (select count(*) from storage.objects where bucket_id = 'mangel_fotos' and name like '%00000000-0000-0000-0000-000000005d02%')$$);
set request.jwt.claim.sub = 'e5e5e5e5-e5e5-e5e5-e5e5-e5e5e5e5e5e5';
select 'VER Produktion liest keine Lager-Fotos (erw. 0|0): ' || q($$select (select count(*) from mangel_foto where mangel_id = '00000000-0000-0000-0000-000000005d01') || '|' || (select count(*) from storage.objects where bucket_id = 'mangel_fotos' and name like '%00000000-0000-0000-0000-000000005d01%')$$);
select 'VER Produktion liest Produktions-Foto (erw. 1): ' || q($$select count(*) from mangel_foto where mangel_id = '00000000-0000-0000-0000-000000005d02'$$);
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF mit zugewiesener Prüfart liest (erw. 3|3): ' || q($$select (select count(*) from mangel_foto where mangel_id = '00000000-0000-0000-0000-000000005d01') || '|' || (select count(*) from storage.objects where bucket_id = 'mangel_fotos' and name like '%00000000-0000-0000-0000-000000005d01%')$$);
select 'PRF sieht Fotos am Mangel ohne Prüfart nicht (erw. 0): ' || q($$select count(*) from mangel_foto where mangel_id = '00000000-0000-0000-0000-000000005d04'$$);
set request.jwt.claim.sub = '66666666-6666-6666-6666-666666666666';
select 'PRF ohne Zuweisung liest nichts (erw. 0|0): ' || q($$select (select count(*) from mangel_foto) || '|' || (select count(*) from storage.objects where bucket_id = 'mangel_fotos')$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF liest alle (erw. 6): ' || q($$select count(*) from mangel_foto$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'Admin Org B liest nichts (erw. 0|0): ' || q($$select (select count(*) from mangel_foto) || '|' || (select count(*) from storage.objects where bucket_id = 'mangel_fotos')$$);
reset role;
set request.jwt.claim.sub = '';
set role anon;
select 'anon liest nichts (erw. FEHLER): ' || t($$select * from mangel_foto$$);
reset role;

\echo '== Entfernen (F-95, Q-114)'
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF entfernt (erw. 42501): ' || c($$select mangel_foto_entfernen('00000000-0000-0000-0000-0000000e5001', 'Person erkennbar im Bild')$$);
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER entfernt (erw. 42501): ' || c($$select mangel_foto_entfernen('00000000-0000-0000-0000-0000000e5001', 'Person erkennbar im Bild')$$);
select 'VER UPDATE direkt (erw. FEHLER): ' || t($$update mangel_foto set entfernt_am = now(), entfernt_grund = 'Person erkennbar im Bild', entfernt_von_name = 'x' where id = '00000000-0000-0000-0000-0000000e5001'$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'Admin Org B entfernt (erw. 42501): ' || c($$select mangel_foto_entfernen('00000000-0000-0000-0000-0000000e5001', 'Person erkennbar im Bild')$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM Grund zu kurz (erw. 23514): ' || c($$select mangel_foto_entfernen('00000000-0000-0000-0000-0000000e5001', 'Person')$$);
select 'ADM entfernt (erw. OK): ' || c($$select mangel_foto_entfernen('00000000-0000-0000-0000-0000000e5001', 'Person erkennbar')$$);
select 'Zeile bleibt mit Stempel (erw. Katrin|Person erkennbar|true|11111111-1111-1111-1111-111111111111): ' || q($$select entfernt_von_name || '|' || entfernt_grund || '|' || (entfernt_am is not null) || '|' || entfernt_von from mangel_foto where id = '00000000-0000-0000-0000-0000000e5001'$$);
select 'Ereignis mangel_foto_entfernt (erw. 00000000-0000-0000-0000-000000005d01|00000000-0000-0000-0000-0000000e5001|Person erkennbar|Katrin): ' || q($$select (daten ->> 'mangelId') || '|' || (daten ->> 'fotoId') || '|' || (daten ->> 'grund') || '|' || akteur_name from ereignis where typ = 'mangel_foto_entfernt'$$);
select 'Datei noch nicht als gelöscht markiert (erw. true): ' || q($$select datei_geloescht_am is null from mangel_foto where id = '00000000-0000-0000-0000-0000000e5001'$$);
select 'ADM markiert Datei selbst (erw. 42501): ' || c($$select mangel_foto_datei_geloescht('00000000-0000-0000-0000-0000000e5001')$$);
select 'Zweites Entfernen (erw. 23514): ' || c($$select mangel_foto_entfernen('00000000-0000-0000-0000-0000000e5001', 'Person erkennbar')$$);
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER: Zeile sichtbar, Datei nicht mehr (erw. 3|2): ' || q($$select (select count(*) from mangel_foto where mangel_id = '00000000-0000-0000-0000-000000005d01') || '|' || (select count(*) from storage.objects where bucket_id = 'mangel_fotos' and name like '%00000000-0000-0000-0000-000000005d01%')$$);
select 'Nach Entfernen wieder Platz für ein Foto (erw. OK): ' || c($$select mangel_foto_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000e5004','mangelId','00000000-0000-0000-0000-000000005d01','mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200))$$);
reset role;
set role service_role;
select 'Service ändert (erw. P0001): ' || c($$update mangel_foto set sha256 = repeat('b',64) where id = '00000000-0000-0000-0000-0000000e5002'$$);
select 'Service entfernt ohne RPC (erw. P0001): ' || c($$update mangel_foto set entfernt_am = now(), entfernt_grund = 'Person erkennbar im Bild', entfernt_von_name = 'x' where id = '00000000-0000-0000-0000-0000000e5002'$$);
select 'Service markiert Datei bei nicht entferntem Foto (erw. 23514): ' || c($$select mangel_foto_datei_geloescht('00000000-0000-0000-0000-0000000e5002')$$);
select 'Service setzt datei_geloescht_am direkt (erw. P0001): ' || c($$update mangel_foto set datei_geloescht_am = now() where id = '00000000-0000-0000-0000-0000000e5001'$$);
select 'Service markiert Datei gelöscht (erw. OK): ' || c($$select mangel_foto_datei_geloescht('00000000-0000-0000-0000-0000000e5001')$$);
select 'Markierung gesetzt, Entfernen-Stempel unverändert (erw. true|Katrin|Person erkennbar): ' || q($$select (datei_geloescht_am is not null) || '|' || entfernt_von_name || '|' || entfernt_grund from mangel_foto where id = '00000000-0000-0000-0000-0000000e5001'$$);
select 'Markieren erneut, ohne Änderung (erw. OK): ' || c($$select mangel_foto_datei_geloescht('00000000-0000-0000-0000-0000000e5001')$$);
select 'Service ändert entferntes Foto (erw. P0001): ' || c($$update mangel_foto set entfernt_grund = 'Anderer Grund für das Entfernen' where id = '00000000-0000-0000-0000-0000000e5001'$$);
select 'Service löscht (erw. 42501): ' || c($$delete from mangel_foto where id = '00000000-0000-0000-0000-0000000e5002'$$);
reset role;
select 'Plattform ändert (erw. P0001): ' || c($$update mangel_foto set breite = 100 where id = '00000000-0000-0000-0000-0000000e5002'$$);
select 'Plattform setzt datei_geloescht_am zurück (erw. P0001): ' || c($$update mangel_foto set datei_geloescht_am = null where id = '00000000-0000-0000-0000-0000000e5001'$$);
select 'anon|authenticated|service_role dürfen mangel_foto_datei_geloescht (erw. false|false|true): ' || has_function_privilege('anon', 'public.mangel_foto_datei_geloescht(uuid)', 'execute')::text || '|' || has_function_privilege('authenticated', 'public.mangel_foto_datei_geloescht(uuid)', 'execute')::text || '|' || has_function_privilege('service_role', 'public.mangel_foto_datei_geloescht(uuid)', 'execute')::text;
select 'Plattform löscht (erw. 42501): ' || c($$delete from mangel_foto where id = '00000000-0000-0000-0000-0000000e5002'$$);
select 'Anzahl Ereignisse hinzugefügt|entfernt (erw. 7|1): ' || q($$select (select count(*) from ereignis where typ = 'mangel_foto_hinzugefuegt') || '|' || (select count(*) from ereignis where typ = 'mangel_foto_entfernt')$$);

\echo '== NFC (F-88, F-96)'
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER Lager protokolliert (erw. OK): ' || c($$select nfc_beschrieben_protokollieren('00000000-0000-0000-0000-000000005f01', true)$$);
select 'Ereignis ohne URL/Token (erw. true|schreibgeschuetzt|Marco): ' || q($$select (daten ->> 'schreibgeschuetzt') || '|' || (select string_agg(k, ',') from jsonb_object_keys(daten) k) || '|' || akteur_name from ereignis where typ = 'nfc_beschrieben' and geraet_id = '00000000-0000-0000-0000-000000005f01'$$);
select 'VER fremder Bereich (erw. 42501): ' || c($$select nfc_beschrieben_protokollieren('00000000-0000-0000-0000-000000005f02', false)$$);
select 'VER ausgemustertes Gerät (erw. P0001): ' || c($$select nfc_beschrieben_protokollieren('00000000-0000-0000-0000-000000005f03', true)$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF (erw. 42501): ' || c($$select nfc_beschrieben_protokollieren('00000000-0000-0000-0000-000000005f01', true)$$);
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA (erw. 42501): ' || c($$select nfc_beschrieben_protokollieren('00000000-0000-0000-0000-000000005f01', true)$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM Produktion ohne Schreibschutz (erw. OK): ' || c($$select nfc_beschrieben_protokollieren('00000000-0000-0000-0000-000000005f02', false)$$);
select 'ADM ausgemustert (erw. P0001): ' || c($$select nfc_beschrieben_protokollieren('00000000-0000-0000-0000-000000005f03', true)$$);
reset role;
select 'Anzahl Ereignisse nfc_beschrieben (erw. 2): ' || q($$select count(*) from ereignis where typ = 'nfc_beschrieben'$$);
