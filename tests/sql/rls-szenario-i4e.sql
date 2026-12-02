-- Szenario Inkrement I4e (Lebenszyklus: Ausmustern, Rücknahme, Stammdaten, Aufbewahrung) für
-- tests/migration-lebenszyklus.test.ts (läuft nach den Szenarien I1–I4d). Jede Zeile: "<Fall> (erw. <Erwartung>): <Ergebnis>".
-- Spiegelt supabase/tests/rls_lebenszyklus.test.sql (pgTAP, Gate G-5b).
\set ON_ERROR_STOP 1
reset role;
set request.jwt.claim.sub = '';
\pset tuples_only on
\pset format unaligned

-- Kürzel: Org A a1 (Lager c1, Produktion c2), Org B a2. a1: ADM Katrin 1111, SIF Jens 2222, VER Marco 3333 (Lager),
-- PRF Tobias 4444, MA Mia c1c1. a2: Admin B 7777.
-- Neu: 4e01 Stehleiter L-008 (Lager, wechselnd, Prüfart 4e11, Mangel 4e21), 4e02 Auffanggurt L-009 (Lager,
-- personenbezogen, Mia zugeordnet), 4e03 Kran P-008 (Produktion), 4e04 Hubwagen L-010 (Lager, wechselnd),
-- 4e05 Bohrmaschine L-003 (Lager, ortsgebunden).
insert into geraet (id, organisation_id, bereich_id, bezeichnung, inventarnummer, geraetegruppe, kategorie) values
 ('00000000-0000-0000-0000-000000004e01','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Stehleiter','L-008','leiter','wechselnd'),
 ('00000000-0000-0000-0000-000000004e02','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Auffanggurt Lager','L-009','psa','personenbezogen'),
 ('00000000-0000-0000-0000-000000004e03','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c2','Kran Halle 2','P-008','kran','ortsgebunden'),
 ('00000000-0000-0000-0000-000000004e04','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Hubwagen Lager','L-010','stapler','wechselnd'),
 ('00000000-0000-0000-0000-000000004e05','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Bohrmaschine','L-003','elektro','ortsgebunden');
insert into geraet_pruefart (id, organisation_id, geraet_id, bezeichnung, frist_monate, frist_quelle, frist_stufe, frist_fundstelle, frist_begruendung, letzte_pruefung, letzte_pruefung_herkunft) values
 ('00000000-0000-0000-0000-000000004e11','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004e01','Leiterprüfung',12,'gbu','C','GBU Lager','Begründung lang genug',current_date - 30,'pruefbericht');
insert into mangel (id, organisation_id, geraet_id, beschreibung, schwere, termin, verantwortlich_id, erfasst_von) values
 ('00000000-0000-0000-0000-000000004e21','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004e01','Stufe wackelt','gering',current_date + 90,'33333333-3333-3333-3333-333333333333','11111111-1111-1111-1111-111111111111');
update geraet set zugeordnet_an = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1' where id = '00000000-0000-0000-0000-000000004e02';

