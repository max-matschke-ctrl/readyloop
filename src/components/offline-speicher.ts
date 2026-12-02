// Offline-Speicher (FE-40/FE-41, F-91): Schnappschüsse als synthetische JSON-Antworten im Cache Storage.
// Nur auf diesem Gerät, nichts geht an den Server. Alle Zugriffe laufen nacheinander (eine Kette), damit
// Abgleich (Löschen) und Schreiben einer Seite sich nicht überholen.
import { offlineAbgelaufen } from '@/domain/offline';
import {
  OFFLINE_CACHE_DATEN,
  OFFLINE_DATEN_URL,
  OFFLINE_MAX_QR_SEITEN,
  type OfflineSchnappschuss,
} from '@/domain/types';

const PRAEFIX = 'readyloop-';

function speicher(): CacheStorage | null {
  return typeof globalThis.caches === 'undefined' ? null : globalThis.caches;
}

function basis(): string {
  const loc = (globalThis as { location?: { origin?: string } }).location;
  return loc?.origin && loc.origin !== 'null' ? loc.origin : 'http://localhost';
}

/** Absolute URL eines Eintrags: meine-geraete, g/{token}, schluessel. */
export function datenUrl(pfad: string): string {
  return new URL(`${OFFLINE_DATEN_URL}${pfad}`, basis()).toString();
}

const QR_PRAEFIX = () => datenUrl('g/');

let kette: Promise<unknown> = Promise.resolve();

/** Führt Zugriffe nacheinander aus; ein Fehler bricht die Kette nicht. */
function seriell<T>(fn: () => Promise<T>): Promise<T> {
  const p = kette.then(fn, fn);
  kette = p.catch(() => undefined);
  return p;
}

