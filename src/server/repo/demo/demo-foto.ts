// F-97 (I5): Demo-Foto als im Code erzeugtes PNG (ohne Personen) – ein Warnschild-Muster auf grauem Grund,
// mit eingebettetem tEXt-Chunk, damit die Bereinigung (BE-62) im Demo-Modus sichtbar ist.
import { deflateSync } from 'node:zlib';

const CRC_TABELLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(daten: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of daten) c = CRC_TABELLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Ein PNG-Chunk: Länge, Typ, Daten, CRC über Typ + Daten. */
export function pngChunk(typ: string, daten: Uint8Array): Uint8Array {
  const aus = new Uint8Array(12 + daten.length);
  const v = new DataView(aus.buffer);
  v.setUint32(0, daten.length);
  for (let i = 0; i < 4; i++) aus[4 + i] = typ.charCodeAt(i);
  aus.set(daten, 8);
  v.setUint32(8 + daten.length, crc32(aus.subarray(4, 8 + daten.length)));
  return aus;
}

export const PNG_SIGNATUR = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** RGB-PNG (8 Bit) aus einer Pixel-Funktion; optionale Zusatz-Chunks vor IDAT. */
export function erzeugePng(
  breite: number,
  hoehe: number,
  pixel: (x: number, y: number) => [number, number, number],
  zusatz: Uint8Array[] = [],
): Uint8Array {
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, breite);
  v.setUint32(4, hoehe);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8 Bit, RGB, deflate, Filter 0, ohne Interlace
  const roh = new Uint8Array(hoehe * (1 + breite * 3));
  let p = 0;
  for (let y = 0; y < hoehe; y++) {
    roh[p++] = 0; // Filter: None
    for (let x = 0; x < breite; x++) {
      const [r, g, b] = pixel(x, y);
      roh[p++] = r;
      roh[p++] = g;
      roh[p++] = b;
    }
  }
  const teile = [PNG_SIGNATUR, pngChunk('IHDR', ihdr), ...zusatz, pngChunk('IDAT', new Uint8Array(deflateSync(roh))), pngChunk('IEND', new Uint8Array(0))];
  const gesamt = teile.reduce((s, t) => s + t.length, 0);
  const aus = new Uint8Array(gesamt);
  let o = 0;
  for (const t of teile) {
    aus.set(t, o);
    o += t.length;
  }
  return aus;
}

/** Demo-Foto 320 × 240: gelbes Warndreieck auf grauem Grund, tEXt „Comment: Demo-Kamera …“. */
export function erzeugeDemoFotoPng(): Uint8Array {
  const B = 320;
  const H = 240;
  const text = new TextEncoder().encode('Comment\0Demo-Kamera Readyloop (wird beim Hochladen entfernt)');
  return erzeugePng(
    B,
    H,
    (x, y) => {
      // Dreieck: Spitze (160, 40), Basis y = 200 von x = 60 bis 260
      const inDreieck = y >= 40 && y <= 200 && Math.abs(x - 160) <= ((y - 40) * 100) / 160;
      const innen = y >= 62 && y <= 188 && Math.abs(x - 160) <= ((y - 62) * 100) / 160 - 8;
      const ausruf = (Math.abs(x - 160) <= 6 && y >= 95 && y <= 160) || (Math.abs(x - 160) <= 6 && y >= 170 && y <= 180);
      if (inDreieck && !innen) return [200, 30, 30];
      if (innen && ausruf) return [30, 30, 30];
      if (innen) return [250, 200, 40];
      const rauschen = ((x * 7 + y * 13) % 11) * 2;
      return [120 + rauschen, 124 + rauschen, 128 + rauschen];
    },
    [pngChunk('tEXt', text)],
  );
}
