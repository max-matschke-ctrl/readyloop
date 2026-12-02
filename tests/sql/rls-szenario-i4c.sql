-- Szenario Inkrement I4c (Export zum Stichtag) für tests/migration-export.test.ts (läuft nach den Szenarien I1–I4b).
-- Jede Zeile: "<Fall> (erw. <Erwartung>): <Ergebnis>". Spiegelt supabase/tests/rls_export.test.sql (pgTAP, Gate G-5b).
\set ON_ERROR_STOP 1
reset role;
set request.jwt.claim.sub = '';
\pset tuples_only on
\pset format unaligned

-- Kürzel: Org A a1 (Lager c1, Produktion c2), Org B a2 (Werkstatt c3).
-- a1: ADM Katrin 1111, SIF Jens 2222, VER Marco 3333 (Lager), PRF Tobias 4444, MA Mia c1c1. a2: Admin B 7777.

\echo '== Struktur'
select 'Ereignistyp export_erstellt erlaubt (erw. true): ' || q($$select pg_get_constraintdef(oid) like '%export_erstellt%' from pg_constraint where conname = 'ereignis_typ_check'$$);
select 'Bisherige Typen bleiben (erw. true): ' || q($$select pg_get_constraintdef(oid) like '%ki_import_eingestellt%' and pg_get_constraintdef(oid) like '%geraet_angelegt%' from pg_constraint where conname = 'ereignis_typ_check'$$);
select 'RPC security definer (erw. true): ' || q($$select prosecdef from pg_proc where proname = 'export_protokollieren'$$);
select 'anon darf export_protokollieren nicht (erw. false): ' || has_function_privilege('anon', 'public.export_protokollieren(uuid, jsonb)', 'execute')::text;
select 'authenticated darf export_protokollieren (erw. true): ' || has_function_privilege('authenticated', 'public.export_protokollieren(uuid, jsonb)', 'execute')::text;

\echo '== Rechte (F-66)'
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF alle Bereiche (erw. OK): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":[],"geraete":3,"pruefarten":5,"nachweise":0,"mitAusgemusterten":false}')$$);
select 'SIF Bereich Produktion (erw. OK): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"bericht","stichtag":"2026-01-15","bereichIds":["00000000-0000-0000-0000-0000000000c2"],"geraete":1,"pruefarten":2,"nachweise":0,"mitAusgemusterten":true}')$$);
select 'SIF fremder Bereich Org B (erw. 42501): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":["00000000-0000-0000-0000-0000000000c3"],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER ohne Auswahl (erw. OK): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"zip","stichtag":"2026-01-15","bereichIds":[],"geraete":2,"pruefarten":2,"nachweise":4,"mitAusgemusterten":false}')$$);
select 'VER eigener Bereich (erw. OK): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":["00000000-0000-0000-0000-0000000000c1"],"geraete":2,"pruefarten":2,"nachweise":0,"mitAusgemusterten":false}')$$);
select 'VER fremder Bereich (erw. 42501): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":["00000000-0000-0000-0000-0000000000c1","00000000-0000-0000-0000-0000000000c2"],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF (erw. 42501): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA (erw. 42501): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'Admin Org B für Org A (erw. 42501): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);
set request.jwt.claim.sub = '';
select 'Ohne Anmeldung (erw. 42501): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);

\echo '== Werte (F-71)'
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'Format unbekannt (erw. 22023): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"csv","stichtag":"2026-01-15","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);
select 'Stichtag ungültig (erw. 22023): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-02-30","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);
select 'Stichtag in der Zukunft (erw. 22023): ' || c(format($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"%s","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$, to_char(app.heute() + 1, 'YYYY-MM-DD')));
select 'Stichtag älter als 10 Jahre (erw. 22023): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2001-01-01","bereichIds":[],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);
select 'Anzahl negativ (erw. 22023): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":[],"geraete":-1,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);
select 'Bereich keine UUID (erw. 22023): ' || c($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"2026-01-15","bereichIds":["x"],"geraete":0,"pruefarten":0,"nachweise":0,"mitAusgemusterten":false}')$$);
select 'ADM heute (erw. OK): ' || c(format($$select export_protokollieren('00000000-0000-0000-0000-0000000000a1', '{"format":"xlsx","stichtag":"%s","bereichIds":[],"geraete":1,"pruefarten":1,"nachweise":0,"mitAusgemusterten":false}')$$, to_char(app.heute(), 'YYYY-MM-DD')));

\echo '== Ereignisse'
reset role;
select 'Anzahl export_erstellt (erw. 5): ' || q($$select count(*) from ereignis where typ = 'export_erstellt'$$);
select 'ohne Gerät, mit Akteur (erw. true): ' || q($$select bool_and(geraet_id is null and akteur_id is not null and akteur_name <> 'System') from ereignis where typ = 'export_erstellt'$$);
select 'Daten SIF Produktion (erw. bericht|2026-01-15|["00000000-0000-0000-0000-0000000000c2"]|1|2|0|true|Jens): ' || q($$select daten ->> 'format' || '|' || (daten ->> 'stichtag') || '|' || (daten -> 'bereichIds')::text || '|' || (daten ->> 'geraete') || '|' || (daten ->> 'pruefarten') || '|' || (daten ->> 'nachweise') || '|' || (daten ->> 'mitAusgemusterten') || '|' || akteur_name from ereignis where typ = 'export_erstellt' and daten ->> 'format' = 'bericht'$$);
select 'ZIP zählt Nachweise (erw. 4): ' || q($$select daten ->> 'nachweise' from ereignis where typ = 'export_erstellt' and daten ->> 'format' = 'zip'$$);
select 'Ereignis unveränderlich (erw. FEHLER): ' || t($$update ereignis set daten = '{}' where typ = 'export_erstellt'$$);
select 'Ereignis nicht löschbar (erw. FEHLER): ' || t($$delete from ereignis where typ = 'export_erstellt'$$);
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF schreibt Ereignis direkt (erw. FEHLER): ' || t($$insert into ereignis (organisation_id, typ, akteur_id, akteur_name) values ('00000000-0000-0000-0000-0000000000a1', 'export_erstellt', '22222222-2222-2222-2222-222222222222', 'Jens')$$);
reset role;
