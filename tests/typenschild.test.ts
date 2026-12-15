// Typenschild-Foto lesen: Action (Rechte, Einwilligung, Demo-Adapter) und Komponenten (Server-Rendering).
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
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
  useRouter: () => ({ refresh: () => undefined, replace: () => undefined, push: () => undefined }),
}));
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }));
vi.mock('@/server/nach-antwort', () => ({ nachDerAntwort: () => undefined }));

import { GeraetAnlegenForm } from '@/components/GeraetAnlegenForm';
import { GeraetVorschlagenForm } from '@/components/GeraetVorschlagenForm';
import { TypenschildAuslesen } from '@/components/TypenschildAuslesen';
import { KI_BILD_MAX_BYTES, KI_MAX_AUFRUFE_MA_TAG, KI_MAX_AUFRUFE_TAG, INITIAL_ACTION_STATE, type ActionState, type Bereich, type DemoRolle, type TypenschildState } from '@/domain/types';
import { kiImportEinstellen, typenschildLesen } from '@/server/actions';
import { TYPENSCHILD_MELDUNG } from '@/server/dienste-ki';
import { demoKiAdapter } from '@/server/ki/index';
import { DEMO_COOKIE } from '@/server/sitzung';

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1]);
const als = (rolle: DemoRolle) => cookieJar.set(DEMO_COOKIE, { value: rolle });
const leer = INITIAL_ACTION_STATE as TypenschildState;
const foto = (inhalt: Uint8Array<ArrayBuffer> = JPEG, extra: Record<string, string> = { keineNamenBestaetigt: 'on' }) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(extra)) fd.set(k, v);
  fd.set('datei', new File([inhalt], 'typenschild.jpg'));
  return fd;
};
const einschalten = async () => {
  als('admin');
  const fd = new FormData();
  fd.set('aktiv', 'ja');
  fd.set('zustimmung', 'on');
  expect((await kiImportEinstellen(INITIAL_ACTION_STATE as ActionState, fd)).status).toBe('ok');
};

beforeEach(() => {
  cookieJar.clear();
  delete (globalThis as { __readyloopDemoRepository?: unknown }).__readyloopDemoRepository;
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
  vi.stubEnv('READYLOOP_DEMO', '');
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('ANTHROPIC_API_KEY', '');
});
afterEach(() => vi.unstubAllEnvs());

