// BE-46: Migration Export (F-66, F-71) – statisch und, mit RL_TEST_PG, gegen Postgres (Szenario tests/sql/rls-szenario-i4c.sql).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { EREIGNIS_TYPEN } from '@/domain/types';
import { BASIS_SZENARIEN, szenarioZeilen } from './hilfen/pg-migration';

const SQL = readFileSync(path.resolve(__dirname, '../supabase/migrations/20261204000000_export.sql'), 'utf8').replace(/--.*$/gm, '');
const klein = SQL.toLowerCase();
const kopf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$')[0];
const rumpf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$;')[0];

function checkWerte(spalte: string): string[] {
  const m = SQL.match(new RegExp(`check \\(${spalte} in \\(([^)]*)\\)\\)`, 'i'));
  return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [];
}

describe('Migration Export (statisch)', () => {
  it('Ereignistyp-Check enthält genau EREIGNIS_TYPEN (inkl. export_erstellt)', () => {
    // I4e-Typen ergänzt erst 20261206000000_lebenszyklus.sql (BE-56)
    const i4e = ['stammdaten_geaendert', 'aufbewahrung_eingestellt', 'dokument_hochgeladen', 'mangel_foto_hinzugefuegt', 'mangel_foto_entfernt', 'nfc_beschrieben']; // + I5 (BE-65)
    expect(checkWerte('typ').sort()).toEqual(EREIGNIS_TYPEN.filter((t) => !i4e.includes(t)).sort());
    expect(klein).toContain('alter table public.ereignis drop constraint ereignis_typ_check;');
  });

  it('RPC export_protokollieren: security definer, search_path, Rechte, nur dieses Ereignis', () => {
    const k = kopf('public.export_protokollieren');
    expect(k).toContain('returns void');
    expect(k).toContain('security definer');
    expect(k).toContain('set search_path = public, pg_temp');
    const r = rumpf('public.export_protokollieren');
    expect(r).toContain("errcode = '42501'");
    expect(r).toContain("app.hat_rolle(p_org, array['admin', 'sifa'])");
    expect(r).toContain("app.hat_rolle(p_org, array['verantwortlicher'])");
    expect(r).toContain('app.verantwortet_bereich(b.id)');
    expect(r).toContain("('xlsx', 'bericht', 'zip')");
    expect(r).toContain('auth.uid(), app.akteur_name(p_org)');
    expect([...r.matchAll(/insert into public\.(\w+)/g)].map((m) => m[1])).toEqual(['ereignis']);
    expect(r).toContain("'export_erstellt'");
    expect(klein).toContain('revoke execute on function public.export_protokollieren(uuid, jsonb) from public, anon;');
    expect(klein).toContain('grant execute on function public.export_protokollieren(uuid, jsonb) to authenticated;');
    expect(klein).not.toMatch(/grant [^;]* to [^;]*\banon\b/);
  });
});

const PG = process.env.RL_TEST_PG;

describe.skipIf(!PG)('Migration Export gegen Postgres (RL_TEST_PG)', () => {
  const zeilen = PG ? szenarioZeilen(PG, 'rl_migrationstest_export', '20261204000000', [...BASIS_SZENARIEN, 'sql/rls-szenario-i4c.sql']) : [];
  const eigene = zeilen.slice(zeilen.findIndex((z) => z.fall.startsWith('Ereignistyp export_erstellt')));

  it('Szenario liefert Fälle', () => {
    expect(eigene.length).toBeGreaterThan(25);
  });

  it.each(zeilen.map((z) => [z.fall, z] as const))('%s', (_fall, { erwartung, ergebnis }) => {
    if (erwartung === 'FEHLER') expect(ergebnis).toMatch(/^FEHLER /);
    else expect(ergebnis).toBe(erwartung);
  });
});
