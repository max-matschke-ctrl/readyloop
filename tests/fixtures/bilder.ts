// BE-62 (I5): Bild-Fixtures, im Code erzeugt (keine Binärdateien). Nur Struktur, keine echten Bilddaten nötig.
import { crc32, pngChunk, PNG_SIGNATUR } from '@/server/repo/demo/demo-foto';

export { crc32 };

export const ascii = (s: string): Uint8Array => new TextEncoder().encode(s);

export function verbinde(...teile: Uint8Array[]): Uint8Array {
  const aus = new Uint8Array(teile.reduce((s, t) => s + t.length, 0));
  let o = 0;
  for (const t of teile) {
    aus.set(t, o);
    o += t.length;
  }
  return aus;
}

/** JPEG-Segment FF m L L + Daten. */
export function jpegSegment(marker: number, daten: Uint8Array): Uint8Array {
  const l = daten.length + 2;
  return verbinde(new Uint8Array([0xff, marker, (l >> 8) & 0xff, l & 0xff]), daten);
}

/** EXIF (TIFF big endian) mit IFD0 → GPS-IFD (Breite/Länge). */
export function exifApp1(): Uint8Array {
  const tiff = new Uint8Array([
    0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, // MM, 42, IFD0 bei 8
    0x00, 0x01, // 1 Eintrag
    0x88, 0x25, 0x00, 0x04, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x1a, // GPSInfo → 26
    0x00, 0x00, 0x00, 0x00, // kein weiteres IFD
    0x00, 0x02, // GPS-IFD: 2 Einträge
    0x00, 0x01, 0x00, 0x02, 0x00, 0x00, 0x00, 0x02, 0x4e, 0x00, 0x00, 0x00, // GPSLatitudeRef 'N'
    0x00, 0x03, 0x00, 0x02, 0x00, 0x00, 0x00, 0x02, 0x45, 0x00, 0x00, 0x00, // GPSLongitudeRef 'E'
    0x00, 0x00, 0x00, 0x00,
  ]);
  return jpegSegment(0xe1, verbinde(ascii('Exif\0\0'), tiff, ascii('GPS 51.0504 13.7373')));
}

export const XMP_KENNUNG = 'http://ns.adobe.com/xap/1.0/';

/** Entropie-Daten ohne Marker (mit Stopfbyte FF 00 und RST0), Länge n. */
export function entropie(n: number): Uint8Array {
  const d = new Uint8Array(n);
  for (let i = 0; i < n; i++) d[i] = (i * 31 + 7) % 251; // nie 0xFF
  if (n > 10) {
    d[3] = 0xff;
    d[4] = 0x00;
    d[8] = 0xff;
    d[9] = 0xd0;
  }
  return d;
}

export interface JpegOptionen {
  breite?: number;
  hoehe?: number;
  metadaten?: boolean;
  entropieBytes?: number;
  sofMarker?: number;
  anhang?: Uint8Array; // Daten nach EOI
}

/** Minimales JPEG: SOI, APP0, [APP1 EXIF, APP1 XMP, APP13, COM], APP2 ICC, DQT, SOFn, DHT, SOS, Daten, EOI. */
export function jpeg(o: JpegOptionen = {}): Uint8Array {
  const breite = o.breite ?? 640;
  const hoehe = o.hoehe ?? 480;
  const meta = o.metadaten ?? true;
  const app0 = jpegSegment(0xe0, verbinde(ascii('JFIF\0'), new Uint8Array([1, 1, 0, 0, 1, 0, 1, 0, 0])));
  const app2 = jpegSegment(0xe2, verbinde(ascii('ICC_PROFILE\0'), new Uint8Array([1, 1, 0, 0, 0, 0])));
  const xmp = jpegSegment(0xe1, verbinde(ascii(`${XMP_KENNUNG}\0`), ascii('<x:xmpmeta><exif:GPSLatitude>51,3.02N</exif:GPSLatitude></x:xmpmeta>')));
  const iptc = jpegSegment(0xed, verbinde(ascii('Photoshop 3.0\0'), ascii('8BIM IPTC Fotograf Max Muster')));
  const com = jpegSegment(0xfe, ascii('Kommentar: Halle 3, Max Muster'));
  const dqt = jpegSegment(0xdb, new Uint8Array(65));
  const sof = jpegSegment(o.sofMarker ?? 0xc0, new Uint8Array([8, (hoehe >> 8) & 0xff, hoehe & 0xff, (breite >> 8) & 0xff, breite & 0xff, 1, 1, 0x11, 0]));
  const dht = jpegSegment(0xc4, new Uint8Array(20));
  const sos = jpegSegment(0xda, new Uint8Array([1, 1, 0, 0, 0x3f, 0]));
  const teile = [new Uint8Array([0xff, 0xd8]), app0];
  if (meta) teile.push(exifApp1(), xmp, iptc);
  teile.push(app2);
  if (meta) teile.push(com);
  teile.push(dqt, sof, dht, sos, entropie(o.entropieBytes ?? 200), new Uint8Array([0xff, 0xd9]));
  if (o.anhang) teile.push(o.anhang);
  return verbinde(...teile);
}