\echo '== Struktur'
select 'Neue Ereignistypen im Check (erw. true): ' || q($$select pg_get_constraintdef(oid) like '%stammdaten_geaendert%' and pg_get_constraintdef(oid) like '%aufbewahrung_eingestellt%' and pg_get_constraintdef(oid) like '%dokument_hochgeladen%' and pg_get_constraintdef(oid) like '%export_erstellt%' and pg_get_constraintdef(oid) like '%geraet_angelegt%' from pg_constraint where conname = 'ereignis_typ_check'$$);
select 'RPCs security invoker (erw. false|false|false): ' || q($$select string_agg(prosecdef::text, '|' order by proname) from pg_proc where proname in ('geraet_ausmustern', 'geraet_reaktivieren', 'geraet_stammdaten_speichern')$$);
select 'anon darf RPCs nicht (erw. false|false|false): ' || has_function_privilege('anon', 'public.geraet_ausmustern(uuid, text)', 'execute')::text || '|' || has_function_privilege('anon', 'public.geraet_reaktivieren(uuid, text)', 'execute')::text || '|' || has_function_privilege('anon', 'public.geraet_stammdaten_speichern(uuid, jsonb, boolean)', 'execute')::text;
select 'authenticated darf RPCs (erw. true|true|true): ' || has_function_privilege('authenticated', 'public.geraet_ausmustern(uuid, text)', 'execute')::text || '|' || has_function_privilege('authenticated', 'public.geraet_reaktivieren(uuid, text)', 'execute')::text || '|' || has_function_privilege('authenticated', 'public.geraet_stammdaten_speichern(uuid, jsonb, boolean)', 'execute')::text;
select 'RLS an auf aufbewahrung_einstellung (erw. true): ' || q($$select relrowsecurity from pg_class where oid = 'public.aufbewahrung_einstellung'::regclass$$);
select 'Keine DELETE-Policy (erw. 0): ' || q($$select count(*) from pg_policies where tablename = 'aufbewahrung_einstellung' and cmd in ('DELETE','ALL')$$);
select 'Ausgemustert ohne Zeitpunkt (erw. FEHLER): ' || t($$insert into geraet (organisation_id, bereich_id, bezeichnung, geraetegruppe, kategorie, betriebsstatus) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Altgerät','sonstiges','ortsgebunden','ausgemustert')$$);
select 'Zeitpunkt ohne Status (erw. FEHLER): ' || t($$insert into geraet (organisation_id, bereich_id, bezeichnung, geraetegruppe, kategorie, ausgemustert_am, ausgemustert_grund) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000c1','Altgerät','sonstiges','ortsgebunden',now(),'Grund lang genug')$$);
select 'Service: Status ausgemustert direkt (erw. 42501): ' || c($$update geraet set betriebsstatus = 'ausgemustert', ausgemustert_am = now(), ausgemustert_grund = 'Direkt gesetzt ohne RPC' where id = '00000000-0000-0000-0000-000000004e05'$$);

\echo '== Vorbereitung: Mia übernimmt Stehleiter und Hubwagen'
set role authenticated;
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA übernimmt Stehleiter (erw. OK 1): ' || t($$select uebernahme_starten('00000000-0000-0000-0000-000000004e01')$$);
select 'MA übernimmt Hubwagen (erw. OK 1): ' || t($$select uebernahme_starten('00000000-0000-0000-0000-000000004e04')$$);
select 'MA findet L-008 (erw. 1): ' || q($$select jsonb_array_length(ma_kurzansichten('00000000-0000-0000-0000-0000000000a1', 'suche', 'L-008', null))$$);
select 'MA meine: Stehleiter, Auffanggurt, Hubwagen dabei (erw. 3): ' || q($$select count(*) from jsonb_array_elements(ma_kurzansichten('00000000-0000-0000-0000-0000000000a1', 'meine', null, null)) x where x ->> 'geraet_id' in ('00000000-0000-0000-0000-000000004e01','00000000-0000-0000-0000-000000004e02','00000000-0000-0000-0000-000000004e04')$$);
select 'MA ruft geraet_ausmustern (erw. 42501): ' || c($$select geraet_ausmustern('00000000-0000-0000-0000-000000004e04', 'Mitarbeiter will ausmustern')$$);

\echo '== Ausmustern (F-79)'
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER setzt ausgemustert direkt (erw. 42501): ' || c($$update geraet set betriebsstatus = 'ausgemustert' where id = '00000000-0000-0000-0000-000000004e05'$$);
select 'VER setzt Grund direkt (erw. 42501): ' || c($$update geraet set ausgemustert_grund = 'Grund ohne RPC gesetzt' where id = '00000000-0000-0000-0000-000000004e05'$$);
select 'VER betriebsstatus_setzen ausgemustert (erw. 23514): ' || c($$select betriebsstatus_setzen('00000000-0000-0000-0000-000000004e05', 'ausgemustert', 'Begründung lang genug')$$);
select 'VER ändert Bezeichnung direkt (erw. 42501): ' || c($$update geraet set bezeichnung = 'Neu' where id = '00000000-0000-0000-0000-000000004e05'$$);
select 'VER mustert Produktion-Gerät aus (erw. 42501): ' || c($$select geraet_ausmustern('00000000-0000-0000-0000-000000004e03', 'Kran wird verschrottet')$$);
select 'VER Begründung zu kurz (erw. 22023): ' || c($$select geraet_ausmustern('00000000-0000-0000-0000-000000004e01', ' kaputt   ')$$);
select 'VER mustert Auffanggurt aus (erw. OK): ' || c($$select geraet_ausmustern('00000000-0000-0000-0000-000000004e02', '  Gurtband eingerissen, entsorgt  ')$$);
select 'VER mustert Stehleiter aus (erw. OK): ' || c($$select geraet_ausmustern('00000000-0000-0000-0000-000000004e01', 'Holm verbogen, Leiter verschrottet')$$);
select 'Zweites Ausmustern (erw. P0001): ' || c($$select geraet_ausmustern('00000000-0000-0000-0000-000000004e01', 'Holm verbogen, Leiter verschrottet')$$);
reset role;
set request.jwt.claim.sub = '';
select 'Auffanggurt: Status, Zuordnung, Zeitpunkt, Grund (erw. ausgemustert|true|true|Gurtband eingerissen, entsorgt): ' || q($$select betriebsstatus || '|' || (zugeordnet_an is null) || '|' || (ausgemustert_am is not null) || '|' || ausgemustert_grund from geraet where id = '00000000-0000-0000-0000-000000004e02'$$);
select 'Stehleiter: Übernahme durch VER beendet (erw. beendet_verwaltung|true): ' || q($$select ende_art || '|' || (beendet_von = '33333333-3333-3333-3333-333333333333') from uebernahme where geraet_id = '00000000-0000-0000-0000-000000004e01'$$);
select 'Auffanggurt: Ereignisse (erw. betriebsstatus_geaendert,zuordnung_geaendert): ' || q($$select typ from ereignis where geraet_id = '00000000-0000-0000-0000-000000004e02' and akteur_id = '33333333-3333-3333-3333-333333333333'$$);
select 'Auffanggurt: Ereignisdaten (erw. in_betrieb|ausgemustert|true|false|Gurtband eingerissen, entsorgt|Marco): ' || q($$select daten ->> 'alt' || '|' || (daten ->> 'neu') || '|' || (daten ->> 'zuordnungGeloest') || '|' || (daten ->> 'uebernahmeBeendet') || '|' || (daten ->> 'begruendung') || '|' || akteur_name from ereignis where geraet_id = '00000000-0000-0000-0000-000000004e02' and typ = 'betriebsstatus_geaendert'$$);
select 'Stehleiter: Ereignisdaten (erw. false|true): ' || q($$select (daten ->> 'zuordnungGeloest') || '|' || (daten ->> 'uebernahmeBeendet') from ereignis where geraet_id = '00000000-0000-0000-0000-000000004e01' and typ = 'betriebsstatus_geaendert'$$);
select 'Offener Mangel bleibt (erw. offen): ' || q($$select status from mangel where id = '00000000-0000-0000-0000-000000004e21'$$);
select 'Nicht verwenden (erw. true): ' || q($$select app.geraet_nicht_verwenden('00000000-0000-0000-0000-000000004e01')$$);

\echo '== Sperre (F-80)'
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER Betriebsstatus setzen (erw. P0001): ' || c($$select betriebsstatus_setzen('00000000-0000-0000-0000-000000004e01', 'in_betrieb', 'Wieder in Betrieb nehmen')$$);
select 'VER Stammdaten (erw. P0001): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e01', '{"bezeichnung":"Leiter neu"}', false)$$);
select 'VER Etikett erneuern (erw. P0001): ' || c($$select etikett_erneuern('00000000-0000-0000-0000-000000004e01')$$);
select 'VER Prüfer zuweisen (erw. P0001): ' || c($$update geraet_pruefart set zugewiesener_pruefer_id = '44444444-4444-4444-4444-444444444444' where id = '00000000-0000-0000-0000-000000004e11'$$);
select 'VER Anlass erfassen (erw. P0001): ' || c($$insert into anlass (organisation_id, geraet_id, geraet_pruefart_id, art, datum, beschreibung) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004e01','00000000-0000-0000-0000-000000004e11','sonstiges',app.heute(),'Anlass am Altgerät')$$);
select 'VER Mangel erfassen (erw. P0001): ' || c($$insert into mangel (organisation_id, geraet_id, beschreibung, schwere, termin, verantwortlich_id) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004e01','Noch ein Mangel','gering',app.heute() + 90,'33333333-3333-3333-3333-333333333333')$$);
select 'VER Mangel-Kenntnis (erw. OK 1): ' || t($$update mangel set status = 'in_bearbeitung', verantwortlich_id = '33333333-3333-3333-3333-333333333333' where id = '00000000-0000-0000-0000-000000004e21'$$);
select 'VER Mangel beheben (erw. OK 1): ' || t($$update mangel set status = 'behoben', behoben_am = app.heute(), behoben_durch = 'Werkstatt', behebung = 'Stufe getauscht' where id = '00000000-0000-0000-0000-000000004e21'$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM verschiebt (erw. P0001): ' || c($$select geraet_verschieben('00000000-0000-0000-0000-000000004e01', '00000000-0000-0000-0000-0000000000c2', 'Umzug in die Produktion')$$);
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA übernimmt ausgemustertes Gerät (erw. 23514): ' || c($$select uebernahme_starten('00000000-0000-0000-0000-000000004e01')$$);
select 'MA meldet Mangel (erw. P0001): ' || c($$insert into mangel (organisation_id, geraet_id, beschreibung, schwere, termin, erfasst_von) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004e01','Leiter wackelt','gering',app.heute() + 90,'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1')$$);
select 'MA Suche ohne Ausgemusterte (erw. 0): ' || q($$select jsonb_array_length(ma_kurzansichten('00000000-0000-0000-0000-0000000000a1', 'suche', 'L-008', null))$$);
select 'MA meine ohne Ausgemusterte (erw. 0|1): ' || q($$select count(*) filter (where x ->> 'geraet_id' in ('00000000-0000-0000-0000-000000004e01','00000000-0000-0000-0000-000000004e02')) || '|' || count(*) filter (where x ->> 'geraet_id' = '00000000-0000-0000-0000-000000004e04') from jsonb_array_elements(ma_kurzansichten('00000000-0000-0000-0000-0000000000a1', 'meine', null, null)) x$$);
select 'MA ids zeigt ausgemustert (erw. ausgemustert): ' || q($$select x -> 'geraet' ->> 'betriebsstatus' from jsonb_array_elements(ma_kurzansichten('00000000-0000-0000-0000-0000000000a1', 'ids', null, array['00000000-0000-0000-0000-000000004e01']::uuid[])) x$$);
reset role;
set request.jwt.claim.sub = '';
set role service_role;
select 'Service: Nachweis-INSERT (erw. P0001): ' || c($$insert into nachweis (organisation_id, geraet_id, geraet_pruefart_id, pruefdatum, ergebnis, pruefumfang, pruefer_name, unterschrift_im_pdf, pdf_pfad, pdf_sha256) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004e01','00000000-0000-0000-0000-000000004e11', current_date,'ohne_maengel','Leiter','Prüfer Paul',true,'00000000-0000-0000-0000-0000000000a1/00000000-0000-0000-0000-000000004e01/00000000-0000-0000-0000-000000004e11/00000000-0000-0000-0000-000000004e31.pdf', repeat('e',64))$$);
select 'Service: Prüfart ändern (erw. P0001): ' || c($$update geraet_pruefart set gbu_dokument_titel = 'GBU' where id = '00000000-0000-0000-0000-000000004e11'$$);
select 'Service: Gerät ändern (erw. P0001): ' || c($$update geraet set bezeichnung = 'Stehleiter alt' where id = '00000000-0000-0000-0000-000000004e01'$$);
select 'Service: Übernahme anlegen (erw. P0001): ' || c($$insert into uebernahme (organisation_id, geraet_id, benutzer_id, benutzer_name) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004e01','c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1','Mia Muster')$$);
reset role;
select 'Plattform: Token anlegen (erw. P0001): ' || c($$insert into geraet_token (organisation_id, geraet_id, token) values ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-000000004e01', app.neuer_token())$$);
reset role;

\echo '== Rücknahme (F-81, Q-98)'
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER geraet_reaktivieren (erw. 42501): ' || c($$select geraet_reaktivieren('00000000-0000-0000-0000-000000004e02', 'Doch noch brauchbar')$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF geraet_reaktivieren (erw. 42501): ' || c($$select geraet_reaktivieren('00000000-0000-0000-0000-000000004e02', 'Doch noch brauchbar')$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'Admin Org B (erw. 42501): ' || c($$select geraet_reaktivieren('00000000-0000-0000-0000-000000004e02', 'Doch noch brauchbar')$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM Begründung zu kurz (erw. 22023): ' || c($$select geraet_reaktivieren('00000000-0000-0000-0000-000000004e02', 'zu kurz')$$);
select 'ADM nicht ausgemustertes Gerät (erw. 22023): ' || c($$select geraet_reaktivieren('00000000-0000-0000-0000-000000004e05', 'Doch noch brauchbar')$$);
select 'ADM nimmt zurück (erw. OK): ' || c($$select geraet_reaktivieren('00000000-0000-0000-0000-000000004e02', 'Versehentlich ausgemustert')$$);
reset role;
set request.jwt.claim.sub = '';
select 'Ergebnis außer Betrieb, Felder leer, Zuordnung nicht zurück (erw. ausser_betrieb|true|true|true): ' || q($$select betriebsstatus || '|' || (ausgemustert_am is null) || '|' || (ausgemustert_grund is null) || '|' || (zugeordnet_an is null) from geraet where id = '00000000-0000-0000-0000-000000004e02'$$);
select 'Ereignis Rücknahme (erw. ausgemustert|ausser_betrieb|false|false|Versehentlich ausgemustert|Katrin): ' || q($$select daten ->> 'alt' || '|' || (daten ->> 'neu') || '|' || (daten ->> 'zuordnungGeloest') || '|' || (daten ->> 'uebernahmeBeendet') || '|' || (daten ->> 'begruendung') || '|' || akteur_name from ereignis where geraet_id = '00000000-0000-0000-0000-000000004e02' and typ = 'betriebsstatus_geaendert' and akteur_id = '11111111-1111-1111-1111-111111111111'$$);
select 'Normales Setzen ohne Booleans (erw. false): ' || q($$select bool_or(daten ? 'zuordnungGeloest') from ereignis where typ = 'betriebsstatus_geaendert' and geraet_id not in ('00000000-0000-0000-0000-000000004e01','00000000-0000-0000-0000-000000004e02')$$);

\echo '== Stammdaten und Kategorie (F-83)'
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'Unbekanntes Feld geraetegruppe (erw. 22023): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e04', '{"geraetegruppe":"kran"}', true)$$);
select 'Gerätegruppe direkt (erw. 42501): ' || c($$update geraet set geraetegruppe = 'kran' where id = '00000000-0000-0000-0000-000000004e04'$$);
select 'VER Produktion-Gerät (erw. 42501): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e03', '{"bezeichnung":"Kran neu"}', false)$$);
select 'Kategorie wechselnd → ortsgebunden ohne Bestätigung bei offener Übernahme (erw. 22023): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e04', '{"kategorie":"ortsgebunden"}', false)$$);
select 'Inventarnummer „l 003“ ist Dublette (erw. 23505): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e04', '{"inventarnummer":"l 003"}', false)$$);
select 'Dublette aus fremdem Bereich „p008“ (erw. 23505): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e04', '{"inventarnummer":"p008"}', false)$$);
select 'Kategorie mit Bestätigung (erw. OK): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e04', '{"kategorie":"ortsgebunden","bezeichnung":" Hubwagen Halle 1 "}', true)$$);
select 'Nur Leerraum an Inventarnummer (erw. OK): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e04', '{"inventarnummer":"L-010 "}', false)$$);
select 'Baujahr 1900 (erw. OK): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e04', '{"baujahr":1900,"einsatzort":"baustelle","hersteller":""}', false)$$);
select 'Baujahr 1899 (erw. 23514): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e04', '{"baujahr":1899}', false)$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF Stammdaten (erw. 42501): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e05', '{"bezeichnung":"Bohrer"}', false)$$);
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF Stammdaten (erw. 42501): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e05', '{"bezeichnung":"Bohrer"}', false)$$);
reset role;
set request.jwt.claim.sub = '';
select 'Hubwagen: Kategorie, Bezeichnung, Baujahr, Einsatzort (erw. ortsgebunden|Hubwagen Halle 1|1900|baustelle|L-010): ' || q($$select kategorie || '|' || bezeichnung || '|' || baujahr || '|' || einsatzort || '|' || inventarnummer from geraet where id = '00000000-0000-0000-0000-000000004e04'$$);
select 'Hubwagen: Übernahme beendet (erw. beendet_verwaltung): ' || q($$select ende_art from uebernahme where geraet_id = '00000000-0000-0000-0000-000000004e04'$$);
select 'stammdaten_geaendert: zwei Ereignisse (Leerraum ohne Ereignis) (erw. 2): ' || q($$select count(*) from ereignis where geraet_id = '00000000-0000-0000-0000-000000004e04' and typ = 'stammdaten_geaendert'$$);
select 'Erstes Ereignis: Felder, Folgen, Akteur (erw. bezeichnung,kategorie|wechselnd|ortsgebunden|false|true|Marco): ' || q($$select (select string_agg(a ->> 'feld', ',') from jsonb_array_elements(daten -> 'aenderungen') a) || '|' || (daten -> 'aenderungen' -> 1 ->> 'alt') || '|' || (daten -> 'aenderungen' -> 1 ->> 'neu') || '|' || (daten ->> 'zuordnungGeloest') || '|' || (daten ->> 'uebernahmeBeendet') || '|' || akteur_name from ereignis where geraet_id = '00000000-0000-0000-0000-000000004e04' and typ = 'stammdaten_geaendert' and daten -> 'aenderungen' @> '[{"feld":"kategorie"}]'$$);
select 'Zweites Ereignis: Baujahr als Zahl (erw. baujahr,einsatzort|number): ' || q($$select (select string_agg(a ->> 'feld', ',') from jsonb_array_elements(daten -> 'aenderungen') a) || '|' || jsonb_typeof(daten -> 'aenderungen' -> 0 -> 'neu') from ereignis where geraet_id = '00000000-0000-0000-0000-000000004e04' and typ = 'stammdaten_geaendert' and daten -> 'aenderungen' @> '[{"feld":"baujahr"}]'$$);
-- Auffanggurt (außer Betrieb, ohne Zuordnung) personenbezogen → wechselnd: keine Folge, keine Bestätigung nötig
update geraet set zugeordnet_an = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1' where id = '00000000-0000-0000-0000-000000004e02';
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'personenbezogen → wechselnd mit Zuordnung ohne Bestätigung (erw. 22023): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e02', '{"kategorie":"wechselnd"}', false)$$);
select 'mit Bestätigung (erw. OK): ' || c($$select geraet_stammdaten_speichern('00000000-0000-0000-0000-000000004e02', '{"kategorie":"wechselnd"}', true)$$);
reset role;
set request.jwt.claim.sub = '';
select 'Zuordnung gelöst, Ereignisse (erw. true|true): ' || q($$select ((select zugeordnet_an is null from geraet where id = '00000000-0000-0000-0000-000000004e02') and true)::text || '|' || (select (daten ->> 'zuordnungGeloest') from ereignis where geraet_id = '00000000-0000-0000-0000-000000004e02' and typ = 'stammdaten_geaendert')$$);

