// BE-56: Migration Lebenszyklus (F-79–F-83) – statisch und, mit RL_TEST_PG, gegen Postgres
// (Szenario tests/sql/rls-szenario-i4e.sql nach I1–I4d).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AUSGEMUSTERT_FEHLER, EREIGNIS_TYPEN, STAMMDATEN_FELDER } from '@/domain/types';
import { BASIS_SZENARIEN, szenarioZeilen } from './hilfen/pg-migration';

const SQL = readFileSync(path.resolve(__dirname, '../supabase/migrations/20261206000000_lebenszyklus.sql'), 'utf8').replace(/--.*$/gm, '');
const klein = SQL.toLowerCase();
const kopf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$')[0];
const rumpf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$;')[0];
const RPCS = ['public.geraet_ausmustern', 'public.geraet_reaktivieren', 'public.geraet_stammdaten_speichern'];

describe('Migration Lebenszyklus (statisch)', () => {
  it('Ereignistyp-Check enthält genau EREIGNIS_TYPEN (inkl. export_erstellt und den I4e-Typen)', () => {
    const m = SQL.match(/add constraint ereignis_typ_check check \(typ in \(([^)]*)\)\)/);
    const werte = m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [];
    const i5 = ['mangel_foto_hinzugefuegt', 'mangel_foto_entfernt', 'nfc_beschrieben']; // I5: eigene Migration (BE-65)
    expect(werte.sort()).toEqual(EREIGNIS_TYPEN.filter((t) => !i5.includes(t)).sort());
    for (const t of ['export_erstellt', 'stammdaten_geaendert', 'aufbewahrung_eingestellt', 'dokument_hochgeladen']) expect(werte).toContain(t);
  });

  it('Spalten ausgemustert_am/_grund mit Check Status ⇔ Grund, Zeitpunkt nur bei ausgemustert, Grund 10–500', () => {
    expect(klein).toContain('add column ausgemustert_am timestamptz');
    expect(klein).toContain('add column ausgemustert_grund text');
    expect(klein).toContain("(betriebsstatus = 'ausgemustert') = (ausgemustert_grund is not null)");
    expect(klein).toContain("(ausgemustert_am is null or betriebsstatus = 'ausgemustert')");
    expect(klein).toContain('length(trim(ausgemustert_grund)) between 10 and 500');
  });

  it('RPCs: security invoker, search_path, revoke public/anon, grant authenticated', () => {
    for (const name of RPCS) {
      const k = kopf(name);
      expect(k, name).toContain('security invoker');
      expect(k, name).toContain('set search_path = public, pg_temp');
      expect(klein, name).toMatch(new RegExp(`revoke execute on function ${name.replace('.', '\\.')}\\([^)]*\\) from public, anon;`));
    }
    expect(klein).toMatch(/grant execute on function public\.geraet_ausmustern\(uuid, text\), public\.geraet_reaktivieren\(uuid, text\),\s+public\.geraet_stammdaten_speichern\(uuid, jsonb, boolean\) to authenticated;/);
    expect(klein).not.toMatch(/grant [^;]* to [^;]*\banon\b/);
  });

  it('Rücknahme nur admin; Ausmustern beendet Übernahme und löst Zuordnung; Kontext kennzeichnet die RPC', () => {
    expect(rumpf('public.geraet_reaktivieren')).toContain("app.hat_rolle(g.organisation_id, array['admin'])");
    expect(rumpf('public.geraet_reaktivieren')).not.toContain('verantwortlicher');
    expect(rumpf('public.geraet_reaktivieren')).toContain("betriebsstatus = 'ausser_betrieb'");
    const aus = rumpf('public.geraet_ausmustern');
    expect(aus).toContain('perform public.uebernahme_beenden(g.id)');
    expect(aus).toContain('zugeordnet_an = null');
    expect(aus).toContain("'rpc', 'geraet_ausmustern'");
    expect(aus).toContain("'zuordnunggeloest', v_zuordnung, 'uebernahmebeendet', v_uebernahme");
    expect(rumpf('app.geraet_aenderung')).toContain("rpc = 'geraet_reaktivieren'");
    expect(rumpf('app.geraet_aenderung')).toContain("rpc is distinct from 'geraet_stammdaten_speichern'");
  });

  it('Stammdaten-RPC: nur STAMMDATEN_FELDER, Folgen ohne Bestätigung → 22023, Dublette → 23505', () => {
    const r = rumpf('public.geraet_stammdaten_speichern');
    expect(r).toContain(`k not in (${STAMMDATEN_FELDER.map((f) => `'${f}'`).join(', ')})`);
    expect(r).toContain("not coalesce(p_folgen_bestaetigt, false) then\n    raise exception 'folgen des kategoriewechsels nicht bestätigt' using errcode = '22023'");
    expect(r).toContain("using errcode = '23505'");
    expect(kopf('app.inventarnummer_vergeben')).toContain('security definer');
    // stammdaten_geaendert: alle Felder in der Reihenfolge STAMMDATEN_FELDER
    const ereignis = rumpf('app.stammdaten_ereignis');
    const pos = STAMMDATEN_FELDER.map((f) => ereignis.indexOf(`'feld', '${f}'`));
    expect(pos.every((p) => p >= 0)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });

  it('Sperr-Trigger (F-80): P0001 mit AUSGEMUSTERT_FEHLER auf allen Tabellen, Mangel/Übernahme/Token nur INSERT', () => {
    expect(SQL).toContain(`raise exception '${AUSGEMUSTERT_FEHLER}' using errcode = 'P0001'`);
    expect(klein).toMatch(/before insert or update on public\.geraet_pruefart\s+for each row execute function app\.ausgemustert_sperre\(\)/);
    expect(klein).toMatch(/before insert or update on public\.anlass\s+for each row execute function app\.ausgemustert_sperre\(\)/);
    for (const t of ['nachweis', 'mangel', 'uebernahme', 'geraet_token']) {
      expect(klein, t).toMatch(new RegExp(`before insert on public\\.${t}\\s+for each row execute function app\\.ausgemustert_sperre\\(\\)`));
    }
    expect(rumpf('app.ausgemustert_sperre')).not.toContain('auth.uid()');
  });

  it('aufbewahrung_einstellung: RLS, 1–30 oder null, nur ADM schreibt, keine DELETE-Policy', () => {
    expect(klein).toContain('alter table public.aufbewahrung_einstellung enable row level security');
    expect(klein).toContain('nachweis_aufbewahrung_jahre between 1 and 30');
    expect(klein).toContain('revoke delete, truncate on public.aufbewahrung_einstellung from authenticated');
    expect(klein).not.toMatch(/for (delete|all)/);
    expect(klein).toMatch(/aufbewahrung_einstellung_insert on public\.aufbewahrung_einstellung\s+for insert to authenticated with check \(app\.hat_rolle\(organisation_id, array\['admin'\]\)\)/);
    expect(rumpf('app.aufbewahrung_einstellung_ereignis')).toContain("'aufbewahrung_eingestellt'");
  });

  it('ma_kurzansichten: ausgemusterte Geräte weder in „meine“ noch in der Suche', () => {
    expect(rumpf('public.ma_kurzansichten').match(/g\.betriebsstatus <> 'ausgemustert'/g)).toHaveLength(2);
  });
});

