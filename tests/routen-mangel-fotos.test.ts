// BE-63 (I5, US-77, US-78, F-95): Actions mangelMelden/mangelErfassen mit Fotos, mangelFotoNachreichen,
// mangelFotoEntfernen und Route GET /api/maengel/fotos/[id] im Demo-Modus.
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
vi.mock('@/server/nach-antwort', () => ({ nachDerAntwort: () => undefined }));

import * as route from '@/app/api/maengel/fotos/[id]/route';
import { heuteBerlin } from '@/domain/datum';
import { INITIAL_ACTION_STATE, MANGEL_FOTO_TEXTE, type DemoRolle } from '@/domain/types';
import { mangelErfassen, mangelFotoDateiLoeschen, mangelFotoEntfernen, mangelFotoNachreichen, mangelMelden } from '@/server/actions';
import { demoRepository, demoStandVon } from '@/server/repo/demo/repository';
import { DEMO_COOKIE } from '@/server/sitzung';
import { ascii, enthaelt, heic, jpeg } from './fixtures/bilder';

const als = (rolle: DemoRolle) => cookieJar.set(DEMO_COOKIE, { value: rolle });
const repo = () => demoRepository(heuteBerlin());
const stand = () => demoStandVon(repo());
const geraetId = (inv: string) => stand().geraete.find((g) => g.inventarnummer === inv)!.id;
const datei = (b: Uint8Array, name = 'foto.jpg', type = 'image/jpeg') => new File([new Uint8Array(b)], name, { type });
const leer = () => new File([], '', { type: 'application/octet-stream' });
const hole = (id: string) => route.GET(new Request(`http://localhost/api/maengel/fotos/${id}`), { params: Promise.resolve({ id }) });

async function melde(fotos: File[], inv = 'L-002') {
  const fd = new FormData();
  fd.set('geraetId', geraetId(inv));
  fd.set('schwere', 'erheblich');
  fd.set('beschreibung', 'Rad blockiert');
  for (const f of fotos) fd.append('fotos', f);
  return mangelMelden(INITIAL_ACTION_STATE, fd);
}
const fotoIdsVon = (mangelId: string) => stand().mangelFotos.filter((f) => f.mangelId === mangelId).map((f) => f.id);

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

describe('Action mangelMelden mit Fotos (US-77)', () => {
  it('MA meldet mit Foto (plus leerem Feld) → ok, Foto bereinigt', async () => {
    als('mitarbeiter');
    const r = await melde([datei(jpeg()), leer()]);
    expect(r.status).toBe('ok');
    const ids = fotoIdsVon(r.id!);
    expect(ids).toHaveLength(1);
    expect(enthaelt(stand().mangelFotoInhalte.get(ids[0])!, 'Exif\0\0')).toBe(false);
  });

  it('PDF, HEIC, 4 Fotos → Feldfehler fotos, kein Mangel', async () => {
    als('mitarbeiter');
    const vorher = stand().maengel.length;
    const pdf = await melde([datei(ascii('%PDF-1.7 x'), 'x.pdf', 'application/pdf')]);
    expect(pdf).toMatchObject({ status: 'fehler', feldfehler: { fotos: [MANGEL_FOTO_TEXTE.format] } });
    expect(await melde([datei(heic(), 'x.heic', 'image/heic')])).toMatchObject({ feldfehler: { fotos: [MANGEL_FOTO_TEXTE.heic] } });
    const vier = await melde([datei(jpeg()), datei(jpeg()), datei(jpeg()), datei(jpeg())]);
    expect(vier).toMatchObject({ status: 'fehler', feldfehler: { fotos: [MANGEL_FOTO_TEXTE.zuViele] } });
    expect(stand().maengel.length).toBe(vorher);
  });

  it('Speicherfehler → Mangel gemeldet, Meldung nichtGespeichert', async () => {
    als('mitarbeiter');
    const r0 = repo();
    r0.speichereMangelFoto = async () => {
      throw new Error('Speicher weg');
    };
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await melde([datei(jpeg())]);
    expect(r).toMatchObject({ status: 'ok', meldung: MANGEL_FOTO_TEXTE.nichtGespeichert });
    expect(stand().maengel.some((m) => m.id === r.id)).toBe(true);
  });
});

