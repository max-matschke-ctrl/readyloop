// BE-32 (I4a, F-50): Schutz vor ZIP-Bomben – entpackte Größe aus dem Zentralverzeichnis, ohne zu entpacken.

const EOCD_SIGNATUR = 0x06054b50;
const CD_SIGNATUR = 0x02014b50;
const EOCD_MIN = 22;
const KOMMENTAR_MAX = 0xffff;

/** Summe der unkomprimierten Größen laut Zentralverzeichnis, ohne zu entpacken; null = kein gültiges ZIP.
 *  ZIP64 (Größen 0xFFFFFFFF) gilt als ungültig – eine echte .xlsx bis 5 MB braucht es nicht. */
export function zipEntpacktGroesse(inhalt: Uint8Array): number | null {
  if (inhalt.length < EOCD_MIN) return null;
  const sicht = new DataView(inhalt.buffer, inhalt.byteOffset, inhalt.byteLength);

  // End-of-Central-Directory von hinten suchen (Kommentar ≤ 64 KB)
  let eocd = -1;
  const untergrenze = Math.max(0, inhalt.length - EOCD_MIN - KOMMENTAR_MAX);
  for (let i = inhalt.length - EOCD_MIN; i >= untergrenze; i -= 1) {
    if (sicht.getUint32(i, true) === EOCD_SIGNATUR) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;

  const eintraege = sicht.getUint16(eocd + 10, true);
  const cdGroesse = sicht.getUint32(eocd + 12, true);
  const cdOffset = sicht.getUint32(eocd + 16, true);
  if (eintraege === 0xffff || cdGroesse === 0xffffffff || cdOffset === 0xffffffff) return null; // ZIP64
  if (cdOffset + cdGroesse > eocd) return null;

  let summe = 0;
  let pos = cdOffset;
  for (let n = 0; n < eintraege; n += 1) {
    if (pos + 46 > eocd || sicht.getUint32(pos, true) !== CD_SIGNATUR) return null;
    const unkomprimiert = sicht.getUint32(pos + 24, true);
    if (unkomprimiert === 0xffffffff) return null; // ZIP64
    summe += unkomprimiert;
    pos += 46 + sicht.getUint16(pos + 28, true) + sicht.getUint16(pos + 30, true) + sicht.getUint16(pos + 32, true);
  }
  if (pos > eocd) return null;
  return summe;
}
