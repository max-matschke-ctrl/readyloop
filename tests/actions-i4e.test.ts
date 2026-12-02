// BE-54/BE-55/BE-57: Server Actions I4e (Demo) – Ausmustern, Rücknahme, Sperren (US-62, US-63), Stammdaten (US-64),
// Aufbewahrung (US-65), Hosting-Hinweis beim Upload (Q-104).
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
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }));

import { heuteBerlin } from '@/domain/datum';
import { AUSGEMUSTERT_FEHLER, HOSTING_UPLOAD_HINWEIS, INITIAL_ACTION_STATE, type DemoRolle } from '@/domain/types';
import {
  anlassErfassen,
  aufbewahrungSetzen,
  dokumentHochladen,
  etikettErneuern,
  fristFreigeben,
  geraetAusmustern,
  geraetReaktivieren,
  geraetVerschieben,
  mangelErfassen,
  mangelKenntnisNehmen,
  mangelMelden,
  nachweisErfassen,
  prueferZuweisen,
  stammdatenSpeichern,
} from '@/server/actions';
import { holeAufbewahrung, holeGeraetDetail, listeGeraete } from '@/server/data';
import { platzhalterPdf } from '@/server/pdf';
import { DEMO_BENUTZER_IDS, DEMO_BEREICH_IDS, DEMO_ORG_ID } from '@/server/repo/demo/daten';
import { demoRepository, demoStandVon } from '@/server/repo/demo/repository';
import { DEMO_COOKIE } from '@/server/sitzung';

const als = (rolle: DemoRolle) => cookieJar.set(DEMO_COOKIE, { value: rolle });
const form = (werte: Record<string, string | Blob | string[]>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(werte)) {
    if (Array.isArray(v)) for (const x of v) fd.append(k, x);
    else fd.set(k, v);
  }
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
const geraetRoh = (inv: string) => demoStandVon(demoRepository(heuteBerlin())).geraete.find((g) => g.inventarnummer === inv)!;
const pdfDatei = (name = 'anleitung.pdf') => new File([new Uint8Array(platzhalterPdf('Anleitung'))], name, { type: 'application/pdf' });
const GRUND = 'Leiter irreparabel beschädigt';

