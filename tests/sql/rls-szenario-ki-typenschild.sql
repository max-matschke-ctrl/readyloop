-- Szenario Typenschild-Foto (Migration 20261210000000_ki_typenschild.sql) für tests/migration-ki-typenschild.test.ts
-- (läuft nach den Basisszenarien I1 bis I4b). Jede Zeile: "<Fall> (erw. <Erwartung>): <Ergebnis>".
\set ON_ERROR_STOP 1
reset role;
set request.jwt.claim.sub = '';
\pset tuples_only on
\pset format unaligned

-- Kürzel: Org A a1, Org B a2. ADM Katrin 1111, VER Marco 3333, MA Mia c1c1 (Org A, aktiv); ADM B 7777, MA Bernd a3a3 (Org B).
-- Stand nach I4b: KI in Org A ausgeschaltet, heute schon 21 Aufrufe (alle Bestand, Kontingent buero).

\echo '== Struktur'
select 'Spalte kontingent, Bestand buero (erw. 21|0): ' || q($$select count(*) filter (where kontingent = 'buero') || '|' || count(*) filter (where kontingent <> 'buero') from ki_aufruf$$);
select 'Kontingent-Check (erw. FEHLER): ' || t($$update ki_aufruf set kontingent = 'person' where true$$);
select 'anon darf ki_import_aktiv nicht (erw. false): ' || has_function_privilege('anon', 'public.ki_import_aktiv(uuid)', 'execute')::text;
delete from ki_aufruf;

\echo '== Einwilligung wieder an'
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM schaltet ein (erw. OK 1): ' || t($$update ki_einstellung set aktiv = true, zustimmung_version = 1, modell = 'claude-sonnet-5-5'$$);

\echo '== Mitarbeiter: nur ja/nein, nur bild'
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA ki_import_aktiv eigene Organisation (erw. true): ' || q($$select ki_import_aktiv('00000000-0000-0000-0000-0000000000a1')::text$$);
select 'MA ki_import_aktiv fremde Organisation (erw. 42501): ' || c($$select ki_import_aktiv('00000000-0000-0000-0000-0000000000a2')$$);
select 'MA liest ki_einstellung (erw. 0): ' || q($$select count(*) from ki_einstellung$$);
select 'MA ändert ki_einstellung (erw. OK 0): ' || t($$update ki_einstellung set aktiv = false$$);
select 'MA ki_bekannte_namen (erw. 42501): ' || c($$select ki_bekannte_namen('00000000-0000-0000-0000-0000000000a1')$$);
select 'MA ki_aufrufe_heute (erw. 42501): ' || c($$select ki_aufrufe_heute('00000000-0000-0000-0000-0000000000a1')$$);
select 'MA reserviert quelle tabelle (erw. 42501): ' || c($$select ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'tabelle', 'x')$$);
select 'MA reserviert quelle pdf (erw. 42501): ' || c($$select ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'pdf', 'x')$$);
select 'MA reserviert bild fremde Organisation (erw. 42501): ' || c($$select ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a2', 'bild', 'x')$$);
set request.jwt.claim.sub = '77777777-7777-7777-7777-777777777777';
select 'ADM Org B ki_import_aktiv Org A (erw. 42501): ' || c($$select ki_import_aktiv('00000000-0000-0000-0000-0000000000a1')$$);
set request.jwt.claim.sub = 'a3a3a3a3-a3a3-a3a3-a3a3-a3a3a3a3a3a3';
select 'MA Org B ki_import_aktiv Org A (erw. 42501): ' || c($$select ki_import_aktiv('00000000-0000-0000-0000-0000000000a1')$$);
select 'MA Org B reserviert bild für Org A (erw. 42501): ' || c($$select ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'bild', 'x')$$);
select 'MA Org B liest ki_einstellung Org A (erw. 0): ' || q($$select count(*) from ki_einstellung where organisation_id = '00000000-0000-0000-0000-0000000000a1'$$);

\echo '== Teilkontingent Mitarbeiter (8 von 20)'
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA 8 Reservierungen bild (erw. 8): ' || q($$select count(ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'bild', 'claude-sonnet-5-5')) from generate_series(1, 8)$$);
select 'MA 9. Reservierung (Direktaufruf) abgelehnt (erw. true): ' || q($$select (ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'bild', 'claude-sonnet-5-5') is null)::text$$);
select 'MA weitere Versuche abgelehnt (erw. 0): ' || q($$select count(ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'bild', 'claude-sonnet-5-5')) from generate_series(1, 5)$$);
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER behält 12 Aufrufe (erw. 12): ' || q($$select count(ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'pdf', 'claude-sonnet-5-5')) from generate_series(1, 12)$$);
select 'ki_aufrufe_heute (erw. 20): ' || q($$select ki_aufrufe_heute('00000000-0000-0000-0000-0000000000a1')$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM 21. Aufruf: gemeinsames Limit (erw. true): ' || q($$select (ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'bild', 'claude-sonnet-5-5') is null)::text$$);
reset role;
select 'Zählung nach Kontingent, ohne Person (erw. mitarbeiter:8/6|buero:12/1): ' || q($$select string_agg(kontingent || ':' || n || '/' || a, '|' order by kontingent desc) from (select kontingent, count(*) filter (where status <> 'abgelehnt') n, count(*) filter (where status = 'abgelehnt') a from ki_aufruf group by kontingent) x$$);
select 'ki_aufruf ohne Benutzerspalte (erw. 0): ' || q($$select count(*) from information_schema.columns where table_name = 'ki_aufruf' and column_name ~ '(benutzer|erstellt_von|akteur|user|mitglied)'$$);

\echo '== Büro zuerst: Mitarbeiter bekommen nur den Rest'
delete from ki_aufruf;
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER 15 Aufrufe (erw. 15): ' || q($$select count(ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'tabelle', 'claude-sonnet-5-5')) from generate_series(1, 15)$$);
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA erhält nur 5 (erw. 5): ' || q($$select count(ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'bild', 'claude-sonnet-5-5')) from generate_series(1, 8)$$);
reset role;
select set_config('rl.ki_ma', (select id::text from ki_aufruf where kontingent = 'mitarbeiter' and status = 'reserviert' order by zeitpunkt, id limit 1), false) is not null;
select set_config('rl.ki_ver', (select id::text from ki_aufruf where kontingent = 'buero' and status = 'reserviert' order by zeitpunkt, id limit 1), false) is not null;
set role authenticated;
set request.jwt.claim.sub = 'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1';
select 'MA schließt Foto-Aufruf ab (erw. OK): ' || c($$select ki_aufruf_abschliessen(current_setting('rl.ki_ma')::uuid, 'ok', 900, 100)$$);
select 'MA schließt Tabellen-Aufruf ab (erw. 42501): ' || c($$select ki_aufruf_abschliessen(current_setting('rl.ki_ver')::uuid, 'ok', 1, 1)$$);
reset role;
