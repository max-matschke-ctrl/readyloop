// BE-50: Migration Sofortmeldung (F-77, F-78) – statisch und, mit RL_TEST_PG, gegen Postgres
// (Szenario tests/sql/rls-szenario-i4d.sql).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAIL_ARTEN, MANGEL_SOFORT_MAX_STUNDE, MANGEL_SOFORT_STUFE, POSTEN_ARTEN } from '@/domain/types';
import { BASIS_SZENARIEN, szenarioZeilen } from './hilfen/pg-migration';

const SQL = readFileSync(path.resolve(__dirname, '../supabase/migrations/20261205000000_mangel_sofort.sql'), 'utf8').replace(/--.*$/gm, '');
const klein = SQL.toLowerCase();
const kopf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$')[0];
const rumpf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$;')[0];

function checkWerte(constraint: string): string[] {
  const m = SQL.match(new RegExp(`add constraint ${constraint}\\s+check \\(art in \\(([^)]*)\\)\\)`, 'i'));
  return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [];
}

describe('Migration Sofortmeldung (statisch)', () => {
  it('Art-Checks enthalten genau MAIL_ARTEN bzw. POSTEN_ARTEN; Stufe gefaehrlich', () => {
    expect(checkWerte('mail_versand_art_check').sort()).toEqual([...MAIL_ARTEN].sort());
    expect(checkWerte('erinnerung_posten_art_check').sort()).toEqual([...POSTEN_ARTEN].sort());
    expect(klein).toContain(`|${MANGEL_SOFORT_STUFE})$'`);
    expect(klein).toContain("check ((art = 'mangel_sofort') = (stufe = 'gefaehrlich'))");
  });

  it('lauf_id nur bei Sofort leer; Eindeutigkeit je Tag nur für Lauf-Arten', () => {
    expect(klein).toContain('alter column lauf_id drop not null');
    expect(klein).toContain("check ((art = 'mangel_sofort') = (lauf_id is null))");
    expect(klein).toMatch(
      /create unique index mail_versand_lauf_je_tag on public\.mail_versand \(organisation_id, empfaenger_benutzer_id, lauf_datum\)\s+where art <> 'mangel_sofort'/,
    );
    expect(rumpf('public.erinnerung_versand_reservieren')).toContain(
      "on conflict (organisation_id, empfaenger_benutzer_id, lauf_datum) where art <> 'mangel_sofort' do nothing",
    );
  });

  it('Lauf-Start setzt hängende Sofort-Versände auf fehler/abgebrochen', () => {
    const r = rumpf('public.erinnerung_lauf_starten');
    expect(r).toContain("mv.lauf_id is null and mv.art = 'mangel_sofort'");
    expect(r).toContain("interval '15 minutes'");
  });

  it('RPC mangel_sofort_reservieren: nur service_role, Sperren, bereits/limit/ok', () => {
    const k = kopf('public.mangel_sofort_reservieren');
    expect(k).toContain('returns text');
    expect(k).toContain('security definer');
    expect(k).toContain('set search_path = public, pg_temp');
    const r = rumpf('public.mangel_sofort_reservieren');
    expect(r).toContain('pg_advisory_xact_lock(hashtext(s.schluessel))');
    expect(r).toContain("pg_advisory_xact_lock(hashtext('readyloop_mangel_sofort:' || v_org::text))");
    expect(r).toContain("('vorbereitet', 'versendet', 'zugestellt', 'bounce', 'beschwerde')");
    expect(r).toContain(`>= ${MANGEL_SOFORT_MAX_STUNDE}`);
    expect(r).toContain("interval '1 hour'");
    for (const w of ["'bereits'", "'limit'", "'ok'"]) expect(r).toContain(`return ${w}`);
    expect(klein).toContain('revoke execute on function public.mangel_sofort_reservieren(jsonb, jsonb) from public, anon, authenticated;');
    expect(klein).toMatch(/grant execute on function [^;]*public\.mangel_sofort_reservieren\(jsonb, jsonb\) to service_role;/);
    expect(klein).not.toMatch(/grant [^;]* to [^;]*\b(anon|authenticated)\b/);
    expect(klein).not.toContain('create policy');
  });
});

const PG = process.env.RL_TEST_PG;

describe.skipIf(!PG)('Migration Sofortmeldung gegen Postgres (RL_TEST_PG)', () => {
  const zeilen = PG ? szenarioZeilen(PG, 'rl_migrationstest_sofort', '20261205000000', [...BASIS_SZENARIEN, 'sql/rls-szenario-i4d.sql']) : [];
  const eigene = zeilen.slice(zeilen.findIndex((z) => z.fall.startsWith('Art-Checks mit mangel_sofort')));

  it('Szenario liefert Fälle', () => {
    expect(eigene.length).toBeGreaterThan(25);
  });

  it.each(zeilen.map((z) => [z.fall, z] as const))('%s', (_fall, { erwartung, ergebnis }) => {
    if (erwartung === 'FEHLER') expect(ergebnis).toMatch(/^FEHLER /);
    else expect(ergebnis).toBe(erwartung);
  });
});
