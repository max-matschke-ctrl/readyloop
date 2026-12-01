-- pgTAP: RLS, RPCs und Limit Inkrement I4b (BE-40). Ausführen mit `supabase test db` (Gate G-7).
-- Lokal ohne pgTAP laufen dieselben Fälle (und mehr) über tests/sql/rls-szenario-i4b.sql (RL_TEST_PG).
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

-- Testdaten als Service (RLS umgangen)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'adm@test.example'),
  ('22222222-2222-2222-2222-222222222222', 'sif@test.example'),
  ('33333333-3333-3333-3333-333333333333', 'ver@test.example'),
  ('44444444-4444-4444-4444-444444444444', 'prf@test.example'),
  ('66666666-6666-6666-6666-666666666666', 'ma@test.example');
insert into public.organisation (id, name) values ('00000000-0000-0000-0000-0000000000a1', 'Testbetrieb');
insert into public.mitgliedschaft (id, organisation_id, benutzer_id, anzeigename, rolle, aktiv) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000a1', '11111111-1111-1111-1111-111111111111', 'Anna Admin', 'admin', true),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000a1', '22222222-2222-2222-2222-222222222222', 'Sina Sifa', 'sifa', true),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000a1', '33333333-3333-3333-3333-333333333333', 'Vera Verantwortlich', 'verantwortlicher', true),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-0000000000a1', '44444444-4444-4444-4444-444444444444', 'Paul Prüfer', 'pruefer', true),
  ('00000000-0000-0000-0000-0000000000d6', '00000000-0000-0000-0000-0000000000a1', '66666666-6666-6666-6666-666666666666', 'Mia Mitarbeiter', 'mitarbeiter', true);

select ok((select relrowsecurity from pg_class where oid = 'public.ki_aufruf'::regclass), 'RLS an auf ki_aufruf');
select is((select count(*) from pg_policies where tablename = 'ki_aufruf'), 0::bigint, 'keine Policy auf ki_aufruf');

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select throws_ok($$insert into public.ki_einstellung (organisation_id, aktiv, zustimmung_version, modell) values ('00000000-0000-0000-0000-0000000000a1', true, 1, 'm')$$,
  '42501', null, 'VER schaltet Einstellung → Fehler');

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select throws_ok($$insert into public.ki_einstellung (organisation_id, aktiv) values ('00000000-0000-0000-0000-0000000000a1', true)$$,
  '23514', null, 'ADM ohne Zustimmungsversion → Fehler');
select lives_ok($$insert into public.ki_einstellung (organisation_id, aktiv, zustimmung_version, modell) values ('00000000-0000-0000-0000-0000000000a1', true, 1, 'claude-sonnet-5-5')$$,
  'ADM mit Zustimmungsversion → eingeschaltet');
select is((select count(*) from public.ki_aufruf), 0::bigint, 'select * from ki_aufruf als ADM → 0 Zeilen');

set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select is((select count(*) from (select public.ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'pdf', 'claude-sonnet-5-5') id
  from generate_series(1, 20)) x where id is not null), 20::bigint, '20 Reservierungen');
select ok(public.ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'pdf', 'claude-sonnet-5-5') is null, '21. Reservierung → null');
select is(public.ki_aufrufe_heute('00000000-0000-0000-0000-0000000000a1'), 20, 'ki_aufrufe_heute = 20');
select ok('Paul Prüfer' = any (public.ki_bekannte_namen('00000000-0000-0000-0000-0000000000a1')), 'ki_bekannte_namen als VER enthält Mitglieder');

set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select throws_ok($$select public.ki_aufruf_reservieren('00000000-0000-0000-0000-0000000000a1', 'pdf', 'x')$$, '42501', null, 'PRF reserviert → 42501');
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}';
select throws_ok($$select public.ki_bekannte_namen('00000000-0000-0000-0000-0000000000a1')$$, '42501', null, 'ki_bekannte_namen als MA → 42501');

reset role;
select is((select count(*) from public.ereignis where typ = 'ki_import_eingestellt' and daten ->> 'zustimmungVersion' = '1'), 1::bigint,
  'Ereignis ki_import_eingestellt mit Zustimmungsversion');
select is((select count(*) from public.ki_aufruf where status = 'abgelehnt'), 1::bigint, 'abgelehnter Versuch gezählt');

select * from finish();
rollback;
