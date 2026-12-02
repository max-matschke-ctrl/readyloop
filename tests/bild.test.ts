// BE-62 (I5, F-94): Bildprüfung – Signatur, Abmessungen, Metadaten entfernen, SHA-256.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { MANGEL_FOTO_MAX_BYTES, MANGEL_FOTO_TEXTE } from '@/domain/types';
import { bildAbmessungen, bildUnversehrt, entferneMetadaten, erkenneBildTyp, pruefeMangelFoto } from '@/server/bild';
import { erzeugeDemoFotoPng } from '@/server/repo/demo/demo-foto';
import {
  ascii,
  datei,
  enthaelt,
  finde,
  heic,
  jpeg,
  jpegAlleMarker,
  jpegMarker,
  jpegProgressiv,
  png,
  pngTypen,
  riff,
  riffChunk,
  riffTypen,
  verbinde,
  vp8,
  vp8l,
  webp,
  XMP_KENNUNG,
} from './fixtures/bilder';

describe('erkenneBildTyp', () => {
  it('JPEG, PNG, WebP, HEIC, sonst null', () => {
    expect(erkenneBildTyp(jpeg())).toBe('jpeg');
    expect(erkenneBildTyp(png())).toBe('png');
    expect(erkenneBildTyp(webp())).toBe('webp');
    expect(erkenneBildTyp(heic())).toBe('heic');
    for (const m of ['heix', 'hevc', 'heif', 'mif1', 'msf1']) expect(erkenneBildTyp(heic(m, []))).toBe('heic');
    expect(erkenneBildTyp(heic('isom', ['mif1']))).toBe('heic'); // kompatible Marke
    expect(erkenneBildTyp(heic('isom', ['mp41']))).toBeNull(); // MP4-Video
    expect(erkenneBildTyp(ascii('%PDF-1.7 …'))).toBeNull();
    expect(erkenneBildTyp(ascii('GIF89a……'))).toBeNull();
    expect(erkenneBildTyp(new Uint8Array(0))).toBeNull();
  });
});

describe('bildAbmessungen', () => {
  it('JPEG aus SOF0 und SOF2, PNG aus IHDR, WebP aus VP8X/VP8/VP8L', () => {
    expect(bildAbmessungen(jpeg({ breite: 4032, hoehe: 3024 }), 'jpeg')).toEqual({ breite: 4032, hoehe: 3024 });
    expect(bildAbmessungen(jpeg({ breite: 100, hoehe: 50, sofMarker: 0xc2 }), 'jpeg')).toEqual({ breite: 100, hoehe: 50 });
    expect(bildAbmessungen(png({ breite: 33, hoehe: 1000 }), 'png')).toEqual({ breite: 33, hoehe: 1000 });
    expect(bildAbmessungen(webp({ breite: 1600, hoehe: 1200 }), 'webp')).toEqual({ breite: 1600, hoehe: 1200 });
    expect(bildAbmessungen(riff([vp8(321, 123)]), 'webp')).toEqual({ breite: 321, hoehe: 123 });
    expect(bildAbmessungen(riff([vp8l(500, 400)]), 'webp')).toEqual({ breite: 500, hoehe: 400 });
  });
  it('DHT (C4) ist kein SOF; ohne SOF → null', () => {
    const ohneSof = jpeg().filter(() => true);
    const i = finde(ohneSof, new Uint8Array([0xff, 0xc0]));
    ohneSof[i + 1] = 0xc4; // SOF0 → DHT
    expect(bildAbmessungen(ohneSof, 'jpeg')).toBeNull();
  });
});

