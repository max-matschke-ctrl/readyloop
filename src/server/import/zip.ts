// BE-32 (I4a, F-50, Q-70): Schutz vor ZIP-Bomben.
// read-excel-file/node entpackt per Stream über die lokalen Köpfe; die Größen im Zentralverzeichnis binden es nicht.
// Darum entpacken wir selbst (fflate, streamend, hartes Ausgabelimit je Eintrag und gesamt), prüfen lokale Köpfe
// gegen das Zentralverzeichnis und geben read-excel-file nur ein neu gepacktes ZIP ohne Kompression weiter.
import { crc32 } from 'node:zlib';
import { Inflate, zipSync, type Zippable } from 'fflate';

const EOCD_SIGNATUR = 0x06054b50;
const CD_SIGNATUR = 0x02014b50;
const LOKAL_SIGNATUR = 0x04034b50;
const EOCD_MIN = 22;
const KOMMENTAR_MAX = 0xffff;
/** Eingabe-Häppchen fürs Inflate: begrenzt die Ausgabe je Schritt auf ≈ 1032 × 4 KB ≈ 4 MB über dem Limit. */
const INFLATE_HAPPEN = 4 * 1024;

interface CdEintrag {
  name: string;
  nameRoh: Uint8Array;
  flags: number;
  methode: number;
  crc: number;
  komprimiert: number;
  unkomprimiert: number;
  lokalOffset: number;
}

type Verzeichnis = { ok: true; eintraege: CdEintrag[]; cdOffset: number } | { ok: false };

function leseVerzeichnis(inhalt: Uint8Array): Verzeichnis {
  if (inhalt.length < EOCD_MIN) return { ok: false };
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
  if (eocd < 0) return { ok: false };

  const anzahl = sicht.getUint16(eocd + 10, true);
  const cdGroesse = sicht.getUint32(eocd + 12, true);
  const cdOffset = sicht.getUint32(eocd + 16, true);
  if (anzahl === 0xffff || cdGroesse === 0xffffffff || cdOffset === 0xffffffff) return { ok: false }; // ZIP64
  if (cdOffset + cdGroesse > eocd) return { ok: false };

  const eintraege: CdEintrag[] = [];
  let pos = cdOffset;
  for (let n = 0; n < anzahl; n += 1) {
    if (pos + 46 > eocd || sicht.getUint32(pos, true) !== CD_SIGNATUR) return { ok: false };
    const komprimiert = sicht.getUint32(pos + 20, true);
    const unkomprimiert = sicht.getUint32(pos + 24, true);
    const lokalOffset = sicht.getUint32(pos + 42, true);
    if (komprimiert === 0xffffffff || unkomprimiert === 0xffffffff || lokalOffset === 0xffffffff) return { ok: false }; // ZIP64
    const nameLaenge = sicht.getUint16(pos + 28, true);
    if (pos + 46 + nameLaenge > eocd) return { ok: false };
    const nameRoh = inhalt.subarray(pos + 46, pos + 46 + nameLaenge);
    eintraege.push({
      name: new TextDecoder().decode(nameRoh),
      nameRoh,
      flags: sicht.getUint16(pos + 8, true),
      methode: sicht.getUint16(pos + 10, true),
      crc: sicht.getUint32(pos + 16, true),
      komprimiert,
      unkomprimiert,
      lokalOffset,
    });
    pos += 46 + nameLaenge + sicht.getUint16(pos + 30, true) + sicht.getUint16(pos + 32, true);
  }
  if (pos > eocd) return { ok: false };
  return { ok: true, eintraege, cdOffset };
}

/** Summe der unkomprimierten Größen laut Zentralverzeichnis, ohne zu entpacken; null = kein gültiges ZIP.
 *  ZIP64 (Größen 0xFFFFFFFF) gilt als ungültig – eine echte .xlsx bis 5 MB braucht es nicht.
 *  Nur Vorprüfung: Die Angaben sind nicht vertrauenswürdig, maßgeblich ist {@link entpackeZip}. */
export function zipEntpacktGroesse(inhalt: Uint8Array): number | null {
  const v = leseVerzeichnis(inhalt);
  return v.ok ? v.eintraege.reduce((s, e) => s + e.unkomprimiert, 0) : null;
}

export type EntpackErgebnis = { ok: true; dateien: Record<string, Uint8Array>; groesse: number } | { ok: false; fehler: 'ungueltig' | 'zu_gross' };

class Abbruch extends Error {}

function gleicheBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Deflate streamend entpacken; wirft Abbruch, sobald mehr als `limit` Bytes entstehen. */
function inflateBegrenzt(daten: Uint8Array, limit: number): Uint8Array {
  const teile: Uint8Array[] = [];
  let laenge = 0;
  let fertig = false;
  const inflate = new Inflate((teil, final) => {
    laenge += teil.length;
    if (laenge > limit) throw new Abbruch();
    teile.push(teil);
    if (final) fertig = true;
  });
  if (daten.length === 0) inflate.push(daten, true);
  for (let i = 0; i < daten.length; i += INFLATE_HAPPEN) {
    inflate.push(daten.subarray(i, i + INFLATE_HAPPEN), i + INFLATE_HAPPEN >= daten.length);
  }
  if (!fertig) throw new Error('Deflate-Strom unvollständig');
  const aus = new Uint8Array(laenge);
  let p = 0;
  for (const t of teile) {
    aus.set(t, p);
    p += t.length;
  }
  return aus;
}

