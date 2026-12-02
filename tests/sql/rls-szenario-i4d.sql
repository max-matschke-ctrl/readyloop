-- Szenario Inkrement I4d (Sofortmeldung gefährlicher Mangel) für tests/migration-mangel-sofort.test.ts
-- (läuft nach den Szenarien I1–I4b). Jede Zeile: "<Fall> (erw. <Erwartung>): <Ergebnis>".
-- Spiegelt supabase/tests/rls_mangel_sofort.test.sql (pgTAP, Gate G-5b).
\set ON_ERROR_STOP 1
reset role;
set request.jwt.claim.sub = '';
\pset tuples_only on
\pset format unaligned

-- Kürzel: Org A a1 (Lager c1), Org B a2 (Werkstatt c3). a1: ADM Katrin 1111, SIF Jens 2222, VER Marco 3333 (Lager),
-- MA Mia c1c1. Gerät e3 Leiter (Lager), Gerät e7 Flex (Org B).
-- Neu: Mängel 4d01, 4d02 (a1, e3, gefährlich), 4d03 (a2, e7); Lauf e401 am 2030-06-03.
insert into mangel (id, organisation_id, geraet_id, beschreibung, schwere, termin, erfasst_von) values
 ('00000000-0000-0000-0000-000000004d01','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e3','Holm gebrochen','gefaehrlich',app.heute(),'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1'),
 ('00000000-0000-0000-0000-000000004d02','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e3','Stufe lose','gefaehrlich',app.heute(),'c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1'),
 ('00000000-0000-0000-0000-000000004d03','00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000e7','Kabel defekt','gefaehrlich',app.heute(),'77777777-7777-7777-7777-777777777777');
insert into erinnerung_lauf (id, lauf_datum, ausloeser) values ('00000000-0000-0000-0000-00000000e401', '2030-06-03', 'manuell');

\echo '== Struktur'
select 'Art-Checks mit mangel_sofort (erw. true|true): ' || q($$select (select pg_get_constraintdef(oid) like '%mangel_sofort%' from pg_constraint where conname = 'mail_versand_art_check')::text || '|' || (select pg_get_constraintdef(oid) like '%mangel_sofort%' from pg_constraint where conname = 'erinnerung_posten_art_check')::text$$);
select 'Unique je Tag nur partiell (erw. 0|1): ' || q($$select (select count(*) from pg_constraint where conrelid = 'public.mail_versand'::regclass and contype = 'u' and pg_get_constraintdef(oid) like '%lauf_datum%')::text || '|' || (select count(*) from pg_indexes where indexname = 'mail_versand_lauf_je_tag' and indexdef like '%WHERE (art <> ''mangel_sofort''::text)%')::text$$);
select 'Keine Policies auf Versand/Posten (erw. 0): ' || q($$select count(*) from pg_policies where tablename in ('mail_versand','erinnerung_posten')$$);
select 'RPC nur service_role (erw. false|false|true): ' || has_function_privilege('anon', 'public.mangel_sofort_reservieren(jsonb, jsonb)', 'execute')::text || '|' || has_function_privilege('authenticated', 'public.mangel_sofort_reservieren(jsonb, jsonb)', 'execute')::text || '|' || has_function_privilege('service_role', 'public.mangel_sofort_reservieren(jsonb, jsonb)', 'execute')::text;
select 'Lauf-RPCs weiter nur service_role (erw. false|true): ' || has_function_privilege('authenticated', 'public.erinnerung_versand_reservieren(jsonb, jsonb)', 'execute')::text || '|' || has_function_privilege('service_role', 'public.erinnerung_lauf_starten(date, text, boolean)', 'execute')::text;

