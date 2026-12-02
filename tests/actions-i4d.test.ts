// BE-49: Actions I4d – Sofortmeldung nach der Antwort (F-74, F-78), Bestätigungstext, Auslöser nur bei „gefährlich“.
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

// Steuerbarer Mail-Adapter: senden() hängt, bis der Test ihn freigibt.
const steuerung = vi.hoisted(() => ({
  modus: 'vorschau' as 'vorschau' | 'aus',
  aufrufe: [] as { an: string; art: string }[],
  freigeben: [] as (() => void)[],
}));
vi.mock('@/server/mail/index', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/server/mail/index')>();
  return {
    ...original,
    mailModus: () => steuerung.modus,
    holeMailAdapter: () =>
      steuerung.modus === 'aus'
        ? null
        : {
            modus: 'vorschau' as const,
            senden: (mail: { an: string }, meta: { art: string }) => {
              steuerung.aufrufe.push({ an: mail.an, art: meta.art });
              return new Promise((r) => steuerung.freigeben.push(() => r({ ok: true, anbieterId: `t-${steuerung.aufrufe.length}` })));
            },
          },
  };
});

import { INITIAL_ACTION_STATE, MANGEL_GEMELDET_MIT_MAIL, type DemoRolle } from '@/domain/types';
import { mangelErfassen, mangelMelden } from '@/server/actions';
import { listeGeraete } from '@/server/data';
import { DEMO_BENUTZER_IDS } from '@/server/repo/demo/daten';
import { demoRepository, demoStandVon } from '@/server/repo/demo/repository';
import { heuteBerlin } from '@/domain/datum';
import { DEMO_COOKIE } from '@/server/sitzung';

const als = (rolle: DemoRolle) => cookieJar.set(DEMO_COOKIE, { value: rolle });
const form = (werte: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(werte)) fd.set(k, v);
  return fd;
};
async function idVon(inv: string): Promise<string> {
  const vorher = cookieJar.get(DEMO_COOKIE)?.value as DemoRolle | undefined;
  als('admin');
  const id = (await listeGeraete()).find((g) => g.geraet.inventarnummer === inv)!.geraet.id;
  if (vorher) als(vorher);
  return id;
}
const sofortVersaende = () => demoStandVon(demoRepository(heuteBerlin())).mailVersand.filter((v) => v.art === 'mangel_sofort');
/** Wartet, bis alle angestoßenen Hintergrundaufgaben gelaufen sind (Makrotasks). */
const leerlaufen = async () => {
  for (let i = 0; i < 20; i += 1) await new Promise((r) => setTimeout(r, 0));
};

