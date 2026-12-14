-- Szenario Geräte-Vorschlag für tests/migration-geraet-vorschlag.test.ts (läuft nach den Basisszenarien I1–I4b).
-- Jede Zeile: "<Fall> (erw. <Erwartung>): <Ergebnis>".
\set ON_ERROR_STOP 1
reset role;
set request.jwt.claim.sub = '';
\pset tuples_only on
\pset format unaligned

-- Kürzel: Org A a1 (Lager c1, Produktion c2), Org B a2 (Werkstatt c3). a1: ADM Katrin 1111, SIF Jens 2222, VER Marco 3333 (Lager),
-- PRF Tobias 4444, MA Mia c1c1, MA Ole c2c2. a2: Admin B 7777. Neu: VER Petra e6e6 (Produktion).
-- Vorschläge: 0001 Mia (Lager, mit Foto), 0002 Ole (Produktion), 0003 Katrin (Lager).
insert into auth.users values ('e6e6e6e6-e6e6-e6e6-e6e6-e6e6e6e6e6e6','verp');
insert into mitgliedschaft (id, organisation_id, benutzer_id, anzeigename, rolle) values
 ('00000000-0000-0000-0000-000000000d61','00000000-0000-0000-0000-0000000000a1','e6e6e6e6-e6e6-e6e6-e6e6-e6e6e6e6e6e6','Petra','verantwortlicher');
insert into bereich_verantwortung (organisation_id, mitgliedschaft_id, bereich_id) values
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000d61','00000000-0000-0000-0000-0000000000c2');
insert into storage.objects (bucket_id, name, metadata) values
 ('geraet_vorschlag_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-0000000f6001.jpg', '{"size": 1000}');

\echo '== Struktur'
select 'RLS an auf geraet_vorschlag (erw. true): ' || q($$select relrowsecurity from pg_class where oid = 'public.geraet_vorschlag'::regclass$$);
select 'Nur SELECT-Policy (erw. SELECT): ' || q($$select cmd from pg_policies where tablename = 'geraet_vorschlag'$$);
select 'authenticated ohne INSERT/UPDATE/DELETE (erw. false|false|false): ' || has_table_privilege('authenticated', 'public.geraet_vorschlag', 'INSERT')::text || '|' || has_table_privilege('authenticated', 'public.geraet_vorschlag', 'UPDATE')::text || '|' || has_table_privilege('authenticated', 'public.geraet_vorschlag', 'DELETE')::text;
select 'anon ohne SELECT (erw. false): ' || has_table_privilege('anon', 'public.geraet_vorschlag', 'SELECT')::text;
select 'Bucket privat, 4 MB (erw. false|4194304): ' || q($$select public || '|' || file_size_limit from storage.buckets where id = 'geraet_vorschlag_fotos'$$);
select 'Storage-Policy nur SELECT (erw. SELECT): ' || q($$select cmd from pg_policies where tablename = 'objects' and policyname like 'geraet_vorschlag_fotos%'$$);
select 'anon darf RPCs nicht (erw. false|false|false): ' || has_function_privilege('anon', 'public.geraet_vorschlag_anlegen(jsonb)', 'execute')::text || '|' || has_function_privilege('anon', 'public.geraet_vorschlag_annehmen(uuid, jsonb, jsonb)', 'execute')::text || '|' || has_function_privilege('anon', 'public.geraet_vorschlag_ablehnen(uuid, text)', 'execute')::text;
select 'authenticated darf RPCs (erw. true|true|true): ' || has_function_privilege('authenticated', 'public.geraet_vorschlag_anlegen(jsonb)', 'execute')::text || '|' || has_function_privilege('authenticated', 'public.geraet_vorschlag_annehmen(uuid, jsonb, jsonb)', 'execute')::text || '|' || has_function_privilege('authenticated', 'public.geraet_vorschlag_ablehnen(uuid, text)', 'execute')::text;
select 'Alte RPC geraet_vorschlag_entscheiden gibt es nicht (erw. 0): ' || q($$select count(*) from pg_proc where proname = 'geraet_vorschlag_entscheiden'$$);

