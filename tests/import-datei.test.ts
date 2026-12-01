// BE-32 (I4a): Datei lesen und Signatur – Abnahme docs/backlog.md §12 BE-32 (F-50, Q-75).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import writeExcelFile from 'write-excel-file/node';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { spaltenVorschlag } from '@/domain/import';
import type { ImportTabelle } from '@/domain/types';
import {
  bereinigeDateiname,
  dateiTypErkennen,
  dekodiereCsv,
  leseImportDatei,
  type DateiLeseErgebnis,
  type HochgeladeneDatei,
} from '@/server/import/datei';
import { importSchluessel, signiereTabelle, tabelleGueltig } from '@/server/import/signatur';
import { zipEntpacktGroesse } from '@/server/import/zip';

const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'import');
const OHNE = { blatt: null, kopfzeile: null };

function datei(name: string, inhalt: Uint8Array): HochgeladeneDatei {
  return { name, groesse: inhalt.byteLength, inhalt };
}
function fixture(name: string): HochgeladeneDatei {
  return datei(name, new Uint8Array(readFileSync(path.join(FIXTURES, name))));
}
function ok(r: DateiLeseErgebnis): Omit<ImportTabelle, 'signatur'> {
  if (!r.ok) throw new Error(`erwartet ok, erhalten: ${r.fehler}`);
  return r.tabelle;
}
function fehler(r: DateiLeseErgebnis): string {
  if (r.ok) throw new Error('erwartet Fehler');
  return r.fehler;
}

const datum = (j: number, m: number, t: number) => ({ value: new Date(Date.UTC(j, m - 1, t)), format: 'dd.mm.yyyy' });

let inventarXlsx: HochgeladeneDatei;
let kopfInZeile3Xlsx: HochgeladeneDatei;

/** Konstruiertes ZIP: ein Eintrag, Zentralverzeichnis behauptet `unkomprimiert` Bytes. */
function zipMitAngabe(unkomprimiert: number): Uint8Array {
  const name = Buffer.from('xl/worksheets/sheet1.xml');
  const lokal = Buffer.alloc(30 + name.length);
  lokal.writeUInt32LE(0x04034b50, 0);
  lokal.writeUInt32LE(unkomprimiert, 22);
  lokal.writeUInt16LE(name.length, 26);
  name.copy(lokal, 30);
  const cd = Buffer.alloc(46 + name.length);
  cd.writeUInt32LE(0x02014b50, 0);
  cd.writeUInt32LE(unkomprimiert, 24);
  cd.writeUInt16LE(name.length, 28);
  cd.writeUInt32LE(0, 42);
  name.copy(cd, 46);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(lokal.length, 16);
  return new Uint8Array(Buffer.concat([lokal, cd, eocd]));
}

beforeAll(async () => {
  const inventar = await writeExcelFile([
    {
      sheet: 'Inventar',
      data: [
        ['Inv.-Nr.', 'Bezeichnung', 'Hersteller', 'Fabriknummer', 'geprüft am', 'Prüfintervall'],
        ['L-100', 'Stehleiter', 'Hailo', 4711, datum(2026, 3, 12), 12],
        [null, null, null, null, null, null],
        ['L-101', '  Hubwagen   Typ\nA  ', 'Jungheinrich', 'SN-9', null, true],
      ],
    },
    { sheet: 'Zweites Blatt', data: [['Bezeichnung'], ['Feuerlöscher']] },
  ]).toBuffer();
  inventarXlsx = datei('C:\\Benutzer\\max\\inventar.xlsx', new Uint8Array(inventar));

  const kopf3 = await writeExcelFile([
    { sheet: 'Deckblatt', data: [['nur Text']] },
    {
      sheet: 'Liste',
      data: [
        ['Inventarliste Lager', null],
        [null, null],
        ['Bezeichnung', null],
        ['Leiter', 'x'],
      ],
    },
  ]).toBuffer();
  kopfInZeile3Xlsx = datei('kopf-in-zeile-3.xlsx', new Uint8Array(kopf3));
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dateiTypErkennen', () => {
  it('xlsx nur mit Endung und ZIP-Signatur', () => {
    expect(dateiTypErkennen(inventarXlsx)).toBe('xlsx');
    expect(dateiTypErkennen(datei('a.xlsx', new TextEncoder().encode('a;b')))).toBeNull();
    expect(dateiTypErkennen(datei('a.zip', inventarXlsx.inhalt))).toBeNull();
  });
  it('csv/txt ohne Nullbyte', () => {
    expect(dateiTypErkennen(fixture('inventar-ansi.csv'))).toBe('csv');
    expect(dateiTypErkennen(datei('a.TXT', new TextEncoder().encode('a;b')))).toBe('csv');
    expect(dateiTypErkennen(datei('a.csv', new Uint8Array([0x61, 0x00, 0x62])))).toBeNull();
  });
  it('.xls (OLE2) und .ods → null', () => {
    const ole = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
    expect(dateiTypErkennen(datei('alt.xls', ole))).toBeNull();
    expect(dateiTypErkennen(datei('a.ods', inventarXlsx.inhalt))).toBeNull();
  });
});

