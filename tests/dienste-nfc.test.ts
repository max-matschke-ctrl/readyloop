// BE-64 (I5, F-88, F-96, Q-118): Ereignis nfc_beschrieben – Dienst und Action im Demo-Modus.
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
import { AUSGEMUSTERT_FEHLER, INITIAL_ACTION_STATE, type DemoRolle, type Sitzung } from '@/domain/types';
import { nfcBeschrieben as nfcAction } from '@/server/actions';
import { sitzungFuerDemoRolle } from '@/server/dienste';
import { nfcBeschrieben } from '@/server/dienste-etiketten';
import { demoRepository, demoStandVon, erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';
import { DEMO_COOKIE } from '@/server/sitzung';

const HEUTE = '2026-11-19';
const JETZT = new Date('2026-11-19T10:00:00Z');

describe('Dienst nfcBeschrieben', () => {
  let repo: DemoRepository;
  beforeEach(() => {
    repo = erzeugeDemoRepository(HEUTE);
  });
  const sitzung = async (rolle: DemoRolle): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;
  const idVon = (inv: string) => demoStandVon(repo).geraete.find((g) => g.inventarnummer === inv)!.id;
  const nfcEreignisse = () => demoStandVon(repo).ereignisse.filter((e) => e.typ === 'nfc_beschrieben');

  it('VER Lager → Ereignis nur mit schreibgeschuetzt (ohne URL/Token)', async () => {
    const ver = await sitzung('verantwortlicher');
    expect(await nfcBeschrieben(ver, repo, { geraetId: idVon('L-001'), schreibgeschuetzt: true }, JETZT)).toEqual({
      ok: true,
      geraetId: idVon('L-001'),
      schreibgeschuetzt: true,
    });
    const [e] = nfcEreignisse();
    expect(e).toMatchObject({ geraetId: idVon('L-001'), akteurId: ver.benutzer.id, daten: { schreibgeschuetzt: true }, zeitpunkt: JETZT.toISOString() });
    expect(Object.keys(e.daten)).toEqual(['schreibgeschuetzt']);
  });

  it('ADM überall; VER Produktion-Gerät, SIF, PRF, MA → Fehler ohne Ereignis', async () => {
    expect(await nfcBeschrieben(await sitzung('admin'), repo, { geraetId: idVon('P-001'), schreibgeschuetzt: false }, JETZT)).toMatchObject({ ok: true });
    expect(await nfcBeschrieben(await sitzung('verantwortlicher'), repo, { geraetId: idVon('P-001'), schreibgeschuetzt: true }, JETZT)).toMatchObject({ ok: false });
    for (const r of ['sifa', 'pruefer', 'mitarbeiter'] as const) {
      expect(await nfcBeschrieben(await sitzung(r), repo, { geraetId: idVon('L-001'), schreibgeschuetzt: true }, JETZT)).toMatchObject({ ok: false });
    }
    expect(nfcEreignisse()).toHaveLength(1);
  });

  it('ausgemustertes Gerät (L-008) → AUSGEMUSTERT_FEHLER', async () => {
    const adm = await sitzung('admin');
    await repo.ausmustern({ geraetId: idVon('L-008'), grund: 'Leiter irreparabel beschädigt', jetzt: JETZT.toISOString(), ereignisse: [] });
    expect(await nfcBeschrieben(await sitzung('verantwortlicher'), repo, { geraetId: idVon('L-008'), schreibgeschuetzt: true }, JETZT)).toEqual({
      ok: false,
      fehler: AUSGEMUSTERT_FEHLER,
    });
    expect(await nfcBeschrieben(adm, repo, { geraetId: idVon('L-008'), schreibgeschuetzt: true }, JETZT)).toMatchObject({ fehler: AUSGEMUSTERT_FEHLER });
    expect(nfcEreignisse()).toHaveLength(0);
    // Auch das Repository selbst lehnt ab (wie die RPC).
    await expect(
      repo.protokolliereNfcBeschrieben({ id: 'x', organisationId: adm.organisation.id, geraetId: idVon('L-008'), typ: 'nfc_beschrieben', akteurId: adm.benutzer.id, akteurName: adm.benutzer.name, zeitpunkt: JETZT.toISOString(), daten: { schreibgeschuetzt: true } }),
    ).rejects.toThrow(AUSGEMUSTERT_FEHLER);
  });
});

describe('Action nfcBeschrieben', () => {
  const als = (rolle: DemoRolle) => cookieJar.set(DEMO_COOKIE, { value: rolle });
  const geraetId = (inv: string) => demoStandVon(demoRepository(heuteBerlin())).geraete.find((g) => g.inventarnummer === inv)!.id;
  const fd = (werte: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(werte)) f.set(k, v);
    return f;
  };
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

  it('Meldungen je Schreibschutz; ungültiger Wert → Feldfehler; MA → kein Recht', async () => {
    als('verantwortlicher');
    expect(await nfcAction(INITIAL_ACTION_STATE, fd({ geraetId: geraetId('L-001'), schreibgeschuetzt: '1' }))).toMatchObject({
      status: 'ok',
      meldung: 'NFC-Aufkleber beschrieben und schreibgeschützt.',
    });
    expect(await nfcAction(INITIAL_ACTION_STATE, fd({ geraetId: geraetId('L-001'), schreibgeschuetzt: '0' }))).toMatchObject({
      status: 'ok',
      meldung: 'NFC-Aufkleber beschrieben.',
    });
    expect(await nfcAction(INITIAL_ACTION_STATE, fd({ geraetId: geraetId('L-001'), schreibgeschuetzt: 'ja' }))).toMatchObject({
      status: 'fehler',
      feldfehler: { schreibgeschuetzt: expect.any(Array) },
    });
    als('mitarbeiter');
    expect(await nfcAction(INITIAL_ACTION_STATE, fd({ geraetId: geraetId('L-001'), schreibgeschuetzt: '1' }))).toMatchObject({ status: 'fehler' });
    const ereignisse = demoStandVon(demoRepository(heuteBerlin())).ereignisse.filter((e) => e.typ === 'nfc_beschrieben');
    expect(ereignisse.map((e) => e.daten.schreibgeschuetzt)).toEqual([true, false]);
  });
});