describe('entferneMetadaten JPEG', () => {
  const roh = jpeg();
  const sauber = entferneMetadaten(roh, 'jpeg');
  it('ohne EXIF, XMP, APP13, COM', () => {
    expect(enthaelt(roh, 'Exif\0\0')).toBe(true);
    expect(enthaelt(sauber, 'Exif\0\0')).toBe(false);
    expect(enthaelt(sauber, 'http://ns.adobe.com/xap')).toBe(false);
    expect(enthaelt(sauber, 'GPS')).toBe(false);
    expect(enthaelt(sauber, 'Photoshop 3.0')).toBe(false);
    expect(enthaelt(sauber, 'Max Muster')).toBe(false);
    const marker = jpegMarker(sauber);
    expect(marker).not.toContain(0xe1);
    expect(marker).not.toContain(0xed);
    expect(marker).not.toContain(0xfe);
  });
  it('APP0 und APP2 (ICC) bleiben, Reihenfolge der übrigen Segmente unverändert', () => {
    expect(jpegMarker(sauber)).toEqual([0xe0, 0xe2, 0xdb, 0xc0, 0xc4, 0xda]);
    expect(enthaelt(sauber, 'ICC_PROFILE')).toBe(true);
  });
  it('Bilddaten ab SOS byte-gleich', () => {
    const a = roh.subarray(finde(roh, new Uint8Array([0xff, 0xda])));
    const b = sauber.subarray(finde(sauber, new Uint8Array([0xff, 0xda])));
    expect(Buffer.from(b).equals(Buffer.from(a))).toBe(true);
  });
  it('Daten nach EOI (Trailer, Bewegtbild) werden verworfen', () => {
    const mitAnhang = jpeg({ anhang: ascii('ftypmp42 Video mit Ton') });
    const s = entferneMetadaten(mitAnhang, 'jpeg');
    expect(enthaelt(s, 'Video')).toBe(false);
    expect(s.subarray(-2)).toEqual(new Uint8Array([0xff, 0xd9]));
  });
  it('idempotent', () => {
    expect(entferneMetadaten(sauber, 'jpeg')).toEqual(sauber);
  });
  it('ungültige Struktur → wirft', () => {
    expect(() => entferneMetadaten(roh.subarray(0, 30), 'jpeg')).toThrow();
    expect(() => entferneMetadaten(roh.subarray(0, roh.length - 2), 'jpeg')).toThrow(); // ohne EOI
  });
});

describe('entferneMetadaten JPEG progressiv (Metadaten zwischen Scans)', () => {
  const { datei: roh, scans } = jpegProgressiv();
  const sauber = entferneMetadaten(roh, 'jpeg');

  it('entfernt APPn außerhalb der Positivliste und COM überall bis EOI, auch zwischen den Scans', () => {
    expect(jpegAlleMarker(roh)).toEqual([0xe0, 0xee, 0xe1, 0xe3, 0xdb, 0xc2, 0xc4, 0xda, 0xc4, 0xe1, 0xfe, 0xda, 0xed, 0xef, 0xda, 0xd9]);
    expect(jpegAlleMarker(sauber)).toEqual([0xe0, 0xee, 0xdb, 0xc2, 0xc4, 0xda, 0xc4, 0xda, 0xda, 0xd9]);
    for (const text of ['Exif\0\0', 'GPS', 'Hersteller', 'xmpmeta', 'Kommentar', 'Max Muster', 'Photoshop', 'Erika', 'Geheimer', 'Anhang']) {
      expect(enthaelt(sauber, text), text).toBe(false);
    }
  });

  it('APP0 und APP14 (Adobe) bleiben, alle drei Scans byte-gleich in Reihenfolge, endet mit EOI', () => {
    expect(enthaelt(sauber, 'JFIF')).toBe(true);
    expect(enthaelt(sauber, 'Adobe')).toBe(true);
    let ab = 0;
    for (const scan of scans) {
      const i = finde(sauber.subarray(ab), scan);
      expect(i).toBeGreaterThanOrEqual(0);
      ab += i + scan.length;
    }
    expect(sauber.subarray(-2)).toEqual(new Uint8Array([0xff, 0xd9]));
    expect(sauber.length).toBe(ab + 2);
  });

  it('Abmessungen aus SOF2, idempotent, ohne EOI → wirft', () => {
    expect(bildAbmessungen(sauber, 'jpeg')).toEqual({ breite: 640, hoehe: 480 });
    expect(entferneMetadaten(sauber, 'jpeg')).toEqual(sauber);
    expect(() => entferneMetadaten(sauber.subarray(0, sauber.length - 2), 'jpeg')).toThrow();
  });
});