describe('zipEntpacktGroesse', () => {
  it('summiert die unkomprimierten Größen', () => {
    const g = zipEntpacktGroesse(inventarXlsx.inhalt);
    expect(g).not.toBeNull();
    expect(g!).toBeGreaterThan(inventarXlsx.inhalt.length);
    expect(zipEntpacktGroesse(zipMitAngabe(60 * 1024 * 1024))).toBe(60 * 1024 * 1024);
  });
  it('kein ZIP → null', () => {
    expect(zipEntpacktGroesse(new TextEncoder().encode('kein zip, nur text '.repeat(5)))).toBeNull();
    expect(zipEntpacktGroesse(new Uint8Array(0))).toBeNull();
  });
});

describe('dekodiereCsv', () => {
  it('Windows-1252 mit Umlauten', () => {
    const text = dekodiereCsv(fixture('inventar-ansi.csv').inhalt);
    expect(text).toContain('Stehleiter Größe 3');
    expect(text).toContain('Müller & Söhne');
  });
  it('UTF-8 mit BOM (BOM entfernt) und ohne BOM', () => {
    const text = dekodiereCsv(fixture('inventar-utf8-bom.csv').inhalt);
    expect(text.startsWith('Inv.-Nr.')).toBe(true);
    expect(text).toContain('Hubwagen Ä');
    expect(dekodiereCsv(new TextEncoder().encode('Prüfung'))).toBe('Prüfung');
  });
});

