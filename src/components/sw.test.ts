// FE-40: public/sw.js in einer Attrappe von self/caches/fetch (F-90, US-75) und Icon-Glyph (DS5 §5.6).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GLYPH_SVG } from '@/app/pwa-icon/glyph';
import manifest from '@/app/manifest';
import { CacheStorageAttrappe } from './cache-attrappe';

const ORIGIN = 'https://app.readyloop.test';
const QUELLE = readFileSync(path.join(process.cwd(), 'public/sw.js'), 'utf8');
const OFFLINE_HTML =
  '<html><head><link rel="stylesheet" href="/_next/static/css/a.css"></head><body><script src="/_next/static/chunks/app.js"></script></body></html>';

type Hoerer = (e: unknown) => void;

function ladeWorker(netz: (url: string, init?: unknown) => Promise<Response>) {
  const hoerer = new Map<string, Hoerer>();
  const caches = new CacheStorageAttrappe(ORIGIN);
  const fetchMock = vi.fn(async (req: Request | string, init?: unknown) => netz(typeof req === 'string' ? req : req.url, init));
  const self = {
    location: new URL(ORIGIN),
    addEventListener: (typ: string, fn: Hoerer) => hoerer.set(typ, fn),
    skipWaiting: vi.fn(async () => undefined),
    clients: { claim: vi.fn(async () => undefined) },
  };
  const kontext = vm.createContext({
    self,
    caches,
    fetch: fetchMock,
    Response,
    Request,
    URL,
    Headers,
    Promise,
    Set,
    Array,
    Date,
    Error,
    Number,
    String,
    // Über globalThis, damit vi.useFakeTimers() greift.
    setTimeout: (fn: () => void, ms: number) => globalThis.setTimeout(fn, ms),
    clearTimeout: (id: ReturnType<typeof setTimeout>) => globalThis.clearTimeout(id),
  });
  vm.runInContext(QUELLE, kontext);
  return { hoerer, caches, fetchMock, self };
}

