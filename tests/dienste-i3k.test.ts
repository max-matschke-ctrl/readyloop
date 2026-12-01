// BE-29 (I3K): Kern-Felder über die Demo-Dienste, Regression F-48 (Übernahme bei unbekanntem Prüfdatum), statischer SQL-Test.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { kompaktAussagen, kompaktTexte, unklarHinweis } from '@/domain/kompakt';
import { UEBERNAHME_HINWEIS_LABEL, type DemoRolle, type Sitzung } from '@/domain/types';
import { sitzungFuerDemoRolle } from '@/server/dienste';
import { geraetUebernehmen, holeTokenSeite, listeMeineGeraete, mangelMelden, sucheGeraete } from '@/server/dienste-mitarbeiter';
import { DEMO_ORG_ID } from '@/server/repo/demo/daten';
import { erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';

const HEUTE = '2026-11-19';
const JETZT = new Date('2026-11-19T10:00:00Z');
const ZEIT = { heute: HEUTE, jetzt: JETZT };
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
let repo: DemoRepository;
beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
});

const sitzung = async (rolle: DemoRolle): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;
const jonas = () => sitzung('mitarbeiter');
const idVon = async (inv: string) => (await repo.listeGeraete(DEMO_ORG_ID)).find((g) => g.inventarnummer === inv)!.id;
const token = (inv: string) => `demo${inv.replace('-', '')}`.padEnd(22, 'x');

describe('Status-Kern I3K: offeneMaengel und gefaehrlicherMangelOffen', () => {
  it('holeTokenSeite (anonym) für L-001 liefert beide Felder', async () => {
    const s = (await holeTokenSeite(null, repo, ZEIT, token('L-001')))!;
    expect(typeof s.ansicht.offeneMaengel).toBe('number');
    expect(typeof s.ansicht.gefaehrlicherMangelOffen).toBe('boolean');
    expect(kompaktTexte(kompaktAussagen(s.ansicht)).nutzung).toBe('Nicht verwenden – Prüfung überfällig');
  });

  it('gefährlicher Mangel an L-002 durch Demo-MA → gefaehrlicherMangelOffen, nicht_verwenden; anonym ohne UUID', async () => {
    const vorher = (await holeTokenSeite(null, repo, ZEIT, token('L-002')))!.ansicht;
    expect(vorher.gefaehrlicherMangelOffen).toBe(false);
    const r = await mangelMelden(await jonas(), repo, { geraetId: await idVon('L-002'), schwere: 'gefaehrlich', beschreibung: 'Bremse greift nicht' }, ZEIT);
    expect(r.ok).toBe(true);

    const s = (await holeTokenSeite(null, repo, ZEIT, token('L-002')))!;
    expect(s.ansicht).toMatchObject({ gefaehrlicherMangelOffen: true, nutzung: 'nicht_verwenden', offeneMaengel: vorher.offeneMaengel + 1 });
    const a = kompaktAussagen(s.ansicht);
    expect(a).toMatchObject({ nutzungGrund: 'gefaehrlicher_mangel', maengel: { art: 'gefaehrlich' }, pruefung: { art: 'geprueft_bis' } });
    const text = JSON.stringify(s);
    expect(text).not.toMatch(UUID);
    expect(text).not.toContain('Bremse greift nicht');

    const kurz = (await listeMeineGeraete(await jonas(), repo, HEUTE)).find((g) => g.inventarnummer === 'L-002')!;
    expect(kurz).toMatchObject({ gefaehrlicherMangelOffen: true, nutzung: 'nicht_verwenden', offeneMaengel: s.ansicht.offeneMaengel });
  });
});

describe('Regression F-48: Übernahme bei unbekanntem Prüfdatum', () => {
  it('P-005 (wechselnd, unbekannt) → Hinweis „Prüfdatum unbekannt“ und Übernahme ok', async () => {
    const k = (await sucheGeraete(await jonas(), repo, HEUTE, 'Kabeltrommel')).find((g) => g.inventarnummer === 'P-005')!;
    expect(k).toMatchObject({ kategorie: 'wechselnd', nutzung: 'unklar', uebernahmeHinweis: null });
    expect(unklarHinweis(kompaktAussagen(k))).toBe('Prüfdatum unbekannt. Vor der Nutzung beim Verantwortlichen nachfragen.');
    const r = await geraetUebernehmen(await jonas(), repo, { geraetId: await idVon('P-005') }, ZEIT);
    expect(r.ok).toBe(true);
  });
  it('L-001 (überfällig) → Fehler nicht verwenden', async () => {
    const r = await geraetUebernehmen(await jonas(), repo, { geraetId: await idVon('L-001') }, ZEIT);
    expect(r).toEqual({ ok: false, fehler: UEBERNAHME_HINWEIS_LABEL.nicht_verwenden });
  });
});

describe('Regression F-48 (SQL, statisch)', () => {
  const MIGRATIONEN = path.resolve(__dirname, '../supabase/migrations');
  const dateien = readdirSync(MIGRATIONEN)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  /** Rumpf der zuletzt definierten Funktion (create [or replace] function name(… bis zum schließenden $$). */
  function letzteDefinition(name: string): string {
    const muster = new RegExp(`create\\s+(?:or\\s+replace\\s+)?function\\s+${name.replace('.', '\\.')}\\s*\\([\\s\\S]*?\\$\\$([\\s\\S]*?)\\$\\$`, 'gi');
    let letzte: string | null = null;
    for (const f of dateien) {
      const sql = readFileSync(path.join(MIGRATIONEN, f), 'utf8');
      for (const m of sql.matchAll(muster)) letzte = m[1];
    }
    if (letzte === null) throw new Error(`${name} nicht gefunden`);
    return letzte;
  }

  it('app.geraet_nicht_verwenden sperrt nicht bei letzte_pruefung is null', () => {
    const rumpf = letzteDefinition('app.geraet_nicht_verwenden');
    expect(rumpf).toContain('betriebsstatus');
    expect(rumpf).not.toMatch(/letzte_pruefung\s+is\s+null/i);
  });
  it('public.uebernahme_starten ruft app.geraet_nicht_verwenden auf', () => {
    expect(letzteDefinition('public.uebernahme_starten')).toMatch(/app\.geraet_nicht_verwenden\s*\(/);
  });
});
