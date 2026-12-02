// BE-64 (I5, F-91, Q-124): GET /api/sitzung/beendet – 303 auf /login mit Clear-Site-Data, ohne Daten, ohne Parameter.
import { describe, expect, it } from 'vitest';
import * as route from '@/app/api/sitzung/beendet/route';

describe('GET /api/sitzung/beendet', () => {
  it('303 → /login, Clear-Site-Data cache+storage, no-store, leerer Body', async () => {
    const r = route.GET();
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('/login');
    expect(r.headers.get('clear-site-data')).toBe('"cache", "storage"');
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect(await r.text()).toBe('');
  });

  it('liest keine Parameter (kein offener Redirect) und hat keine Sitzungsprüfung', () => {
    expect(route.GET.length).toBe(0);
    expect(route.dynamic).toBe('force-dynamic');
    expect(route.runtime).toBe('nodejs');
  });
});
