// F-71 (Review I4e): `/api/export/xlsx?zip=1` liefert die Excel-Datei für das ZIP ohne eigenes Protokoll – das ZIP ist
// bereits beim Manifest protokolliert. Damit das nicht zum Umgehen des Protokolls taugt, gilt zip=1 nur mit einem
// kurzlebigen Token aus dem Manifest: HMAC-SHA256 über Organisation, Benutzer, kanonische Auswahl und Ablauf.
// Format: `<Ablauf in Sekunden seit 1970>.<HMAC base64url>`. Ohne (gültigen) Token wird protokolliert.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { importSchluessel } from '../import/signatur';

/** Gültigkeit des Tokens (Manifest → Excel-Abruf im Browser). */
export const ZIP_TOKEN_GUELTIG_MS = 15 * 60 * 1000;
export const EXPORT_SECRET_MIN = 32;

/** EXPORT_SIGNATUR_SECRET (≥ 32 Zeichen), sonst der Import-Schlüssel (eigener Kontext im HMAC); sonst null. */
function schluessel(): Buffer | null {
  const secret = process.env.EXPORT_SIGNATUR_SECRET;
  if (secret && secret.length >= EXPORT_SECRET_MIN) return Buffer.from(secret, 'utf8');
  return importSchluessel();
}

export interface ZipTokenBezug {
  organisationId: string;
  benutzerId: string;
  /** Kanonische Auswahl (auswahlParameter ohne zip/token). */
  auswahl: string;
}

function hmac(k: Buffer, b: ZipTokenBezug, ablauf: number): Buffer {
  return createHmac('sha256', k)
    .update(JSON.stringify(['readyloop-export-zip-v1', b.organisationId, b.benutzerId, b.auswahl, ablauf]), 'utf8')
    .digest();
}

/** Token für die xlsxUrl im Manifest; null ohne Schlüssel (dann wird der Abruf protokolliert). */
export function erzeugeZipToken(b: ZipTokenBezug, jetzt: number = Date.now()): string | null {
  const k = schluessel();
  if (!k) return null;
  const ablauf = Math.floor((jetzt + ZIP_TOKEN_GUELTIG_MS) / 1000);
  return `${ablauf}.${hmac(k, b, ablauf).toString('base64url')}`;
}

/** Echt, für Organisation, Benutzer und Auswahl ausgestellt und nicht abgelaufen. */
export function zipTokenGueltig(token: string | null, b: ZipTokenBezug, jetzt: number = Date.now()): boolean {
  if (!token) return false;
  const m = /^(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!m) return false;
  const ablauf = Number(m[1]);
  if (ablauf * 1000 < jetzt || ablauf * 1000 > jetzt + ZIP_TOKEN_GUELTIG_MS + 60_000) return false;
  const k = schluessel();
  if (!k) return false;
  const erwartet = hmac(k, b, ablauf);
  const gegeben = Buffer.from(m[2], 'base64url');
  return gegeben.length === erwartet.length && timingSafeEqual(gegeben, erwartet);
}
