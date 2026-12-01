// BE-39 (I4b): KI-Actions und Datenzugriff im Demo-Modus (Fake-Adapter) – Recht, Validierung, Verfügbarkeit, Limit.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const cookieJar = new Map<string, { value: string }>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name)!.value } : undefined),
    getAll: () => [...cookieJar.entries()].map(([name, v]) => ({ name, value: v.value })),
    set: (name: string, value: string) => cookieJar.set(name, { value }),
    delete: (arg: string | { name: string }) => cookieJar.delete(typeof arg === 'string' ? arg : arg.name),
  }),
}));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
  notFound: () => {
    throw new Error('NOT_FOUND');
  },
}));
const revalidiert: string[] = [];
vi.mock('next/cache', () => ({ revalidatePath: (p: string) => revalidiert.push(p) }));

import { INITIAL_ACTION_STATE, type ActionState, type DemoRolle, type ImportDateiState, type ImportEntwurf } from '@/domain/types';
import { importBeispielLaden, kiDokumentLesen, kiImportEinstellen, kiSpaltenVorschlagen } from '@/server/actions';
import { holeImportKontext, holeKiStatus } from '@/server/data';
import { demoKiAdapter } from '@/server/ki/index';
import { DEMO_BEREICH_IDS } from '@/server/repo/demo/daten';
import { DEMO_COOKIE } from '@/server/sitzung';

const PDF = new Uint8Array(readFileSync(path.resolve(__dirname, 'fixtures/import/liste-mit-text.pdf')));
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1]);
const als = (rolle: DemoRolle) => cookieJar.set(DEMO_COOKIE, { value: rolle });
const leer = INITIAL_ACTION_STATE as ImportDateiState;
const form = (felder: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(felder)) fd.set(k, v);
  return fd;
};
const mitDatei = (name: string, inhalt: Uint8Array<ArrayBuffer>, extra: Record<string, string> = {}) => {
  const fd = form(extra);
  fd.set('datei', new File([inhalt], name));
  return fd;
};
async function fehlerVon(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    return (e as Error).message;
  }
  return 'kein Fehler';
}
async function beispielEntwurf(): Promise<ImportEntwurf> {
  const d = await importBeispielLaden(leer, new FormData());
  expect(d.status).toBe('ok');
  return {
    tabelle: d.tabelle!,
    zuordnung: d.zuordnung!,
    vorgaben: { bereichId: DEMO_BEREICH_IDS.lager, kategorie: null, geraetegruppe: null, pruefartBezeichnung: null, herstellerfristBestaetigt: false, herstellerfristQuelle: null },
    ueberschreibungen: [],
  };
}
const einschalten = async () => {
  als('admin');
  const r = await kiImportEinstellen(INITIAL_ACTION_STATE as ActionState, form({ aktiv: 'ja', zustimmung: 'on' }));
  expect(r).toEqual({ status: 'ok', meldung: 'KI-Import eingeschaltet' });
};

beforeEach(() => {
  cookieJar.clear();
  revalidiert.length = 0;
  delete (globalThis as { __readyloopDemoRepository?: unknown }).__readyloopDemoRepository;
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
  vi.stubEnv('READYLOOP_DEMO', '');
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('IMPORT_SIGNATUR_SECRET', '');
  vi.stubEnv('ANTHROPIC_API_KEY', '');
});
afterEach(() => vi.unstubAllEnvs());

