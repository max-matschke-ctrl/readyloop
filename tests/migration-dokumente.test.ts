// BE-58: Migration Dokumente (F-84) – statisch und, mit RL_TEST_PG, gegen Postgres
// (Szenario tests/sql/rls-szenario-dokumente.sql nach I1–I4e).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AUSGEMUSTERT_FEHLER, DOKUMENT_ARTEN, DOKUMENT_MAX_BYTES, DOKUMENT_MAX_JE_GERAET } from '@/domain/types';
import { BASIS_SZENARIEN, szenarioZeilen } from './hilfen/pg-migration';

const SQL = readFileSync(path.resolve(__dirname, '../supabase/migrations/20261207000000_dokumente.sql'), 'utf8').replace(/--.*$/gm, '');
const klein = SQL.toLowerCase();
const tabelle = klein.split('create table public.geraet_dokument (')[1].split(');')[0];
const rumpf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$;')[0];

describe('Migration Dokumente (statisch)', () => {
  it('Tabelle: organisation_id, Checks nach Domäne, Pfad aus Organisation/Gerät/ID', () => {
    expect(tabelle).toMatch(/organisation_id uuid not null/);
    expect(tabelle).toContain(`check (art in (${DOKUMENT_ARTEN.map((a) => `'${a}'`).join(', ')}))`);
    expect(tabelle).toContain(`groesse between 1 and ${DOKUMENT_MAX_BYTES}`);
    expect(tabelle).toContain("sha256 ~ '^[0-9a-f]{64}$'");
    expect(tabelle).toContain('length(trim(titel)) between 3 and 200');
    expect(tabelle).toContain('length(trim(dateiname)) between 1 and 200');
    expect(tabelle).toContain("pfad = organisation_id::text || '/' || geraet_id::text || '/' || id::text || '.pdf'");
  });

  it('RLS an; nur SELECT über app.sieht_geraet; kein INSERT für authenticated (Q-104); keine UPDATE/DELETE-Policy', () => {
    expect(klein).toContain('alter table public.geraet_dokument enable row level security');
    expect(klein).toMatch(/for select to authenticated using \(app\.sieht_geraet\(geraet_id\)\)/);
    expect(klein).not.toMatch(/create policy [^;]* for (insert|update|delete|all)/);
    expect(klein).toContain('revoke insert, update, delete, truncate on public.geraet_dokument from authenticated');
    expect(klein).toContain('grant select on public.geraet_dokument to authenticated');
    expect(klein).toContain('revoke all on public.geraet_dokument from anon');
    expect(klein).not.toMatch(/grant [^;]* to [^;]*\banon\b/);
  });

  it('Trigger: ≤ 10 je Gerät, nicht ausgemustert, unveränderlich (auch Service), Ereignis dokument_hochgeladen', () => {
    const p = rumpf('app.geraet_dokument_pruefen');
    expect(p).toContain(`>= ${DOKUMENT_MAX_JE_GERAET}`);
    expect(SQL).toContain(`raise exception '${AUSGEMUSTERT_FEHLER}' using errcode = 'P0001'`);
    expect(klein).toMatch(/before update or delete on public\.geraet_dokument\s+for each row execute function app\.verbiete_aenderung\(\)/);
    const e = rumpf('app.geraet_dokument_ereignis');
    for (const k of ["'dokument_hochgeladen'", "'dokumentid'", "'art'", "'titel'", "'dateiname'"]) expect(e).toContain(k);
  });

  it('Bucket dokumente privat, 10 MB, nur PDF; Storage-Policy nur SELECT (kein direkter Upload, Q-104)', () => {
    expect(klein).toContain(`values ('dokumente', 'dokumente', false, ${DOKUMENT_MAX_BYTES}, array['application/pdf'])`);
    const policies = [...klein.matchAll(/create policy (dokumente_\w+) on storage\.objects\s+for (\w+)/g)].map((m) => `${m[1]}:${m[2]}`);
    expect(policies).toEqual(['dokumente_select:select']);
  });

  it('RPC geraet_dokument_anlegen: security definer, Rolle ADM/VER-Bereich, Datei mit Größe vorhanden, hochgeladen_von = auth.uid()', () => {
    const r = rumpf('public.geraet_dokument_anlegen');
    expect(r).toContain('security definer');
    expect(r).toContain("app.hat_rolle(g.organisation_id, array['admin'])");
    expect(r).toContain('app.verantwortet_bereich(g.bereich_id)');
    expect(r).toContain("o.bucket_id = 'dokumente' and o.name = v_pfad");
    expect(r).toContain("(o.metadata ->> 'size')::bigint = p_groesse");
    expect(r).toContain('auth.uid());');
    expect(klein).toContain('revoke execute on function public.geraet_dokument_anlegen(uuid, uuid, text, text, integer, text) from public, anon');
  });
});

const PG = process.env.RL_TEST_PG;

describe.skipIf(!PG)('Migration Dokumente gegen Postgres (RL_TEST_PG)', () => {
  const zeilen = PG
    ? szenarioZeilen(PG, 'rl_migrationstest_dokumente', '20261207000000', [
        ...BASIS_SZENARIEN,
        'sql/rls-szenario-i4c.sql',
        'sql/rls-szenario-i4d.sql',
        'sql/rls-szenario-i4e.sql',
        'sql/rls-szenario-dokumente.sql',
      ])
    : [];
  const eigene = zeilen.slice(zeilen.findIndex((z) => z.fall.startsWith('RLS an auf geraet_dokument')));

  it('Szenario liefert Fälle', () => {
    expect(eigene.length).toBeGreaterThan(30);
  });

  it.each(zeilen.map((z) => [z.fall, z] as const))('%s', (_fall, { erwartung, ergebnis }) => {
    if (erwartung === 'FEHLER') expect(ergebnis).toMatch(/^FEHLER /);
    else expect(ergebnis).toBe(erwartung);
  });
});
