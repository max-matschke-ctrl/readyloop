-- Szenario Inkrement I4a (Excel/CSV-Import) für tests/migration.test.ts (läuft nach den Szenarien I1, I2, I3M, I3).
-- Jede Zeile: "<Fall> (erw. <Erwartung>): <Ergebnis>". Spiegelt supabase/tests/rls_import.test.sql (pgTAP, Gate G-5a).
\set ON_ERROR_STOP 1
reset role;
set request.jwt.claim.sub = '';
\pset tuples_only on
\pset format unaligned

-- Kürzel: Org A a1 (Lager c1, Produktion c2). ADM Katrin 1111, SIF Jens 2222, VER Marco 3333 (Lager), PRF Tobias 4444.
-- Neu hier: VER B Vera e4a1 (Lager). Bestand: L-001 (Lager, Seriennummer SN 77), P-001 (Produktion).
insert into auth.users values ('e4a1e4a1-e4a1-e4a1-e4a1-e4a1e4a1e4a1','ver-b');
insert into mitgliedschaft (id, organisation_id, benutzer_id, anzeigename, email, rolle) values
 ('00000000-0000-0000-0000-000000000d41','00000000-0000-0000-0000-0000000000a1','e4a1e4a1-e4a1-e4a1-e4a1-e4a1e4a1e4a1','Vera B','vera@example.org','verantwortlicher');
insert into bereich_verantwortung (organisation_id, mitgliedschaft_id, bereich_id) values
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000000d41','00000000-0000-0000-0000-0000000000c1');
insert into geraet (id, organisation_id, bereich_id, bezeichnung, inventarnummer, seriennummer, geraetegruppe, kategorie) values
 ('00000000-0000-0000-0000-00000000e4a1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Leiter Lager','L-001','SN 77','leiter','wechselnd'),
 ('00000000-0000-0000-0000-00000000e4a2','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c2','Kran Produktion','P-001',null,'kran','ortsgebunden');

\set imp '{"organisation_id":"00000000-0000-0000-0000-0000000000a1","quelle":"datei","dateiname":"inventar.xlsx","datei_typ":"xlsx","datei_groesse":1234,"datei_sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","zeilen_gesamt":3}'
\set g_lager1 '{"zeile_nr":2,"geraet":{"bereich_id":"00000000-0000-0000-0000-0000000000c1","bezeichnung":"Stehleiter Import","inventarnummer":"L-500","geraetegruppe":"leiter","kategorie":"wechselnd"},"pruefarten":[{"katalog_schluessel":"leiter.w","bezeichnung":"WP","letzte_pruefung":"2026-03-12","letzte_pruefung_herkunft":"import","herstellerfrist_monate":12,"herstellerfrist_quelle":"Betriebsanleitung (Import inventar.xlsx)"}]}'
\set g_lager2 '{"zeile_nr":3,"geraet":{"bereich_id":"00000000-0000-0000-0000-0000000000c1","bezeichnung":"Hubwagen Import","inventarnummer":"L-501","geraetegruppe":"sonstiges","kategorie":"wechselnd"},"pruefarten":[{"katalog_schluessel":null,"bezeichnung":"Wiederkehrende Prüfung","letzte_pruefung":null,"letzte_pruefung_herkunft":"unbekannt"}]}'
\set g_prod '{"zeile_nr":4,"geraet":{"bereich_id":"00000000-0000-0000-0000-0000000000c2","bezeichnung":"Kran Import","inventarnummer":"P-500","geraetegruppe":"kran","kategorie":"ortsgebunden"},"pruefarten":[{"katalog_schluessel":"kran.w","bezeichnung":"WP","letzte_pruefung":null,"letzte_pruefung_herkunft":"unbekannt"}]}'

\echo '== Struktur'
select 'RLS an auf geraet_import (erw. true): ' || q($$select relrowsecurity from pg_class where oid = 'public.geraet_import'::regclass$$);
select 'Keine UPDATE/DELETE-Policy auf geraet_import (erw. 0): ' || q($$select count(*) from pg_policies where tablename = 'geraet_import' and cmd in ('UPDATE','DELETE','ALL')$$);
select 'anon darf geraete_importieren/import_dubletten nicht (erw. false|false): ' || has_function_privilege('anon', 'public.geraete_importieren(jsonb, jsonb)', 'execute')::text || '|' || has_function_privilege('anon', 'public.import_dubletten(uuid, text[], text[])', 'execute')::text;
select 'geraete_importieren security invoker, import_dubletten definer (erw. false|true): ' || q($$select string_agg(prosecdef::text, '|' order by proname) from pg_proc where proname in ('geraete_importieren','import_dubletten')$$);

