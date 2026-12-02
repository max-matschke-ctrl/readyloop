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

\echo '== Hochladen (F-84, Q-104: nur serverseitig)'
select 'Keine INSERT-Policy auf geraet_dokument (erw. 0): ' || q($$select count(*) from pg_policies where tablename = 'geraet_dokument' and cmd = 'INSERT'$$);
select 'Keine Storage-INSERT-Policy dokumente (erw. 0): ' || q($$select count(*) from pg_policies where tablename = 'objects' and policyname like 'dokumente%' and cmd = 'INSERT'$$);
select 'authenticated ohne INSERT-Recht (erw. false): ' || q($$select has_table_privilege('authenticated', 'public.geraet_dokument', 'INSERT')$$);
select 'RPC security definer (erw. true): ' || q($$select prosecdef from pg_proc where proname = 'geraet_dokument_anlegen'$$);
select 'anon darf RPC nicht (erw. false): ' || q($$select has_function_privilege('anon', 'public.geraet_dokument_anlegen(uuid, uuid, text, text, integer, text)', 'EXECUTE')$$);
-- Server legt nach der PDF-Prüfung ab (service_role, hier als Plattform).
insert into storage.objects (bucket_id, name, metadata) values
 ('dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/00000000-0000-0000-0000-00000000df01.pdf', '{"size": 2097152}'),
 ('dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f02/00000000-0000-0000-0000-00000000df02.pdf', '{"size": 100}'),
 ('dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f03/00000000-0000-0000-0000-00000000df03.pdf', '{"size": 100}');
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER Storage-Upload direkt (erw. FEHLER): ' || t($$insert into storage.objects (bucket_id, name) values ('dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/00000000-0000-0000-0000-00000000df09.pdf')$$);
select 'VER INSERT direkt (erw. FEHLER): ' || t($$insert into geraet_dokument (id, organisation_id, geraet_id, titel, dateiname, groesse, sha256, pfad, hochgeladen_von) values ('00000000-0000-0000-0000-00000000df01','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004f01','Betriebsanleitung Hebebühne','anleitung.pdf',2097152,repeat('a',64),'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/00000000-0000-0000-0000-00000000df01.pdf','33333333-3333-3333-3333-333333333333')$$);
select 'VER RPC ohne abgelegte Datei (erw. 23514): ' || c($$select geraet_dokument_anlegen('00000000-0000-0000-0000-00000000df08','00000000-0000-0000-0000-000000004f01','Anleitung ohne Datei','x.pdf',100,repeat('a',64))$$);
select 'VER RPC mit falscher Größe (erw. 23514): ' || c($$select geraet_dokument_anlegen('00000000-0000-0000-0000-00000000df01','00000000-0000-0000-0000-000000004f01','Betriebsanleitung Hebebühne','anleitung.pdf',100,repeat('a',64))$$);
select 'VER lädt für Lager hoch (erw. OK): ' || c($$select geraet_dokument_anlegen('00000000-0000-0000-0000-00000000df01','00000000-0000-0000-0000-000000004f01','Betriebsanleitung Hebebühne','anleitung.pdf',2097152,repeat('a',64))$$);
select 'Stempel, Art und Pfad (erw. Marco|betriebsanleitung|true|33333333-3333-3333-3333-333333333333|00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/00000000-0000-0000-0000-00000000df01.pdf): ' || q($$select hochgeladen_von_name || '|' || art || '|' || (hochgeladen_am is not null) || '|' || hochgeladen_von || '|' || pfad from geraet_dokument where id = '00000000-0000-0000-0000-00000000df01'$$);
select 'Ereignis dokument_hochgeladen (erw. 00000000-0000-0000-0000-00000000df01|betriebsanleitung|Betriebsanleitung Hebebühne|anleitung.pdf|Marco): ' || q($$select (daten ->> 'dokumentId') || '|' || (daten ->> 'art') || '|' || (daten ->> 'titel') || '|' || (daten ->> 'dateiname') || '|' || akteur_name from ereignis where typ = 'dokument_hochgeladen' and geraet_id = '00000000-0000-0000-0000-000000004f01'$$);
select 'VER für Produktion (erw. 42501): ' || c($$select geraet_dokument_anlegen('00000000-0000-0000-0000-00000000df02','00000000-0000-0000-0000-000000004f02','Anleitung Presse','presse.pdf',100,repeat('a',64))$$);
select 'Titel zu kurz (erw. 23514): ' || c($$select geraet_dokument_anlegen('00000000-0000-0000-0000-00000000df03','00000000-0000-0000-0000-000000004f03','AB','regal.pdf',100,repeat('a',64))$$);
select 'Prüfsumme kein Hex (erw. 23514): ' || c($$select geraet_dokument_anlegen('00000000-0000-0000-0000-00000000df03','00000000-0000-0000-0000-000000004f03','Anleitung Regal','regal.pdf',100,repeat('z',64))$$);
select 'VER ändert Titel (erw. FEHLER): ' || t($$update geraet_dokument set titel = 'Neuer Titel' where id = '00000000-0000-0000-0000-00000000df01'$$);
select 'VER löscht (erw. FEHLER): ' || t($$delete from geraet_dokument where id = '00000000-0000-0000-0000-00000000df01'$$);
select 'VER löscht Datei (erw. OK 0): ' || t($$delete from storage.objects where bucket_id = 'dokumente'$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF lädt hoch (erw. 42501): ' || c($$select geraet_dokument_anlegen('00000000-0000-0000-0000-00000000df03','00000000-0000-0000-0000-000000004f03','Anleitung Regal','regal.pdf',100,repeat('a',64))$$);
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
reset role;
insert into storage.objects (bucket_id, name, metadata)
select 'dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f01/00000000-0000-0000-0000-0000000e00' || lpad(n::text, 2, '0') || '.pdf', '{"size": 100}'
from generate_series(1, 10) n;
insert into storage.objects (bucket_id, name, metadata) values ('dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f04/00000000-0000-0000-0000-00000000df09.pdf', '{"size": 100}');
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM lädt 9 weitere hoch (erw. 9): ' || q($$select count(geraet_dokument_anlegen(('00000000-0000-0000-0000-0000000e00' || lpad(n::text, 2, '0'))::uuid,'00000000-0000-0000-0000-000000004f01','Anleitung Teil ' || n,'teil.pdf',100,repeat('b',64))) from generate_series(1, 9) n$$);
select 'Elftes Dokument (erw. 23514): ' || c($$select geraet_dokument_anlegen('00000000-0000-0000-0000-0000000e0010','00000000-0000-0000-0000-000000004f01','Anleitung elf','elf.pdf',100,repeat('b',64))$$);
select 'ADM mustert Altgerät aus (erw. OK): ' || c($$select geraet_ausmustern('00000000-0000-0000-0000-000000004f04', 'Altgerät wird verschrottet')$$);
select 'Upload am ausgemusterten Gerät (erw. P0001): ' || c($$select geraet_dokument_anlegen('00000000-0000-0000-0000-00000000df09','00000000-0000-0000-0000-000000004f04','Anleitung alt','alt.pdf',100,repeat('b',64))$$);
select 'Storage-Upload am ausgemusterten Gerät (erw. FEHLER): ' || t($$insert into storage.objects (bucket_id, name) values ('dokumente', '00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004f04/00000000-0000-0000-0000-00000000df0a.pdf')$$);
reset role;
set role service_role;
select 'Service löscht (erw. 42501): ' || c($$delete from geraet_dokument where id = '00000000-0000-0000-0000-00000000df01'$$);
select 'Service ändert (erw. 42501): ' || c($$update geraet_dokument set titel = 'Neuer Titel' where id = '00000000-0000-0000-0000-00000000df01'$$);
reset role;
select 'Plattform löscht (erw. 42501): ' || c($$delete from geraet_dokument where id = '00000000-0000-0000-0000-00000000df01'$$);
select 'Anzahl Ereignisse dokument_hochgeladen (erw. 10): ' || q($$select count(*) from ereignis where typ = 'dokument_hochgeladen'$$);
