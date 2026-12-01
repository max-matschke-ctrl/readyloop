-- Szenario Inkrement I4b (KI-Import) für tests/migration.test.ts (läuft nach den Szenarien I1, I2, I3M, I3, I4a).
-- Jede Zeile: "<Fall> (erw. <Erwartung>): <Ergebnis>". Spiegelt supabase/tests/rls_ki_import.test.sql (pgTAP, Gate G-7).
\set ON_ERROR_STOP 1
reset role;
set request.jwt.claim.sub = '';
\pset tuples_only on
\pset format unaligned

-- Kürzel: Org A a1 (Lager c1). ADM Katrin 1111, SIF Jens 2222, VER Marco 3333 (Lager), PRF Tobias 4444, MA Jonas a1a1.

\set imp_ki '{"organisation_id":"00000000-0000-0000-0000-0000000000a1","quelle":"ki_dokument","dateiname":"liste.pdf","datei_typ":"pdf","datei_groesse":8000000,"datei_sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","zeilen_gesamt":2,"ki_modell":"claude-sonnet-5-5"}'
\set imp_datei '{"organisation_id":"00000000-0000-0000-0000-0000000000a1","quelle":"datei","dateiname":"inventar.csv","datei_typ":"csv","datei_groesse":100,"datei_sha256":"cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc","zeilen_gesamt":1}'
\set g_ki '{"zeile_nr":1,"geraet":{"bereich_id":"00000000-0000-0000-0000-0000000000c1","bezeichnung":"Leiter aus PDF","inventarnummer":"L-800","geraetegruppe":"sonstiges","kategorie":"wechselnd"},"pruefarten":[{"katalog_schluessel":null,"bezeichnung":"Wiederkehrende Prüfung","letzte_pruefung":"2026-03-12","letzte_pruefung_herkunft":"ki_vorschlag"}]}'

\echo '== Struktur'
select 'RLS an auf ki_einstellung und ki_aufruf (erw. true|true): ' || q($$select string_agg(relrowsecurity::text, '|' order by relname) from pg_class where oid in ('public.ki_aufruf'::regclass, 'public.ki_einstellung'::regclass)$$);
select 'Keine Policy auf ki_aufruf (erw. 0): ' || q($$select count(*) from pg_policies where tablename = 'ki_aufruf'$$);
select 'Keine DELETE-Policy auf ki_einstellung (erw. 0): ' || q($$select count(*) from pg_policies where tablename = 'ki_einstellung' and cmd in ('DELETE','ALL')$$);
select 'ki_aufruf ohne Benutzerspalte (erw. 0): ' || q($$select count(*) from information_schema.columns where table_name = 'ki_aufruf' and column_name ~ '(benutzer|erstellt_von|akteur|user)'$$);
select 'anon darf keine KI-RPC (erw. false|false|false|false): ' || has_function_privilege('anon', 'public.ki_aufruf_reservieren(uuid, text, text)', 'execute')::text || '|' || has_function_privilege('anon', 'public.ki_aufruf_abschliessen(uuid, text, int, int)', 'execute')::text || '|' || has_function_privilege('anon', 'public.ki_aufrufe_heute(uuid)', 'execute')::text || '|' || has_function_privilege('anon', 'public.ki_bekannte_namen(uuid)', 'execute')::text;