function standardNetz(url: string): Promise<Response> {
  const pfad = new URL(url, ORIGIN).pathname;
  if (pfad === '/offline') return Promise.resolve(new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html' } }));
  if (pfad === '/_next/static/css/a.css') return Promise.resolve(new Response('@font-face{src:url(/_next/static/media/f.woff2)}'));
  return Promise.resolve(new Response('ok'));
}

function fetchEreignis(url: string, opt: { method?: string; mode?: string; headers?: Record<string, string> } = {}) {
  const request = {
    url: new URL(url, ORIGIN).toString(),
    method: opt.method ?? 'GET',
    mode: opt.mode ?? 'no-cors',
    headers: new Headers(opt.headers ?? {}),
  };
  let antwort: Promise<Response> | null = null;
  return {
    request,
    respondWith: vi.fn((p: Promise<Response>) => {
      antwort = p;
    }),
    get antwort() {
      return antwort;
    },
  };
}

async function installieren(w: ReturnType<typeof ladeWorker>) {
  let warten: Promise<unknown> = Promise.resolve();
  w.hoerer.get('install')!({ waitUntil: (p: Promise<unknown>) => (warten = p) });
  await warten;
}

describe('public/sw.js', () => {
  let w: ReturnType<typeof ladeWorker>;
  beforeEach(() => {
    w = ladeWorker(standardNetz);
  });

  it('install lädt /offline und die statischen Dateien samt Schriften in readyloop-shell-{SW_VERSION}', async () => {
    await installieren(w);
    const namen = await w.caches.keys();
    expect(namen).toHaveLength(1);
    expect(namen[0]).toMatch(/^readyloop-shell-/);
    const shell = await w.caches.open(namen[0]!);
    const urls = [...shell.eintraege.keys()];
    expect(urls).toContain(`${ORIGIN}/offline`);
    expect(urls).toContain(`${ORIGIN}/_next/static/chunks/app.js`);
    expect(urls).toContain(`${ORIGIN}/_next/static/media/f.woff2`);
    expect(urls).toContain(`${ORIGIN}/manifest.webmanifest`);
    expect(w.self.skipWaiting).toHaveBeenCalled();
  });

  it.each([
    ['/geraete', { mode: 'navigate' }],
    ['/maengel/123', { mode: 'navigate' }],
    ['/meine-geraete/suchen', { mode: 'navigate' }],
    ['/api/dokumente/1', {}],
    ['/api/maengel/fotos/1', { mode: 'navigate' }],
    ['/meine-geraete', { mode: 'navigate', method: 'POST' }],
    ['/g/abcdefghijklmnopqrstuv', { mode: 'navigate', method: 'POST' }],
    ['/meine-geraete', { headers: { RSC: '1' } }],
    ['/g/abcdefghijklmnopqrstuv?_rsc=1', { headers: { RSC: '1' } }],
    ['https://fremd.example/x', {}],
    ['/export', { mode: 'navigate' }],
  ])('kein respondWith für %s', (url, opt) => {
    const e = fetchEreignis(url, opt);
    w.hoerer.get('fetch')!(e);
    expect(e.respondWith).not.toHaveBeenCalled();
  });

  it('Navigation auf /meine-geraete: Netz zuerst, Antwort wird nicht gespeichert', async () => {
    await installieren(w);
    const vorher = (await w.caches.open((await w.caches.keys())[0]!)).eintraege.size;
    const e = fetchEreignis('/meine-geraete', { mode: 'navigate' });
    w.hoerer.get('fetch')!(e);
    expect(e.respondWith).toHaveBeenCalled();
    expect(await (await e.antwort!).text()).toBe('ok');
    const nachher = (await w.caches.open((await w.caches.keys())[0]!)).eintraege.size;
    expect(nachher).toBe(vorher);
    expect(await w.caches.match(`${ORIGIN}/meine-geraete`)).toBeUndefined();
  });

  it('Netzfehler bei /g/{token} → /offline aus dem Cache (F-90 (a))', async () => {
    await installieren(w);
    w.fetchMock.mockImplementation(async () => {
      throw new TypeError('Failed to fetch');
    });
    const e = fetchEreignis('/g/abcdefghijklmnopqrstuv', { mode: 'navigate' });
    w.hoerer.get('fetch')!(e);
    expect(await (await e.antwort!).text()).toBe(OFFLINE_HTML);
  });

  it('Zeitüberschreitung nach 6 s → /offline', async () => {
    await installieren(w);
    vi.useFakeTimers();
    try {
      w.fetchMock.mockImplementation(() => new Promise<Response>(() => undefined));
      const e = fetchEreignis('/meine-geraete', { mode: 'navigate' });
      w.hoerer.get('fetch')!(e);
      await vi.advanceTimersByTimeAsync(6000);
      expect(await (await e.antwort!).text()).toBe(OFFLINE_HTML);
    } finally {
      vi.useRealTimers();
    }
  });

  it('activate löscht fremde Shell-Versionen, behält Daten', async () => {
    await installieren(w);
    await w.caches.open('readyloop-shell-alt');
    await w.caches.open('readyloop-daten-v1');
    let warten: Promise<unknown> = Promise.resolve();
    w.hoerer.get('activate')!({ waitUntil: (p: Promise<unknown>) => (warten = p) });
    await warten;
    const namen = await w.caches.keys();
    expect(namen).not.toContain('readyloop-shell-alt');
    expect(namen).toContain('readyloop-daten-v1');
    expect(w.self.clients.claim).toHaveBeenCalled();
  });

  it('message alles-loeschen entfernt alle readyloop-*-Caches; shell-aktualisieren höchstens 1×/h', async () => {
    await installieren(w);
    const anzahl = w.fetchMock.mock.calls.length;
    let warten: Promise<unknown> = Promise.resolve();
    w.hoerer.get('message')!({ data: { typ: 'shell-aktualisieren' }, waitUntil: (p: Promise<unknown>) => (warten = p) });
    await warten;
    expect(w.fetchMock.mock.calls.length).toBe(anzahl);
    await w.caches.open('readyloop-daten-v1');
    w.hoerer.get('message')!({ data: { typ: 'alles-loeschen' }, waitUntil: (p: Promise<unknown>) => (warten = p) });
    await warten;
    expect(await w.caches.keys()).toEqual([]);
  });
});

describe('App-Icon und Manifest (DS5 §5.6)', () => {
  it('GLYPH_SVG ist zeichengleich mit src/app/icon.svg', () => {
    expect(GLYPH_SVG).toBe(readFileSync(path.join(process.cwd(), 'src/app/icon.svg'), 'utf8').trim());
  });

  it('keine Statusfarbe im Icon', () => {
    const quelle = readFileSync(path.join(process.cwd(), 'src/app/pwa-icon/[variante]/route.tsx'), 'utf8') + GLYPH_SVG;
    for (const farbe of ['#a6452f', '#5b7f3a', '#c8902e']) expect(quelle.toLowerCase()).not.toContain(farbe);
  });

  it('Manifest nach F-89', () => {
    const m = manifest();
    expect(m).toMatchObject({
      id: '/',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      lang: 'de',
      theme_color: '#44546a',
      background_color: '#f5f3ee',
    });
    expect(m.icons?.map((i) => `${i.src} ${i.sizes} ${i.purpose}`)).toEqual([
      '/pwa-icon/192 192x192 any',
      '/pwa-icon/512 512x512 any',
      '/pwa-icon/512-maskable 512x512 maskable',
    ]);
    expect(m).not.toHaveProperty('shortcuts');
    expect(m).not.toHaveProperty('share_target');
  });
});
