// BE-33 (I4a): Import-Actions und Datenzugriff im Demo-Modus – Recht, Validierung (feldfehler), Signatur, Redirect.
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
/** Simuliert den Supabase-Modus nur für istDemoModus (Sitzung bleibt die Demo-Sitzung). */
let demoAus = false;
vi.mock('@/server/sitzung', async (original) => {
  const m = await original<typeof import('@/server/sitzung')>();
  return { ...m, istDemoModus: () => !demoAus && m.istDemoModus() };
});

import { IMPORT_MAX_BYTES, INITIAL_ACTION_STATE, type DemoRolle, type ImportDateiState, type ImportEntwurf } from '@/domain/types';
import { importBeispielLaden, importDateiLesen, importPruefen, importUebernehmen } from '@/server/actions';
import { holeImportKontext, holeImportProtokoll, listeImporte } from '@/server/data';
import { DEMO_BEREICH_IDS } from '@/server/repo/demo/daten';
import { DEMO_COOKIE } from '@/server/sitzung';

const als = (rolle: DemoRolle) => cookieJar.set(DEMO_COOKIE, { value: rolle });
const leer = INITIAL_ACTION_STATE as ImportDateiState;
async function fehlerVon(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    return (e as Error).message;
  }
  return 'kein Fehler';
}
const mitDatei = (name: string, inhalt: Uint8Array<ArrayBuffer> | string, extra: Record<string, string> = {}) => {
  const fd = new FormData();
  fd.set('datei', new File([typeof inhalt === 'string' ? new TextEncoder().encode(inhalt) : inhalt], name));
  for (const [k, v] of Object.entries(extra)) fd.set(k, v);
  return fd;
};
const entwurfForm = (entwurf: ImportEntwurf | string, zeilen: number[] = []) => {
  const fd = new FormData();
  fd.set('entwurfJson', typeof entwurf === 'string' ? entwurf : JSON.stringify(entwurf));
  for (const z of zeilen) fd.append('zeilen', String(z));
  return fd;
};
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

beforeEach(() => {
  cookieJar.clear();
  revalidiert.length = 0;
  demoAus = false;
  delete (globalThis as { __readyloopDemoRepository?: unknown }).__readyloopDemoRepository;
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
  vi.stubEnv('READYLOOP_DEMO', '');
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('IMPORT_SIGNATUR_SECRET', '');
});
afterEach(() => vi.unstubAllEnvs());

describe('importDateiLesen', () => {
  it('CSV → ok mit signierter Tabelle und Zuordnungsvorschlag; Kopfzeile wählbar', async () => {
    als('verantwortlicher');
    const r = await importDateiLesen(leer, mitDatei('C:\\Daten\\liste.csv', 'Titel\nInv.-Nr.;Bezeichnung\nL-1;Leiter\n', { kopfzeile: '2' }));
    expect(r.status, r.meldung).toBe('ok');
    expect(r.tabelle).toMatchObject({ dateiname: 'liste.csv', kopfzeile: 2, spalten: ['Inv.-Nr.', 'Bezeichnung'] });
    expect(r.zuordnung).toEqual({ inventarnummer: 0, bezeichnung: 1 });
  });

  it('feldfehler datei: fehlt, zu groß, falscher Typ (.xls), keine xlsx-Signatur', async () => {
    als('verantwortlicher');
    expect((await importDateiLesen(leer, new FormData())).feldfehler?.datei).toBeDefined();
    const gross = await importDateiLesen(leer, mitDatei('gross.csv', new Uint8Array(IMPORT_MAX_BYTES + 1).fill(65)));
    expect(gross.feldfehler?.datei?.[0]).toContain('größer als 5 MB');
    const xls = await importDateiLesen(leer, mitDatei('alt.xls', new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0, 0, 0, 0])));
    expect(xls.feldfehler?.datei?.[0]).toBe('Bitte als .xlsx oder .csv speichern.');
    const falsch = await importDateiLesen(leer, mitDatei('kaputt.xlsx', 'kein zip'));
    expect(falsch.status).toBe('fehler');
    expect(falsch.feldfehler?.datei).toBeDefined();
  });

  it('feldfehler kopfzeile außerhalb 1–20', async () => {
    als('admin');
    expect((await importDateiLesen(leer, mitDatei('a.csv', 'Bezeichnung\nLeiter\n', { kopfzeile: '21' }))).feldfehler?.kopfzeile).toBeDefined();
  });

  it.each(['sifa', 'pruefer', 'mitarbeiter'] as const)('%s → abgelehnt', async (rolle) => {
    als(rolle);
    expect((await importDateiLesen(leer, mitDatei('a.csv', 'Bezeichnung\nLeiter\n'))).meldung).toBe('Keine Berechtigung für diese Aktion.');
    expect((await importBeispielLaden(leer, new FormData())).meldung).toBe('Keine Berechtigung für diese Aktion.');
    expect((await importPruefen(leer, entwurfForm('{}'))).meldung).toBe('Keine Berechtigung für diese Aktion.');
    expect((await importUebernehmen(leer, entwurfForm('{}', [2]))).meldung).toBe('Keine Berechtigung für diese Aktion.');
  });

  it('ohne Sitzung → Login', async () => {
    expect(await fehlerVon(importDateiLesen(leer, new FormData()))).toBe('REDIRECT:/login');
  });
});