export function ihdr(breite: number, hoehe: number): Uint8Array {
  const d = new Uint8Array(13);
  const v = new DataView(d.buffer);
  v.setUint32(0, breite);
  v.setUint32(4, hoehe);
  d.set([8, 2, 0, 0, 0], 8);
  return pngChunk('IHDR', d);
}

/** PNG mit tEXt, eXIf, iTXt, zTXt, tIME (Metadaten) sowie IHDR, IDAT, IEND (Bild). IDAT nur Platzhalter. */
export function png(o: { breite?: number; hoehe?: number; metadaten?: boolean; anhang?: Uint8Array } = {}): Uint8Array {
  const meta = o.metadaten ?? true;
  const teile = [PNG_SIGNATUR, ihdr(o.breite ?? 640, o.hoehe ?? 480)];
  if (meta) {
    teile.push(
      pngChunk('tEXt', ascii('Author\0Max Muster')),
      pngChunk('eXIf', new Uint8Array([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8])),
      pngChunk('iTXt', ascii('XML:com.adobe.xmp\0\0\0\0\0<x/>')),
      pngChunk('zTXt', ascii('Comment\0\0xyz')),
      pngChunk('tIME', new Uint8Array([0x07, 0xea, 12, 2, 8, 0, 0])),
    );
  }
  teile.push(pngChunk('sRGB', new Uint8Array([0])), pngChunk('IDAT', new Uint8Array([1, 2, 3, 4, 5])), pngChunk('IEND', new Uint8Array(0)));
  if (o.anhang) teile.push(o.anhang);
  return verbinde(...teile);
}

function le32(n: number): Uint8Array {
  return new Uint8Array([n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff]);
}
function le24(n: number): Uint8Array {
  return new Uint8Array([n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff]);
}

export function riffChunk(typ: string, daten: Uint8Array): Uint8Array {
  return verbinde(ascii(typ), le32(daten.length), daten, daten.length % 2 ? new Uint8Array(1) : new Uint8Array(0));
}

export function riff(chunks: Uint8Array[]): Uint8Array {
  const koerper = verbinde(ascii('WEBP'), ...chunks);
  return verbinde(ascii('RIFF'), le32(koerper.length), koerper);
}

/** VP8-Rahmenkopf (lossy) mit Abmessungen. */
export function vp8(breite: number, hoehe: number): Uint8Array {
  return riffChunk('VP8 ', new Uint8Array([0x10, 0x02, 0x00, 0x9d, 0x01, 0x2a, breite & 0xff, (breite >> 8) & 0x3f, hoehe & 0xff, (hoehe >> 8) & 0x3f, 0, 0, 0]));
}

export function vp8l(breite: number, hoehe: number): Uint8Array {
  const bits = ((breite - 1) & 0x3fff) | (((hoehe - 1) & 0x3fff) << 14);
  return riffChunk('VP8L', verbinde(new Uint8Array([0x2f]), le32(bits >>> 0), new Uint8Array([0, 0])));
}

/** WebP VP8X mit EXIF- und XMP-Flag, ICC-Flag, EXIF- und XMP-Chunk (ungerade Länge → Füllbyte). */
export function webp(o: { breite?: number; hoehe?: number; metadaten?: boolean } = {}): Uint8Array {
  const breite = o.breite ?? 640;
  const hoehe = o.hoehe ?? 480;
  const meta = o.metadaten ?? true;
  const flags = 0x20 | (meta ? 0x08 | 0x04 : 0); // ICC, EXIF, XMP
  const vp8x = riffChunk('VP8X', verbinde(new Uint8Array([flags, 0, 0, 0]), le24(breite - 1), le24(hoehe - 1)));
  const iccp = riffChunk('ICCP', new Uint8Array([1, 2, 3, 4]));
  const chunks = [vp8x, iccp, vp8(breite, hoehe)];
  if (meta) chunks.push(riffChunk('EXIF', verbinde(ascii('Exif\0\0'), ascii('GPS 51N'))), riffChunk('XMP ', ascii(`<x:xmpmeta xmlns:x="${XMP_KENNUNG}"/>`)));
  return riff(chunks);
}

/** HEIC-Kopf: ftyp mit Hauptmarke `heic` bzw. nur kompatibler Marke. */
export function heic(marke = 'heic', kompatibel: string[] = ['mif1', 'heic']): Uint8Array {
  const laenge = 16 + 4 * kompatibel.length;
  const kopf = new Uint8Array(4);
  new DataView(kopf.buffer).setUint32(0, laenge);
  return verbinde(kopf, ascii('ftyp'), ascii(marke), new Uint8Array(4), ...kompatibel.map(ascii), new Uint8Array(100));
}

