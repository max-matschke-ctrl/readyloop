import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { OFFLINE_CACHE_DATEN, OFFLINE_MAX_QR_SEITEN, type OfflineSchnappschuss } from '@/domain/types';
import { CacheStorageAttrappe } from './cache-attrappe';
import {
  abgleichen,
  datenUrl,
  leseMeineGeraete,
  leseQr,
  leseSchluessel,
  loescheAlles,
  schreibeSchnappschuss,
} from './offline-speicher';

const STAND = '2026-12-02T07:00:00.000Z';
const JETZT = new Date('2026-12-02T09:00:00.000Z');

function meine(schluessel = 'v1:u1:o1:mitarbeiter', stand = STAND): OfflineSchnappschuss {
  return { version: 1, art: 'meine_geraete', schluessel, token: null, stand, organisationName: 'Elbtal', eintraege: [] };
}
function qr(token: string, stand: string, schluessel = 'v1:u1:o1:mitarbeiter'): OfflineSchnappschuss {
  return { version: 1, art: 'qr', schluessel, token, stand, organisationName: 'Elbtal', eintraege: [] };
}

let speicher: CacheStorageAttrappe;
beforeEach(() => {
  speicher = new CacheStorageAttrappe();
  (globalThis as { caches?: unknown }).caches = speicher;
});
afterEach(() => {
  delete (globalThis as { caches?: unknown }).caches;
});

describe('offline-speicher', () => {
  it('schreibt und liest „Meine Geräte“ und den Schlüssel', async () => {
    await schreibeSchnappschuss(meine());
    expect((await leseMeineGeraete(JETZT))?.stand).toBe(STAND);
    expect(await leseSchluessel()).toBe('v1:u1:o1:mitarbeiter');
    expect(datenUrl('meine-geraete')).toBe('http://localhost/__readyloop-offline/meine-geraete');
  });

  it('verwirft abgelaufene Einträge (älter als 7 Tage) und löscht sie', async () => {
    await schreibeSchnappschuss(meine());
    const genau7 = new Date(Date.parse(STAND) + 7 * 24 * 3600_000);
    expect(await leseMeineGeraete(genau7)).not.toBeNull();
    const danach = new Date(genau7.getTime() + 60_000);
    expect(await leseMeineGeraete(danach)).toBeNull();
    const cache = await speicher.open(OFFLINE_CACHE_DATEN);
    expect(cache.eintraege.has(datenUrl('meine-geraete'))).toBe(false);
  });

  it('verdrängt den ältesten QR-Eintrag ab dem 21.', async () => {
    for (let i = 0; i <= OFFLINE_MAX_QR_SEITEN; i++) {
      const stand = new Date(Date.parse(STAND) + i * 60_000).toISOString();
      await schreibeSchnappschuss(qr(`token${String(i).padStart(2, '0')}`, stand));
    }
    const spaeter = new Date(Date.parse(STAND) + 3600_000);
    expect(await leseQr('token00', spaeter)).toBeNull();
    expect(await leseQr('token01', spaeter)).not.toBeNull();
    expect(await leseQr(`token${OFFLINE_MAX_QR_SEITEN}`, spaeter)).not.toBeNull();
    const cache = await speicher.open(OFFLINE_CACHE_DATEN);
    const qrAnzahl = [...cache.eintraege.keys()].filter((k) => k.includes('/__readyloop-offline/g/')).length;
    expect(qrAnzahl).toBe(OFFLINE_MAX_QR_SEITEN);
  });

  it('loescheAlles entfernt alle readyloop-*-Caches, fremde bleiben', async () => {
    await schreibeSchnappschuss(meine());
    await speicher.open('readyloop-shell-1');
    await speicher.open('anderer-cache');
    await loescheAlles();
    expect(await speicher.keys()).toEqual(['anderer-cache']);
    expect(await leseMeineGeraete(JETZT)).toBeNull();
  });

  it('Abgleich: null löscht, anderer Schlüssel löscht, gleicher Schlüssel behält', async () => {
    await schreibeSchnappschuss(meine());
    expect(await abgleichen('v1:u1:o1:mitarbeiter')).toBe(false);
    expect(await leseMeineGeraete(JETZT)).not.toBeNull();
    expect(await abgleichen('v1:u1:o1:verantwortlicher')).toBe(true);
    expect(await leseMeineGeraete(JETZT)).toBeNull();
    await schreibeSchnappschuss(meine());
    expect(await abgleichen(null)).toBe(true);
    expect(await leseMeineGeraete(JETZT)).toBeNull();
  });

  it('Schreiben mit anderem Schlüssel ersetzt alle alten Daten', async () => {
    await schreibeSchnappschuss(qr('tokenA', STAND));
    await schreibeSchnappschuss(meine('v1:u2:o1:mitarbeiter'));
    expect(await leseQr('tokenA', JETZT)).toBeNull();
    expect(await leseSchluessel()).toBe('v1:u2:o1:mitarbeiter');
  });

  it('ohne Cache Storage passiert nichts', async () => {
    delete (globalThis as { caches?: unknown }).caches;
    await expect(schreibeSchnappschuss(meine())).resolves.toBeUndefined();
    expect(await leseMeineGeraete(JETZT)).toBeNull();
  });
});
