// BE-62 (I5, F-94): Bildprüfung für Mangel-Fotos – Signatur, Abmessungen, Metadaten entfernen, SHA-256.
// Kein Neukodieren (Q-113), keine Abhängigkeit außer node:crypto, kein Logging von Inhalten.
// Entfernt: JPEG alle APPn außer APP0/APP2/APP14 und COM bis EOI (auch zwischen Scans) und alles nach EOI;
// PNG eXIf, tEXt, iTXt, zTXt, tIME und alles nach IEND; WebP EXIF, XMP (VP8X-Flags angepasst) und alles nach RIFF.
import { createHash } from 'node:crypto';
import {
  MANGEL_FOTO_MAX_BYTES,
  MANGEL_FOTO_MAX_MEGAPIXEL,
  MANGEL_FOTO_MAX_PX,
  MANGEL_FOTO_MIN_PX,
  MANGEL_FOTO_TEXTE,
  type MangelFotoMime,
} from '@/domain/types';
import type { HochgeladeneDatei } from './import/datei';

export type BildTyp = 'jpeg' | 'png' | 'webp';
export type BildFehlerCode = 'leer' | 'groesse' | 'format' | 'heic' | 'beschaedigt' | 'abmessung';
export type BildPruefung =
  | { ok: true; typ: BildTyp; mime: MangelFotoMime; endung: 'jpg' | 'png' | 'webp'; inhalt: Uint8Array; breite: number; hoehe: number; sha256: string }
  | { ok: false; code: BildFehlerCode; fehler: string }; // fehler aus MANGEL_FOTO_TEXTE

export const BILD_MIME: Record<BildTyp, MangelFotoMime> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
export const BILD_ENDUNG: Record<BildTyp, 'jpg' | 'png' | 'webp'> = { jpeg: 'jpg', png: 'png', webp: 'webp' };

const PNG_SIGNATUR = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const HEIC_MARKEN = new Set(['heic', 'heix', 'hevc', 'heif', 'mif1', 'msf1', 'heim', 'heis', 'hevm', 'hevs']);

class Beschaedigt extends Error {}

const ascii = (b: Uint8Array, von: number, laenge: number): string =>
  von + laenge > b.length ? '' : String.fromCharCode(...b.subarray(von, von + laenge));
const be16 = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const be32 = (b: Uint8Array, i: number) => ((b[i] << 24) >>> 0) + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]);
const le16 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const le24 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const le32 = (b: Uint8Array, i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)) + ((b[i + 3] << 24) >>> 0);

function verbinde(teile: Uint8Array[]): Uint8Array {
  const gesamt = teile.reduce((s, t) => s + t.length, 0);
  const aus = new Uint8Array(gesamt);
  let pos = 0;
  for (const t of teile) {
    aus.set(t, pos);
    pos += t.length;
  }
  return aus;
}

/** Typ nur über die Signatur. HEIC/HEIF über die ftyp-Box (Hauptmarke oder kompatible Marke). */
export function erkenneBildTyp(b: Uint8Array): BildTyp | 'heic' | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length >= 8 && PNG_SIGNATUR.every((x, i) => b[i] === x)) return 'png';
  if (b.length >= 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'webp';
  if (b.length >= 12 && ascii(b, 4, 4) === 'ftyp') {
    const boxEnde = Math.min(b.length, Math.max(16, be32(b, 0)));
    if (HEIC_MARKEN.has(ascii(b, 8, 4))) return 'heic';
    for (let i = 16; i + 4 <= boxEnde; i += 4) if (HEIC_MARKEN.has(ascii(b, i, 4))) return 'heic';
  }
  return null;
}

// ---------------------------------------------------------------------------
// JPEG
// ---------------------------------------------------------------------------

const istSof = (m: number) => m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;
const ohneLaenge = (m: number) => m === 0x01 || (m >= 0xd0 && m <= 0xd7);

interface JpegSegment {
  marker: number;
  start: number; // Position des 0xFF
  ende: number; // erste Position nach dem Segment
}