function json(wert: unknown): Response {
  return new Response(JSON.stringify(wert), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function istSchnappschuss(w: unknown): w is OfflineSchnappschuss {
  if (!w || typeof w !== 'object') return false;
  const s = w as Partial<OfflineSchnappschuss>;
  return (
    s.version === 1 &&
    (s.art === 'meine_geraete' || s.art === 'qr') &&
    typeof s.schluessel === 'string' &&
    typeof s.stand === 'string' &&
    typeof s.organisationName === 'string' &&
    Array.isArray(s.eintraege)
  );
}

async function lies(cache: Cache, url: string): Promise<unknown> {
  const antwort = await cache.match(url);
  if (!antwort) return null;
  try {
    return await antwort.json();
  } catch {
    return null;
  }
}

async function loescheAllesRoh(): Promise<void> {
  const s = speicher();
  if (!s) return;
  const namen = await s.keys();
  await Promise.all(namen.filter((n) => n.startsWith(PRAEFIX)).map((n) => s.delete(n)));
}

/** Löscht alle `readyloop-*`-Caches (Schnappschüsse und Offline-Seite), z. B. beim Abmelden. */
export function loescheAlles(): Promise<void> {
  return seriell(loescheAllesRoh);
}

async function leseSchluesselRoh(): Promise<string | null> {
  const s = speicher();
  if (!s || !(await s.has(OFFLINE_CACHE_DATEN))) return null;
  const cache = await s.open(OFFLINE_CACHE_DATEN);
  const w = await lies(cache, datenUrl('schluessel'));
  return w && typeof w === 'object' && typeof (w as { schluessel?: unknown }).schluessel === 'string'
    ? (w as { schluessel: string }).schluessel
    : null;
}

export function leseSchluessel(): Promise<string | null> {
  return seriell(leseSchluesselRoh);
}

/**
 * Abgleich (F-91 (2)): ohne Sitzung (null) oder mit anderem gespeicherten Schlüssel → alles löschen.
 * Ergebnis true, wenn gelöscht wurde.
 */
export function abgleichen(schluessel: string | null): Promise<boolean> {
  return seriell(async () => {
    if (!speicher()) return false;
    if (schluessel === null) {
      await loescheAllesRoh();
      return true;
    }
    const alt = await leseSchluesselRoh();
    if (alt !== null && alt !== schluessel) {
      await loescheAllesRoh();
      return true;
    }
    return false;
  });
}

/** Verdrängung: höchstens OFFLINE_MAX_QR_SEITEN QR-Einträge, der älteste (nach stand) fliegt zuerst. */
async function verdraengeQr(cache: Cache): Promise<void> {
  const praefix = QR_PRAEFIX();
  const schluessel = (await cache.keys()).filter((r) => r.url.startsWith(praefix));
  if (schluessel.length <= OFFLINE_MAX_QR_SEITEN) return;
  const mitStand = await Promise.all(
    schluessel.map(async (r) => {
      const w = await lies(cache, r.url);
      const t = istSchnappschuss(w) ? Date.parse(w.stand) : Number.NaN;
      return { url: r.url, t: Number.isNaN(t) ? Number.NEGATIVE_INFINITY : t };
    }),
  );
  mitStand.sort((a, b) => a.t - b.t);
  const zuViel = mitStand.length - OFFLINE_MAX_QR_SEITEN;
  await Promise.all(mitStand.slice(0, zuViel).map((e) => cache.delete(e.url)));
}

/**
 * Schreibt einen Schnappschuss (F-91): „Meine Geräte“ ersetzt den vorigen vollständig, QR je Token ein Eintrag.
 * Gehört der Speicher einem anderen Schlüssel, wird vorher alles gelöscht.
 */
export function schreibeSchnappschuss(s: OfflineSchnappschuss): Promise<void> {
  return seriell(async () => {
    const st = speicher();
    if (!st) return;
    const alt = await leseSchluesselRoh();
    if (alt !== null && alt !== s.schluessel) await loescheAllesRoh();
    const cache = await st.open(OFFLINE_CACHE_DATEN);
    await cache.put(datenUrl('schluessel'), json({ schluessel: s.schluessel }));
    if (s.art === 'meine_geraete') {
      await cache.put(datenUrl('meine-geraete'), json(s));
      return;
    }
    if (!s.token) return;
    await cache.put(datenUrl(`g/${encodeURIComponent(s.token)}`), json(s));
    await verdraengeQr(cache);
  });
}

async function leseEintrag(pfad: string, art: OfflineSchnappschuss['art'], jetzt: Date): Promise<OfflineSchnappschuss | null> {
  const st = speicher();
  if (!st || !(await st.has(OFFLINE_CACHE_DATEN))) return null;
  const cache = await st.open(OFFLINE_CACHE_DATEN);
  const url = datenUrl(pfad);
  const w = await lies(cache, url);
  if (!istSchnappschuss(w) || w.art !== art) return null;
  // Ablauf (F-91 (3)): älter als 7 Tage → verwerfen und löschen.
  if (offlineAbgelaufen(w.stand, jetzt)) {
    await cache.delete(url);
    return null;
  }
  // Gehört nicht zum gespeicherten Schlüssel → nicht anzeigen.
  const schluessel = await leseSchluesselRoh();
  if (schluessel !== null && schluessel !== w.schluessel) return null;
  return w;
}

export function leseMeineGeraete(jetzt: Date = new Date()): Promise<OfflineSchnappschuss | null> {
  return seriell(() => leseEintrag('meine-geraete', 'meine_geraete', jetzt));
}

export function leseQr(token: string, jetzt: Date = new Date()): Promise<OfflineSchnappschuss | null> {
  return seriell(() => leseEintrag(`g/${encodeURIComponent(token)}`, 'qr', jetzt));
}

/** Nachricht an den aktiven Service Worker (falls vorhanden): 'alles-loeschen' bzw. 'shell-aktualisieren'. */
export function anServiceWorker(typ: 'alles-loeschen' | 'shell-aktualisieren'): void {
  const nav = (globalThis as { navigator?: Navigator }).navigator;
  nav?.serviceWorker?.controller?.postMessage({ typ });
}