\echo '== Anlegen'
set role authenticated;
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA INSERT direkt (erw. FEHLER): ' || t($$insert into geraet_vorschlag (id, organisation_id, bereich_id, bezeichnung, vorgeschlagen_von, vorgeschlagen_von_name) values ('00000000-0000-0000-0000-0000000f6009','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Direkt','c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1','Mia')$$);
select 'MA direkt Gerät anlegen (erw. FEHLER): ' || t($$insert into geraet (organisation_id, bereich_id, bezeichnung, geraetegruppe, kategorie) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Direkt','sonstiges','wechselnd')$$);
select 'MA Storage-Upload direkt (erw. FEHLER): ' || t($$insert into storage.objects (bucket_id, name) values ('geraet_vorschlag_fotos', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-0000000f6009.jpg')$$);
select 'MA RPC mit Foto ohne Datei (erw. 23514): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6008','bereichId','00000000-0000-0000-0000-0000000000c1','bezeichnung','Mit Foto','foto',jsonb_build_object('mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200)))$$);
select 'MA RPC Foto mit falscher Größe (erw. 23514): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6001','bereichId','00000000-0000-0000-0000-0000000000c1','bezeichnung','Mit Foto','foto',jsonb_build_object('mime','image/jpeg','groesse',999,'sha256',repeat('a',64),'breite',1600,'hoehe',1200)))$$);
select 'MA RPC Bereich fremder Organisation (erw. 42501): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6007','bereichId','00000000-0000-0000-0000-0000000000c3','bezeichnung','Fremd'))$$);
select 'MA RPC Bezeichnung zu kurz (erw. 23514): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6006','bereichId','00000000-0000-0000-0000-0000000000c1','bezeichnung','x'))$$);
select 'MA RPC mit Foto (erw. OK): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6001','bereichId','00000000-0000-0000-0000-0000000000c1','bezeichnung','Akkuschrauber','hersteller','Bosch','typ','','foto',jsonb_build_object('mime','image/jpeg','groesse',1000,'sha256',repeat('a',64),'breite',1600,'hoehe',1200)))$$);
select 'Stempel, Status, leere Felder null (erw. Mia Muster|c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1|offen|true|Bosch|true|00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-0000000f6001.jpg): ' || q($$select vorgeschlagen_von_name || '|' || vorgeschlagen_von || '|' || status || '|' || (vorgeschlagen_am is not null) || '|' || hersteller || '|' || (typ is null) || '|' || foto_pfad from geraet_vorschlag where id = '00000000-0000-0000-0000-0000000f6001'$$);
select 'Dieselbe ID nochmal (erw. 23505): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6001','bereichId','00000000-0000-0000-0000-0000000000c1','bezeichnung','Doppelt'))$$);
set request.jwt.claim.sub = 'c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2';
select 'MA Ole RPC Produktion (erw. OK): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6002','bereichId','00000000-0000-0000-0000-0000000000c2','bezeichnung','Bohrmaschine'))$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM RPC Lager (erw. OK): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6003','bereichId','00000000-0000-0000-0000-0000000000c1','bezeichnung','Leiter'))$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF RPC (erw. 42501): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6004','bereichId','00000000-0000-0000-0000-0000000000c1','bezeichnung','Sifa Gerät'))$$);
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF RPC (erw. 42501): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6004','bereichId','00000000-0000-0000-0000-0000000000c1','bezeichnung','Prüfer Gerät'))$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'Admin B RPC in Bereich von Org A (erw. 42501): ' || c($$select geraet_vorschlag_anlegen(jsonb_build_object('id','00000000-0000-0000-0000-0000000f6004','bereichId','00000000-0000-0000-0000-0000000000c1','bezeichnung','Fremd'))$$);