/** Segmente bis einschließlich SOS; wirft bei ungültiger Struktur. */
function jpegSegmente(b: Uint8Array): { segmente: JpegSegment[]; sos: number } {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) throw new Beschaedigt();
  const segmente: JpegSegment[] = [];
  let pos = 2;
  while (pos < b.length) {
    if (b[pos] !== 0xff) throw new Beschaedigt();
    const start = pos;
    while (pos < b.length && b[pos] === 0xff) pos++; // Füllbytes
    if (pos >= b.length) throw new Beschaedigt();
    const marker = b[pos];
    pos++;
    if (marker === 0xda) return { segmente, sos: start };
    if (marker === 0xd9 || marker === 0xd8 || marker === 0x00) throw new Beschaedigt();
    if (ohneLaenge(marker)) {
      segmente.push({ marker, start, ende: pos });
      continue;
    }
    if (pos + 2 > b.length) throw new Beschaedigt();
    const laenge = be16(b, pos);
    if (laenge < 2 || pos + laenge > b.length) throw new Beschaedigt();
    pos += laenge;
    segmente.push({ marker, start, ende: pos });
  }
  throw new Beschaedigt();
}

/**
 * Alle Segmente von SOI bis einschließlich EOI, auch zwischen mehreren Scans (progressiv). Ein SOS-Segment
 * umfasst seine Entropiedaten bis zum nächsten echten Marker (FF 00 = Stopfbyte, FF D0–D7 = RST gehören dazu).
 * Liefert die Position nach EOI; alles danach (Trailer, Bewegtbild) wird nie übernommen. Wirft ohne EOI.
 */
function jpegAlleSegmente(b: Uint8Array): { segmente: JpegSegment[]; ende: number } {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) throw new Beschaedigt();
  const segmente: JpegSegment[] = [];
  let pos = 2;
  while (pos < b.length) {
    if (b[pos] !== 0xff) throw new Beschaedigt();
    const start = pos;
    while (pos < b.length && b[pos] === 0xff) pos++; // Füllbytes
    if (pos >= b.length) throw new Beschaedigt();
    const marker = b[pos];
    pos++;
    if (marker === 0xd9) return { segmente, ende: pos };
    if (marker === 0xd8 || marker === 0x00) throw new Beschaedigt();
    if (ohneLaenge(marker)) {
      segmente.push({ marker, start, ende: pos });
      continue;
    }
    if (pos + 2 > b.length) throw new Beschaedigt();
    const laenge = be16(b, pos);
    if (laenge < 2 || pos + laenge > b.length) throw new Beschaedigt();
    pos += laenge;
    if (marker === 0xda) {
      // Entropiedaten bis zum nächsten Marker, der kein Stopfbyte und kein RST ist.
      for (;;) {
        if (pos + 1 >= b.length) throw new Beschaedigt();
        if (b[pos] === 0xff) {
          const n = b[pos + 1];
          if (n === 0x00 || (n >= 0xd0 && n <= 0xd7)) {
            pos += 2;
            continue;
          }
          break;
        }
        pos++;
      }
    }
    segmente.push({ marker, start, ende: pos });
  }
  throw new Beschaedigt();
}

function jpegAbmessungen(b: Uint8Array): { breite: number; hoehe: number } | null {
  const { segmente } = jpegSegmente(b);
  const sof = segmente.find((s) => istSof(s.marker));
  if (!sof) return null;
  // Segment: FF m L L P H H W W …
  const daten = datenStart(b, sof);
  if (daten + 5 > sof.ende) return null;
  return { hoehe: be16(b, daten + 1), breite: be16(b, daten + 3) };
}

/** Position des ersten Datenbytes nach FF…FF m L L. */
function datenStart(b: Uint8Array, s: JpegSegment): number {
  let p = s.start;
  while (b[p] === 0xff) p++;
  return p + 1 + 2;
}

/**
 * Positivliste für Anwendungs-Segmente: nur APP0 (JFIF), APP2 (ICC-Profil) und APP14 (Adobe, Farbtransformation)
 * bleiben. Alle anderen APPn (EXIF, XMP, IPTC, Herstellerdaten …) und COM werden entfernt – überall bis EOI,
 * also auch zwischen den Scans progressiver JPEGs.
 */
const JPEG_APP_BEHALTEN = new Set([0xe0, 0xe2, 0xee]);
const jpegEntfernen = (m: number) => m === 0xfe || (m >= 0xe0 && m <= 0xef && !JPEG_APP_BEHALTEN.has(m));

function jpegBereinigen(b: Uint8Array): Uint8Array {
  const { segmente } = jpegAlleSegmente(b);
  const teile: Uint8Array[] = [b.subarray(0, 2)];
  for (const s of segmente) if (!jpegEntfernen(s.marker)) teile.push(b.subarray(s.start, s.ende));
  teile.push(new Uint8Array([0xff, 0xd9]));
  return verbinde(teile);
}

