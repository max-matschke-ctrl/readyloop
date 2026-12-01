// BE-32 (I4a, F-50, Q-75): HMAC-SHA256 über die gelesene Tabelle, damit der Browser sie nicht unbemerkt ändern kann.
// Mitsigniert: Organisation (keine Weitergabe an einen anderen Betrieb) und Ablaufzeit (kein Wiederverwenden alter Tabellen).
// Format der Signatur: `<Ablauf in Sekunden seit 1970>.<HMAC base64url>`.
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { ImportTabelle } from '@/domain/types';
import { betriebsmodus } from '../betriebsmodus';

/** Nur Demo/Entwicklung ohne (gültiges) IMPORT_SIGNATUR_SECRET. */
export const IMPORT_ENTWICKLUNGS_SCHLUESSEL = 'readyloop-dev-nur-import';
export const IMPORT_SECRET_MIN = 32;
/** Gültigkeit einer signierten Tabelle (Lesen → Vorschau → Übernahme). */
export const IMPORT_SIGNATUR_GUELTIG_MS = 2 * 60 * 60 * 1000;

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
function kanonisch(t: Omit<ImportTabelle, 'signatur'>, organisationId: string, ablauf: number): string {
  return JSON.stringify([
    'v2',
    organisationId,
    ablauf,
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

function hmac(t: Omit<ImportTabelle, 'signatur'>, organisationId: string, ablauf: number, schluessel: Buffer): Buffer {
  return createHmac('sha256', schluessel).update(kanonisch(t, organisationId, ablauf), 'utf8').digest();
}

/** Wirft ohne Schlüssel. Gültig für die Organisation bis jetzt + IMPORT_SIGNATUR_GUELTIG_MS. */
export function signiereTabelle(t: Omit<ImportTabelle, 'signatur'>, organisationId: string, jetzt: number = Date.now()): ImportTabelle {
  const schluessel = importSchluessel();
  if (!schluessel) throw new Error('Import ist nicht eingerichtet (IMPORT_SIGNATUR_SECRET fehlt).');
  const { quelle, dateiname, dateiTyp, dateiGroesse, dateiSha256, blatt, blaetter, kopfzeile, spalten, zeilen, ki } = t;
  const sauber = { quelle, dateiname, dateiTyp, dateiGroesse, dateiSha256, blatt, blaetter, kopfzeile, spalten, zeilen, ki };
  const ablauf = Math.floor((jetzt + IMPORT_SIGNATUR_GUELTIG_MS) / 1000);
  return { ...sauber, signatur: `${ablauf}.${hmac(sauber, organisationId, ablauf, schluessel).toString('base64url')}` };
}

/** Echt, für diese Organisation signiert und nicht abgelaufen. */
export function tabelleGueltig(t: ImportTabelle, organisationId: string, jetzt: number = Date.now()): boolean {
  const schluessel = importSchluessel();
  if (!schluessel || typeof t?.signatur !== 'string') return false;
  const m = /^(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(t.signatur);
  if (!m) return false;
  const ablauf = Number(m[1]);
  if (ablauf * 1000 <= jetzt) return false;
  try {
    const erwartet = hmac(t, organisationId, ablauf, schluessel);
    const erhalten = Buffer.from(m[2]!, 'base64url');
    return erhalten.length === erwartet.length && timingSafeEqual(erhalten, erwartet);
  } catch {
    return false;
  }
}