\echo '== VER Lager importiert'
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER Lager import_dubletten L-001 mit ID, P-001 ohne ID (erw. l001:true|p001:false): ' || q($$select string_agg((e ->> 'wert') || ':' || (e ->> 'geraet_id' is not null)::text, '|' order by e ->> 'wert') from jsonb_array_elements(import_dubletten('00000000-0000-0000-0000-0000000000a1', array[' l-001 ','P - 001','X-9'], '{}') -> 'inventarnummern') e$$);
select 'VER Lager import_dubletten Seriennummer normalisiert (erw. sn77): ' || q($$select string_agg(e ->> 'wert', ',') from jsonb_array_elements(import_dubletten('00000000-0000-0000-0000-0000000000a1', '{}', array['sn77']) -> 'seriennummern') e$$);
select 'import_dubletten Schlüssel (erw. inventarnummern,seriennummern): ' || q($$select jsonb_object_keys(import_dubletten('00000000-0000-0000-0000-0000000000a1', array['P-001'], '{}'))$$);
select 'import_dubletten Eintrag nur wert/geraet_id (erw. geraet_id,wert): ' || q($$select jsonb_object_keys(import_dubletten('00000000-0000-0000-0000-0000000000a1', array['P-001'], '{}') -> 'inventarnummern' -> 0)$$);
select 'import_dubletten 501 Werte (erw. FEHLER): ' || t($$select import_dubletten('00000000-0000-0000-0000-0000000000a1', array(select 'x' || i from generate_series(1, 501) i), '{}')$$);
select 'VER Lager importiert Zeile in Produktion (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(%L::jsonb, %L::jsonb))$f$, :'imp', :'g_lager1', :'g_prod'));
select 'Fehlertext nennt die Zeile (erw. true): ' || (t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(%L::jsonb, %L::jsonb))$f$, :'imp', :'g_lager1', :'g_prod')) like 'FEHLER Zeile 4:%')::text;
reset role;
select 'Nach Fehler: 0 Geräte, 0 Importzeilen (erw. 0|0): ' || q($$select (select count(*) from geraet where import_id is not null or inventarnummer in ('L-500','P-500')) || '|' || (select count(*) from geraet_import)$$);
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER Lager importiert 2 Geräte in Lager (erw. OK 1): ' || t(format($f$select geraete_importieren(%L::jsonb || '{"id":"00000000-0000-0000-0000-00000000aa41"}', jsonb_build_array(%L::jsonb, %L::jsonb))$f$, :'imp', :'g_lager1', :'g_lager2'));
reset role;
select 'Import angelegt, gestempelt (erw. 2|Marco|true): ' || q($$select angelegt || '|' || erstellt_von_name || '|' || (erstellt_von = '33333333-3333-3333-3333-333333333333') from geraet_import where id = '00000000-0000-0000-0000-00000000aa41'$$);
select 'Geräte mit import_id und Token (erw. 2|2): ' || q($$select count(*) || '|' || (select count(*) from geraet_token t join geraet g on g.id = t.geraet_id where g.import_id = '00000000-0000-0000-0000-00000000aa41' and t.aktiv) from geraet where import_id = '00000000-0000-0000-0000-00000000aa41'$$);
select 'Herkunft import bzw. unbekannt, keine Frist (erw. import:2026-03-12:12|unbekannt::): ' || q($$select string_agg(gp.letzte_pruefung_herkunft || ':' || coalesce(gp.letzte_pruefung::text, '') || ':' || coalesce(gp.herstellerfrist_monate::text, ''), '|' order by gp.letzte_pruefung_herkunft) from geraet_pruefart gp join geraet g on g.id = gp.geraet_id where g.import_id = '00000000-0000-0000-0000-00000000aa41'$$);
select 'Keine Frist gesetzt (erw. 0): ' || q($$select count(*) from geraet_pruefart gp join geraet g on g.id = gp.geraet_id where g.import_id = '00000000-0000-0000-0000-00000000aa41' and gp.frist_monate is not null$$);
select 'Ereignisse: 2 geraet_angelegt mit importId, 1 geraete_importiert (erw. 2|1): ' || q($$select (select count(*) from ereignis where typ = 'geraet_angelegt' and daten ->> 'importId' = '00000000-0000-0000-0000-00000000aa41') || '|' || (select count(*) from ereignis where typ = 'geraete_importiert' and daten ->> 'importId' = '00000000-0000-0000-0000-00000000aa41')$$);
select 'geraete_importiert daten (erw. 2|inventar.xlsx|datei|3|["00000000-0000-0000-0000-0000000000c1"]|true): ' || q($$select (daten ->> 'angelegt') || '|' || (daten ->> 'dateiname') || '|' || (daten ->> 'quelle') || '|' || (daten ->> 'zeilenGesamt') || '|' || (daten -> 'bereichIds')::text || '|' || (geraet_id is null)::text from ereignis where typ = 'geraete_importiert'$$);
select 'geraet_angelegt ohne Import ohne importId (erw. false): ' || q($$select bool_or(daten ? 'importId') from ereignis where typ = 'geraet_angelegt' and geraet_id = '00000000-0000-0000-0000-00000000e4a1'$$);

