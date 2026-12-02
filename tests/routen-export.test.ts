// BE-45: Routen /api/export/xlsx und /api/export/manifest sowie holeExportBericht im Demo-Modus (US-55, US-58, US-59; F-70–F-72).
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

import readExcelFile from 'read-excel-file/node';
import * as manifestRoute from '@/app/api/export/manifest/route';
import * as xlsxRoute from '@/app/api/export/xlsx/route';
import { addMonate, heuteBerlin } from '@/domain/datum';
import { EXPORT_SPALTEN_NACHWEISE } from '@/domain/export';
import { EXPORT_ZIP_MAX_DATEIEN, type DemoRolle, type ExportManifest } from '@/domain/types';
import { holeExportBericht, holeExportKontext } from '@/server/data';
import { sha256Hex } from '@/server/pdf';
import { DEMO_BEREICH_IDS } from '@/server/repo/demo/daten';
import { demoRepository, demoStandVon } from '@/server/repo/demo/repository';
import { DEMO_COOKIE } from '@/server/sitzung';

const SPEICHER = globalThis as { __readyloopDemoRepository?: unknown };
const HEUTE = heuteBerlin();

beforeEach(() => {
  for (const k of ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'READYLOOP_DEMO']) vi.stubEnv(k, '');
  SPEICHER.__readyloopDemoRepository = undefined;
  cookieJar.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
});

const als = (rolle: DemoRolle) => cookieJar.set(DEMO_COOKIE, { value: rolle });
const stand = () => demoStandVon(demoRepository(HEUTE));
const exporte = () => stand().ereignisse.filter((e) => e.typ === 'export_erstellt');
const anfrage = (pfad: string) => new Request(`https://app.example${pfad}`);

describe('Routen-Exporte', () => {
  it('nodejs, force-dynamic, maxDuration 60', () => {
    for (const r of [xlsxRoute, manifestRoute]) {
      expect(r.runtime).toBe('nodejs');
      expect(r.dynamic).toBe('force-dynamic');
      expect(r.maxDuration).toBe(60);
    }
  });
});

describe('GET /api/export/xlsx', () => {
  it('SIF: Datei mit Kopfzeilen nach F-68, protokolliert genau einmal', async () => {
    als('sifa');
    const antwort = await xlsxRoute.GET(anfrage('/api/export/xlsx'));
    expect(antwort.status).toBe(200);
    expect(antwort.headers.get('content-type')).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(antwort.headers.get('content-disposition')).toContain(`attachment; filename="readyloop-pruefstand_Elbtal-Foerdertechnik_${HEUTE}.xlsx"`);
    expect(antwort.headers.get('cache-control')).toBe('private, no-store');
    expect(antwort.headers.get('x-content-type-options')).toBe('nosniff');
    const blaetter = await readExcelFile(Buffer.from(await antwort.arrayBuffer()));
    expect(blaetter.map((b) => b.sheet)).toEqual(['Info', 'Prüfungen', 'Offene Mängel', 'Nachweise']);
    expect(exporte()).toHaveLength(1);
    expect(exporte()[0].daten).toMatchObject({ format: 'xlsx', stichtag: HEUTE, bereichIds: [], nachweise: 0 });
  });

  it('zip=1 mit Token aus dem Manifest: Datei für das ZIP mit Pfaden, kein zweites Protokoll', async () => {
    als('sifa');
    const m = (await (await manifestRoute.GET(anfrage(`/api/export/manifest?stichtag=${HEUTE}`))).json()) as ExportManifest;
    expect(exporte()).toHaveLength(1);
    expect(m.xlsxUrl).toMatch(/&zip=1&token=\d+\.[A-Za-z0-9_-]{43}$/);
    const antwort = await xlsxRoute.GET(anfrage(m.xlsxUrl));
    expect(antwort.status).toBe(200);
    expect(antwort.headers.get('content-disposition')).toContain(`filename="pruefstand_${HEUTE}.xlsx"`);
    const blaetter = await readExcelFile(Buffer.from(await antwort.arrayBuffer()));
    const nachweise = blaetter.find((b) => b.sheet === 'Nachweise')!.data;
    expect(String(nachweise[1][EXPORT_SPALTEN_NACHWEISE.indexOf('Pfad im ZIP')])).toMatch(/^nachweise\//);
    expect(exporte()).toHaveLength(1);
  });

  it('zip=1 ohne, mit fremdem, verändertem oder abgelaufenem Token → protokolliert', async () => {
    als('sifa');
    const m = (await (await manifestRoute.GET(anfrage(`/api/export/manifest?stichtag=${HEUTE}`))).json()) as ExportManifest;
    const token = new URL(m.xlsxUrl, 'https://app.example').searchParams.get('token')!;
    expect((await xlsxRoute.GET(anfrage(`/api/export/xlsx?stichtag=${HEUTE}&zip=1`))).status).toBe(200);
    expect(exporte()).toHaveLength(2);
    // andere Auswahl mit demselben Token
    expect((await xlsxRoute.GET(anfrage(`/api/export/xlsx?stichtag=${HEUTE}&ausgemustert=1&zip=1&token=${token}`))).status).toBe(200);
    expect(exporte()).toHaveLength(3);
    // anderer Benutzer
    als('admin');
    expect((await xlsxRoute.GET(anfrage(m.xlsxUrl))).status).toBe(200);
    expect(exporte()).toHaveLength(4);
    // abgelaufen (16 Minuten später)
    als('sifa');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 16 * 60 * 1000);
    try {
      expect((await xlsxRoute.GET(anfrage(m.xlsxUrl))).status).toBe(200);
    } finally {
      vi.useRealTimers();
    }
    expect(exporte()).toHaveLength(5);
    expect(exporte().slice(1).every((e) => e.daten.format === 'xlsx')).toBe(true);
  });

  it('PRF, MA und ohne Sitzung → 404', async () => {
    for (const rolle of ['pruefer', 'mitarbeiter'] as const) {
      als(rolle);
      expect((await xlsxRoute.GET(anfrage('/api/export/xlsx'))).status).toBe(404);
      expect((await manifestRoute.GET(anfrage('/api/export/manifest'))).status).toBe(404);
    }
    cookieJar.clear();
    expect((await xlsxRoute.GET(anfrage('/api/export/xlsx'))).status).toBe(404);
    expect(exporte()).toHaveLength(0);
  });

  it('VER mit fremdem Bereich → 404; ungültige Parameter → 400 ohne Details', async () => {
    als('verantwortlicher');
    expect((await xlsxRoute.GET(anfrage(`/api/export/xlsx?bereich=${DEMO_BEREICH_IDS.produktion}`))).status).toBe(404);
    const ungueltig = await xlsxRoute.GET(anfrage('/api/export/xlsx?stichtag=2026-02-30'));
    expect(ungueltig.status).toBe(400);
    const body = await ungueltig.json();
    expect(Object.keys(body)).toEqual(['feldfehler']);
    expect(body.feldfehler.stichtag).toBeTruthy();
    expect(JSON.stringify(body)).not.toMatch(/zod|stack|Error/i);
    expect((await xlsxRoute.GET(anfrage(`/api/export/xlsx?bereich=${DEMO_BEREICH_IDS.lager}`))).status).toBe(200);
  });
});