beforeEach(() => {
  cookieJar.clear();
  steuerung.modus = 'vorschau';
  steuerung.aufrufe.length = 0;
  steuerung.freigeben.length = 0;
  delete (globalThis as { __readyloopDemoRepository?: unknown }).__readyloopDemoRepository;
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
  vi.stubEnv('READYLOOP_DEMO', '');
  vi.stubEnv('NODE_ENV', 'development');
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

describe('mangelMelden gefährlich (F-74, F-78)', () => {
  it('antwortet, ohne auf den Versand zu warten; Bestätigung mit Mail-Hinweis; danach Mails an VER und Sifa', async () => {
    const l002 = await idVon('L-002');
    als('mitarbeiter');
    const antwort = await mangelMelden(INITIAL_ACTION_STATE, form({ geraetId: l002, schwere: 'gefaehrlich', beschreibung: 'Bremse greift nicht' }));
    expect(antwort).toMatchObject({ status: 'ok', meldung: MANGEL_GEMELDET_MIT_MAIL });
    // Die Antwort ist da, der Adapter hat noch nichts zugestellt.
    expect(steuerung.freigeben).toHaveLength(0);
    await leerlaufen();
    // Erster Empfänger hängt im Adapter; Versand ist reserviert, die Meldung längst beantwortet.
    expect(steuerung.aufrufe).toHaveLength(1);
    expect(sofortVersaende().map((v) => v.status)).toEqual(['vorbereitet']);
    steuerung.freigeben[0]();
    await leerlaufen();
    steuerung.freigeben[1]();
    await leerlaufen();
    expect(steuerung.aufrufe.map((a) => a.art)).toEqual(['mangel_sofort', 'mangel_sofort']);
    expect(sofortVersaende().map((v) => v.status)).toEqual(['vorschau', 'vorschau']);
  });

  it('Modus aus → Bestätigung ohne Mail-Hinweis, keine Mail, kein Protokoll', async () => {
    steuerung.modus = 'aus';
    const l002 = await idVon('L-002');
    als('mitarbeiter');
    expect(await mangelMelden(INITIAL_ACTION_STATE, form({ geraetId: l002, schwere: 'gefaehrlich', beschreibung: 'Bremse greift nicht' }))).toMatchObject({
      status: 'ok',
      meldung: 'Mangel gemeldet. Er steht beim Verantwortlichen in der Mängelliste.',
    });
    await leerlaufen();
    expect(steuerung.aufrufe).toHaveLength(0);
    expect(sofortVersaende()).toHaveLength(0);
  });

  it('erheblich → kein Mail-Hinweis, keine Sofortmail', async () => {
    const l002 = await idVon('L-002');
    als('mitarbeiter');
    expect((await mangelMelden(INITIAL_ACTION_STATE, form({ geraetId: l002, schwere: 'erheblich', beschreibung: 'Rad quietscht' }))).meldung).toBe(
      'Mangel gemeldet. Er steht beim Verantwortlichen in der Mängelliste.',
    );
    await leerlaufen();
    expect(steuerung.aufrufe).toHaveLength(0);
  });

  it('Validierungsfehler → nichts ausgelöst', async () => {
    const l002 = await idVon('L-002');
    als('mitarbeiter');
    expect((await mangelMelden(INITIAL_ACTION_STATE, form({ geraetId: l002, schwere: 'gefaehrlich', beschreibung: 'ab' }))).status).toBe('fehler');
    await leerlaufen();
    expect(steuerung.aufrufe).toHaveLength(0);
  });
});

describe('mangelErfassen gefährlich (F-74)', () => {
  it('VER Lager erfasst → Redirect wie bisher, Sofortmeldung nur an die Sifa (Q-94)', async () => {
    const l002 = await idVon('L-002');
    als('verantwortlicher');
    let fehler = '';
    try {
      await mangelErfassen(INITIAL_ACTION_STATE, form({ geraetId: l002, beschreibung: 'Hubzylinder undicht', schwere: 'gefaehrlich', termin: heuteBerlin(), verantwortlichId: DEMO_BENUTZER_IDS.marco }));
    } catch (e) {
      fehler = (e as Error).message;
    }
    expect(fehler).toMatch(/^REDIRECT:\/maengel\//);
    await leerlaufen();
    expect(steuerung.aufrufe).toHaveLength(1);
    expect(steuerung.aufrufe[0].an).toBe(demoStandVon(demoRepository(heuteBerlin())).benutzer.find((b) => b.id === DEMO_BENUTZER_IDS.jens)!.email);
    steuerung.freigeben[0]();
    await leerlaufen();
    expect(sofortVersaende().map((v) => v.status)).toEqual(['vorschau']);
  });

  it('gering → keine Sofortmeldung', async () => {
    const l002 = await idVon('L-002');
    als('verantwortlicher');
    await mangelErfassen(INITIAL_ACTION_STATE, form({ geraetId: l002, beschreibung: 'Aufkleber blass', schwere: 'gering', termin: heuteBerlin(), verantwortlichId: DEMO_BENUTZER_IDS.marco })).catch(() => undefined);
    await leerlaufen();
    expect(steuerung.aufrufe).toHaveLength(0);
  });
});

describe('nachDerAntwort', () => {
  it('außerhalb eines Request-Kontexts direkt ausgeführt; Fehler nur mit Code geloggt', async () => {
    const { nachDerAntwort } = await import('@/server/nach-antwort');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let gelaufen = false;
    nachDerAntwort(async () => {
      gelaufen = true;
    });
    nachDerAntwort(async () => {
      throw Object.assign(new Error('geheim@example.org Inhalt'), { code: 'P0001' });
    });
    await leerlaufen();
    expect(gelaufen).toBe(true);
    const log = warn.mock.calls.map((c) => c.join(' ')).join('\n');
    expect(log).toContain('P0001');
    expect(log).not.toContain('geheim');
  });
});

describe('Statisch (BE-51, F-77)', () => {
  it('src/app/** und src/components/** importieren erinnerungen/mangel-sofort und nach-antwort nicht direkt (nur über actions.ts)', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const path = await import('node:path');
    const wurzel = path.resolve(__dirname, '..');
    const dateien = (verz: string): string[] =>
      readdirSync(verz).flatMap((n) => {
        const p = path.join(verz, n);
        return statSync(p).isDirectory() ? dateien(p) : /\.(ts|tsx)$/.test(n) ? [p] : [];
      });
    const importeure = dateien(path.join(wurzel, 'src'))
      .filter((p) => /(?:from\s+|import\(\s*)['"][^'"]*(erinnerungen\/mangel-sofort|\/nach-antwort)['"]/.test(readFileSync(p, 'utf8')))
      .map((p) => path.relative(wurzel, p).split(path.sep).join('/'))
      .sort();
    expect(importeure.filter((r) => r.startsWith('src/app/') || r.startsWith('src/components/'))).toEqual([]);
    expect(importeure).toContain('src/server/actions.ts');
  });
});