describe('leseImportDatei – xlsx', () => {
  it('inventar.xlsx: erstes Blatt, Köpfe aus US-47, Datum, Zahl, Boolean, leere Zeile übersprungen', async () => {
    const t = ok(await leseImportDatei(inventarXlsx, OHNE));
    expect(t.dateiTyp).toBe('xlsx');
    expect(t.dateiname).toBe('inventar.xlsx');
    expect(t.blatt).toBe('Inventar');
    expect(t.blaetter).toEqual(['Inventar', 'Zweites Blatt']);
    expect(t.kopfzeile).toBe(1);
    expect(t.spalten).toEqual(['Inv.-Nr.', 'Bezeichnung', 'Hersteller', 'Fabriknummer', 'geprüft am', 'Prüfintervall']);
    expect(t.zeilen).toEqual([
      { nr: 2, zellen: ['L-100', 'Stehleiter', 'Hailo', '4711', '2026-03-12', '12'], gekuerzt: [] },
      { nr: 4, zellen: ['L-101', 'Hubwagen Typ A', 'Jungheinrich', 'SN-9', '', 'ja'], gekuerzt: [] },
    ]);
    expect(t.dateiSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(t.dateiGroesse).toBe(inventarXlsx.inhalt.byteLength);
    expect(spaltenVorschlag(t.spalten)).toEqual({ inventarnummer: 0, bezeichnung: 1, hersteller: 2, seriennummer: 3, letztePruefung: 4 });
  });
  it('Blatt nach Name; unbekanntes Blatt → Fehler', async () => {
    const t = ok(await leseImportDatei(inventarXlsx, { blatt: 'Zweites Blatt', kopfzeile: null }));
    expect(t.blatt).toBe('Zweites Blatt');
    expect(t.zeilen[0]!.zellen).toEqual(['Feuerlöscher']);
    expect(fehler(await leseImportDatei(inventarXlsx, { blatt: 'Gibt es nicht', kopfzeile: null }))).toContain('Gibt es nicht');
  });
  it('kopf-in-zeile-3.xlsx: Default erste nicht leere Zeile, Kopfzeile 3 wählbar, leere Köpfe → „Spalte B“', async () => {
    const standard = ok(await leseImportDatei(kopfInZeile3Xlsx, { blatt: 'Liste', kopfzeile: null }));
    expect(standard.kopfzeile).toBe(1);
    expect(standard.spalten).toEqual(['Inventarliste Lager', 'Spalte B']);
    const t = ok(await leseImportDatei(kopfInZeile3Xlsx, { blatt: 'Liste', kopfzeile: 3 }));
    expect(t.kopfzeile).toBe(3);
    expect(t.spalten).toEqual(['Bezeichnung', 'Spalte B']);
    expect(t.zeilen).toEqual([{ nr: 4, zellen: ['Leiter', 'x'], gekuerzt: [] }]);
    expect(fehler(await leseImportDatei(kopfInZeile3Xlsx, { blatt: 'Liste', kopfzeile: 2 }))).toContain('leer');
  });
  it('ZIP mit angeblich 60 MB entpackt → Fehler vor dem Parsen', async () => {
    expect(fehler(await leseImportDatei(datei('bombe.xlsx', zipMitAngabe(60 * 1024 * 1024)), OHNE))).toContain('50 MB');
  });
  it('kaputte xlsx → verständlicher Fehler', async () => {
    expect(fehler(await leseImportDatei(datei('kaputt.xlsx', zipMitAngabe(100)), OHNE))).toContain('.xlsx');
  });
});

describe('leseImportDatei – csv', () => {
  it('inventar-ansi.csv (Windows-1252, Semikolon)', async () => {
    const t = ok(await leseImportDatei(fixture('inventar-ansi.csv'), OHNE));
    expect(t.dateiTyp).toBe('csv');
    expect(t.blatt).toBeNull();
    expect(t.blaetter).toEqual([]);
    expect(t.spalten).toEqual(['Inv.-Nr.', 'Bezeichnung', 'Hersteller', 'Bereich', 'geprüft am']);
    expect(t.zeilen.map((z) => z.zellen)).toEqual([
      ['L-100', 'Stehleiter Größe 3', 'Hailo', 'Lager', '12.03.2026'],
      ['L-101', 'Prüfgerät; Übergröße', 'Müller & Söhne', 'Lager', ''],
    ]);
  });
  it('inventar-utf8-bom.csv (Komma)', async () => {
    const t = ok(await leseImportDatei(fixture('inventar-utf8-bom.csv'), OHNE));
    expect(t.spalten[0]).toBe('Inv.-Nr.');
    expect(t.zeilen[1]!.zellen).toEqual(['L-201', 'Leiter, 8 Stufen', 'Zarges', '']);
  });
  it('zu-viele-zeilen.csv (501) → Fehler mit Anzahl', async () => {
    expect(fehler(await leseImportDatei(fixture('zu-viele-zeilen.csv'), OHNE))).toBe(
      'Die Datei hat 501 Zeilen. Höchstens 500 je Import – bitte aufteilen.',
    );
  });
  it('Zelle > 500 Zeichen gekürzt und markiert', async () => {
    const t = ok(await leseImportDatei(datei('a.csv', new TextEncoder().encode(`Bezeichnung;Notiz\nLeiter;${'x'.repeat(600)}\n`)), OHNE));
    expect(t.zeilen[0]!.zellen[1]).toHaveLength(500);
    expect(t.zeilen[0]!.gekuerzt).toEqual([1]);
  });
  it('mehr als 50 Spalten → Fehler', async () => {
    const kopf = Array.from({ length: 51 }, (_, i) => `K${i}`).join(';');
    expect(fehler(await leseImportDatei(datei('a.csv', new TextEncoder().encode(`${kopf}\n1\n`)), OHNE))).toContain('51 Spalten');
  });
});

describe('leseImportDatei – Grenzen und Formate', () => {
  it('> 5 MB → Fehler', async () => {
    const gross = { name: 'gross.csv', groesse: 6 * 1024 * 1024, inhalt: new Uint8Array(10) };
    expect(fehler(await leseImportDatei(gross, OHNE))).toContain('5 MB');
  });
  it('.xls-Bytes → „Bitte als .xlsx oder .csv speichern.“', async () => {
    const ole = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0]);
    expect(fehler(await leseImportDatei(datei('inventar.xls', ole), OHNE))).toBe('Bitte als .xlsx oder .csv speichern.');
    expect(fehler(await leseImportDatei(datei('inventar.xlsx', ole), OHNE))).toBe('Bitte als .xlsx oder .csv speichern.');
  });
  it('Dateiname ohne Pfad und Steuerzeichen, ≤ 200 Zeichen', () => {
    expect(bereinigeDateiname('/tmp/a/b\u0007c.csv')).toBe('bc.csv');
    expect(bereinigeDateiname('C:\\x\\liste.xlsx')).toBe('liste.xlsx');
    expect(bereinigeDateiname(`${'a'.repeat(300)}.csv`)).toHaveLength(200);
    expect(bereinigeDateiname('')).toBe('import');
  });
});