/**
 * Entpackt ein ZIP selbst, mit hartem Limit: je Eintrag höchstens die im Zentralverzeichnis angegebene Größe, gesamt
 * höchstens `maxGesamt`. Lokaler Kopf und Zentralverzeichnis müssen übereinstimmen (Name, Methode; Größen und CRC, wenn
 * Bit 3 nicht gesetzt ist); das entpackte Ergebnis muss Größe und CRC des Zentralverzeichnisses haben.
 * Nur Einträge, für die `filter` true liefert, werden entpackt. Methoden: 0 (store) und 8 (deflate); keine Verschlüsselung.
 */
export function entpackeZip(inhalt: Uint8Array, opt: { maxGesamt: number; filter?: (name: string) => boolean }): EntpackErgebnis {
  const v = leseVerzeichnis(inhalt);
  if (!v.ok) return { ok: false, fehler: 'ungueltig' };
  const filter = opt.filter ?? (() => true);
  const gewaehlt = v.eintraege.filter((e) => filter(e.name));
  if (new Set(v.eintraege.map((e) => e.name)).size !== v.eintraege.length) return { ok: false, fehler: 'ungueltig' };
  const angegeben = gewaehlt.reduce((s, e) => s + e.unkomprimiert, 0);
  if (angegeben > opt.maxGesamt) return { ok: false, fehler: 'zu_gross' };

  const sicht = new DataView(inhalt.buffer, inhalt.byteOffset, inhalt.byteLength);
  const dateien: Record<string, Uint8Array> = Object.create(null) as Record<string, Uint8Array>; // Namen sind Eingabe
  let gesamt = 0;
  try {
    for (const e of gewaehlt) {
      if ((e.flags & 0x0001) !== 0) return { ok: false, fehler: 'ungueltig' }; // verschlüsselt
      if (e.methode !== 0 && e.methode !== 8) return { ok: false, fehler: 'ungueltig' };
      const k = e.lokalOffset;
      if (k + 30 > v.cdOffset || sicht.getUint32(k, true) !== LOKAL_SIGNATUR) return { ok: false, fehler: 'ungueltig' };
      const lokalFlags = sicht.getUint16(k + 6, true);
      if (sicht.getUint16(k + 8, true) !== e.methode || (lokalFlags & 0x0001) !== 0) return { ok: false, fehler: 'ungueltig' };
      if ((lokalFlags & 0x0008) === 0) {
        // Ohne Datendeskriptor müssen die lokalen Angaben exakt dem Zentralverzeichnis entsprechen.
        if (
          sicht.getUint32(k + 14, true) !== e.crc ||
          sicht.getUint32(k + 18, true) !== e.komprimiert ||
          sicht.getUint32(k + 22, true) !== e.unkomprimiert
        ) {
          return { ok: false, fehler: 'ungueltig' };
        }
      }
      const nameLaenge = sicht.getUint16(k + 26, true);
      const start = k + 30 + nameLaenge + sicht.getUint16(k + 28, true);
      const ende = start + e.komprimiert;
      if (ende > v.cdOffset || !gleicheBytes(inhalt.subarray(k + 30, k + 30 + nameLaenge), e.nameRoh)) return { ok: false, fehler: 'ungueltig' };

      // Hartes Limit: nie mehr als angegeben und nie mehr als das Restbudget.
      const limit = Math.min(e.unkomprimiert, opt.maxGesamt - gesamt);
      const daten = inhalt.subarray(start, ende);
      let aus: Uint8Array;
      if (e.methode === 0) {
        if (daten.length > limit) throw new Abbruch();
        aus = daten.slice();
      } else {
        aus = inflateBegrenzt(daten, limit);
      }
      if (aus.length !== e.unkomprimiert || crc32(aus) !== e.crc) return { ok: false, fehler: 'ungueltig' };
      gesamt += aus.length;
      dateien[e.name] = aus;
    }
  } catch (fehler) {
    return { ok: false, fehler: fehler instanceof Abbruch ? 'zu_gross' : 'ungueltig' };
  }
  return { ok: true, dateien, groesse: gesamt };
}

/** Neu packen ohne Kompression (store): lokale Köpfe mit exakten Größen, kein Bit 3 – für read-excel-file harmlos. */
export function packeOhneKompression(dateien: Record<string, Uint8Array>): Uint8Array {
  const zippable: Zippable = {};
  for (const [name, daten] of Object.entries(dateien)) zippable[name] = [daten, { level: 0 }];
  return zipSync(zippable, { level: 0, mtime: new Date(Date.UTC(2000, 0, 1)) });
}
