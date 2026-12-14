// Frontend Geräte-Vorschlag: Komponenten (Server-Rendering ohne JavaScript), Foto-Route und Zähler im Demo-Modus.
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

import * as route from '@/app/api/geraet-vorschlaege/[id]/foto/route';
import { EigeneVorschlaegeListe } from '@/components/EigeneVorschlaegeListe';
import { GeraetAnlegenForm } from '@/components/GeraetAnlegenForm';
import { GeraetVorschlagenForm } from '@/components/GeraetVorschlagenForm';
import { GeraetVorschlagAblehnenForm } from '@/components/GeraetVorschlagAblehnenForm';
import { heuteBerlin } from '@/domain/datum';
import { INITIAL_ACTION_STATE, type Bereich, type DemoRolle, type GeraetVorschlag } from '@/domain/types';
import { geraetVorschlagen } from '@/server/actions';
import { listeBereicheFuerVorschlag, listeGeraetVorschlaege, zaehleOffeneGeraetVorschlaege } from '@/server/data';
import { demoRepository, demoStandVon } from '@/server/repo/demo/repository';
import { DEMO_COOKIE } from '@/server/sitzung';
import { jpeg } from './fixtures/bilder';

const als = (rolle: DemoRolle) => cookieJar.set(DEMO_COOKIE, { value: rolle });
const stand = () => demoStandVon(demoRepository(heuteBerlin()));
const hole = (id: string) => route.GET(new Request(`http://localhost/api/geraet-vorschlaege/${id}/foto`), { params: Promise.resolve({ id }) });

beforeEach(() => {
  cookieJar.clear();
  delete (globalThis as { __readyloopDemoRepository?: unknown }).__readyloopDemoRepository;
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
  vi.stubEnv('READYLOOP_DEMO', '');
  vi.stubEnv('NODE_ENV', 'development');
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

const bereiche: Bereich[] = [{ id: 'b1', name: 'Lager' } as Bereich, { id: 'b2', name: 'Werkstatt' } as Bereich];

describe('Formular „Gerät vorschlagen“ (ohne JavaScript)', () => {
  const html = renderToStaticMarkup(createElement(GeraetVorschlagenForm, { bereiche, zurueck: '/meine-geraete', zurueckLabel: 'Zu Meine Geräte' }));

  it('Kamera-Dateifeld: image/*, capture, name fotos, nur ein Foto', () => {
    const feld = /<input[^>]*type="file"[^>]*>/.exec(html)?.[0] ?? '';
    expect(feld).toContain('name="fotos"');
    expect(feld).toContain('accept="image/*"');
    expect(feld).toContain('capture="environment"');
    expect(feld).not.toContain('multiple');
    expect(html).toContain('Galerie');
  });

  it('Felder, Bereichsauswahl, Absendeknopf; keine Fristen', () => {
    for (const n of ['bereichId', 'bezeichnung', 'hersteller', 'typ', 'seriennummer', 'inventarnummer']) expect(html).toContain(`name="${n}"`);
    expect(html).toContain('>Lager<');
    expect(html).toContain('Gerät vorschlagen');
    expect(html).not.toMatch(/Frist|fällig|geprüft bis/i);
  });
});

describe('Annehmen-Formular', () => {
  it('vorbelegt, mit vorschlagId, Abbrechen zum Vorschlag', () => {
    const html = renderToStaticMarkup(
      createElement(GeraetAnlegenForm, {
        bereiche,
        gruppen: [],
        heute: '2026-12-14',
        vorschlag: { id: 'v-1', bereichId: 'b2', bezeichnung: 'Akkuschrauber Bosch', hersteller: 'Bosch', typ: 'GSR 18V', seriennummer: 'SN-1', inventarnummer: null },
      }),
    );
    expect(html).toMatch(/name="vorschlagId"[^>]*value="v-1"|value="v-1"[^>]*name="vorschlagId"/);
    expect(html).toContain('value="Akkuschrauber Bosch"');
    expect(html).toContain('value="SN-1"');
    expect(html).toContain('href="/geraete/vorschlaege/v-1"');
    expect(html).toContain('Vorschlag annehmen und Gerät anlegen');
  });

  it('Ablehnen-Formular: Grund optional', () => {
    const html = renderToStaticMarkup(createElement(GeraetVorschlagAblehnenForm, { vorschlagId: 'v-1' }));
    expect(html).toContain('name="grund"');
    expect(html).toContain('(optional)');
    expect(html).toContain('Vorschlag ablehnen');
  });
});

describe('Liste eigener Vorschläge', () => {
  const v = (o: Partial<GeraetVorschlag>) => ({ id: 'x', bereichId: 'b1', bezeichnung: 'Leiter', vorgeschlagenAm: '2026-12-10T08:00:00Z', status: 'offen', ablehnGrund: null, ...o }) as GeraetVorschlag;
  it('Status als Text mit Symbol, Ablehnungsgrund', () => {
    const html = renderToStaticMarkup(
      createElement(EigeneVorschlaegeListe, {
        titelId: 't',
        bereiche,
        vorschlaege: [v({ id: '1' }), v({ id: '2', status: 'angenommen' }), v({ id: '3', status: 'abgelehnt', ablehnGrund: 'Doppelt' })],
      }),
    );
    expect(html).toContain('Wird geprüft');
    expect(html).toContain('Angenommen');
    expect(html).toContain('Abgelehnt');
    expect(html).toContain('Grund: Doppelt');
  });
  it('leer', () => {
    expect(renderToStaticMarkup(createElement(EigeneVorschlaegeListe, { titelId: 't', bereiche, vorschlaege: [] }))).toContain('noch kein Gerät vorgeschlagen');
  });
});

describe('Ablauf im Demo-Modus: Daten, Zähler, Foto-Route', () => {
  async function schlageVor(bezeichnung: string) {
    const fd = new FormData();
    fd.set('bereichId', (await listeBereicheFuerVorschlag())[0]!.id);
    fd.set('bezeichnung', bezeichnung);
    fd.set('hersteller', '');
    fd.append('fotos', new File([new Uint8Array(jpeg())], 'typenschild.jpg', { type: 'image/jpeg' }));
    return geraetVorschlagen(INITIAL_ACTION_STATE, fd);
  }

  it('MA schlägt vor: eigene Liste, kein Zähler; VER sieht Zähler und Foto', async () => {
    als('mitarbeiter');
    expect((await listeBereicheFuerVorschlag()).length).toBeGreaterThan(0);
    const r = await schlageVor('Kompressor');
    expect(r.status).toBe('ok');
    expect((await listeGeraetVorschlaege()).map((x) => x.bezeichnung)).toContain('Kompressor');
    expect(await zaehleOffeneGeraetVorschlaege()).toBe(0);
    expect((await hole(r.id!)).status).toBe(200); // Vorschlagende sieht das eigene Foto

    als('verantwortlicher');
    expect(stand().geraetVorschlaege.some((x) => x.id === r.id)).toBe(true);
    const foto = await hole(r.id!);
    expect(foto.status).toBe(200);
    expect(foto.headers.get('content-type')).toBe('image/jpeg');
    expect(foto.headers.get('cache-control')).toBe('private, no-store');
  });

  it('ohne Sitzung: Foto 404', async () => {
    expect((await hole('00000000-0000-4000-8000-000000000000')).status).toBe(404);
  });
});
