// BE-65: Migration Inkrement 5 (Foto zum Mangel, NFC-Ereignis, F-94–F-96) – statisch und, mit RL_TEST_PG, gegen Postgres
// (Szenario tests/sql/rls-szenario-i5.sql nach I1–I4e).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AUSGEMUSTERT_FEHLER,
  EREIGNIS_TYPEN,
  MANGEL_FOTO_MAX_BYTES,
  MANGEL_FOTO_MAX_JE_MANGEL,
  MANGEL_FOTO_MAX_MEGAPIXEL,
  MANGEL_FOTO_MAX_PX,
  MANGEL_FOTO_MIME,
  MANGEL_FOTO_MIN_PX,
  MANGEL_FOTO_TEXTE,
} from '@/domain/types';
import { BASIS_SZENARIEN, szenarioZeilen } from './hilfen/pg-migration';

const SQL = readFileSync(path.resolve(__dirname, '../supabase/migrations/20261208000000_inkrement5.sql'), 'utf8').replace(/--.*$/gm, '');
const klein = SQL.toLowerCase();
const tabelle = klein.split('create table public.mangel_foto (')[1].split(');\n')[0];
const kopf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$')[0];
const rumpf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$;')[0];
const mimeListe = MANGEL_FOTO_MIME.map((m) => `'${m}'`).join(', ');