describe('entferneMetadaten PNG', () => {
  const roh = png();
  const sauber = entferneMetadaten(roh, 'png');
  it('ohne tEXt, eXIf, iTXt, zTXt, tIME; IHDR/IDAT/IEND byte-gleich', () => {
    expect(pngTypen(roh)).toEqual(['IHDR', 'tEXt', 'eXIf', 'iTXt', 'zTXt', 'tIME', 'sRGB', 'IDAT', 'IEND']);
    expect(pngTypen(sauber)).toEqual(['IHDR', 'sRGB', 'IDAT', 'IEND']);
    expect(enthaelt(sauber, 'Max Muster')).toBe(false);
    for (const typ of ['IHDR', 'IDAT', 'IEND']) {
      const a = roh.subarray(finde(roh, typ) - 4);
      const b = sauber.subarray(finde(sauber, typ) - 4);
      const len = new DataView(a.buffer, a.byteOffset).getUint32(0) + 12;
      expect(Buffer.from(b.subarray(0, len)).equals(Buffer.from(a.subarray(0, len)))).toBe(true);
    }
  });
  it('Daten nach IEND verworfen, idempotent', () => {
    const s = entferneMetadaten(png({ anhang: ascii('versteckt') }), 'png');
    expect(enthaelt(s, 'versteckt')).toBe(false);
    expect(entferneMetadaten(sauber, 'png')).toEqual(sauber);
  });
  it('abgeschnitten → wirft', () => {
    expect(() => entferneMetadaten(roh.subarray(0, roh.length - 6), 'png')).toThrow();
  });
  it('Demo-Foto (F-97): tEXt wird entfernt, Bild bleibt', () => {
    const demo = erzeugeDemoFotoPng();
    expect(pngTypen(demo)).toContain('tEXt');
    const s = entferneMetadaten(demo, 'png');
    expect(pngTypen(s)).toEqual(['IHDR', 'IDAT', 'IEND']);
    expect(bildAbmessungen(s, 'png')).toEqual({ breite: 320, hoehe: 240 });
  });
});

describe('entferneMetadaten WebP', () => {
  const roh = webp();
  const sauber = entferneMetadaten(roh, 'webp');
  it('ohne EXIF/XMP, VP8X-Flags gelöscht (ICC bleibt), RIFF-Größe stimmt', () => {
    expect(riffTypen(roh)).toEqual(['VP8X', 'ICCP', 'VP8 ', 'EXIF', 'XMP ']);
    expect(riffTypen(sauber)).toEqual(['VP8X', 'ICCP', 'VP8 ']);
    expect(enthaelt(sauber, 'Exif')).toBe(false);
    expect(enthaelt(sauber, XMP_KENNUNG)).toBe(false);
    expect(sauber[20] & 0x0c).toBe(0);
    expect(sauber[20] & 0x20).toBe(0x20);
    const groesse = new DataView(sauber.buffer, sauber.byteOffset).getUint32(4, true);
    expect(groesse).toBe(sauber.length - 8);
    expect(bildAbmessungen(sauber, 'webp')).toEqual({ breite: 640, hoehe: 480 });
  });
  it('idempotent; abgeschnitten → wirft', () => {
    expect(entferneMetadaten(sauber, 'webp')).toEqual(sauber);
    expect(() => entferneMetadaten(roh.subarray(0, roh.length - 10), 'webp')).toThrow();
  });
  it('ungerade Chunk-Länge mit Füllbyte bleibt korrekt', () => {
    const r = riff([vp8(100, 100), riffChunk('EXIF', ascii('abc'))]);
    const s = entferneMetadaten(r, 'webp');
    expect(riffTypen(s)).toEqual(['VP8 ']);
    expect(new DataView(s.buffer, s.byteOffset).getUint32(4, true)).toBe(s.length - 8);
  });
});