const PG = process.env.RL_TEST_PG;

describe('Migration Lebenszyklus: Bestand (statisch)', () => {
  it('kein geschätzter Zeitpunkt; Zuordnung gelöst', () => {
    const backfill = klein.split("where betriebsstatus = 'ausgemustert' and ausgemustert_grund is null")[0].split('update public.geraet').at(-1)!;
    expect(backfill).not.toContain('ausgemustert_am');
    expect(backfill).not.toContain('angelegt_am');
    expect(backfill).toContain('zugeordnet_an = null');
  });
});

describe.skipIf(!PG)('Migration Lebenszyklus: Bestand gegen Postgres (RL_TEST_PG)', () => {
  const zeilen = PG
    ? szenarioZeilen(PG, 'rl_migrationstest_bestand_i4e', '20261206000000', ['sql/rls-szenario-bestand-i4e.sql'], {
        vor: '20261206000000',
        datei: 'sql/bestand-vor-i4e.sql',
      })
    : [];
  it('Szenario liefert Fälle', () => {
    expect(zeilen.length).toBe(5);
  });
  it.each(zeilen.map((z) => [z.fall, z] as const))('%s', (_fall, { erwartung, ergebnis }) => {
    if (erwartung === 'FEHLER') expect(ergebnis).toMatch(/^FEHLER /);
    else expect(ergebnis).toBe(erwartung);
  });
});

describe.skipIf(!PG)('Migration Lebenszyklus gegen Postgres (RL_TEST_PG)', () => {
  const zeilen = PG
    ? szenarioZeilen(PG, 'rl_migrationstest_lebenszyklus', '20261206000000', [
        ...BASIS_SZENARIEN,
        'sql/rls-szenario-i4c.sql',
        'sql/rls-szenario-i4d.sql',
        'sql/rls-szenario-i4e.sql',
      ])
    : [];
  const eigene = zeilen.slice(zeilen.findIndex((z) => z.fall.startsWith('Neue Ereignistypen im Check')));

  it('Szenario liefert Fälle', () => {
    expect(eigene.length).toBeGreaterThan(60);
  });

  it.each(zeilen.map((z) => [z.fall, z] as const))('%s', (_fall, { erwartung, ergebnis }) => {
    if (erwartung === 'FEHLER') expect(ergebnis).toMatch(/^FEHLER /);
    else expect(ergebnis).toBe(erwartung);
  });
});