\echo '== Aufbewahrung (F-82)'
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF schreibt aufbewahrung_einstellung (erw. FEHLER): ' || t($$insert into aufbewahrung_einstellung (organisation_id, nachweis_aufbewahrung_jahre) values ('00000000-0000-0000-0000-0000000000a1', 10)$$);
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER schreibt (erw. FEHLER): ' || t($$insert into aufbewahrung_einstellung (organisation_id, nachweis_aufbewahrung_jahre) values ('00000000-0000-0000-0000-0000000000a1', 10)$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'Admin Org B schreibt für Org A (erw. FEHLER): ' || t($$insert into aufbewahrung_einstellung (organisation_id, nachweis_aufbewahrung_jahre) values ('00000000-0000-0000-0000-0000000000a1', 10)$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM 31 Jahre (erw. FEHLER): ' || t($$insert into aufbewahrung_einstellung (organisation_id, nachweis_aufbewahrung_jahre) values ('00000000-0000-0000-0000-0000000000a1', 31)$$);
select 'ADM 0 Jahre (erw. FEHLER): ' || t($$insert into aufbewahrung_einstellung (organisation_id, nachweis_aufbewahrung_jahre) values ('00000000-0000-0000-0000-0000000000a1', 0)$$);
select 'ADM 10 Jahre (erw. OK 1): ' || t($$insert into aufbewahrung_einstellung (organisation_id, nachweis_aufbewahrung_jahre) values ('00000000-0000-0000-0000-0000000000a1', 10)$$);
select 'ADM gleicher Wert (erw. OK 1): ' || t($$update aufbewahrung_einstellung set nachweis_aufbewahrung_jahre = 10$$);
select 'ADM unbegrenzt (erw. OK 1): ' || t($$update aufbewahrung_einstellung set nachweis_aufbewahrung_jahre = null$$);
select 'ADM löscht (erw. FEHLER): ' || t($$delete from aufbewahrung_einstellung$$);
select 'ADM Organisation ändern (erw. FEHLER): ' || t($$update aufbewahrung_einstellung set organisation_id = '00000000-0000-0000-0000-0000000000a2'$$);
select 'Stempel (erw. Katrin|true): ' || q($$select geaendert_von_name || '|' || (geaendert_von = '11111111-1111-1111-1111-111111111111') from aufbewahrung_einstellung$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF liest (erw. 1): ' || q($$select count(*) from aufbewahrung_einstellung$$);
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF liest (erw. 1): ' || q($$select count(*) from aufbewahrung_einstellung$$);
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA liest nicht (erw. 0): ' || q($$select count(*) from aufbewahrung_einstellung$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'Admin Org B liest nicht (erw. 0): ' || q($$select count(*) from aufbewahrung_einstellung$$);
reset role;
set request.jwt.claim.sub = '';
select 'Ereignisse alt/neu, gleicher Wert ohne Ereignis (erw. 10|null,null|10): ' || q($$select coalesce(daten ->> 'alt', 'null') || '|' || coalesce(daten ->> 'neu', 'null') from ereignis where typ = 'aufbewahrung_eingestellt'$$);
select 'Ereignis ohne Gerät, mit Akteur (erw. true|Katrin): ' || q($$select distinct (geraet_id is null)::text || '|' || akteur_name from ereignis where typ = 'aufbewahrung_eingestellt'$$);