\echo '== Duplikat, Herkunft, Fristen'
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'Inventarnummer schon vorhanden (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(%L::jsonb))$f$, :'imp', :'g_lager1'));
-- Review I4b: Dubletten normalisiert (wie normalisiereNummer) vor dem Insert, mit Zeilennummer
select 'Inventarnummer normalisiert wie Bestand („ l 001 “) (erw. true): ' || (t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '" l 001 "')))$f$, :'imp', :'g_lager1')) like 'FEHLER Zeile 2: Inventarnummer  l 001  ist bereits vergeben')::text;
select 'Bestand außerhalb des Sichtbereichs („p001“, Produktion) (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"p001"')))$f$, :'imp', :'g_lager1'));
select 'Doppelt in der Liste („L-610“/„l 610“) (erw. FEHLER Zeile 3: Inventarnummer l 610 steht schon in Zeile 2): ' || t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L-610"'), jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"l 610"')))$f$, :'imp', :'g_lager1', :'g_lager2'));
select 'Doppelt in der Liste, SQLSTATE (erw. 23505): ' || c(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L-611"'), jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L611"')))$f$, :'imp', :'g_lager1', :'g_lager2'));
select 'Seriennummer doppelt ist kein Abbruchgrund der Prüfung (erw. -): ' || q(format($f$select 1 from (select app.import_dubletten_pruefen('00000000-0000-0000-0000-0000000000a1', jsonb_build_array(jsonb_set(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L-612"'), '{geraet,seriennummer}', '"SN 77"'), jsonb_set(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L-613"'), '{geraet,seriennummer}', '"sn77"')))) x where false$f$, :'g_lager1', :'g_lager2'));
select 'Herkunft pruefbericht beim Import (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(jsonb_set(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L-600"'), '{pruefarten,0,letzte_pruefung_herkunft}', '"pruefbericht"')))$f$, :'imp', :'g_lager1'));
select 'Import-Herkunft ohne Datum (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(jsonb_set(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L-601"'), '{pruefarten,0,letzte_pruefung}', 'null')))$f$, :'imp', :'g_lager1'));
select 'Datum in der Zukunft (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(jsonb_set(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L-602"'), '{pruefarten,0,letzte_pruefung}', to_jsonb(app.heute() + 1))))$f$, :'imp', :'g_lager1'));
select 'Frist-Felder in der Eingabe werden ignoriert (erw. OK 1): ' || t(format($f$select geraete_importieren(%L::jsonb || '{"id":"00000000-0000-0000-0000-00000000aa42","zeilen_gesamt":1}', jsonb_build_array(jsonb_set(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L-603"'), '{pruefarten,0,frist_monate}', '6')))$f$, :'imp', :'g_lager2'));
reset role;
select 'Frist bleibt leer (erw. 0): ' || q($$select count(*) from geraet_pruefart gp join geraet g on g.id = gp.geraet_id where g.import_id = '00000000-0000-0000-0000-00000000aa42' and gp.frist_monate is not null$$);
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'Herkunft import über geraet_anlegen (erw. FEHLER): ' || t($$select geraet_anlegen('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","bereich_id":"00000000-0000-0000-0000-0000000000c1","bezeichnung":"Handanlage","geraetegruppe":"sonstiges","kategorie":"wechselnd"}'::jsonb, '[{"bezeichnung":"WP","letzte_pruefung":"2026-01-01","letzte_pruefung_herkunft":"import"}]'::jsonb)$$);
select 'Gerät nachträglich einem Import zuordnen per Insert (erw. FEHLER): ' || t($$insert into geraet (organisation_id, bereich_id, bezeichnung, geraetegruppe, kategorie, import_id) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Untergeschoben','sonstiges','wechselnd','00000000-0000-0000-0000-00000000aa41')$$);
select 'import_id per Update (erw. FEHLER): ' || t($$update geraet set import_id = '00000000-0000-0000-0000-00000000aa41' where id = '00000000-0000-0000-0000-00000000e4a1'$$);
select 'VER Import-Zeile direkt, ohne RPC (erw. FEHLER): ' || t($$insert into geraet_import (id, organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von) values ('00000000-0000-0000-0000-00000000aa49','00000000-0000-0000-0000-0000000000a1','datei','x.csv','csv',1,repeat('b',64),1,1,'33333333-3333-3333-3333-333333333333')$$);
select 'VER Import-Zeile direkt, SQLSTATE (erw. 42501): ' || c($$insert into geraet_import (organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von) values ('00000000-0000-0000-0000-0000000000a1','datei','x.csv','csv',1,repeat('b',64),1,1,'33333333-3333-3333-3333-333333333333')$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM Import-Zeile direkt, ohne RPC (erw. FEHLER): ' || t($$insert into geraet_import (organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von) values ('00000000-0000-0000-0000-0000000000a1','datei','x.csv','csv',1,repeat('b',64),1,1,'11111111-1111-1111-1111-111111111111')$$);
reset role;
set request.jwt.claim.sub = '';
select 'Keine direkt angelegte Import-Zeile (erw. 0): ' || q($$select count(*) from geraet_import where dateiname = 'x.csv'$$);
-- Checks als Service (ohne auth.uid(), RLS umgangen), damit sie am Check und nicht an der Policy scheitern
select 'Checks: zeilen_gesamt 501 (erw. FEHLER): ' || t($$insert into geraet_import (organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von) values ('00000000-0000-0000-0000-0000000000a1','datei','x.csv','csv',1,repeat('b',64),501,1,'33333333-3333-3333-3333-333333333333')$$);
select 'Checks: angelegt > zeilen_gesamt (erw. FEHLER): ' || t($$insert into geraet_import (organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von) values ('00000000-0000-0000-0000-0000000000a1','datei','x.csv','csv',1,repeat('b',64),1,2,'33333333-3333-3333-3333-333333333333')$$);
select 'Checks: Typ xls (erw. FEHLER): ' || t($$insert into geraet_import (organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von) values ('00000000-0000-0000-0000-0000000000a1','datei','x.xls','xls',1,repeat('b',64),1,1,'33333333-3333-3333-3333-333333333333')$$);
select 'Checks: SHA-256 groß geschrieben (erw. FEHLER): ' || t($$insert into geraet_import (organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von) values ('00000000-0000-0000-0000-0000000000a1','datei','x.csv','csv',1,repeat('B',64),1,1,'33333333-3333-3333-3333-333333333333')$$);
select 'Checks: gültige Zeile als Service (erw. OK 1): ' || t($$insert into geraet_import (id, organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von) values ('00000000-0000-0000-0000-00000000aa49','00000000-0000-0000-0000-0000000000a1','datei','service.csv','csv',1,repeat('b',64),1,1,'33333333-3333-3333-3333-333333333333')$$);
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

\echo '== Sicht und Unveränderlichkeit'
select 'VER A sieht eigene Importe (erw. 3): ' || q($$select count(*) from geraet_import$$);
select 'VER A UPDATE geraet_import (erw. FEHLER): ' || t($$update geraet_import set dateiname = 'anders.xlsx' where id = '00000000-0000-0000-0000-00000000aa41'$$);
select 'VER A DELETE geraet_import (erw. FEHLER): ' || t($$delete from geraet_import where id = '00000000-0000-0000-0000-00000000aa41'$$);
set request.jwt.claim.sub = 'e4a1e4a1-e4a1-e4a1-e4a1-e4a1e4a1e4a1';
select 'VER B liest Import von VER A (erw. 0): ' || q($$select count(*) from geraet_import$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM liest alle (erw. 3): ' || q($$select count(*) from geraet_import$$);
select 'ADM import_dubletten P-001 mit ID (erw. true): ' || q($$select (import_dubletten('00000000-0000-0000-0000-0000000000a1', array['p-001'], '{}') -> 'inventarnummern' -> 0 ->> 'geraet_id' is not null)::text$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF liest Importe (erw. 0): ' || q($$select count(*) from geraet_import$$);
select 'SIF ruft geraete_importieren (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L-700"')))$f$, :'imp', :'g_lager2'));
select 'SIF import_dubletten (erw. FEHLER): ' || t($$select import_dubletten('00000000-0000-0000-0000-0000000000a1', array['L-001'], '{}')$$);
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF import_dubletten (erw. FEHLER): ' || t($$select import_dubletten('00000000-0000-0000-0000-0000000000a1', array['L-001'], '{}')$$);
select 'PRF import_dubletten SQLSTATE (erw. 42501): ' || c($$select import_dubletten('00000000-0000-0000-0000-0000000000a1', array['L-001'], '{}')$$);
select 'PRF ruft geraete_importieren (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(jsonb_set(%L::jsonb, '{geraet,inventarnummer}', '"L-701"')))$f$, :'imp', :'g_lager2'));
reset role;
select 'Service-Role UPDATE geraet_import (erw. FEHLER): ' || t($$update geraet_import set dateiname = 'x' where id = '00000000-0000-0000-0000-00000000aa41'$$);
select 'Service-Role DELETE geraet_import (erw. FEHLER): ' || t($$delete from geraet_import where id = '00000000-0000-0000-0000-00000000aa41'$$);
select 'Importe insgesamt unverändert (erw. 3): ' || q($$select count(*) from geraet_import$$);