describe('importBeispielLaden', () => {
  it('Demo: Beispieldatei; außerhalb des Demo-Modus abgelehnt', async () => {
    als('verantwortlicher');
    expect((await importBeispielLaden(leer, new FormData())).tabelle?.zeilen).toHaveLength(14);
    demoAus = true;
    expect(await importBeispielLaden(leer, new FormData())).toEqual({ status: 'fehler', meldung: 'Die Beispieldatei gibt es nur im Demo-Modus.' });
  });
});

describe('importPruefen und importUebernehmen', () => {
  it('Prüfen liefert die Vorschau; unlesbares JSON und veränderte Tabelle werden abgelehnt', async () => {
    als('verantwortlicher');
    const e = await beispielEntwurf();
    const r = await importPruefen(leer, entwurfForm(e));
    expect(r.status).toBe('ok');
    expect(r.vorschau!.zaehler).toEqual({ gesamt: 14, bereit: 4, warnung: 3, fehler: 7 });
    // Dubletten stehen als Text in den Zeilenmeldungen (zusätzlich zur strukturierten Angabe)
    expect(r.vorschau!.zeilen.find((z) => z.nr === 4)!.meldungen.some((m) => m.text.includes('L-003'))).toBe(true);

    expect((await importPruefen(leer, entwurfForm('{kaputt'))).meldung).toBe('Importdaten unlesbar');
    const falsch = structuredClone(e);
    falsch.tabelle.zeilen[0]!.zellen[1] = 'Untergeschoben';
    expect(await importPruefen(leer, entwurfForm(falsch))).toEqual({
      status: 'fehler',
      meldung: 'Die Importdaten wurden verändert. Bitte Datei neu hochladen.',
    });
  });

  it('Übernehmen: zeilen leer → feldfehler; Erfolg → revalidate und Redirect auf /import/{id}; Protokoll lesbar', async () => {
    als('verantwortlicher');
    const e = await beispielEntwurf();
    expect((await importUebernehmen(leer, entwurfForm(e))).feldfehler?.zeilen).toEqual(['Bitte mindestens eine Zeile auswählen.']);
    const fehler = await importUebernehmen(leer, entwurfForm(e, [2, 4]));
    expect(fehler.status).toBe('fehler');
    expect(fehler.vorschau).toBeDefined();

    const ziel = await fehlerVon(importUebernehmen(leer, entwurfForm(e, [2, 3, 5, 15])));
    expect(ziel).toMatch(/^REDIRECT:\/import\/[0-9a-f-]{36}$/);
    expect(revalidiert).toEqual(['/geraete', '/import/verlauf']);
    const id = ziel.split('/').pop()!;
    const p = (await holeImportProtokoll(id))!;
    expect(p.import.angelegt).toBe(4);
    expect(p.geraete).toHaveLength(4);
    expect((await listeImporte()).map((i) => i.id)).toEqual([id]);

    // gleicher Entwurf erneut: alle Inventarnummern gibt es jetzt → nichts angelegt
    const zweit = await importUebernehmen(leer, entwurfForm(e, [2]));
    expect(zweit.status).toBe('fehler');

    als('sifa');
    expect(await holeImportProtokoll(id)).toBeNull();
    expect(await fehlerVon(listeImporte())).toBe('NOT_FOUND');
    als('admin');
    expect((await holeImportProtokoll(id))!.import.id).toBe(id);
    expect(await holeImportProtokoll('kein-uuid')).toBeNull();
  });
});

describe('Datenzugriff', () => {
  it('holeImportKontext: ADM/VER ok, SIF/PRF/MA → 404', async () => {
    als('verantwortlicher');
    expect(await holeImportKontext()).toMatchObject({ eingerichtet: true, beispielVerfuegbar: true });
    for (const rolle of ['sifa', 'pruefer', 'mitarbeiter'] as const) {
      als(rolle);
      expect(await fehlerVon(holeImportKontext())).toBe('NOT_FOUND');
    }
  });
});