\echo '== Lauf-Versände (unverändert)'
set role service_role;
select 'Lauf-Versand Marco (erw. true): ' || q($$select erinnerung_versand_reservieren('{"id":"00000000-0000-0000-0000-00000000e4b1","organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_id":"00000000-0000-0000-0000-00000000e401","lauf_datum":"2030-06-03","art":"frist_digest","empfaenger_benutzer_id":"33333333-3333-3333-3333-333333333333"}', '[{"schluessel":"frist:x:v30:2030-07-01:3333","art":"frist","stufe":"v30","geraet_id":"00000000-0000-0000-0000-0000000000e3","geraet_pruefart_id":"00000000-0000-0000-0000-0000000000f7","bereich_id":"00000000-0000-0000-0000-0000000000c1","bezug_datum":"2030-07-01","rolle":"zustaendig"}]')$$);
select 'Zweiter Lauf-Versand gleicher Tag (erw. false): ' || q($$select erinnerung_versand_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_id":"00000000-0000-0000-0000-00000000e401","lauf_datum":"2030-06-03","art":"frist_digest","empfaenger_benutzer_id":"33333333-3333-3333-3333-333333333333"}', '[{"schluessel":"frist:y:v30:2030-07-01:3333","art":"frist","stufe":"v30","geraet_id":"00000000-0000-0000-0000-0000000000e3","geraet_pruefart_id":"00000000-0000-0000-0000-0000000000f7","bereich_id":"00000000-0000-0000-0000-0000000000c1","bezug_datum":"2030-07-01","rolle":"zustaendig"}]')$$);
select 'Lauf-RPC mit Art mangel_sofort (erw. 22023): ' || c($$select erinnerung_versand_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_id":"00000000-0000-0000-0000-00000000e401","lauf_datum":"2030-06-03","art":"mangel_sofort","empfaenger_benutzer_id":"22222222-2222-2222-2222-222222222222"}', '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d01:22222222-2222-2222-2222-222222222222","art":"mangel_sofort","stufe":"gefaehrlich","geraet_id":"00000000-0000-0000-0000-0000000000e3","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"kopie"}]')$$);
select 'Frist-Posten ohne Prüfart (erw. 23514): ' || c($$select erinnerung_versand_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_id":"00000000-0000-0000-0000-00000000e401","lauf_datum":"2030-06-03","art":"frist_digest","empfaenger_benutzer_id":"22222222-2222-2222-2222-222222222222"}', '[{"schluessel":"frist:z","art":"frist","stufe":"v30","geraet_id":"00000000-0000-0000-0000-0000000000e3","bereich_id":"00000000-0000-0000-0000-0000000000c1","bezug_datum":"2030-07-01","rolle":"zustaendig"}]')$$);

\echo '== Sofort-Reservierung (F-77)'
select 'Sofort Marco am Lauf-Tag zusätzlich (erw. ok): ' || q($$select mangel_sofort_reservieren('{"id":"00000000-0000-0000-0000-00000000e4a1","organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"33333333-3333-3333-3333-333333333333"}', '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d01:33333333-3333-3333-3333-333333333333","geraet_id":"00000000-0000-0000-0000-0000000000e3","geraet_pruefart_id":null,"bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"zustaendig"}]')$$);
select 'Gespeichert ohne Lauf, Art/Stufe gesetzt (erw. true|mangel_sofort|gefaehrlich|mangel_sofort|1|2030-06-03): ' || q($$select (v.lauf_id is null)::text || '|' || v.art || '|' || p.stufe || '|' || p.art || '|' || v.posten_anzahl || '|' || p.bezug_datum from mail_versand v join erinnerung_posten p on p.versand_id = v.id where v.id = '00000000-0000-0000-0000-00000000e4a1'$$);
select 'Zweite Reservierung gleicher Schlüssel (erw. bereits): ' || q($$select mangel_sofort_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"33333333-3333-3333-3333-333333333333"}', '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d01:33333333-3333-3333-3333-333333333333","geraet_id":"00000000-0000-0000-0000-0000000000e3","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"zustaendig"}]')$$);
select 'Status fehler setzen (erw. OK): ' || c($$select erinnerung_versand_status('00000000-0000-0000-0000-00000000e4a1', 'fehler', 2, null, 'netzwerk')$$);
select 'Nach Fehler erneut (erw. ok): ' || q($$select mangel_sofort_reservieren(format('{"id":"00000000-0000-0000-0000-00000000e4a2","organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"%s","empfaenger_benutzer_id":"33333333-3333-3333-3333-333333333333"}', (now() at time zone 'Europe/Berlin')::date)::jsonb, '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d01:33333333-3333-3333-3333-333333333333","geraet_id":"00000000-0000-0000-0000-0000000000e3","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"zustaendig"}]')$$);
select 'Sifa in Kopie (erw. ok): ' || q($$select mangel_sofort_reservieren(format('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"%s","empfaenger_benutzer_id":"22222222-2222-2222-2222-222222222222"}', (now() at time zone 'Europe/Berlin')::date)::jsonb, '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d01:22222222-2222-2222-2222-222222222222","geraet_id":"00000000-0000-0000-0000-0000000000e3","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"kopie"}]')$$);
select 'Schlüssel mit fremdem Empfänger (erw. 22023): ' || c($$select mangel_sofort_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"22222222-2222-2222-2222-222222222222"}', '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d02:33333333-3333-3333-3333-333333333333","geraet_id":"00000000-0000-0000-0000-0000000000e3","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"kopie"}]')$$);
select 'Mangel anderer Organisation (erw. 23514): ' || c($$select mangel_sofort_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"22222222-2222-2222-2222-222222222222"}', '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d03:22222222-2222-2222-2222-222222222222","geraet_id":"00000000-0000-0000-0000-0000000000e3","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"kopie"}]')$$);
select 'Gerät passt nicht zum Mangel (erw. 23514): ' || c($$select mangel_sofort_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"22222222-2222-2222-2222-222222222222"}', '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d02:22222222-2222-2222-2222-222222222222","geraet_id":"00000000-0000-0000-0000-0000000000e2","bereich_id":"00000000-0000-0000-0000-0000000000c2","rolle":"kopie"}]')$$);
select 'Empfänger Mitarbeiter (erw. 23514): ' || c($$select mangel_sofort_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1"}', '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d02:c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1","geraet_id":"00000000-0000-0000-0000-0000000000e3","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"zustaendig"}]')$$);
select 'Mit Lauf-ID (erw. 22023): ' || c($$select mangel_sofort_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_id":"00000000-0000-0000-0000-00000000e401","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"22222222-2222-2222-2222-222222222222"}', '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d02:22222222-2222-2222-2222-222222222222","geraet_id":"00000000-0000-0000-0000-0000000000e3","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"kopie"}]')$$);
select 'Direktes Schreiben service_role (erw. FEHLER): ' || t($$insert into mail_versand (organisation_id, lauf_datum, art, empfaenger_benutzer_id, posten_anzahl) values ('00000000-0000-0000-0000-0000000000a1', '2030-06-03', 'mangel_sofort', '22222222-2222-2222-2222-222222222222', 1)$$);