describe('Migration Inkrement 5 (statisch)', () => {
  it('Ereignistyp-Check enthält genau EREIGNIS_TYPEN (alle bisherigen + drei neue)', () => {
    const m = SQL.match(/add constraint ereignis_typ_check check \(typ in \(([^)]*)\)\)/);
    const werte = m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [];
    expect(werte.sort()).toEqual([...EREIGNIS_TYPEN].sort());
    for (const t of ['mangel_foto_hinzugefuegt', 'mangel_foto_entfernt', 'nfc_beschrieben']) expect(werte).toContain(t);
    expect(klein).toContain('alter table public.ereignis drop constraint ereignis_typ_check;');
  });

  it('Tabelle mangel_foto: Checks nach Domäne, Pfad aus Organisation/Gerät/Mangel/ID, Entfernen-Felder gekoppelt', () => {
    expect(tabelle).toMatch(/organisation_id uuid not null/);
    expect(tabelle).toContain(`check (mime in (${mimeListe}))`);
    expect(tabelle).toContain(`groesse between 1 and ${MANGEL_FOTO_MAX_BYTES}`);
    expect(tabelle).toContain("sha256 ~ '^[0-9a-f]{64}$'");
    expect(tabelle).toContain(`breite between ${MANGEL_FOTO_MIN_PX} and ${MANGEL_FOTO_MAX_PX}`);
    expect(tabelle).toContain(`hoehe between ${MANGEL_FOTO_MIN_PX} and ${MANGEL_FOTO_MAX_PX}`);
    expect(tabelle).toContain(`breite::bigint * hoehe <= ${MANGEL_FOTO_MAX_MEGAPIXEL * 1_000_000}`);
    expect(tabelle).toContain("pfad = organisation_id::text || '/' || geraet_id::text || '/' || mangel_id::text || '/' || id::text || '.'");
    expect(tabelle).toContain('(entfernt_am is null) = (entfernt_grund is null)');
    expect(tabelle).toContain('length(trim(entfernt_grund)) between 10 and 500');
    expect(tabelle).toContain('foreign key (geraet_id, organisation_id) references public.geraet (id, organisation_id)');
  });

  it('RLS an; nur SELECT-Policy über app.sieht_mangel; keine INSERT/UPDATE/DELETE-Policy; kein anon', () => {
    expect(klein).toContain('alter table public.mangel_foto enable row level security');
    expect(klein).toMatch(/create policy mangel_foto_select on public\.mangel_foto\s+for select to authenticated using \(app\.sieht_mangel\(mangel_id\)\)/);
    expect(klein).not.toMatch(/create policy [^;]* on public\.mangel_foto\s+for (insert|update|delete|all)/);
    expect(klein).toContain('revoke insert, update, delete, truncate on public.mangel_foto from authenticated');
    expect(klein).toContain('revoke all on public.mangel_foto from anon');
    expect(klein).not.toMatch(/grant [^;]* to [^;]*\banon\b/);
  });

  it('app.sieht_mangel spiegelt mangel_select; darf_mangel_foto_anhaengen: bearbeiten-Rollen oder Erfasser binnen 15 min', () => {
    const s = rumpf('app.sieht_mangel');
    expect(kopf('app.sieht_mangel')).toContain('security definer set search_path = public, pg_temp');
    expect(s).toContain("app.hat_rolle(m.organisation_id, array['admin', 'sifa'])");
    expect(s).toContain('app.verantwortet_geraet(m.geraet_id)');
    expect(s).toContain('app.ist_zugewiesen(m.geraet_pruefart_id)');
    const d = rumpf('app.darf_mangel_foto_anhaengen');
    expect(kopf('app.darf_mangel_foto_anhaengen')).toContain('security definer set search_path = public, pg_temp');
    expect(d).toContain("m.status <> 'behoben'");
    expect(d).toContain("m.erfasst_von = auth.uid() and m.erfasst_am >= now() - interval '15 minutes'");
    expect(d).not.toContain("'mitarbeiter'");
  });

  it('Trigger: ≤ 3 nicht entfernte, Stempel; UPDATE nur aus der RPC (P0001), DELETE immer verboten; Ereignisse', () => {
    const p = rumpf('app.mangel_foto_pruefen');
    expect(p).toContain(`>= ${MANGEL_FOTO_MAX_JE_MANGEL}`);
    expect(p).toContain('f.entfernt_am is null');
    expect(p).toContain('for update');
    expect(p).toContain('new.hochgeladen_von := auth.uid()');
    const a = rumpf('app.mangel_foto_aenderung');
    expect(a).toContain("'mangel_foto_entfernen'");
    expect(a).toContain("errcode = 'p0001'");
    expect(klein).toMatch(/before update on public\.mangel_foto\s+for each row execute function app\.mangel_foto_aenderung\(\)/);
    expect(klein).toMatch(/before delete on public\.mangel_foto\s+for each row execute function app\.verbiete_aenderung\(\)/);
    const e = rumpf('app.mangel_foto_ereignis');
    for (const k of ["'mangel_foto_hinzugefuegt'", "'mangel_foto_entfernt'", "'mangelid'", "'fotoid'", "'groesse'", "'grund'"]) expect(e).toContain(k);
  });

  it('Bucket mangel_fotos privat, 4 MB, drei Bildtypen; Storage-Policy nur SELECT, nur nicht entfernte', () => {
    expect(klein).toContain(`values ('mangel_fotos', 'mangel_fotos', false, ${MANGEL_FOTO_MAX_BYTES}, array[${mimeListe}])`);
    const policies = [...klein.matchAll(/create policy (mangel_fotos_\w+) on storage\.objects\s+for (\w+)/g)].map((m) => `${m[1]}:${m[2]}`);
    expect(policies).toEqual(['mangel_fotos_select:select']);
    const sel = klein.split('create policy mangel_fotos_select')[1].split(';')[0];
    expect(sel).toContain('f.entfernt_am is null');
    expect(sel).toContain('app.sieht_mangel(f.mangel_id)');
  });

  it('RPCs: security definer, search_path, Rechte; anon nie', () => {
    const rpcs: [string, string][] = [
      ['public.mangel_foto_anlegen', 'jsonb'],
      ['public.mangel_foto_entfernen', 'uuid, text'],
      ['public.nfc_beschrieben_protokollieren', 'uuid, boolean'],
    ];
    for (const [name, sig] of rpcs) {
      expect(kopf(name)).toContain('security definer set search_path = public, pg_temp');
      expect(klein).toContain(`revoke execute on function ${name}(${sig}) from public, anon;`);
      expect(klein).toContain(`grant execute on function ${name}(${sig}) to authenticated;`);
    }
    for (const f of ['app.sieht_mangel(uuid)', 'app.darf_mangel_foto_anhaengen(uuid)', 'app.mangel_foto_pruefen()', 'app.mangel_foto_aenderung()', 'app.mangel_foto_ereignis()']) {
      expect(klein).toContain(`revoke execute on function ${f} from public, anon;`);
    }
    expect(klein).not.toContain('grant execute on function app.darf_mangel_foto_anhaengen');
  });

  it('mangel_foto_anlegen: Recht, Mime, Datei mit Größe unter abgeleitetem Pfad', () => {
    const r = rumpf('public.mangel_foto_anlegen');
    expect(r).toContain('app.darf_mangel_foto_anhaengen(m.id)');
    expect(r).toContain(`not in (${mimeListe})`);
    expect(r).toContain("o.bucket_id = 'mangel_fotos' and o.name = v_pfad");
    expect(r).toContain("(o.metadata ->> 'size')::bigint = v_groesse");
  });

  it('mangel_foto_entfernen: nur ADM, Grund 10–500, einmalig; Kontext für den Trigger', () => {
    const r = rumpf('public.mangel_foto_entfernen');
    expect(r).toContain("app.hat_rolle(f.organisation_id, array['admin'])");
    expect(r).toContain('f.entfernt_am is not null');
    expect(r).toContain('between 10 and 500');
    expect(SQL).toContain(MANGEL_FOTO_TEXTE.entfernenGrund);
    expect(r).toContain("'rpc', 'mangel_foto_entfernen'");
  });

  it('mangel_foto_datei_geloescht: nur service_role, nur entfernte Fotos, einmalig; Trigger erlaubt nur diesen Übergang', () => {
    expect(tabelle).toContain('datei_geloescht_am timestamptz');
    expect(tabelle).toContain('check (datei_geloescht_am is null or entfernt_am is not null)');
    expect(kopf('public.mangel_foto_datei_geloescht')).toContain('security definer set search_path = public, pg_temp');
    const r = rumpf('public.mangel_foto_datei_geloescht');
    expect(r).toContain('f.entfernt_am is null');
    expect(r).toContain("'rpc', 'mangel_foto_datei_geloescht'");
    expect(klein).toContain('revoke execute on function public.mangel_foto_datei_geloescht(uuid) from public, anon, authenticated;');
    expect(klein).toContain('grant execute on function public.mangel_foto_datei_geloescht(uuid) to service_role;');
    expect(klein).not.toMatch(/grant execute on function public\.mangel_foto_datei_geloescht\(uuid\) to authenticated/);
    const a = rumpf('app.mangel_foto_aenderung');
    expect(a).toContain("k ->> 'rpc' = 'mangel_foto_datei_geloescht' and old.entfernt_am is not null and old.datei_geloescht_am is null");
    expect(a).toContain('new.entfernt_grund := old.entfernt_grund');
    expect(rumpf('app.mangel_foto_pruefen')).toContain('new.datei_geloescht_am := null');
  });

  it('nfc_beschrieben_protokollieren: ADM oder VER des Bereichs, nicht ausgemustert, nur schreibgeschuetzt', () => {
    const r = rumpf('public.nfc_beschrieben_protokollieren');
    expect(r).toContain("app.hat_rolle(g.organisation_id, array['admin'])");
    expect(r).toContain('app.verantwortet_bereich(g.bereich_id)');
    expect(SQL).toContain(`raise exception '${AUSGEMUSTERT_FEHLER}' using errcode = 'P0001'`);
    expect(r).toContain("'nfc_beschrieben'");
    expect(r).toContain("jsonb_build_object('schreibgeschuetzt'");
    expect(r).not.toMatch(/token|url/);
  });
});

const PG = process.env.RL_TEST_PG;

describe.skipIf(!PG)('Migration Inkrement 5 gegen Postgres (RL_TEST_PG)', () => {
  const zeilen = PG
    ? szenarioZeilen(PG, 'rl_migrationstest_inkrement5', '20261208000000', [
        ...BASIS_SZENARIEN,
        'sql/rls-szenario-i4c.sql',
        'sql/rls-szenario-i4d.sql',
        'sql/rls-szenario-i4e.sql',
        'sql/rls-szenario-dokumente.sql',
        'sql/rls-szenario-i5.sql',
      ])
    : [];
  const eigene = zeilen.slice(zeilen.findIndex((z) => z.fall.startsWith('RLS an auf mangel_foto')));

  it('Szenario liefert Fälle', () => {
    expect(eigene.length).toBeGreaterThan(60);
  });

  it.each(zeilen.map((z) => [z.fall, z] as const))('%s', (_fall, { erwartung, ergebnis }) => {
    if (erwartung === 'FEHLER') expect(ergebnis).toMatch(/^FEHLER /);
    else expect(ergebnis).toBe(erwartung);
  });
});