beforeEach(() => {
  cookieJar.clear();
  delete (globalThis as { __readyloopDemoRepository?: unknown }).__readyloopDemoRepository;
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
  vi.stubEnv('READYLOOP_DEMO', '');
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('VERCEL', '');
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

describe('geraetAusmustern / geraetReaktivieren (US-62)', () => {
  it('ohne Checkbox → Feldfehler; VER Lager für Produktion abgelehnt; SIF ohne Recht', async () => {
    als('verantwortlicher');
    const ohne = await geraetAusmustern(INITIAL_ACTION_STATE, form({ geraetId: geraetRoh('L-008').id, begruendung: GRUND }));
    expect(ohne.status).toBe('fehler');
    expect(ohne.feldfehler?.bestaetigt?.length).toBeGreaterThan(0);
    const kurz = await geraetAusmustern(INITIAL_ACTION_STATE, form({ geraetId: geraetRoh('L-008').id, begruendung: 'kaputt', bestaetigt: 'on' }));
    expect(kurz.feldfehler?.begruendung?.length).toBeGreaterThan(0);
    expect(await geraetAusmustern(INITIAL_ACTION_STATE, form({ geraetId: geraetRoh('P-005').id, begruendung: GRUND, bestaetigt: 'on' })))
      .toMatchObject({ status: 'fehler' });
    als('sifa');
    expect(await geraetAusmustern(INITIAL_ACTION_STATE, form({ geraetId: geraetRoh('L-008').id, begruendung: GRUND, bestaetigt: 'on' })))
      .toEqual({ status: 'fehler', meldung: 'Keine Berechtigung für diese Aktion.' });
  });

  it('VER mustert aus; Rücknahme nur ADM → „außer Betrieb“', async () => {
    als('verantwortlicher');
    const id = geraetRoh('L-008').id;
    expect(await geraetAusmustern(INITIAL_ACTION_STATE, form({ geraetId: id, begruendung: GRUND, bestaetigt: 'on' })))
      .toEqual({ status: 'ok', meldung: 'Gerät ausgemustert', id });
    expect((await holeGeraetDetail(id))?.darfReaktivieren).toBe(false);
    expect(await geraetReaktivieren(INITIAL_ACTION_STATE, form({ geraetId: id, begruendung: 'Versehentlich ausgemustert' })))
      .toEqual({ status: 'fehler', meldung: 'Keine Berechtigung für diese Aktion.' });
    als('admin');
    expect((await holeGeraetDetail(id))?.darfReaktivieren).toBe(true);
    expect(await geraetReaktivieren(INITIAL_ACTION_STATE, form({ geraetId: id, begruendung: 'Versehentlich ausgemustert' })))
      .toEqual({ status: 'ok', meldung: 'Ausmusterung zurückgenommen – Gerät ist außer Betrieb', id });
    expect(geraetRoh('L-008').betriebsstatus).toBe('ausser_betrieb');
  });
});

describe('Sperren am ausgemusterten L-008 (US-63, F-80)', () => {
  beforeEach(async () => {
    als('admin');
    const r = await geraetAusmustern(INITIAL_ACTION_STATE, form({ geraetId: geraetRoh('L-008').id, begruendung: GRUND, bestaetigt: 'on' }));
    expect(r.status).toBe('ok');
  });
  const gesperrt = { status: 'fehler', meldung: AUSGEMUSTERT_FEHLER };

  it('/geraete ohne L-008, mit Filter ausgemustert mit L-008', async () => {
    als('sifa');
    expect((await listeGeraete()).map((e) => e.geraet.inventarnummer)).not.toContain('L-008');
    expect((await listeGeraete({ ausgemustert: true })).map((e) => e.geraet.inventarnummer)).toContain('L-008');
  });

  it('alle schreibenden Actions → „Das Gerät ist ausgemustert.“', async () => {
    const g = geraetRoh('L-008');
    const pruefart = demoStandVon(demoRepository(heuteBerlin())).pruefarten.find((p) => p.geraetId === g.id)!.id;
    const heute = heuteBerlin();
    als('verantwortlicher');
    expect(await nachweisErfassen(INITIAL_ACTION_STATE, form({
      geraetPruefartId: pruefart, pruefdatum: heute, ergebnis: 'ohne_maengel', pruefumfang: 'Wiederkehrende Prüfung',
      prueferName: 'Tobias Berger', unterschriftImPdf: 'on', pdf: pdfDatei('b.pdf'),
    }))).toMatchObject(gesperrt);
    expect(await anlassErfassen(INITIAL_ACTION_STATE, form({
      geraetId: g.id, art: 'unfall_schadensfall', datum: heute, beschreibung: 'Leiter umgefallen', geraetPruefartIds: [pruefart],
    }))).toMatchObject(gesperrt);
    expect(await fristFreigeben(INITIAL_ACTION_STATE, form({
      modus: 'gbu', geraetPruefartId: pruefart, monate: '12', fundstelle: 'GBU 2026', begruendung: 'Begründung ausreichend lang',
    }))).toMatchObject(gesperrt);
    expect(await prueferZuweisen(INITIAL_ACTION_STATE, form({ geraetPruefartId: pruefart, prueferId: DEMO_BENUTZER_IDS.tobias }))).toMatchObject(gesperrt);
    expect(await mangelErfassen(INITIAL_ACTION_STATE, form({
      geraetId: g.id, beschreibung: 'Holm verbogen', schwere: 'erheblich', termin: '2099-01-01', verantwortlichId: DEMO_BENUTZER_IDS.marco,
    }))).toMatchObject(gesperrt);
    expect(await etikettErneuern(INITIAL_ACTION_STATE, form({ geraetId: g.id, bestaetigung: 'on' }))).toMatchObject(gesperrt);
    expect(await stammdatenSpeichern(INITIAL_ACTION_STATE, form({
      geraetId: g.id, bezeichnung: 'Leiter alt', inventarnummer: 'L-008', hersteller: '', typ: '', seriennummer: '', baujahr: '', einsatzort: '',
      kategorie: 'wechselnd',
    }))).toMatchObject(gesperrt);
    expect(await dokumentHochladen(INITIAL_ACTION_STATE, form({ geraetId: g.id, titel: 'Betriebsanleitung', datei: pdfDatei() }))).toMatchObject(gesperrt);
    als('admin');
    expect(await geraetVerschieben(INITIAL_ACTION_STATE, form({ geraetId: g.id, bereichId: DEMO_BEREICH_IDS.produktion, begruendung: 'Umzug' }))).toMatchObject(gesperrt);
    als('mitarbeiter');
    expect(await mangelMelden(INITIAL_ACTION_STATE, form({ geraetId: g.id, schwere: 'gering', beschreibung: 'Fußkappe fehlt' }))).toMatchObject(gesperrt);
  });

  it('offener Mangel lässt sich weiter zur Kenntnis nehmen', async () => {
    // Mangel vor dem Ausmustern anlegen: Rücknahme, Mangel, erneut ausmustern
    als('admin');
    const id = geraetRoh('L-008').id;
    await geraetReaktivieren(INITIAL_ACTION_STATE, form({ geraetId: id, begruendung: 'Mangel noch erfassen' }));
    als('verantwortlicher');
    expect(await fehlerVon(mangelErfassen(INITIAL_ACTION_STATE, form({
      geraetId: id, beschreibung: 'Holm verbogen', schwere: 'erheblich', termin: '2099-01-01', verantwortlichId: DEMO_BENUTZER_IDS.marco,
    })))).toMatch(/^REDIRECT:\/maengel\//);
    await geraetAusmustern(INITIAL_ACTION_STATE, form({ geraetId: id, begruendung: GRUND, bestaetigt: 'on' }));
    const m = demoStandVon(demoRepository(heuteBerlin())).maengel.find((x) => x.geraetId === id && x.status === 'offen')!;
    expect(await mangelKenntnisNehmen(INITIAL_ACTION_STATE, form({ mangelId: m.id, verantwortlichId: DEMO_BENUTZER_IDS.marco, termin: '2099-01-01' })))
      .toMatchObject({ status: 'ok' });
  });
});

describe('stammdatenSpeichern (US-64)', () => {
  const felder = (inv: string, teil: Record<string, string> = {}) => {
    const g = geraetRoh(inv);
    return form({
      geraetId: g.id, bezeichnung: g.bezeichnung, inventarnummer: g.inventarnummer ?? '', hersteller: g.hersteller ?? '', typ: g.typ ?? '',
      seriennummer: g.seriennummer ?? '', baujahr: g.baujahr === null ? '' : String(g.baujahr), einsatzort: g.einsatzort ?? '',
      kategorie: g.kategorie, ...teil,
    });
  };
  it('Bezeichnung geändert → Redirect mit gespeichert=1&etikett=1', async () => {
    als('verantwortlicher');
    const id = geraetRoh('L-003').id;
    expect(await fehlerVon(stammdatenSpeichern(INITIAL_ACTION_STATE, felder('L-003', { bezeichnung: 'Palettenregal A' }))))
      .toBe(`REDIRECT:/geraete/${id}?gespeichert=1&etikett=1`);
  });
  it('Hersteller geändert → ohne etikett; Dublette und keine Änderung als Fehler', async () => {
    als('admin');
    const id = geraetRoh('L-003').id;
    expect(await fehlerVon(stammdatenSpeichern(INITIAL_ACTION_STATE, felder('L-003', { hersteller: 'Schäfer' }))))
      .toBe(`REDIRECT:/geraete/${id}?gespeichert=1`);
    expect((await stammdatenSpeichern(INITIAL_ACTION_STATE, felder('L-008', { inventarnummer: 'l 003' }))).feldfehler?.inventarnummer)
      .toEqual(['Diese Inventarnummer gibt es schon.']);
    expect(await stammdatenSpeichern(INITIAL_ACTION_STATE, felder('L-008'))).toEqual({ status: 'fehler', meldung: 'Keine Änderung.' });
  });
  it('SIF, PRF, MA → keine Berechtigung', async () => {
    for (const rolle of ['sifa', 'pruefer', 'mitarbeiter'] as const) {
      als(rolle);
      expect(await stammdatenSpeichern(INITIAL_ACTION_STATE, felder('L-003', { bezeichnung: 'Regal' })))
        .toEqual({ status: 'fehler', meldung: 'Keine Berechtigung für diese Aktion.' });
    }
  });
});

describe('aufbewahrungSetzen (US-65)', () => {
  it('ADM: 10 Jahre, unbegrenzt; 0/31 Feldfehler; SIF/VER keine Seite und keine Action', async () => {
    als('admin');
    expect((await holeAufbewahrung()).jahre).toBeNull();
    expect(await aufbewahrungSetzen(INITIAL_ACTION_STATE, form({ modus: 'jahre', jahre: '10' })))
      .toEqual({ status: 'ok', meldung: 'Gespeichert: Nachfrist 10 Jahre.' });
    expect((await holeAufbewahrung()).jahre).toBe(10);
    for (const j of ['0', '31']) {
      expect((await aufbewahrungSetzen(INITIAL_ACTION_STATE, form({ modus: 'jahre', jahre: j }))).feldfehler?.jahre?.length).toBeGreaterThan(0);
    }
    expect(await aufbewahrungSetzen(INITIAL_ACTION_STATE, form({ modus: 'unbegrenzt', jahre: '' })))
      .toEqual({ status: 'ok', meldung: 'Gespeichert: Nachweise werden unbegrenzt aufbewahrt.' });
    const e = (await demoRepository(heuteBerlin()).listeEreignisse(DEMO_ORG_ID)).filter((x) => x.typ === 'aufbewahrung_eingestellt');
    expect(e.map((x) => x.daten)).toEqual([{ alt: null, neu: 10 }, { alt: 10, neu: null }]);
    for (const rolle of ['sifa', 'verantwortlicher'] as const) {
      als(rolle);
      expect(await fehlerVon(holeAufbewahrung())).toBe('NOT_FOUND');
      expect(await aufbewahrungSetzen(INITIAL_ACTION_STATE, form({ modus: 'jahre', jahre: '5' })))
        .toEqual({ status: 'fehler', meldung: 'Keine Berechtigung für diese Aktion.' });
    }
  });
});

describe('dokumentHochladen: Hosting-Grenze (Q-104)', () => {
  it('auf Vercel > 4,5 MB → Feldfehler datei mit HOSTING_UPLOAD_HINWEIS; lokal erlaubt', async () => {
    als('verantwortlicher');
    const id = geraetRoh('L-003').id;
    const gross = new Uint8Array(5 * 1024 * 1024);
    gross.set(platzhalterPdf('gross'));
    vi.stubEnv('VERCEL', '1');
    const r = await dokumentHochladen(INITIAL_ACTION_STATE, form({ geraetId: id, titel: 'Betriebsanleitung', datei: new File([gross], 'gross.pdf', { type: 'application/pdf' }) }));
    expect(r).toMatchObject({ status: 'fehler', feldfehler: { datei: [HOSTING_UPLOAD_HINWEIS] } });
    vi.stubEnv('VERCEL', '');
    const ok = await dokumentHochladen(INITIAL_ACTION_STATE, form({ geraetId: id, titel: 'Betriebsanleitung', datei: new File([gross], 'gross.pdf', { type: 'application/pdf' }) }));
    expect(ok).toMatchObject({ status: 'ok', meldung: 'Betriebsanleitung gespeichert' });
  });
});
