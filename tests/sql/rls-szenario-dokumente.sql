-- Szenario Inkrement I4e (Betriebsanleitung, BE-58) für tests/migration-dokumente.test.ts (läuft nach I1–I4e).
-- Jede Zeile: "<Fall> (erw. <Erwartung>): <Ergebnis>". Spiegelt supabase/tests/rls_dokumente.test.sql (pgTAP, Gate G-5b).
\set ON_ERROR_STOP 1
reset role;
set request.jwt.claim.sub = '';
\pset tuples_only on
\pset format unaligned

-- Kürzel: Org A a1 (Lager c1, Produktion c2), Org B a2. a1: ADM Katrin 1111, SIF Jens 2222, VER Marco 3333 (Lager),
-- PRF Tobias 4444, MA Mia c1c1. a2: Admin B 7777.
-- Neu: 4f01 Hebebühne (Lager, Prüfart 4f11 Tobias zugewiesen), 4f02 Presse (Produktion), 4f03 Regal (Lager, ohne Zuweisung),
-- 4f04 Altgerät (Lager, wird ausgemustert).
insert into geraet (id, organisation_id, bereich_id, bezeichnung, inventarnummer, geraetegruppe, kategorie) values
 ('00000000-0000-0000-0000-000000004f01','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Hebebühne','L-701','sonstiges','ortsgebunden'),
 ('00000000-0000-0000-0000-000000004f02','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c2','Presse','P-701','sonstiges','ortsgebunden'),
 ('00000000-0000-0000-0000-000000004f03','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Regal','L-702','regal','ortsgebunden'),
 ('00000000-0000-0000-0000-000000004f04','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Altgerät','L-703','sonstiges','ortsgebunden');
insert into geraet_pruefart (id, organisation_id, geraet_id, bezeichnung, zugewiesener_pruefer_id) values
 ('00000000-0000-0000-0000-000000004f11','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f01','Wiederkehrende Prüfung','44444444-4444-4444-4444-444444444444');

\echo '== Struktur'
select 'RLS an auf geraet_dokument (erw. true): ' || q($$select relrowsecurity from pg_class where oid = 'public.geraet_dokument'::regclass$$);
select 'Keine UPDATE-/DELETE-Policy (erw. 0): ' || q($$select count(*) from pg_policies where tablename = 'geraet_dokument' and cmd in ('UPDATE','DELETE','ALL')$$);
select 'Bucket privat, 10 MB, nur PDF (erw. false|10485760|{application/pdf}): ' || q($$select public || '|' || file_size_limit || '|' || allowed_mime_types::text from storage.buckets where id = 'dokumente'$$);
select 'Keine UPDATE-/DELETE-Policy im Storage (erw. 0): ' || q($$select count(*) from pg_policies where tablename = 'objects' and policyname like 'dokumente%' and cmd in ('UPDATE','DELETE','ALL')$$);