// ---------------------------------------------------------------------------
// PNG
// ---------------------------------------------------------------------------

const PNG_ENTFERNEN = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME']);

interface PngChunk {
  typ: string;
  start: number;
  ende: number;
}

function pngChunks(b: Uint8Array): PngChunk[] {
  if (b.length < 8 || !PNG_SIGNATUR.every((x, i) => b[i] === x)) throw new Beschaedigt();
  const chunks: PngChunk[] = [];
  let pos = 8;
  while (pos + 12 <= b.length) {
    const laenge = be32(b, pos);
    const typ = ascii(b, pos + 4, 4);
    if (!/^[A-Za-z]{4}$/.test(typ)) throw new Beschaedigt();
    const ende = pos + 12 + laenge;
    if (ende > b.length) throw new Beschaedigt();
    chunks.push({ typ, start: pos, ende });
    pos = ende;
    if (typ === 'IEND') return chunks;
  }
  throw new Beschaedigt();
}

function pngAbmessungen(b: Uint8Array): { breite: number; hoehe: number } | null {
  const chunks = pngChunks(b);
  const ihdr = chunks[0];
  if (!ihdr || ihdr.typ !== 'IHDR' || ihdr.ende - ihdr.start < 12 + 8) return null;
  return { breite: be32(b, ihdr.start + 8), hoehe: be32(b, ihdr.start + 12) };
}

function pngBereinigen(b: Uint8Array): Uint8Array {
  const chunks = pngChunks(b);
  if (chunks[0]?.typ !== 'IHDR') throw new Beschaedigt();
  return verbinde([b.subarray(0, 8), ...chunks.filter((c) => !PNG_ENTFERNEN.has(c.typ)).map((c) => b.subarray(c.start, c.ende))]);
}

// ---------------------------------------------------------------------------
// WebP
// ---------------------------------------------------------------------------

const WEBP_ENTFERNEN = new Set(['EXIF', 'XMP ']);
const VP8X_EXIF = 0x08;
const VP8X_XMP = 0x04;

interface RiffChunk {
  typ: string;
  start: number;
  daten: number;
  laenge: number;
  ende: number; // inkl. Füllbyte
}

function webpChunks(b: Uint8Array): RiffChunk[] {
  if (b.length < 12 || ascii(b, 0, 4) !== 'RIFF' || ascii(b, 8, 4) !== 'WEBP') throw new Beschaedigt();
  const riffEnde = 8 + le32(b, 4);
  if (riffEnde > b.length || riffEnde < 12) throw new Beschaedigt();
  const chunks: RiffChunk[] = [];
  let pos = 12;
  while (pos < riffEnde) {
    if (pos + 8 > riffEnde) throw new Beschaedigt();
    const typ = ascii(b, pos, 4);
    const laenge = le32(b, pos + 4);
    const ende = pos + 8 + laenge + (laenge % 2);
    if (pos + 8 + laenge > riffEnde) throw new Beschaedigt();
    chunks.push({ typ, start: pos, daten: pos + 8, laenge, ende: Math.min(ende, riffEnde) });
    pos = ende;
  }
  if (chunks.length === 0) throw new Beschaedigt();
  return chunks;
}

function webpAbmessungen(b: Uint8Array): { breite: number; hoehe: number } | null {
  const chunks = webpChunks(b);
  const c = chunks[0];
  const d = c.daten;
  if (c.typ === 'VP8X' && c.laenge >= 10) return { breite: le24(b, d + 4) + 1, hoehe: le24(b, d + 7) + 1 };
  if (c.typ === 'VP8 ' && c.laenge >= 10) {
    if (b[d + 3] !== 0x9d || b[d + 4] !== 0x01 || b[d + 5] !== 0x2a) return null;
    return { breite: le16(b, d + 6) & 0x3fff, hoehe: le16(b, d + 8) & 0x3fff };
  }
  if (c.typ === 'VP8L' && c.laenge >= 5) {
    if (b[d] !== 0x2f) return null;
    const bits = le32(b, d + 1);
    return { breite: (bits & 0x3fff) + 1, hoehe: ((bits >>> 14) & 0x3fff) + 1 };
  }
  return null;
}

