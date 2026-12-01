// BE-32 (I4a, F-50): Datei lesen – Typerkennung, Grenzen, xlsx über read-excel-file, CSV über den Domänen-Parser.
// Die Originaldatei wird nirgends gespeichert oder geloggt; nur Name, Typ, Größe und SHA-256 gehen weiter.
import { createHash } from 'node:crypto';
import readExcelFile from 'read-excel-file/node';
import { parseCsv } from '@/domain/import';
import {
  IMPORT_MAX_BYTES,
  IMPORT_MAX_ENTPACKT_BYTES,
  IMPORT_MAX_SPALTEN,
  IMPORT_MAX_ZELLE,
  IMPORT_MAX_ZEILEN,
  type ImportDateiTyp,
  type ImportTabelle,
  type ImportZeile,
} from '@/domain/types';
import { entpackeZip, packeOhneKompression } from './zip';

export interface HochgeladeneDatei {
  name: string;
  groesse: number;
  inhalt: Uint8Array;
}

export type DateiLeseErgebnis = { ok: true; tabelle: Omit<ImportTabelle, 'signatur'> } | { ok: false; fehler: string };

export const FEHLER_FORMAT = 'Bitte als .xlsx oder .csv speichern.';
const CSV_PRUEFBYTES = 8 * 1024;
const DATEINAME_MAX = 200;

function endung(name: string): string {
  const i = name.lastIndexOf('.');
  return i < 0 ? '' : name.slice(i).toLowerCase();
}

/** Endung und Inhalt: .xlsx + ZIP-Signatur → 'xlsx'; .csv/.txt ohne Nullbyte in den ersten 8 KB → 'csv'; sonst null. */
export function dateiTypErkennen(datei: HochgeladeneDatei): 'xlsx' | 'csv' | null {
  const e = endung(datei.name.trim());
  const b = datei.inhalt;
  if (e === '.xlsx') {
    return b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04 ? 'xlsx' : null;
  }
  if (e === '.csv' || e === '.txt') {
    return b.subarray(0, CSV_PRUEFBYTES).includes(0) ? null : 'csv';
  }
  return null;
}

/** BOM → UTF-8; gültiges UTF-8 → UTF-8; sonst windows-1252. */
export function dekodiereCsv(inhalt: Uint8Array): string {
  if (inhalt.length >= 3 && inhalt[0] === 0xef && inhalt[1] === 0xbb && inhalt[2] === 0xbf) {
    return new TextDecoder('utf-8').decode(inhalt.subarray(3));
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(inhalt);
  } catch {
    return new TextDecoder('windows-1252').decode(inhalt);
  }
}

/** Ohne Pfad, ohne Steuerzeichen, ≤ 200 Zeichen. */
export function bereinigeDateiname(name: string): string {
  const ohnePfad = name.split(/[\\/]/).pop() ?? '';
  const sauber = ohnePfad.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim().slice(0, DATEINAME_MAX).trim();
  return sauber === '' ? 'import' : sauber;
}

/** Steuerzeichen entfernen, Leerraum zusammenfassen, trimmen (F-50). */
function normalisiereZelle(wert: string): string {
  return wert.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
}

function zellText(wert: unknown): string {
  if (wert === null || wert === undefined) return '';
  if (wert instanceof Date) return Number.isNaN(wert.getTime()) ? '' : wert.toISOString().slice(0, 10);
  if (typeof wert === 'number') return Number.isFinite(wert) ? String(wert) : '';
  if (typeof wert === 'boolean') return wert ? 'ja' : 'nein';
  return normalisiereZelle(String(wert));
}