\echo '== Sehen'
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA Mia sieht nur eigenen (erw. 00000000-0000-0000-0000-0000000f6001): ' || q($$select id from geraet_vorschlag$$);
select 'MA Mia sieht eigenes Foto im Storage (erw. 1): ' || q($$select count(*) from storage.objects where bucket_id = 'geraet_vorschlag_fotos'$$);
set request.jwt.claim.sub = 'c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2';
select 'MA Ole sieht nur eigenen (erw. 00000000-0000-0000-0000-0000000f6002): ' || q($$select id from geraet_vorschlag$$);
select 'MA Ole sieht fremdes Foto nicht (erw. 0): ' || q($$select count(*) from storage.objects where bucket_id = 'geraet_vorschlag_fotos'$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM sieht alle (erw. 00000000-0000-0000-0000-0000000f6001,00000000-0000-0000-0000-0000000f6002,00000000-0000-0000-0000-0000000f6003): ' || q($$select id from geraet_vorschlag$$);
select 'ADM sieht das Foto (erw. 1): ' || q($$select count(*) from storage.objects where bucket_id = 'geraet_vorschlag_fotos'$$);
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER Marco (Lager) sieht Lager (erw. 00000000-0000-0000-0000-0000000f6001,00000000-0000-0000-0000-0000000f6003): ' || q($$select id from geraet_vorschlag$$);
select 'VER Marco sieht das Foto (erw. 1): ' || q($$select count(*) from storage.objects where bucket_id = 'geraet_vorschlag_fotos'$$);
set request.jwt.claim.sub = 'e6e6e6e6-e6e6-e6e6-e6e6-e6e6e6e6e6e6';
select 'VER Petra (Produktion) sieht Produktion (erw. 00000000-0000-0000-0000-0000000f6002): ' || q($$select id from geraet_vorschlag$$);
select 'VER Petra sieht Lager-Foto nicht (erw. 0): ' || q($$select count(*) from storage.objects where bucket_id = 'geraet_vorschlag_fotos'$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF sieht nichts (erw. -): ' || q($$select id from geraet_vorschlag$$);
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF sieht nichts (erw. -): ' || q($$select id from geraet_vorschlag$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'Admin B (andere Organisation) sieht nichts (erw. -): ' || q($$select id from geraet_vorschlag$$);
select 'Admin B sieht kein Foto (erw. 0): ' || q($$select count(*) from storage.objects where bucket_id = 'geraet_vorschlag_fotos'$$);
set request.jwt.claim.sub = '';
select 'Ohne Anmeldung nichts (erw. -): ' || q($$select id from geraet_vorschlag$$);

\echo '== Entscheiden'
reset role;
insert into geraet (id, organisation_id, bereich_id, bezeichnung, geraetegruppe, kategorie) values
 ('00000000-0000-0000-0000-000000006f02','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Zweites','sonstiges','wechselnd'),
 ('00000000-0000-0000-0000-000000006f03','00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000c3','Fremdes','sonstiges','wechselnd');
set role authenticated;
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA nimmt eigenen Vorschlag an (erw. 42501): ' || c($$select geraet_vorschlag_annehmen('00000000-0000-0000-0000-0000000f6001',jsonb_build_object('id','00000000-0000-0000-0000-000000006f09','bereich_id','00000000-0000-0000-0000-0000000000c1','bezeichnung','Akkuschrauber','geraetegruppe','sonstiges','kategorie','wechselnd'),jsonb_build_array(jsonb_build_object('bezeichnung','Sichtprüfung')))$$);
select 'MA lehnt eigenen Vorschlag ab (erw. 42501): ' || c($$select geraet_vorschlag_ablehnen('00000000-0000-0000-0000-0000000f6001','nein')$$);
select 'MA UPDATE direkt (erw. FEHLER): ' || t($$update geraet_vorschlag set status = 'angenommen' where id = '00000000-0000-0000-0000-0000000f6001'$$);
select 'MA DELETE direkt (erw. FEHLER): ' || t($$delete from geraet_vorschlag where id = '00000000-0000-0000-0000-0000000f6001'$$);
set request.jwt.claim.sub = 'e6e6e6e6-e6e6-e6e6-e6e6-e6e6e6e6e6e6';
select 'VER Petra nimmt Lager-Vorschlag an (erw. 42501): ' || c($$select geraet_vorschlag_annehmen('00000000-0000-0000-0000-0000000f6001',jsonb_build_object('id','00000000-0000-0000-0000-000000006f09','bereich_id','00000000-0000-0000-0000-0000000000c2','bezeichnung','Akkuschrauber','geraetegruppe','sonstiges','kategorie','wechselnd'),jsonb_build_array(jsonb_build_object('bezeichnung','Sichtprüfung')))$$);
select 'VER Petra lehnt Lager-Vorschlag ab (erw. 42501): ' || c($$select geraet_vorschlag_ablehnen('00000000-0000-0000-0000-0000000f6001','nein')$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF lehnt ab (erw. 42501): ' || c($$select geraet_vorschlag_ablehnen('00000000-0000-0000-0000-0000000f6001','nein')$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'Admin B lehnt Org-A-Vorschlag ab (erw. 42501): ' || c($$select geraet_vorschlag_ablehnen('00000000-0000-0000-0000-0000000f6001','nein')$$);
select 'Admin B nimmt Org-A-Vorschlag an (erw. 42501): ' || c($$select geraet_vorschlag_annehmen('00000000-0000-0000-0000-0000000f6001',jsonb_build_object('id','00000000-0000-0000-0000-000000006f09','bereich_id','00000000-0000-0000-0000-0000000000c3','bezeichnung','Akkuschrauber','geraetegruppe','sonstiges','kategorie','wechselnd'),jsonb_build_array(jsonb_build_object('bezeichnung','Sichtprüfung')))$$);
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER Marco: Geräteangaben kein Objekt (erw. 23514): ' || c($$select geraet_vorschlag_annehmen('00000000-0000-0000-0000-0000000f6001','[]'::jsonb,jsonb_build_array(jsonb_build_object('bezeichnung','Sichtprüfung')))$$);
select 'VER Marco: ohne Prüfart (erw. 23514): ' || c($$select geraet_vorschlag_annehmen('00000000-0000-0000-0000-0000000f6001',jsonb_build_object('id','00000000-0000-0000-0000-000000006f09','bereich_id','00000000-0000-0000-0000-0000000000c1','bezeichnung','Akkuschrauber','geraetegruppe','sonstiges','kategorie','wechselnd'),'[]'::jsonb)$$);
select 'VER Marco: Zielbereich Produktion ohne Verantwortung (erw. 42501): ' || c($$select geraet_vorschlag_annehmen('00000000-0000-0000-0000-0000000f6001',jsonb_build_object('id','00000000-0000-0000-0000-000000006f09','bereich_id','00000000-0000-0000-0000-0000000000c2','bezeichnung','Akkuschrauber','geraetegruppe','sonstiges','kategorie','wechselnd'),jsonb_build_array(jsonb_build_object('bezeichnung','Sichtprüfung')))$$);
select 'VER Marco: Prüfart mit Herkunft nachweis (erw. 42501): ' || c($$select geraet_vorschlag_annehmen('00000000-0000-0000-0000-0000000f6001',jsonb_build_object('id','00000000-0000-0000-0000-000000006f09','bereich_id','00000000-0000-0000-0000-0000000000c1','bezeichnung','Akkuschrauber','geraetegruppe','sonstiges','kategorie','wechselnd'),jsonb_build_array(jsonb_build_object('bezeichnung','X','letzte_pruefung','2026-01-01','letzte_pruefung_herkunft','nachweis')))$$);
select 'Nach Fehlversuchen kein Gerät, Vorschlag offen (erw. 0|offen): ' || q($$select (select count(*) from geraet where id = '00000000-0000-0000-0000-000000006f09') || '|' || (select status from geraet_vorschlag where id = '00000000-0000-0000-0000-0000000f6001')$$);
select 'Hilfsfunktion: bestehendes Gerät verknüpfen (erw. 23503): ' || c($$select app.geraet_vorschlag_annahme_setzen('00000000-0000-0000-0000-0000000f6001','00000000-0000-0000-0000-000000006f02')$$);
select 'Hilfsfunktion: Gerät fremder Organisation (erw. 23503): ' || c($$select app.geraet_vorschlag_annahme_setzen('00000000-0000-0000-0000-0000000f6001','00000000-0000-0000-0000-000000006f03')$$);
select 'VER Marco nimmt an, fremde organisation_id wird überschrieben (erw. OK): ' || c($$select geraet_vorschlag_annehmen('00000000-0000-0000-0000-0000000f6001',jsonb_build_object('id','00000000-0000-0000-0000-000000006f01','bereich_id','00000000-0000-0000-0000-0000000000c1','bezeichnung','Akkuschrauber','geraetegruppe','sonstiges','kategorie','wechselnd','organisation_id','00000000-0000-0000-0000-0000000000a2'),jsonb_build_array(jsonb_build_object('bezeichnung','Sichtprüfung')))$$);
select 'Entscheidung gestempelt (erw. angenommen|00000000-0000-0000-0000-000000006f01|Marco|33333333-3333-3333-3333-333333333333|true|true): ' || q($$select status || '|' || geraet_id || '|' || entschieden_von_name || '|' || entschieden_von || '|' || (entschieden_am is not null) || '|' || (ablehn_grund is null) from geraet_vorschlag where id = '00000000-0000-0000-0000-0000000f6001'$$);
select 'Gerät in Org A/Lager, Prüfart ohne Frist, Ereignis geraet_angelegt (erw. 00000000-0000-0000-0000-0000000000a1|00000000-0000-0000-0000-0000000000c1|1|1): ' || q($$select g.organisation_id || '|' || g.bereich_id || '|' || (select count(*) from geraet_pruefart p where p.geraet_id = g.id and p.frist_monate is null and p.frist_stufe is null) || '|' || (select count(*) from ereignis e where e.geraet_id = g.id and e.typ = 'geraet_angelegt') from geraet g where g.id = '00000000-0000-0000-0000-000000006f01'$$);
select 'Zweites Annehmen (erw. 23514): ' || c($$select geraet_vorschlag_annehmen('00000000-0000-0000-0000-0000000f6001',jsonb_build_object('id','00000000-0000-0000-0000-000000006f05','bereich_id','00000000-0000-0000-0000-0000000000c1','bezeichnung','Akkuschrauber','geraetegruppe','sonstiges','kategorie','wechselnd'),jsonb_build_array(jsonb_build_object('bezeichnung','Sichtprüfung')))$$);
select 'Zweites Annehmen legt kein Gerät an (erw. 0): ' || q($$select count(*) from geraet where id = '00000000-0000-0000-0000-000000006f05'$$);
select 'Ablehnen nach Annahme (erw. 23514): ' || c($$select geraet_vorschlag_ablehnen('00000000-0000-0000-0000-0000000f6001','nein')$$);
select 'VER Marco: Grund über 500 Zeichen (erw. 23514): ' || c($$select geraet_vorschlag_ablehnen('00000000-0000-0000-0000-0000000f6003',repeat('x',501))$$);
select 'VER Marco lehnt ab mit Grund (erw. OK): ' || c($$select geraet_vorschlag_ablehnen('00000000-0000-0000-0000-0000000f6003','  Doppelt erfasst ')$$);
select 'Ablehnung gespeichert (erw. abgelehnt|Doppelt erfasst|true|Marco): ' || q($$select status || '|' || ablehn_grund || '|' || (geraet_id is null) || '|' || entschieden_von_name from geraet_vorschlag where id = '00000000-0000-0000-0000-0000000f6003'$$);
select 'Annehmen nach Ablehnung (erw. 23514): ' || c($$select geraet_vorschlag_annehmen('00000000-0000-0000-0000-0000000f6003',jsonb_build_object('id','00000000-0000-0000-0000-000000006f06','bereich_id','00000000-0000-0000-0000-0000000000c1','bezeichnung','Akkuschrauber','geraetegruppe','sonstiges','kategorie','wechselnd'),jsonb_build_array(jsonb_build_object('bezeichnung','Sichtprüfung')))$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM lehnt ohne Grund ab (erw. OK): ' || c($$select geraet_vorschlag_ablehnen('00000000-0000-0000-0000-0000000f6002','  ')$$);
select 'Grund leer = null (erw. true|Katrin): ' || q($$select (ablehn_grund is null) || '|' || entschieden_von_name from geraet_vorschlag where id = '00000000-0000-0000-0000-0000000f6002'$$);

\echo '== Unveränderlich'
reset role;
set request.jwt.claim.sub = '';
select 'service_role-artiges UPDATE ohne RPC-Kontext (erw. FEHLER): ' || t($$update geraet_vorschlag set bezeichnung = 'Manipuliert' where id = '00000000-0000-0000-0000-0000000f6001'$$);
select 'Entscheidung zurücknehmen (erw. FEHLER): ' || t($$update geraet_vorschlag set status = 'offen' where id = '00000000-0000-0000-0000-0000000f6001'$$);
select 'DELETE (erw. FEHLER): ' || t($$delete from geraet_vorschlag where id = '00000000-0000-0000-0000-0000000f6001'$$);
select 'Foto-Pfad mit falscher Endung (erw. FEHLER): ' || t($$insert into geraet_vorschlag (id, organisation_id, bereich_id, bezeichnung, foto_mime, foto_groesse, foto_sha256, foto_breite, foto_hoehe, foto_pfad, vorgeschlagen_von, vorgeschlagen_von_name) values ('00000000-0000-0000-0000-0000000f6010','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Pfad','image/jpeg',10,repeat('a',64),100,100,'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-0000000f6010.png','c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1','Mia')$$);
select 'Bereich aus anderer Organisation (erw. FEHLER): ' || t($$insert into geraet_vorschlag (id, organisation_id, bereich_id, bezeichnung, vorgeschlagen_von, vorgeschlagen_von_name) values ('00000000-0000-0000-0000-0000000f6011','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c3','Mandant','c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1','Mia')$$);
select 'Direkt eingefügt mit status angenommen (erw. OK 1): ' || t($$insert into geraet_vorschlag (id, organisation_id, bereich_id, bezeichnung, vorgeschlagen_von, vorgeschlagen_von_name, status, geraet_id) values ('00000000-0000-0000-0000-0000000f6012','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Trigger','c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1','Mia','angenommen','00000000-0000-0000-0000-000000006f02')$$);
select 'Trigger erzwingt offen und kein Gerät (erw. offen|true): ' || q($$select status || '|' || (geraet_id is null) from geraet_vorschlag where id = '00000000-0000-0000-0000-0000000f6012'$$);