describe('kiImportEinstellen (F-58, US-51)', () => {
  it('ADM ohne Zustimmung → Feldfehler; mit → ok + revalidate; aus ohne Checkbox', async () => {
    als('admin');
    const ohne = await kiImportEinstellen(INITIAL_ACTION_STATE as ActionState, form({ aktiv: 'ja' }));
    expect(ohne).toMatchObject({ status: 'fehler', feldfehler: { zustimmung: ['Bitte bestätigen Sie den Text.'] } });
    await einschalten();
    expect(revalidiert).toEqual(['/admin/ki', '/import']);
    expect((await holeKiStatus())!.verfuegbar).toBe(true);
    expect(await kiImportEinstellen(INITIAL_ACTION_STATE as ActionState, form({ aktiv: 'nein' }))).toEqual({ status: 'ok', meldung: 'KI-Import ausgeschaltet' });
    expect((await holeKiStatus())!.verfuegbar).toBe(false);
  });

  it('VER und SIF → abgelehnt; ungültiger Wert → Validierungsfehler', async () => {
    als('verantwortlicher');
    expect(await kiImportEinstellen(INITIAL_ACTION_STATE as ActionState, form({ aktiv: 'ja', zustimmung: 'on' }))).toMatchObject({ status: 'fehler' });
    als('sifa');
    expect(await kiImportEinstellen(INITIAL_ACTION_STATE as ActionState, form({ aktiv: 'ja', zustimmung: 'on' }))).toMatchObject({ status: 'fehler' });
    als('admin');
    expect(await kiImportEinstellen(INITIAL_ACTION_STATE as ActionState, form({ aktiv: 'vielleicht' }))).toMatchObject({ status: 'fehler', feldfehler: { aktiv: expect.any(Array) } });
    als('admin');
    expect((await holeKiStatus())!.verfuegbar).toBe(false);
  });

  it('ohne Sitzung → Login', async () => {
    expect(await fehlerVon(kiImportEinstellen(INITIAL_ACTION_STATE as ActionState, form({ aktiv: 'nein' })))).toBe('REDIRECT:/login');
  });
});

describe('kiSpaltenVorschlagen / kiDokumentLesen (F-60, US-52, US-53)', () => {
  it('ohne Einschaltung abgelehnt; Kontext ki.verfuegbar = false', async () => {
    als('verantwortlicher');
    expect((await holeImportKontext()).ki).toMatchObject({ modus: 'fake', verfuegbar: false });
    const e = await beispielEntwurf();
    expect(await kiSpaltenVorschlagen(leer, form({ entwurfJson: JSON.stringify(e) }))).toEqual({ status: 'fehler', meldung: 'Der KI-Import ist nicht eingeschaltet.' });
  });

  it('VER nach Einschaltung: Spaltenvorschlag ohne Namen an den Fake, Ergebnis mit Konfidenz', async () => {
    await einschalten();
    als('verantwortlicher');
    expect((await holeImportKontext()).ki!.verfuegbar).toBe(true);
    const e = await beispielEntwurf();
    const r = await kiSpaltenVorschlagen(leer, form({ entwurfJson: JSON.stringify(e) }));
    expect(r.status, r.meldung).toBe('ok');
    expect(r.tabelle!.quelle).toBe('ki_tabelle');
    expect(r.zuordnungKonfidenz).toBeDefined();
    expect(JSON.stringify(demoKiAdapter().letzteEingabe())).not.toMatch(/Erika Musterfrau|Marco Lindner|Verantwortlicher/);
    expect((await holeImportKontext()).ki!.aufrufeHeute).toBe(1);
  });

  it('kaputtes entwurfJson → Strukturfehler; PRF → keine Berechtigung', async () => {
    await einschalten();
    als('verantwortlicher');
    expect(await kiSpaltenVorschlagen(leer, form({ entwurfJson: '{' }))).toMatchObject({ status: 'fehler', meldung: 'Importdaten unlesbar' });
    als('pruefer');
    expect(await kiSpaltenVorschlagen(leer, form({ entwurfJson: '{}' }))).toEqual({ status: 'fehler', meldung: 'Keine Berechtigung für diese Aktion.' });
  });

  it('PDF → Tabelle ki_dokument; Foto ohne Bestätigung → Feldfehler; mit → ok; keine Datei → Feldfehler', async () => {
    await einschalten();
    als('verantwortlicher');
    const pdf = await kiDokumentLesen(leer, mitDatei('liste.pdf', PDF));
    expect(pdf.status, pdf.meldung).toBe('ok');
    expect(pdf.tabelle).toMatchObject({ quelle: 'ki_dokument', dateiTyp: 'pdf' });
    const ohne = await kiDokumentLesen(leer, mitDatei('foto.jpg', JPEG));
    expect(ohne.feldfehler).toEqual({ keineNamenBestaetigt: ['Bitte bestätigen Sie, dass nur das Typenschild zu sehen ist.'] });
    const mit = await kiDokumentLesen(leer, mitDatei('foto.jpg', JPEG, { keineNamenBestaetigt: 'on' }));
    expect(mit.status, mit.meldung).toBe('ok');
    expect(mit.tabelle!.dateiTyp).toBe('bild');
    expect(await kiDokumentLesen(leer, form({}))).toMatchObject({ status: 'fehler', feldfehler: { datei: expect.any(Array) } });
    expect((await holeImportKontext()).ki!.aufrufeHeute).toBe(2);
  });
});