describe('Action mangelErfassen mit Fotos', () => {
  it('VER erfasst mit Foto → Weiterleitung, Foto gespeichert', async () => {
    als('verantwortlicher');
    const fd = new FormData();
    fd.set('geraetId', geraetId('L-002'));
    fd.set('beschreibung', 'Gabel verbogen');
    fd.set('schwere', 'erheblich');
    fd.set('termin', heuteBerlin());
    fd.set('verantwortlichId', stand().benutzer.find((b) => b.id === stand().mitgliedschaften.find((m) => m.rolle === 'verantwortlicher')!.benutzerId)!.id);
    fd.append('fotos', datei(jpeg()));
    const vorher = stand().mangelFotos.length;
    await expect(mangelErfassen(INITIAL_ACTION_STATE, fd)).rejects.toThrow(/^REDIRECT:\/maengel\//);
    expect(stand().mangelFotos.length).toBe(vorher + 1);
  });
});

describe('GET /api/maengel/fotos/[id] (US-78)', () => {
  it('VER Lager 200 mit Kopfzeilen; MA 404; PRF nach Zuweisung; ohne Sitzung 404', async () => {
    als('mitarbeiter');
    const r = await melde([datei(jpeg())]);
    const [id] = fotoIdsVon(r.id!);
    expect((await hole(id)).status).toBe(404); // MA sieht keine Fotos (Q-115)

    als('verantwortlicher');
    const ok = await hole(id);
    expect(ok.status).toBe(200);
    expect(ok.headers.get('content-type')).toBe('image/jpeg');
    expect(ok.headers.get('cache-control')).toBe('private, no-store');
    expect(ok.headers.get('x-content-type-options')).toBe('nosniff');
    expect(ok.headers.get('content-security-policy')).toBe('sandbox');
    expect(ok.headers.get('content-disposition')).toBe('inline; filename="mangel-foto-1.jpg"');
    const body = new Uint8Array(await ok.arrayBuffer());
    expect(body).toEqual(stand().mangelFotoInhalte.get(id));
    expect(ok.headers.get('content-length')).toBe(String(body.length));

    als('pruefer'); // MA-Mangel ohne Prüfart → PRF sieht ihn nicht
    expect((await hole(id)).status).toBe(404);
    cookieJar.clear();
    expect((await hole(id)).status).toBe(404);
  });

  it('PRF mit zugewiesener Prüfart des Mangels 200; Produktions-VER-Sicht über anderen Bereich 404', async () => {
    const m = stand().maengel.find((x) => x.geraetId === geraetId('L-006') && x.status !== 'behoben')!;
    als('verantwortlicher');
    expect((await mangelFotoNachreichen(INITIAL_ACTION_STATE, (() => {
      const fd = new FormData();
      fd.set('mangelId', m.id);
      fd.append('fotos', datei(jpeg()));
      return fd;
    })())).status).toBe('ok');
    const [id] = fotoIdsVon(m.id);
    als('pruefer');
    const pa = stand().pruefarten.find((p) => p.id === m.geraetPruefartId)!;
    expect((await hole(id)).status).toBe(200); // L-006: Prüfart des Mangels ist dem Demo-Prüfer zugewiesen
    pa.zugewiesenerPrueferId = null;
    expect((await hole(id)).status).toBe(404);
  });

  it('ADM entfernt → 404; Grund < 10 → Feldfehler; SIF abgelehnt; ungültige ID 404', async () => {
    const m = stand().maengel.find((x) => x.geraetId === geraetId('L-003') && x.status !== 'behoben')!;
    const [id] = fotoIdsVon(m.id);
    als('verantwortlicher');
    expect((await hole(id)).status).toBe(200);
    const fd = (grund: string, bestaetigt = true) => {
      const f = new FormData();
      f.set('fotoId', id);
      f.set('grund', grund);
      if (bestaetigt) f.set('bestaetigt', 'on');
      return f;
    };
    als('sifa');
    expect(await mangelFotoEntfernen(INITIAL_ACTION_STATE, fd('Person erkennbar'))).toMatchObject({ status: 'fehler' });
    als('admin');
    expect(await mangelFotoEntfernen(INITIAL_ACTION_STATE, fd('Person'))).toMatchObject({ status: 'fehler', feldfehler: { grund: [MANGEL_FOTO_TEXTE.entfernenGrund] } });
    expect(await mangelFotoEntfernen(INITIAL_ACTION_STATE, fd('Person erkennbar', false))).toMatchObject({ status: 'fehler', feldfehler: { bestaetigt: expect.any(Array) } });
    expect(await mangelFotoEntfernen(INITIAL_ACTION_STATE, fd('Person erkennbar'))).toMatchObject({ status: 'ok', meldung: 'Foto entfernt', id: m.id });
    expect((await hole(id)).status).toBe(404);
    expect((await hole('kein-uuid')).status).toBe(404);
    expect((await hole('00000000-0000-4000-8000-000000000000')).status).toBe(404);
    // Erneuter Versuch (Datei schon gelöscht → ok); nur ADM, Zod an der Grenze
    const nurId = (fotoId: string) => {
      const f = new FormData();
      f.set('fotoId', fotoId);
      return f;
    };
    expect(await mangelFotoDateiLoeschen(INITIAL_ACTION_STATE, nurId(id))).toMatchObject({ status: 'ok', meldung: MANGEL_FOTO_TEXTE.dateiGeloescht, id: m.id });
    expect(await mangelFotoDateiLoeschen(INITIAL_ACTION_STATE, nurId('kein-uuid'))).toMatchObject({ status: 'fehler' });
    als('verantwortlicher');
    expect(await mangelFotoDateiLoeschen(INITIAL_ACTION_STATE, nurId(id))).toMatchObject({ status: 'fehler' });
  });

  it('Entfernen: Datei bleibt liegen → Meldung an den ADM (fehler mit id), erneuter Versuch', async () => {
    const m = stand().maengel.find((x) => x.geraetId === geraetId('L-003') && x.status !== 'behoben')!;
    const [id] = fotoIdsVon(m.id);
    const r = repo();
    const speicherAus = vi.spyOn(r, 'loescheEntfernteMangelFotoDatei').mockResolvedValue(false);
    als('admin');
    const f = new FormData();
    f.set('fotoId', id);
    f.set('grund', 'Person erkennbar');
    f.set('bestaetigt', 'on');
    expect(await mangelFotoEntfernen(INITIAL_ACTION_STATE, f)).toEqual({
      status: 'fehler',
      id: m.id,
      meldung: `Foto entfernt. ${MANGEL_FOTO_TEXTE.dateiNichtGeloescht}`,
    });
    const g = new FormData();
    g.set('fotoId', id);
    expect(await mangelFotoDateiLoeschen(INITIAL_ACTION_STATE, g)).toEqual({ status: 'fehler', id: m.id, meldung: MANGEL_FOTO_TEXTE.dateiNichtGeloescht });
    speicherAus.mockRestore();
    expect(await mangelFotoDateiLoeschen(INITIAL_ACTION_STATE, g)).toEqual({ status: 'ok', id: m.id, meldung: MANGEL_FOTO_TEXTE.dateiGeloescht });
  });

  it('Nachreichen: Meldung, behoben → Fehler, ohne Foto → Feldfehler', async () => {
    als('verantwortlicher');
    const offen = stand().maengel.find((x) => x.geraetId === geraetId('L-003') && x.status !== 'behoben')!;
    const behoben = stand().maengel.find((x) => x.status === 'behoben' && x.geraetId === geraetId('L-008'))!;
    const fd = (mangelId: string, n: number) => {
      const f = new FormData();
      f.set('mangelId', mangelId);
      for (let i = 0; i < n; i++) f.append('fotos', datei(jpeg()));
      if (n === 0) f.append('fotos', leer());
      return f;
    };
    expect(await mangelFotoNachreichen(INITIAL_ACTION_STATE, fd(offen.id, 2))).toMatchObject({ status: 'ok', meldung: '2 Fotos hinzugefügt' });
    expect(await mangelFotoNachreichen(INITIAL_ACTION_STATE, fd(offen.id, 0))).toMatchObject({ status: 'fehler', feldfehler: { fotos: ['Bitte mindestens ein Foto wählen.'] } });
    expect(await mangelFotoNachreichen(INITIAL_ACTION_STATE, fd(behoben.id, 1))).toMatchObject({ status: 'fehler' });
    als('mitarbeiter');
    expect(await mangelFotoNachreichen(INITIAL_ACTION_STATE, fd(offen.id, 1))).toMatchObject({ status: 'fehler' });
  });
});