describe('GET /api/export/manifest (US-58)', () => {
  it('Pfade, Prüfsummen = Nachweis-PDF, xlsxUrl mit zip=1, protokolliert als zip', async () => {
    als('sifa');
    const antwort = await manifestRoute.GET(anfrage(`/api/export/manifest?stichtag=${HEUTE}&nachweise=letzte`));
    expect(antwort.status).toBe(200);
    expect(antwort.headers.get('cache-control')).toBe('private, no-store');
    const m = (await antwort.json()) as ExportManifest;
    expect(m.zipDateiname).toBe(`readyloop-export_Elbtal-Foerdertechnik_${HEUTE}.zip`);
    expect(m.xlsxPfad).toBe(`pruefstand_${HEUTE}.xlsx`);
    expect(m.xlsxUrl).toMatch(new RegExp(`^/api/export/xlsx\\?stichtag=${HEUTE}&nachweise=letzte&zip=1&token=\\d+\\.[A-Za-z0-9_-]{43}$`));
    expect(m.dateien.length).toBeGreaterThan(10);
    const st = stand();
    for (const d of m.dateien) {
      const n = st.nachweise.find((x) => x.id === d.nachweisId)!;
      expect(d.sha256).toBe(n.pdfSha256);
      expect(sha256Hex(st.pdfs.get(n.id)!)).toBe(d.sha256);
      expect(d.url).toBe(`/api/nachweise/${n.id}`);
      expect(d.pfad).toMatch(/^nachweise\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\/\d{4}-\d{2}-\d{2}_[a-z_]+_[A-Za-z0-9._-]+\.pdf$/);
    }
    expect(m.pruefsummen.split('\n').filter(Boolean)).toHaveLength(m.dateien.length);
    expect(m.liesmich).toContain(`${m.dateien.length} Nachweise`);
    expect(exporte()).toHaveLength(1);
    expect(exporte()[0].daten).toMatchObject({ format: 'zip', nachweise: m.dateien.length });
  });

  it('Zeitraum ohne Start → 400; mehr als 500 Nachweise → 422 mit Meldung', async () => {
    als('sifa');
    expect((await manifestRoute.GET(anfrage('/api/export/manifest?nachweise=zeitraum'))).status).toBe(400);
    const st = stand();
    const vorlage = st.nachweise.find((n) => n.organisationId === st.geraete[0].organisationId)!;
    for (let i = 0; i < EXPORT_ZIP_MAX_DATEIEN; i += 1) st.nachweise.push({ ...vorlage, id: `00000000-0000-4000-8000-${String(900000 + i).padStart(12, '0')}` });
    const antwort = await manifestRoute.GET(anfrage(`/api/export/manifest?nachweise=zeitraum&von=${addMonate(heuteBerlin(), -60)}`));
    expect(antwort.status).toBe(422);
    expect((await antwort.json()).meldung).toContain('Bitte Zeitraum oder Bereiche verkleinern.');
    expect(exporte()).toHaveLength(0);
  });
});

describe('Bericht und Kontext (data.ts)', () => {
  it('holeExportBericht protokolliert Format bericht; Feldfehler ohne Protokoll', async () => {
    als('verantwortlicher');
    const r = await holeExportBericht({ stichtag: HEUTE, bereich: DEMO_BEREICH_IDS.lager });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.wert.geraete.every((g) => g.bereichName === 'Lager')).toBe(true);
    expect(exporte().map((e) => e.daten.format)).toEqual(['bericht']);
    const fremd = await holeExportBericht({ bereich: [DEMO_BEREICH_IDS.produktion] });
    expect(fremd).toMatchObject({ ok: false, feldfehler: { bereichIds: expect.any(String) } });
    expect(exporte()).toHaveLength(1);
  });

  it('PRF: notFound', async () => {
    als('pruefer');
    await expect(holeExportBericht({})).rejects.toThrow('NOT_FOUND');
    await expect(holeExportKontext()).rejects.toThrow('NOT_FOUND');
  });
});