\echo '== Hochladen (F-84)'
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER Storage-Upload Lager (erw. OK 1): ' || t($$insert into storage.objects (bucket_id, name) values ('dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/00000000-0000-0000-0000-00000000df01.pdf')$$);
select 'VER Storage-Upload Produktion (erw. FEHLER): ' || t($$insert into storage.objects (bucket_id, name) values ('dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f02/00000000-0000-0000-0000-00000000df02.pdf')$$);
select 'VER Storage-Upload beliebiger Name (erw. FEHLER): ' || t($$insert into storage.objects (bucket_id, name) values ('dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/boese.exe')$$);
select 'VER lädt für Lager hoch (erw. OK 1): ' || t($$insert into geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) values ('00000000-0000-0000-0000-00000000df01','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f01','Betriebsanleitung Hebebühne','anleitung.pdf',2097152,repeat('a',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/00000000-0000-0000-0000-00000000df01.pdf','33333333-3333-3333-3333-333333333333')$$);
select 'Stempel und Art (erw. Marco|betriebsanleitung|true): ' || q($$select hochgeladen_von_name || '|' || art || '|' || (hochgeladen_am is not null) from geraet_dokument where id = '00000000-0000-0000-0000-00000000df01'$$);
select 'Ereignis dokument_hochgeladen (erw. 00000000-0000-0000-0000-00000000df01|betriebsanleitung|Betriebsanleitung Hebebühne|anleitung.pdf|Marco): ' || q($$select (daten ->> 'dokumentId') || '|' || (daten ->> 'art') || '|' || (daten ->> 'titel') || '|' || (daten ->> 'dateiname') || '|' || akteur_name from ereignis where typ = 'dokument_hochgeladen' and geraet_id = '00000000-0000-0000-0000-000000004f01'$$);
select 'VER für Produktion (erw. FEHLER): ' || t($$insert into geraet_dokument (organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) select '00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f02','Anleitung Presse','presse.pdf',100,repeat('a',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f02/' || gen_random_uuid() || '.pdf','33333333-3333-3333-3333-333333333333'$$);
select 'VER mit fremdem hochgeladen_von (erw. FEHLER): ' || t($$insert into geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) values ('00000000-0000-0000-0000-00000000df03','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f03','Anleitung Regal','regal.pdf',100,repeat('a',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f03/00000000-0000-0000-0000-00000000df03.pdf','11111111-1111-1111-1111-111111111111')$$);
select 'Falscher Pfad (erw. FEHLER): ' || t($$insert into geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) values ('00000000-0000-0000-0000-00000000df04','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f03','Anleitung Regal','regal.pdf',100,repeat('a',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/00000000-0000-0000-0000-00000000df04.pdf','33333333-3333-3333-3333-333333333333')$$);
select 'Größe über 10 MB (erw. FEHLER): ' || t($$insert into geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) values ('00000000-0000-0000-0000-00000000df05','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f03','Anleitung Regal','regal.pdf',10485761,repeat('a',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f03/00000000-0000-0000-0000-00000000df05.pdf','33333333-3333-3333-3333-333333333333')$$);
select 'Titel zu kurz (erw. FEHLER): ' || t($$insert into geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) values ('00000000-0000-0000-0000-00000000df06','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f03','AB','regal.pdf',100,repeat('a',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f03/00000000-0000-0000-0000-00000000df06.pdf','33333333-3333-3333-3333-333333333333')$$);
select 'Andere Art (erw. FEHLER): ' || t($$insert into geraet_dokument (id, organisation_id, geraet_id, art, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) values ('00000000-0000-0000-0000-00000000df07','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f03','gbu','Anleitung Regal','regal.pdf',100,repeat('a',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f03/00000000-0000-0000-0000-00000000df07.pdf','33333333-3333-3333-3333-333333333333')$$);
select 'VER ändert Titel (erw. FEHLER): ' || t($$update geraet_dokument set titel = 'Neuer Titel' where id = '00000000-0000-0000-0000-00000000df01'$$);
select 'VER löscht (erw. FEHLER): ' || t($$delete from geraet_dokument where id = '00000000-0000-0000-0000-00000000df01'$$);
select 'VER löscht Datei (erw. OK 0): ' || t($$delete from storage.objects where bucket_id = 'dokumente'$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF lädt hoch (erw. FEHLER): ' || t($$insert into geraet_dokument (organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) select '00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f03','Anleitung Regal','regal.pdf',100,repeat('a',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f03/' || gen_random_uuid() || '.pdf','22222222-2222-2222-2222-222222222222'$$);
select 'SIF liest (erw. 1|1): ' || q($$select (select count(*) from geraet_dokument) || '|' || (select count(*) from storage.objects where bucket_id = 'dokumente')$$);

\echo '== Lesen'
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF mit zugewiesener Prüfart liest (erw. 1|1): ' || q($$select (select count(*) from geraet_dokument) || '|' || (select count(*) from storage.objects where bucket_id = 'dokumente')$$);
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA liest nichts (erw. 0|0): ' || q($$select (select count(*) from geraet_dokument) || '|' || (select count(*) from storage.objects where bucket_id = 'dokumente')$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'Admin Org B liest nichts (erw. 0): ' || q($$select count(*) from geraet_dokument$$);
reset role;
set request.jwt.claim.sub = '';
update geraet_pruefart set zugewiesener_pruefer_id = null where id = '00000000-0000-0000-0000-000000004f11';
set role authenticated;
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF ohne Zuweisung liest nichts (erw. 0|0): ' || q($$select (select count(*) from geraet_dokument) || '|' || (select count(*) from storage.objects where bucket_id = 'dokumente')$$);
reset role;
set request.jwt.claim.sub = '';
set role anon;
select 'anon liest nichts (erw. FEHLER): ' || t($$select * from geraet_dokument$$);
reset role;

\echo '== Grenzen'
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM lädt 9 weitere hoch (erw. OK 9): ' || t($$insert into geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) select x.id, '00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f01','Anleitung Teil ' || n,'teil.pdf',100,repeat('b',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/' || x.id || '.pdf','11111111-1111-1111-1111-111111111111' from (select gen_random_uuid() as id, n from generate_series(1, 9) n) x$$);
select 'Elftes Dokument (erw. FEHLER): ' || t($$insert into geraet_dokument (organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) select '00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f01','Anleitung elf','elf.pdf',100,repeat('b',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/' || gen_random_uuid() || '.pdf','11111111-1111-1111-1111-111111111111'$$);
select 'ADM mustert Altgerät aus (erw. OK): ' || c($$select geraet_ausmustern('00000000-0000-0000-0000-000000004f04', 'Altgerät wird verschrottet')$$);
select 'Upload am ausgemusterten Gerät (erw. P0001): ' || c($$insert into geraet_dokument (organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) select '00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f04','Anleitung alt','alt.pdf',100,repeat('b',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f04/' || gen_random_uuid() || '.pdf','11111111-1111-1111-1111-111111111111'$$);
select 'Storage-Upload am ausgemusterten Gerät (erw. FEHLER): ' || t($$insert into storage.objects (bucket_id, name) values ('dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f04/00000000-0000-0000-0000-00000000df09.pdf')$$);
reset role;
set role service_role;
select 'Service löscht (erw. 42501): ' || c($$delete from geraet_dokument where id = '00000000-0000-0000-0000-00000000df01'$$);
select 'Service ändert (erw. 42501): ' || c($$update geraet_dokument set titel = 'Neuer Titel' where id = '00000000-0000-0000-0000-00000000df01'$$);
reset role;
select 'Plattform löscht (erw. 42501): ' || c($$delete from geraet_dokument where id = '00000000-0000-0000-0000-00000000df01'$$);
select 'Anzahl Ereignisse dokument_hochgeladen (erw. 10): ' || q($$select count(*) from ereignis where typ = 'dokument_hochgeladen'$$);
