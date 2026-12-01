// BE-32 (I4a, F-50, Q-75): HMAC-SHA256 über die gelesene Tabelle, damit der Browser sie nicht unbemerkt ändern kann.
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { ImportTabelle } from '@/domain/types';
import { betriebsmodus } from '../betriebsmodus';

/** Nur Demo/Entwicklung ohne (gültiges) IMPORT_SIGNATUR_SECRET. */
export const IMPORT_ENTWICKLUNGS_SCHLUESSEL = 'readyloop-dev-nur-import';
export const IMPORT_SECRET_MIN = 32;

/** IMPORT_SIGNATUR_SECRET (≥ 32 Zeichen); Demo/Entwicklung fester Entwicklungsschlüssel; sonst null (nicht eingerichtet). */
export function importSchluessel(): Buffer | null {
  const secret = process.env.IMPORT_SIGNATUR_SECRET;
  if (secret && secret.length >= IMPORT_SECRET_MIN) return Buffer.from(secret, 'utf8');
  if (betriebsmodus() === 'demo' || process.env.NODE_ENV !== 'production') {
    return Buffer.from(IMPORT_ENTWICKLUNGS_SCHLUESSEL, 'utf8');
  }
  return null;
}

/** Kanonische Form: feste Feldreihenfolge als JSON-Array (unabhängig von der Schlüsselreihenfolge im Objekt). */
function kanonisch(t: Omit<ImportTabelle, 'signatur'>): string {
  return JSON.stringify([
    'v1',
    t.quelle,
    t.dateiname,
    t.dateiTyp,
    t.dateiGroesse,
    t.dateiSha256,
    t.blatt,
    t.blaetter,
    t.kopfzeile,
    t.spalten,
    t.zeilen.map((z) => [z.nr, z.zellen, z.gekuerzt]),
    t.ki,
  ]);
}

function hmac(t: Omit<ImportTabelle, 'signatur'>, schluessel: Buffer): Buffer {
  return createHmac('sha256', schluessel).update(kanonisch(t), 'utf8').digest();
}

/** Wirft ohne Schlüssel. */
export function signiereTabelle(t: Omit<ImportTabelle, 'signatur'>): ImportTabelle {
  const schluessel = importSchluessel();
  if (!schluessel) throw new Error('Import ist nicht eingerichtet (IMPORT_SIGNATUR_SECRET fehlt).');
  const { quelle, dateiname, dateiTyp, dateiGroesse, dateiSha256, blatt, blaetter, kopfzeile, spalten, zeilen, ki } = t;
  const sauber = { quelle, dateiname, dateiTyp, dateiGroesse, dateiSha256, blatt, blaetter, kopfzeile, spalten, zeilen, ki };
  return { ...sauber, signatur: hmac(sauber, schluessel).toString('base64url') };
}

export function tabelleGueltig(t: ImportTabelle): boolean {
  const schluessel = importSchluessel();
  if (!schluessel || typeof t?.signatur !== 'string') return false;
  try {
    const erwartet = hmac(t, schluessel);
    const erhalten = Buffer.from(t.signatur, 'base64url');
    return erhalten.length === erwartet.length && timingSafeEqual(erhalten, erwartet);
  } catch {
    return false;
  }
}