describe('typenschildLesen (Action)', () => {
  it('ohne Einwilligung: Handmeldung, kein KI-Aufruf', async () => {
    als('mitarbeiter');
    const vorher = demoKiAdapter().aufrufe();
    const r = await typenschildLesen(leer, foto());
    expect(r).toEqual({ status: 'fehler', kiAus: true, meldung: 'Automatisches Ausfüllen ist nicht eingeschaltet. Bitte Felder von Hand ausfüllen.' });
    expect(demoKiAdapter().aufrufe()).toBe(vorher);
  });

  it('Mitarbeiter und Verantwortlicher nach Einwilligung: genau ein Gerät, nur fünf Felder, keine Frist', async () => {
    await einschalten();
    for (const rolle of ['mitarbeiter', 'verantwortlicher', 'admin'] as const) {
      als(rolle);
      const r = await typenschildLesen(leer, foto());
      expect(r.status, r.meldung).toBe('ok');
      expect(Object.keys(r.felder!).sort()).toEqual(['baujahr', 'bezeichnung', 'hersteller', 'seriennummer', 'typ']);
      expect(r.felder).toMatchObject({ hersteller: 'Beispiel GmbH', typ: 'ABS 18', baujahr: 2022 });
      expect(r).not.toHaveProperty('tabelle');
      expect(JSON.stringify(r)).not.toMatch(/frist|letztePruefung/i);
    }
    expect(demoKiAdapter().letzteEingabe()).toMatchObject({ art: 'bild', mime: 'image/jpeg' });
  });

  it('Rechte: Prüfer ohne geraet.vorschlagen/anlegen abgelehnt, ohne Sitzung Login', async () => {
    await einschalten();
    als('pruefer');
    expect(await typenschildLesen(leer, foto())).toEqual({ status: 'fehler', meldung: 'Keine Berechtigung für diese Aktion.' });
    cookieJar.clear();
    await expect(typenschildLesen(leer, foto())).rejects.toThrow('REDIRECT:/login');
  });

  it('Teilkontingent: Mitarbeiter höchstens KI_MAX_AUFRUFE_MA_TAG je Tag, das Büro behält den Rest', async () => {
    await einschalten();
    als('mitarbeiter');
    for (let i = 0; i < KI_MAX_AUFRUFE_MA_TAG; i++) expect((await typenschildLesen(leer, foto())).status).toBe('ok');
    const voll = await typenschildLesen(leer, foto());
    expect(voll).toEqual({ status: 'fehler', meldung: TYPENSCHILD_MELDUNG.limitMitarbeiter });
    expect(voll.meldung).toContain('Tageskontingent');
    als('verantwortlicher');
    for (let i = KI_MAX_AUFRUFE_MA_TAG; i < KI_MAX_AUFRUFE_TAG; i++) expect((await typenschildLesen(leer, foto())).status).toBe('ok');
    expect(await typenschildLesen(leer, foto())).toEqual({ status: 'fehler', meldung: TYPENSCHILD_MELDUNG.limit });
  });

  it('Bestätigung Pflicht; Magic Bytes; Größe; fehlende Datei', async () => {
    await einschalten();
    als('mitarbeiter');
    expect(await typenschildLesen(leer, foto(JPEG, {}))).toMatchObject({ status: 'fehler', feldfehler: { keineNamenBestaetigt: expect.any(Array) } });
    const text = new Uint8Array(32).fill(65);
    expect(await typenschildLesen(leer, foto(text))).toMatchObject({ status: 'fehler', feldfehler: { datei: expect.any(Array) } });
    const gross = new Uint8Array(KI_BILD_MAX_BYTES + 1);
    gross.set(JPEG);
    expect(await typenschildLesen(leer, foto(gross))).toMatchObject({ status: 'fehler', feldfehler: { datei: expect.any(Array) } });
    const ohne = new FormData();
    ohne.set('keineNamenBestaetigt', 'on');
    expect(await typenschildLesen(leer, ohne)).toMatchObject({ status: 'fehler', feldfehler: { datei: expect.any(Array) } });
  });
});

describe('Komponenten (Server-Rendering)', () => {
  const bereiche: Bereich[] = [{ id: 'b1', name: 'Lager' } as Bereich];

  it('Aufnahme-Knopf mit capture, Bestätigung, Auslesen-Knopf ≥ 48 px', () => {
    const html = renderToStaticMarkup(createElement(TypenschildAuslesen, { ziele: { hersteller: { id: 'x', label: 'Hersteller' } } }));
    expect(html).toContain('Typenschild fotografieren');
    expect(html).toContain('accept="image/*"');
    expect(html).toContain('capture="environment"');
    expect(html).toContain('min-h-12');
    expect(html).toContain('Felder aus Foto ausfüllen');
    expect(html).toContain('keine Personen');
    expect(html).toContain('Nur das Typenschild fotografieren, keine Personen oder Namen');
  });

  it('Vorschlag-Formular und Anlegen-Formular enthalten den Auslesen-Block, Felder bleiben wie bisher', () => {
    const v = renderToStaticMarkup(createElement(GeraetVorschlagenForm, { bereiche, zurueck: '/meine-geraete', zurueckLabel: 'Zu Meine Geräte' }));
    expect(v).toContain('Felder aus Foto ausfüllen');
    expect(v).toContain('name="fotos"');
    expect(v).toContain('name="seriennummer"');
    const a = renderToStaticMarkup(createElement(GeraetAnlegenForm, { bereiche, gruppen: [], heute: '2026-12-15' }));
    expect(a).toContain('Felder aus Foto ausfüllen');
    expect(a).toContain('name="baujahr"');
  });
});
