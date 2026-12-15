// Migration 20261210000000_ki_typenschild.sql – statisch (immer) und, mit RL_TEST_PG, gegen Postgres
// (Szenario tests/sql/rls-szenario-ki-typenschild.sql). Ohne RL_TEST_PG werden die DB-Fälle übersprungen.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KI_MAX_AUFRUFE_MA_TAG, KI_MAX_AUFRUFE_TAG } from '@/domain/types';
import { BASIS_SZENARIEN, szenarioZeilen } from './hilfen/pg-migration';

const SQL = readFileSync(path.resolve(__dirname, '../supabase/migrations/20261210000000_ki_typenschild.sql'), 'utf8').replace(/--.*$/gm, '');
const klein = SQL.toLowerCase();
const rumpf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$;')[0];

describe('Migration Typenschild-Foto (statisch)', () => {
  it('Kontingent-Spalte ohne Personenbezug; Grenzen wie in der Domäne', () => {
    expect(klein).toContain("add column kontingent text not null default 'buero' check (kontingent in ('buero', 'mitarbeiter'))");
    const r = rumpf('public.ki_aufruf_reservieren');
    expect(r).toContain(`v_anzahl >= ${KI_MAX_AUFRUFE_TAG}`);
    expect(r).toContain(`v_anzahl_ma >= ${KI_MAX_AUFRUFE_MA_TAG}`);
    expect(r).toContain("p_quelle = 'bild' and app.hat_rolle(p_org, array['mitarbeiter'])");
    expect(r).not.toMatch(/auth\.uid\(\)|benutzer/);
    expect(KI_MAX_AUFRUFE_MA_TAG).toBeLessThan(KI_MAX_AUFRUFE_TAG);
  });

  it('ki_import_aktiv nur für authenticated, keine Policies, keine Rechte an anon', () => {
    expect(klein).toContain('revoke execute on function public.ki_import_aktiv(uuid) from public, anon;');
    expect(klein).not.toContain('create policy');
    expect(klein).not.toMatch(/grant [^;]* to [^;]*\banon\b/);
  });
});

const PG = process.env.RL_TEST_PG;

describe.skipIf(!PG)('Migration Typenschild-Foto gegen Postgres (RL_TEST_PG)', () => {
  const zeilen = PG
    ? szenarioZeilen(PG, 'rl_migrationstest_typenschild', '20261210000000', [...BASIS_SZENARIEN, 'sql/rls-szenario-ki-typenschild.sql'])
    : [];
  const eigene = zeilen.slice(zeilen.findIndex((z) => z.fall.startsWith('Spalte kontingent')));

  it('Szenario liefert Fälle', () => {
    expect(eigene.length).toBeGreaterThan(25);
  });

  it.each(zeilen.map((z) => [z.fall, z] as const))('%s', (_fall, { erwartung, ergebnis }) => {
    if (erwartung === 'FEHLER') expect(ergebnis).toMatch(/^FEHLER /);
    else expect(ergebnis).toBe(erwartung);
  });
});
