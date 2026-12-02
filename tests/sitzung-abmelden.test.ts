// F-91, FE-41 (Review I5): Abmelden per POST /api/sitzung/abmelden (Formular-POST statt Server Action).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const cookieJar = new Map<string, { value: string }>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name)!.value } : undefined),
    getAll: () => [...cookieJar.entries()].map(([name, v]) => ({ name, value: v.value })),
    set: (name: string, value: string) => cookieJar.set(name, { value }),
    delete: (arg: string | { name: string }) => cookieJar.delete(typeof arg === 'string' ? arg : arg.name),
  }),
}));

import * as route from '@/app/api/sitzung/abmelden/route';
import { istGleicheOrigin } from '@/server/sitzung-beenden';
import { DEMO_COOKIE, ORG_COOKIE } from '@/server/sitzung';

const post = (headers: Record<string, string>) =>
  new Request('http://localhost:3000/api/sitzung/abmelden', { method: 'POST', headers: { host: 'localhost:3000', ...headers } });

describe('POST /api/sitzung/abmelden', () => {
  beforeEach(() => {
    cookieJar.clear();
    cookieJar.set(DEMO_COOKIE, { value: 'adm' });
    cookieJar.set(ORG_COOKIE, { value: 'org-1' });
  });

  it('gleiche Origin: Cookies gelöscht, 303 → /login mit Clear-Site-Data, leerer Body', async () => {
    const r = await route.POST(post({ origin: 'http://localhost:3000', 'sec-fetch-site': 'same-origin' }));
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('/login');
    expect(r.headers.get('clear-site-data')).toBe('"cache", "storage"');
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect(await r.text()).toBe('');
    expect(cookieJar.has(DEMO_COOKIE)).toBe(false);
    expect(cookieJar.has(ORG_COOKIE)).toBe(false);
  });

  it('ohne Sec-Fetch-Site genügt passender Origin-Header', async () => {
    const r = await route.POST(post({ origin: 'http://localhost:3000' }));
    expect(r.status).toBe(303);
    expect(cookieJar.size).toBe(0);
  });

  it.each([
    ['fremde Seite (Sec-Fetch-Site)', { origin: 'https://boese.example', 'sec-fetch-site': 'cross-site' }],
    ['fremder Origin ohne Sec-Fetch-Site', { origin: 'https://boese.example' }],
    ['Origin null', { origin: 'null' }],
    ['weder Origin noch Sec-Fetch-Site', {}],
  ])('lehnt ab: %s → 403, Sitzung bleibt', async (_name, headers) => {
    const r = await route.POST(post(headers));
    expect(r.status).toBe(403);
    expect(cookieJar.has(DEMO_COOKIE)).toBe(true);
    expect(cookieJar.has(ORG_COOKIE)).toBe(true);
  });

  it('GET ändert nichts (405)', () => {
    const r = route.GET();
    expect(r.status).toBe(405);
    expect(cookieJar.has(DEMO_COOKIE)).toBe(true);
  });

  it('istGleicheOrigin berücksichtigt x-forwarded-host', () => {
    expect(istGleicheOrigin(post({ origin: 'https://app.example', 'x-forwarded-host': 'app.example' }))).toBe(true);
  });
});

describe('AbmeldenKnopf', () => {
  const quelle = readFileSync(join(__dirname, '../src/components/AbmeldenKnopf.tsx'), 'utf8');

  it('postet als String-Action an den Route Handler, nicht an eine Server Action', () => {
    expect(quelle).toMatch(/action="\/api\/sitzung\/abmelden"/);
    expect(quelle).toMatch(/method="post"/);
    expect(quelle).not.toMatch(/from '@\/server\/actions'/);
    expect(quelle).not.toMatch(/action=\{/);
  });

  it('löscht vor dem Absenden die Offline-Daten', () => {
    expect(quelle).toMatch(/loescheAlles\(\)/);
    expect(quelle).toMatch(/anServiceWorker\('alles-loeschen'\)/);
  });
});