\echo '== Stundenlimit (Q-97)'
reset role;
select 'Sofort-Versände dieser Stunde auffüllen (erw. OK 27): ' || t($$insert into mail_versand (organisation_id, lauf_datum, art, empfaenger_benutzer_id, posten_anzahl) select '00000000-0000-0000-0000-0000000000a1', '2030-06-03', 'mangel_sofort', '11111111-1111-1111-1111-111111111111', 1 from generate_series(1, 27)$$);
select 'Lauf-ID bei Sofort-Versand verboten (erw. FEHLER): ' || t($$insert into mail_versand (organisation_id, lauf_id, lauf_datum, art, empfaenger_benutzer_id, posten_anzahl) values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e401', '2030-06-03', 'mangel_sofort', '11111111-1111-1111-1111-111111111111', 1)$$);
set role service_role;
select '31. in der Stunde (erw. limit): ' || q($$select mangel_sofort_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"11111111-1111-1111-1111-111111111111"}', '[{"schluessel":"mangel:00000000-0000-0000-0000-000000004d02:11111111-1111-1111-1111-111111111111","geraet_id":"00000000-0000-0000-0000-0000000000e3","bereich_id":"00000000-0000-0000-0000-0000000000c1","rolle":"zustaendig"}]')$$);
select 'Limit schreibt nichts (erw. 30): ' || q($$select count(*) from mail_versand where art = 'mangel_sofort' and organisation_id = '00000000-0000-0000-0000-0000000000a1'$$);

\echo '== Hängende Sofort-Versände (F-77)'
reset role;
select 'Hängender Sofort-Versand angelegt (erw. OK 1): ' || t($$insert into mail_versand (id, organisation_id, lauf_datum, art, empfaenger_benutzer_id, posten_anzahl, erstellt_am) values ('00000000-0000-0000-0000-00000000e4a9', '00000000-0000-0000-0000-0000000000a1', '2030-06-02', 'mangel_sofort', '22222222-2222-2222-2222-222222222222', 1, now() - interval '20 minutes')$$);
set role service_role;
select 'Lauf-Start (erw. OK): ' || c($$select erinnerung_lauf_starten('2030-06-04', 'manuell', true)$$);
select 'Hängender → fehler/abgebrochen, frischer bleibt (erw. fehler|abgebrochen|vorbereitet): ' || q($$select (select status || '|' || fehler_code from mail_versand where id = '00000000-0000-0000-0000-00000000e4a9') || '|' || (select status from mail_versand where art = 'mangel_sofort' and empfaenger_benutzer_id = '22222222-2222-2222-2222-222222222222' and erstellt_am > now() - interval '5 minutes' limit 1)$$);

\echo '== Zugriff authenticated'
reset role;
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'ADM ruft RPC (erw. 42501): ' || c($$select mangel_sofort_reservieren('{"organisation_id":"00000000-0000-0000-0000-0000000000a1","lauf_datum":"2030-06-03","empfaenger_benutzer_id":"11111111-1111-1111-1111-111111111111"}', '[]')$$);
select 'ADM liest mail_versand direkt (erw. FEHLER): ' || t($$select * from mail_versand$$);
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'Protokoll: Sofort-Versände mit Empfänger und in_summe (erw. true|true|true): ' || q($$select (x -> 'versand' -> 0 ->> 'empfaenger_name' is not null)::text || '|' || bool_and(p ? 'in_summe')::text || '|' || bool_and(p ->> 'art' = 'mangel_sofort')::text from (select mail_protokoll('00000000-0000-0000-0000-0000000000a1', app.heute(), app.heute(), null, 'mangel_sofort') x) s cross join lateral jsonb_array_elements(x -> 'posten') p group by x$$);
reset role;

\echo '== Rolle des Melders zum Meldezeitpunkt (F-76)'
select 'Ohne Sitzung erfasst: Rolle unbekannt (erw. -): ' || q($$select erfasst_rolle from mangel where id = '00000000-0000-0000-0000-000000004d01'$$);
set role authenticated;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'VER meldet Mangel (erw. OK 1): ' || t($$insert into mangel (id, organisation_id, geraet_id, beschreibung, schwere, termin, verantwortlich_id, erfasst_rolle) values ('00000000-0000-0000-0000-000000004d04','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e3','Sprosse verbogen','gefaehrlich',app.heute(),'33333333-3333-3333-3333-333333333333','admin')$$);
reset role;
set request.jwt.claim.sub = '';
select 'Rolle beim INSERT aus Mitgliedschaft, nicht vorgegeben (erw. verantwortlicher): ' || q($$select erfasst_rolle from mangel where id = '00000000-0000-0000-0000-000000004d04'$$);
update mitgliedschaft set rolle = 'pruefer' where benutzer_id = '33333333-3333-3333-3333-333333333333' and organisation_id = '00000000-0000-0000-0000-0000000000a1';
select 'Rollenwechsel ändert gespeicherte Rolle nicht (erw. verantwortlicher): ' || q($$select erfasst_rolle from mangel where id = '00000000-0000-0000-0000-000000004d04'$$);
select t($$update mangel set erfasst_rolle = 'admin' where id = '00000000-0000-0000-0000-000000004d04'$$);
select 'Rolle nicht änderbar (erw. verantwortlicher): ' || q($$select erfasst_rolle from mangel where id = '00000000-0000-0000-0000-000000004d04'$$);
update mitgliedschaft set rolle = 'verantwortlicher' where benutzer_id = '33333333-3333-3333-3333-333333333333' and organisation_id = '00000000-0000-0000-0000-0000000000a1';
