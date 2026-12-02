// BE-57: GET /api/dokumente/[id] (F-84) – wie die Nachweis-Route: 200 nur mit geraet.lesen + Geltungsbereich, sonst 404;
// privat, nicht cachebar, nosniff, inline.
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

import * as route from '@/app/api/dokumente/[id]/route';
import { heuteBerlin } from '@/domain/datum';
import { INITIAL_ACTION_STATE, type DemoRolle } from '@/domain/types';
import { dokumentHochladen } from '@/server/actions';
import { platzhalterPdf } from '@/server/pdf';
import { demoRepository, demoStandVon } from '@/server/repo/demo/repository';
import { DEMO_COOKIE } from '@/server/sitzung';

const als = (rolle: DemoRolle) => cookieJar.set(DEMO_COOKIE, { value: rolle });
const geraetId = (inv: string) => demoStandVon(demoRepository(heuteBerlin())).geraete.find((g) => g.inventarnummer === inv)!.id;
const PDF = platzhalterPdf('Anleitung');
async function hochladen(inv: string, name = 'Anleitung Hebebühne.pdf'): Promise<string> {
  const fd = new FormData();
  fd.set('geraetId', geraetId(inv));
  fd.set('titel', 'Betriebsanleitung');
  fd.set('datei', new File([new Uint8Array(PDF)], name, { type: 'application/pdf' }));
  const r = await dokumentHochladen(INITIAL_ACTION_STATE, fd);
  if (r.status !== 'ok' || !r.id) throw new Error(r.meldung);
  return r.id;
}
const hole = (id: string) => route.GET(new Request(`http://localhost/api/dokumente/${id}`), { params: Promise.resolve({ id }) });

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

describe('GET /api/dokumente/[id]', () => {
  it('200 mit PDF und Kopfzeilen für SIF', async () => {
    als('admin');
    const id = await hochladen('L-001');
    als('sifa');
    const r = await hole(id);
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toBe('application/pdf');
    expect(r.headers.get('cache-control')).toBe('private, no-store');
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(r.headers.get('content-security-policy')).toBe('sandbox');
    expect(r.headers.get('content-disposition')).toBe(
      `inline; filename="Anleitung Hebeb_hne.pdf"; filename*=UTF-8''${encodeURIComponent('Anleitung Hebebühne.pdf')}`,
    );
    expect(r.headers.get('content-length')).toBe(String(PDF.length));
    expect(new Uint8Array(await r.arrayBuffer())).toEqual(PDF);
  });

  it('PRF mit zugewiesener Prüfart 200, ohne Zuweisung 404', async () => {
    als('admin');
    const mit = await hochladen('L-001');
    const ohne = await hochladen('L-003');
    als('pruefer');
    expect((await hole(mit)).status).toBe(200);
    expect((await hole(ohne)).status).toBe(404);
  });

  it('MA und anonym → 404 mit no-store und nosniff; ungültige ID → 404', async () => {
    als('admin');
    const id = await hochladen('L-001');
    als('mitarbeiter');
    const ma = await hole(id);
    expect(ma.status).toBe(404);
    expect(ma.headers.get('cache-control')).toBe('private, no-store');
    expect(ma.headers.get('x-content-type-options')).toBe('nosniff');
    cookieJar.clear();
    expect((await hole(id)).status).toBe(404);
    als('admin');
    expect((await hole('../../etc/passwd')).status).toBe(404);
    expect((await hole('00000000-0000-4000-8000-000000000000')).status).toBe(404);
  });

  it('VER fremder Bereich → 404', async () => {
    als('admin');
    const id = await hochladen('P-005');
    als('verantwortlicher');
    expect((await hole(id)).status).toBe(404);
  });

  it('Q-104: Datei ohne %PDF- oder mit abweichender SHA-256 → 404, nichts ausgeliefert', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    als('admin');
    const id = await hochladen('L-001');
    const inhalte = demoStandVon(demoRepository(heuteBerlin())).dokumentInhalte;
    const geaendert = new Uint8Array(PDF);
    geaendert[geaendert.length - 1] ^= 0xff;
    inhalte.set(id, geaendert);
    const sha = await hole(id);
    expect(sha.status).toBe(404);
    expect(sha.headers.get('content-security-policy')).toBe('sandbox');
    inhalte.set(id, new TextEncoder().encode('<html><script>alert(1)</script></html>'));
    expect((await hole(id)).status).toBe(404);
  });
});
