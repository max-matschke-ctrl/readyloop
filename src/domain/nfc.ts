// Vertrag §20.4 (I5, BE-61) – NFC: Aufkleber prüfen, NDEF-Länge, URL-Liste als CSV (F-86–F-88).
// Rein und deterministisch, ohne Framework-Abhängigkeit. Kein eigener NFC-Token: NDEF-URL = QR-URL (F-86).
import { NFC_CSV_KOPF, type Etikett, type IsoDate, type NfcPruefErgebnis } from './types';

const URI_PRAEFIXE: readonly [string, number][] = [
  ['https://', 0x04],
  ['http://', 0x03],
];

const utf8Laenge = (text: string): number => new TextEncoder().encode(text).length;

/**
 * Bytes der NDEF-Nachricht auf dem Tag inkl. TLV: ein URI-Datensatz (Typ 'U'), Präfixcode für https/http.
 * Kurzdatensatz: Kopf 4 Byte (Header, Typlänge, Nutzlastlänge, Typ) bei Nutzlast ≤ 255, sonst 7 Byte.
 * TLV: 2 Byte (Typ, Länge) bei Nachricht < 255, sonst 4 Byte; dazu Terminator 1 Byte.
 */
export function ndefNachrichtBytes(url: string): number {
  const treffer = URI_PRAEFIXE.find(([p]) => url.toLowerCase().startsWith(p));
  const rest = treffer ? url.slice(treffer[0].length) : url;
  const nutzlast = 1 + utf8Laenge(rest); // Präfixcode + Rest
  const datensatz = (nutzlast <= 255 ? 4 : 7) + nutzlast;
  const tlv = datensatz < 255 ? 2 : 4;
  return tlv + datensatz + 1;
}

function parse(url: string): URL | null {
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u : null;
  } catch {
    return null;
  }
}

const pfadOhneSchraegstrich = (p: string): string => (p.length > 1 ? p.replace(/\/+$/, '') : p);

/** F-88: erster URL-Datensatz gegen die aktuelle Token-URL. Origin klein (URL-Normalisierung), abschließender Schrägstrich egal. */
export function nfcPruefen(gelesen: string | null, aktuelleUrl: string): NfcPruefErgebnis {
  if (gelesen === null || gelesen.trim() === '') return 'leer';
  const g = parse(gelesen);
  const a = parse(aktuelleUrl);
  if (!g || !a) return 'fremd';
  const gPfad = pfadOhneSchraegstrich(g.pathname);
  const aPfad = pfadOhneSchraegstrich(a.pathname);
  if (g.origin === a.origin) {
    if (gPfad === aPfad && g.search === a.search) return 'passt';
    if (/^\/g\/[^/]+$/.test(gPfad)) return 'alte_adresse';
  }
  return 'fremd';
}

/** CSV-Injection (F-87): Werte, die mit =, +, -, @, Tab oder CR beginnen, erhalten ein führendes '. */
function zelle(wert: string | null): string {
  let w = wert ?? '';
  if (/^[=+\-@\t\r]/.test(w)) w = `'${w}`;
  return /[";\r\n]/.test(w) || w !== w.trim() ? `"${w.replace(/"/g, '""')}"` : w;
}

/** F-87: UTF-8 mit BOM, Trennzeichen ';', Zeilenende '\r\n', eine Zeile je Etikett in der gegebenen Reihenfolge. */
export function nfcCsv(etiketten: Pick<Etikett, 'inventarnummer' | 'bezeichnung' | 'url'>[]): string {
  const zeilen = [
    NFC_CSV_KOPF.join(';'),
    ...etiketten.map((e) => [zelle(e.inventarnummer), zelle(e.bezeichnung), zelle(e.url)].join(';')),
  ];
  return `﻿${zeilen.join('\r\n')}\r\n`;
}

/** 'nfc-urls-2026-12-02.csv' */
export function nfcCsvDateiname(heute: IsoDate): string {
  return `nfc-urls-${heute}.csv`;
}