/** A, B, …, Z, AA, AB, … */
export function spaltenBuchstabe(index: number): string {
  let n = index + 1;
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function istLeer(zeile: readonly string[]): boolean {
  return zeile.every((z) => z === '');
}

/** Zellen → Kopfzeile, Spalten und Datenzeilen mit Grenzen (F-50). */
function baueTabelle(
  roh: string[][],
  kopfzeileWahl: number | null,
): { ok: true; kopfzeile: number; spalten: string[]; zeilen: ImportZeile[] } | { ok: false; fehler: string } {
  const kopfIndex = kopfzeileWahl !== null ? kopfzeileWahl - 1 : roh.findIndex((z) => !istLeer(z));
  if (kopfIndex < 0) return { ok: false, fehler: 'Die Datei enthält keine Daten.' };
  const kopf = roh[kopfIndex];
  if (!kopf || istLeer(kopf)) return { ok: false, fehler: `Zeile ${kopfIndex + 1} ist leer – bitte eine andere Kopfzeile wählen.` };

  const daten: { nr: number; zellen: string[] }[] = [];
  for (let i = kopfIndex + 1; i < roh.length; i += 1) {
    const z = roh[i]!;
    if (!istLeer(z)) daten.push({ nr: i + 1, zellen: z });
  }
  if (daten.length === 0) return { ok: false, fehler: 'Unter der Kopfzeile stehen keine Daten.' };
  if (daten.length > IMPORT_MAX_ZEILEN) {
    return { ok: false, fehler: `Die Datei hat ${daten.length} Zeilen. Höchstens ${IMPORT_MAX_ZEILEN} je Import – bitte aufteilen.` };
  }

  const breite = (z: readonly string[]) => {
    let n = z.length;
    while (n > 0 && z[n - 1] === '') n -= 1;
    return n;
  };
  const anzahlSpalten = Math.max(breite(kopf), ...daten.map((d) => breite(d.zellen)));
  if (anzahlSpalten > IMPORT_MAX_SPALTEN) {
    return { ok: false, fehler: `Die Datei hat ${anzahlSpalten} Spalten. Höchstens ${IMPORT_MAX_SPALTEN} je Import.` };
  }

  const spalten = Array.from({ length: anzahlSpalten }, (_, i) => {
    const k = (kopf[i] ?? '').slice(0, IMPORT_MAX_ZELLE);
    return k === '' ? `Spalte ${spaltenBuchstabe(i)}` : k;
  });
  const zeilen: ImportZeile[] = daten.map((d) => {
    const gekuerzt: number[] = [];
    const zellen = Array.from({ length: anzahlSpalten }, (_, i) => {
      const w = d.zellen[i] ?? '';
      if (w.length > IMPORT_MAX_ZELLE) {
        gekuerzt.push(i);
        return w.slice(0, IMPORT_MAX_ZELLE);
      }
      return w;
    });
    return { nr: d.nr, zellen, gekuerzt };
  });
  return { ok: true, kopfzeile: kopfIndex + 1, spalten, zeilen };
}

async function leseXlsx(
  inhalt: Uint8Array,
  blattWahl: string | null,
): Promise<{ ok: true; roh: string[][]; blatt: string; blaetter: string[] } | { ok: false; fehler: string }> {
  // Selbst entpacken mit hartem Limit (ZIP-Bomben, Q-70); read-excel-file bekommt nur das neu gepackte Ergebnis.
  const entpackt = entpackeZip(inhalt, { maxGesamt: IMPORT_MAX_ENTPACKT_BYTES, filter: (n) => n.endsWith('.xml') || n.endsWith('.xml.rels') });
  if (!entpackt.ok) {
    return entpackt.fehler === 'zu_gross'
      ? { ok: false, fehler: 'Die Datei ist entpackt größer als 50 MB. Bitte aufteilen oder als .csv speichern.' }
      : { ok: false, fehler: `Die Datei ist keine gültige .xlsx-Datei. ${FEHLER_FORMAT}` };
  }
  let blaetter: { sheet: string; data: unknown[][] }[];
  try {
    const harmlos = packeOhneKompression(entpackt.dateien);
    blaetter = await readExcelFile(Buffer.from(harmlos.buffer, harmlos.byteOffset, harmlos.byteLength));
  } catch {
    return { ok: false, fehler: `Die Datei konnte nicht gelesen werden. ${FEHLER_FORMAT}` };
  }
  if (blaetter.length === 0) return { ok: false, fehler: 'Die Datei enthält kein Tabellenblatt.' };
  const gewaehlt = blattWahl === null ? blaetter[0]! : blaetter.find((b) => b.sheet === blattWahl);
  if (!gewaehlt) return { ok: false, fehler: `Das Blatt „${blattWahl}“ gibt es in der Datei nicht.` };
  return {
    ok: true,
    roh: gewaehlt.data.map((zeile) => zeile.map(zellText)),
    blatt: gewaehlt.sheet,
    blaetter: blaetter.map((b) => b.sheet),
  };
}

export async function leseImportDatei(
  datei: HochgeladeneDatei,
  opt: { blatt: string | null; kopfzeile: number | null },
): Promise<DateiLeseErgebnis> {
  const groesse = Math.max(datei.groesse, datei.inhalt.byteLength);
  if (groesse === 0) return { ok: false, fehler: 'Die Datei ist leer.' };
  if (groesse > IMPORT_MAX_BYTES) return { ok: false, fehler: 'Die Datei ist größer als 5 MB. Bitte aufteilen.' };
  const typ: ImportDateiTyp | null = dateiTypErkennen(datei);
  if (!typ) return { ok: false, fehler: FEHLER_FORMAT };

  let roh: string[][];
  let blatt: string | null = null;
  let blaetter: string[] = [];
  if (typ === 'xlsx') {
    const x = await leseXlsx(datei.inhalt, opt.blatt);
    if (!x.ok) return x;
    ({ roh, blatt, blaetter } = x);
  } else {
    roh = parseCsv(dekodiereCsv(datei.inhalt)).zeilen.map((z) => z.map(normalisiereZelle));
  }

  const t = baueTabelle(roh, opt.kopfzeile);
  if (!t.ok) return t;
  return {
    ok: true,
    tabelle: {
      quelle: 'datei',
      dateiname: bereinigeDateiname(datei.name),
      dateiTyp: typ,
      dateiGroesse: groesse,
      dateiSha256: createHash('sha256').update(datei.inhalt).digest('hex'),
      blatt,
      blaetter,
      kopfzeile: t.kopfzeile,
      spalten: t.spalten,
      zeilen: t.zeilen,
      ki: null,
    },
  };
}