describe('Signatur (F-50, Q-75)', () => {
  async function tabelle() {
    return ok(await leseImportDatei(fixture('inventar-ansi.csv'), OHNE));
  }

  it('Hin- und Rückweg gültig; eine geänderte Zelle → ungültig', async () => {
    const s = signiereTabelle(await tabelle());
    expect(s.signatur).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(tabelleGueltig(s)).toBe(true);
    expect(tabelleGueltig(JSON.parse(JSON.stringify(s)) as ImportTabelle)).toBe(true);
    const geaendert = structuredClone(s);
    geaendert.zeilen[0]!.zellen[1] = 'Stehleiter Größe 4';
    expect(tabelleGueltig(geaendert)).toBe(false);
    expect(tabelleGueltig({ ...s, dateiname: 'anders.csv' })).toBe(false);
    expect(tabelleGueltig({ ...s, signatur: 'kaputt' })).toBe(false);
  });

  it('Schlüsselreihenfolge im Objekt spielt keine Rolle', async () => {
    const s = signiereTabelle(await tabelle());
    const umgedreht = Object.fromEntries(Object.entries(s).reverse()) as unknown as ImportTabelle;
    expect(tabelleGueltig(umgedreht)).toBe(true);
  });

  it('Secret ≥ 32 Zeichen wird genutzt; andere Signatur als mit Entwicklungsschlüssel', async () => {
    const t = await tabelle();
    const dev = signiereTabelle(t);
    vi.stubEnv('IMPORT_SIGNATUR_SECRET', 'x'.repeat(32));
    const mitSecret = signiereTabelle(t);
    expect(mitSecret.signatur).not.toBe(dev.signatur);
    expect(tabelleGueltig(dev)).toBe(false);
    expect(tabelleGueltig(mitSecret)).toBe(true);
  });

  it('ohne Secret, NODE_ENV=production und Supabase-Modus → null; signieren wirft, Prüfung false', async () => {
    const t = await tabelle();
    const s = signiereTabelle(t);
    vi.stubEnv('IMPORT_SIGNATUR_SECRET', '');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon');
    expect(importSchluessel()).toBeNull();
    expect(() => signiereTabelle(t)).toThrow();
    expect(tabelleGueltig(s)).toBe(false);
    vi.stubEnv('IMPORT_SIGNATUR_SECRET', 'zu-kurz');
    expect(importSchluessel()).toBeNull();
  });

  it('Demo-Modus in Produktion (READYLOOP_DEMO=1) → Entwicklungsschlüssel', () => {
    vi.stubEnv('IMPORT_SIGNATUR_SECRET', '');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    vi.stubEnv('READYLOOP_DEMO', '1');
    expect(importSchluessel()?.toString()).toBe('readyloop-dev-nur-import');
  });
});