describe('pruefeMangelFoto', () => {
  it('JPEG mit EXIF → ok, bereinigt, SHA-256 über die bereinigte Datei', () => {
    const r = pruefeMangelFoto(datei(jpeg({ breite: 1600, hoehe: 1200 })));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r).toMatchObject({ typ: 'jpeg', mime: 'image/jpeg', endung: 'jpg', breite: 1600, hoehe: 1200 });
    expect(enthaelt(r.inhalt, 'Exif\0\0')).toBe(false);
    expect(r.sha256).toBe(createHash('sha256').update(r.inhalt).digest('hex'));
    expect(bildUnversehrt(r.inhalt, 'image/jpeg', r.sha256)).toBe(true);
    expect(bildUnversehrt(r.inhalt, 'image/png', r.sha256)).toBe(false);
    expect(bildUnversehrt(r.inhalt, 'image/jpeg', '0'.repeat(64))).toBe(false);
  });
  it('PNG und WebP → ok', () => {
    expect(pruefeMangelFoto(datei(png(), 'a.png'))).toMatchObject({ ok: true, mime: 'image/png', endung: 'png' });
    expect(pruefeMangelFoto(datei(webp(), 'a.webp'))).toMatchObject({ ok: true, mime: 'image/webp', endung: 'webp' });
  });
  it('Fehlercodes', () => {
    expect(pruefeMangelFoto(datei(new Uint8Array(0)))).toMatchObject({ ok: false, code: 'leer' });
    expect(pruefeMangelFoto(datei(heic(), 'a.heic'))).toEqual({ ok: false, code: 'heic', fehler: MANGEL_FOTO_TEXTE.heic });
    expect(pruefeMangelFoto(datei(ascii('%PDF-1.7 hallo'), 'a.jpg'))).toEqual({ ok: false, code: 'format', fehler: MANGEL_FOTO_TEXTE.format });
    const j = jpeg();
    expect(pruefeMangelFoto(datei(j.subarray(0, j.length - 50)))).toMatchObject({ ok: false, code: 'beschaedigt', fehler: MANGEL_FOTO_TEXTE.beschaedigt });
    expect(pruefeMangelFoto(datei(j.subarray(0, 40)))).toMatchObject({ ok: false, code: 'beschaedigt' });
    expect(pruefeMangelFoto(datei(jpeg({ breite: 10_001, hoehe: 100 })))).toEqual({ ok: false, code: 'abmessung', fehler: MANGEL_FOTO_TEXTE.abmessung });
    expect(pruefeMangelFoto(datei(jpeg({ breite: 31, hoehe: 100 })))).toMatchObject({ code: 'abmessung' });
    expect(pruefeMangelFoto(datei(jpeg({ breite: 10_000, hoehe: 4_001 })))).toMatchObject({ code: 'abmessung' }); // > 40 MP
    expect(pruefeMangelFoto(datei(jpeg({ breite: 10_000, hoehe: 4_000 })))).toMatchObject({ ok: true });
    const gross = jpeg({ entropieBytes: MANGEL_FOTO_MAX_BYTES + 1 });
    expect(pruefeMangelFoto(datei(gross))).toEqual({ ok: false, code: 'groesse', fehler: MANGEL_FOTO_TEXTE.zuGross });
  });
  it('genau 4 MB inkl. Kopf → noch erlaubt; 4 MB + 1 → groesse', () => {
    const basis = jpeg({ entropieBytes: 0 }).length;
    const genau = jpeg({ entropieBytes: MANGEL_FOTO_MAX_BYTES - basis });
    expect(genau.length).toBe(MANGEL_FOTO_MAX_BYTES);
    expect(pruefeMangelFoto(datei(genau)).ok).toBe(true);
    const eins = verbinde(genau, new Uint8Array([0]));
    expect(pruefeMangelFoto(datei(eins))).toMatchObject({ code: 'groesse' });
  });
  it('3 MB-JPEG < 50 ms', () => {
    const j = jpeg({ entropieBytes: 3 * 1024 * 1024 });
    pruefeMangelFoto(datei(j)); // Aufwärmen
    const t0 = performance.now();
    const r = pruefeMangelFoto(datei(j));
    const dauer = performance.now() - t0;
    expect(r.ok).toBe(true);
    expect(dauer).toBeLessThan(50);
  });
});