function webpBereinigen(b: Uint8Array): Uint8Array {
  const chunks = webpChunks(b).filter((c) => !WEBP_ENTFERNEN.has(c.typ));
  const teile = chunks.map((c) => {
    const teil = new Uint8Array(b.subarray(c.start, c.ende));
    if (c.typ === 'VP8X' && c.laenge >= 1) teil[8] &= ~(VP8X_EXIF | VP8X_XMP) & 0xff;
    // Ungerade Länge ohne Füllbyte (am Dateiende abgeschnitten) → Füllbyte ergänzen.
    return c.ende - c.start < 8 + c.laenge + (c.laenge % 2) ? verbinde([teil, new Uint8Array(1)]) : teil;
  });
  const koerper = verbinde(teile);
  const kopf = new Uint8Array(12);
  kopf.set([0x52, 0x49, 0x46, 0x46], 0);
  const groesse = koerper.length + 4;
  kopf[4] = groesse & 0xff;
  kopf[5] = (groesse >>> 8) & 0xff;
  kopf[6] = (groesse >>> 16) & 0xff;
  kopf[7] = (groesse >>> 24) & 0xff;
  kopf.set([0x57, 0x45, 0x42, 0x50], 8);
  return verbinde([kopf, koerper]);
}

// ---------------------------------------------------------------------------
// Öffentliche Funktionen
// ---------------------------------------------------------------------------

/** Abmessungen aus dem Dateikopf; null, wenn nicht lesbar. */
export function bildAbmessungen(b: Uint8Array, typ: BildTyp): { breite: number; hoehe: number } | null {
  try {
    if (typ === 'jpeg') return jpegAbmessungen(b);
    if (typ === 'png') return pngAbmessungen(b);
    return webpAbmessungen(b);
  } catch {
    return null;
  }
}

/** F-94: Metadaten entfernen; wirft bei ungültiger Struktur. Idempotent. */
export function entferneMetadaten(b: Uint8Array, typ: BildTyp): Uint8Array {
  try {
    if (typ === 'jpeg') return jpegBereinigen(b);
    if (typ === 'png') return pngBereinigen(b);
    return webpBereinigen(b);
  } catch (e) {
    if (e instanceof Beschaedigt || e instanceof RangeError) throw new Error('Ungültige Bildstruktur');
    throw e;
  }
}

const nein = (code: BildFehlerCode, fehler: string): BildPruefung => ({ ok: false, code, fehler });

/** Reihenfolge: leer → Größe → Typ (HEIC eigene Meldung) → Abmessungen → Metadaten → SHA-256. */
export function pruefeMangelFoto(datei: HochgeladeneDatei): BildPruefung {
  const b = datei.inhalt;
  if (datei.groesse <= 0 || b.length === 0) return nein('leer', MANGEL_FOTO_TEXTE.beschaedigt);
  if (datei.groesse > MANGEL_FOTO_MAX_BYTES || b.length > MANGEL_FOTO_MAX_BYTES) return nein('groesse', MANGEL_FOTO_TEXTE.zuGross);
  const typ = erkenneBildTyp(b);
  if (typ === 'heic') return nein('heic', MANGEL_FOTO_TEXTE.heic);
  if (typ === null) return nein('format', MANGEL_FOTO_TEXTE.format);
  const masse = bildAbmessungen(b, typ);
  if (!masse) return nein('beschaedigt', MANGEL_FOTO_TEXTE.beschaedigt);
  const { breite, hoehe } = masse;
  if (
    breite < MANGEL_FOTO_MIN_PX ||
    hoehe < MANGEL_FOTO_MIN_PX ||
    breite > MANGEL_FOTO_MAX_PX ||
    hoehe > MANGEL_FOTO_MAX_PX ||
    breite * hoehe > MANGEL_FOTO_MAX_MEGAPIXEL * 1_000_000
  ) {
    return nein('abmessung', MANGEL_FOTO_TEXTE.abmessung);
  }
  let inhalt: Uint8Array;
  try {
    inhalt = entferneMetadaten(b, typ);
  } catch {
    return nein('beschaedigt', MANGEL_FOTO_TEXTE.beschaedigt);
  }
  const sha256 = createHash('sha256').update(inhalt).digest('hex');
  return { ok: true, typ, mime: BILD_MIME[typ], endung: BILD_ENDUNG[typ], inhalt, breite, hoehe, sha256 };
}

/** Auslieferung (F-95): Signatur passt zum Mime-Typ und SHA-256 zur Zeile. */
export function bildUnversehrt(inhalt: Uint8Array, mime: MangelFotoMime, sha256: string): boolean {
  const typ = erkenneBildTyp(inhalt);
  return typ !== null && typ !== 'heic' && BILD_MIME[typ] === mime && createHash('sha256').update(inhalt).digest('hex') === sha256;
}