\echo '== Einstellung'
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER schaltet KI ein (erw. FEHLER): ' || t($$insert into ki_einstellung (organisation_id, aktiv, zustimmung_version, modell) values ('00000000-0000-0000-0000-0000000000a1', true, 1, 'claude-sonnet-5-5')$$);
select 'VER reserviert ohne aktive Einstellung (erw. FEHLER): ' || t($$select ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'tabelle', 'claude-sonnet-5-5')$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM einschalten ohne Version (erw. FEHLER): ' || t($$insert into ki_einstellung (organisation_id, aktiv) values ('00000000-0000-0000-0000-0000000000a1', true)$$);
select 'ADM einschalten mit Version (erw. OK 1): ' || t($$insert into ki_einstellung (organisation_id, aktiv, zustimmung_version, modell) values ('00000000-0000-0000-0000-0000000000a1', true, 1, 'claude-sonnet-5-5')$$);
reset role;
select 'Gestempelt (erw. true|Katrin): ' || q($$select (geaendert_von = '11111111-1111-1111-1111-111111111111')::text || '|' || geaendert_von_name from ki_einstellung$$);
select 'Ereignis ki_import_eingestellt (erw. 1|true|1|claude-sonnet-5-5|true): ' || q($$select count(*) || '|' || max(daten ->> 'aktiv') || '|' || max(daten ->> 'zustimmungVersion') || '|' || max(daten ->> 'modell') || '|' || bool_and(geraet_id is null)::text from ereignis where typ = 'ki_import_eingestellt'$$);
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER liest Einstellung (erw. true): ' || q($$select aktiv::text from ki_einstellung$$);
select 'VER ändert Einstellung (erw. OK 0): ' || t($$update ki_einstellung set aktiv = false$$);
select 'VER löscht Einstellung (erw. FEHLER): ' || t($$delete from ki_einstellung$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF liest Einstellung (erw. 0): ' || q($$select count(*) from ki_einstellung$$);

\echo '== Aufrufe und Limit'
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select '20 Reservierungen VER (erw. 20): ' || q($$select count(ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'pdf', 'claude-sonnet-5-5')) from generate_series(1, 20)$$);
select '21. Reservierung (erw. true): ' || q($$select (ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'pdf', 'claude-sonnet-5-5') is null)::text$$);
select 'ki_aufrufe_heute (erw. 20): ' || q($$select ki_aufrufe_heute('00000000-0000-0000-0000-0000000000a1')$$);
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM liest ki_aufruf direkt (erw. 0): ' || q($$select count(*) from ki_aufruf$$);
select 'ADM schreibt ki_aufruf direkt (erw. FEHLER): ' || t($$insert into ki_aufruf (organisation_id, quelle, modell) values ('00000000-0000-0000-0000-0000000000a1', 'pdf', 'x')$$);
reset role;
select 'Abgelehnter Versuch gezählt, ohne Person (erw. 20|1): ' || q($$select count(*) filter (where status = 'reserviert') || '|' || count(*) filter (where status = 'abgelehnt') from ki_aufruf$$);
select set_config('rl.ki_id', (select id::text from ki_aufruf where status = 'reserviert' order by zeitpunkt, id limit 1), false) is not null;
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'Abschließen ok (erw. OK 1): ' || t($$select ki_aufruf_abschliessen(current_setting('rl.ki_id')::uuid, 'ok', 1200, 300)$$);
select 'Zweites Abschließen (erw. FEHLER): ' || t($$select ki_aufruf_abschliessen(current_setting('rl.ki_id')::uuid, 'fehler', null, null)$$);
select 'Abschließen mit Status reserviert (erw. FEHLER): ' || t($$select ki_aufruf_abschliessen(current_setting('rl.ki_id')::uuid, 'reserviert', null, null)$$);
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select 'PRF reserviert (erw. 42501): ' || c($$select ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'pdf', 'x')$$);
select 'PRF ki_aufrufe_heute (erw. 42501): ' || c($$select ki_aufrufe_heute('00000000-0000-0000-0000-0000000000a1')$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'SIF ki_bekannte_namen (erw. 42501): ' || c($$select ki_bekannte_namen('00000000-0000-0000-0000-0000000000a1')$$);
set request.jwt.claim.sub = 'a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1';
select 'MA ki_bekannte_namen (erw. 42501): ' || c($$select ki_bekannte_namen('00000000-0000-0000-0000-0000000000a1')$$);
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER ki_bekannte_namen: Mitglieder und Prüfer (erw. true|true|true): ' || q($$select ('Katrin' = any (n))::text || '|' || ('Marco' = any (n))::text || '|' || ('Prüfer Paul' = any (n))::text from (select ki_bekannte_namen('00000000-0000-0000-0000-0000000000a1') n) x$$);

\echo '== Import mit KI-Quelle'
select 'Herkunft ki_vorschlag bei Quelle datei (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb, jsonb_build_array(%L::jsonb))$f$, :'imp_datei', :'g_ki'));
select 'KI-Quelle ohne Modell (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb - 'ki_modell', jsonb_build_array(%L::jsonb))$f$, :'imp_ki', :'g_ki'));
select 'PDF mit Quelle datei (erw. FEHLER): ' || t(format($f$select geraete_importieren(%L::jsonb || '{"datei_typ":"pdf"}', jsonb_build_array(jsonb_set(%L::jsonb, '{pruefarten,0,letzte_pruefung_herkunft}', '"import"')))$f$, :'imp_datei', :'g_ki'));
select 'KI-Dokument mit Herkunft ki_vorschlag (erw. OK 1): ' || t(format($f$select geraete_importieren(%L::jsonb || '{"id":"00000000-0000-0000-0000-00000000bb41"}', jsonb_build_array(%L::jsonb))$f$, :'imp_ki', :'g_ki'));
reset role;
select 'Import mit Modell, Herkunft ki_vorschlag, keine Frist (erw. ki_dokument|pdf|claude-sonnet-5-5|ki_vorschlag|true): ' || q($$select i.quelle || '|' || i.datei_typ || '|' || i.ki_modell || '|' || gp.letzte_pruefung_herkunft || '|' || (gp.frist_monate is null)::text from geraet_import i join geraet g on g.import_id = i.id join geraet_pruefart gp on gp.geraet_id = g.id where i.id = '00000000-0000-0000-0000-00000000bb41'$$);
select 'geraete_importiert mit Quelle und Modell (erw. ki_dokument|claude-sonnet-5-5): ' || q($$select (daten ->> 'quelle') || '|' || (daten ->> 'modell') from ereignis where typ = 'geraete_importiert' and daten ->> 'importId' = '00000000-0000-0000-0000-00000000bb41'$$);
select 'Herkunft ki_vorschlag an Gerät ohne KI-Import (erw. FEHLER): ' || t($$update geraet_pruefart set letzte_pruefung = '2026-01-01', letzte_pruefung_herkunft = 'ki_vorschlag' where id = '00000000-0000-0000-0000-0000000000f6'$$);

\echo '== Ausschalten'
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM schaltet aus (erw. OK 1): ' || t($$update ki_einstellung set aktiv = false, zustimmung_version = null, modell = null$$);
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'Reservieren nach Ausschalten (erw. FEHLER): ' || t($$select ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'pdf', 'x')$$);
reset role;
select 'Zwei Ereignisse ki_import_eingestellt (erw. 2|false): ' || q($$select count(*) || '|' || (select daten ->> 'aktiv' from ereignis where typ = 'ki_import_eingestellt' order by zeitpunkt desc, id desc limit 1) from ereignis where typ = 'ki_import_eingestellt'$$);