export function enthaelt(b: Uint8Array, suche: Uint8Array | string): boolean {
  const s = typeof suche === 'string' ? ascii(suche) : suche;
  outer: for (let i = 0; i + s.length <= b.length; i++) {
    for (let j = 0; j < s.length; j++) if (b[i + j] !== s[j]) continue outer;
    return true;
  }
  return false;
}

export function finde(b: Uint8Array, suche: Uint8Array | string): number {
  const s = typeof suche === 'string' ? ascii(suche) : suche;
  outer: for (let i = 0; i + s.length <= b.length; i++) {
    for (let j = 0; j < s.length; j++) if (b[i + j] !== s[j]) continue outer;
    return i;
  }
  return -1;
}

/** JPEG-Marker (zweites Byte) aller Segmente bis SOS. */
export function jpegMarker(b: Uint8Array): number[] {
  const m: number[] = [];
  let p = 2;
  while (p + 4 <= b.length && b[p] === 0xff) {
    const marker = b[p + 1];
    m.push(marker);
    if (marker === 0xda) break;
    p += 2 + ((b[p + 2] << 8) | b[p + 3]);
  }
  return m;
}

/**
 * Progressives JPEG (SOF2) mit drei Scans und Metadaten auch zwischen den Scans:
 * SOI, APP0, APP14 (Adobe), APP1 EXIF, APP3, DQT, SOF2, DHT, SOS, Daten,
 * DHT, APP1 XMP, COM, SOS, Daten, APP13 IPTC, APP15, SOS, Daten, EOI, Anhang.
 * Daten je Scan mit Stopfbyte FF 00 und RST-Markern.
 */
export function jpegProgressiv(): { datei: Uint8Array; scans: Uint8Array[] } {
  const app0 = jpegSegment(0xe0, verbinde(ascii('JFIF\0'), new Uint8Array([1, 1, 0, 0, 1, 0, 1, 0, 0])));
  const app14 = jpegSegment(0xee, verbinde(ascii('Adobe'), new Uint8Array([0, 100, 0, 0, 0, 0, 1])));
  const app3 = jpegSegment(0xe3, ascii('Hersteller Seriennummer 4711'));
  const dqt = jpegSegment(0xdb, new Uint8Array(65));
  const sof2 = jpegSegment(0xc2, new Uint8Array([8, 0x01, 0xe0, 0x02, 0x80, 1, 1, 0x11, 0]));
  const dht = () => jpegSegment(0xc4, new Uint8Array(20));
  const scan = (n: number) => verbinde(jpegSegment(0xda, new Uint8Array([1, 1, 0, 0, 0x3f, 0])), entropie(n));
  const scans = [scan(120), scan(90), scan(60)];
  const xmp = jpegSegment(0xe1, verbinde(ascii(`${XMP_KENNUNG}\0`), ascii('<x:xmpmeta>Zwischen den Scans GPS</x:xmpmeta>')));
  const com = jpegSegment(0xfe, ascii('Kommentar zwischen Scans: Max Muster'));
  const iptc = jpegSegment(0xed, verbinde(ascii('Photoshop 3.0\0'), ascii('8BIM Fotograf Erika Beispiel')));
  const app15 = jpegSegment(0xef, ascii('Geheimer Herstellerblock'));
  const datei = verbinde(
    new Uint8Array([0xff, 0xd8]),
    app0,
    app14,
    exifApp1(),
    app3,
    dqt,
    sof2,
    dht(),
    scans[0],
    dht(),
    xmp,
    com,
    scans[1],
    iptc,
    app15,
    scans[2],
    new Uint8Array([0xff, 0xd9]),
    ascii('Anhang nach EOI'),
  );
  return { datei, scans };
}

/** Alle Marker bis EOI (auch zwischen Scans); Entropiedaten werden übersprungen. */
export function jpegAlleMarker(b: Uint8Array): number[] {
  const m: number[] = [];
  let p = 2;
  while (p + 1 < b.length) {
    if (b[p] !== 0xff) {
      p++;
      continue;
    }
    const marker = b[p + 1];
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) {
      p += 2;
      continue;
    }
    m.push(marker);
    if (marker === 0xd9) break;
    p += 2 + ((b[p + 2] << 8) | b[p + 3]);
  }
  return m;
}

/** PNG-Chunk-Typen in Reihenfolge. */
export function pngTypen(b: Uint8Array): string[] {
  const t: string[] = [];
  let p = 8;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  while (p + 12 <= b.length) {
    const l = v.getUint32(p);
    t.push(String.fromCharCode(...b.subarray(p + 4, p + 8)));
    p += 12 + l;
  }
  return t;
}

export function riffTypen(b: Uint8Array): string[] {
  const t: string[] = [];
  let p = 12;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  while (p + 8 <= b.length) {
    const l = v.getUint32(p + 4, true);
    t.push(String.fromCharCode(...b.subarray(p, p + 4)));
    p += 8 + l + (l % 2);
  }
  return t;
}

export const datei = (inhalt: Uint8Array, name = 'foto.jpg') => ({ name, groesse: inhalt.length, inhalt });
