// BE-61 (I5, F-86–F-88): NFC prüfen, NDEF-Länge, URL-Liste als CSV.
import { describe, expect, it } from 'vitest';
import { ndefNachrichtBytes, nfcCsv, nfcCsvDateiname, nfcPruefen } from '@/domain/nfc';
import { NFC_NTAG213_NUTZBYTES } from '@/domain/types';

const TOKEN = 'AbCdEfGhIjKlMnOpQrStUv'; // 22 Zeichen
const ANDERER = 'ZyXwVuTsRqPoNmLkJiHgFe';
const URL_AKTUELL = `https://app.readyloop.de/g/${TOKEN}`;

describe('nfcPruefen', () => {
  it('gleiche URL → passt', () => expect(nfcPruefen(URL_AKTUELL, URL_AKTUELL)).toBe('passt'));
  it('abschließender Schrägstrich → passt', () => expect(nfcPruefen(`${URL_AKTUELL}/`, URL_AKTUELL)).toBe('passt'));
  it('Großschreibung der Domain → passt', () => expect(nfcPruefen(`https://APP.Readyloop.DE/g/${TOKEN}`, URL_AKTUELL)).toBe('passt'));
  it('Token ist case-sensitiv → alte_adresse', () => expect(nfcPruefen(`https://app.readyloop.de/g/${TOKEN.toLowerCase()}`, URL_AKTUELL)).toBe('alte_adresse'));
  it('gleiche Origin, anderer Token → alte_adresse', () => expect(nfcPruefen(`https://app.readyloop.de/g/${ANDERER}`, URL_AKTUELL)).toBe('alte_adresse'));
  it('fremde Seite → fremd', () => {
    expect(nfcPruefen('https://example.org', URL_AKTUELL)).toBe('fremd');
    expect(nfcPruefen(`https://example.org/g/${TOKEN}`, URL_AKTUELL)).toBe('fremd');
    expect(nfcPruefen('https://app.readyloop.de/geraete/1', URL_AKTUELL)).toBe('fremd');
    expect(nfcPruefen('tel:+491234', URL_AKTUELL)).toBe('fremd');
    expect(nfcPruefen('kein url', URL_AKTUELL)).toBe('fremd');
  });
  it('null/leer → leer', () => {
    expect(nfcPruefen(null, URL_AKTUELL)).toBe('leer');
    expect(nfcPruefen('', URL_AKTUELL)).toBe('leer');
    expect(nfcPruefen('   ', URL_AKTUELL)).toBe('leer');
  });
  it('localhost (Demo) funktioniert ebenso', () => {
    expect(nfcPruefen(`http://localhost:3000/g/${TOKEN}`, `http://localhost:3000/g/${TOKEN}`)).toBe('passt');
  });
});

describe('ndefNachrichtBytes', () => {
  it('Readyloop-URL < 60 Byte und ≤ 144', () => {
    const n = ndefNachrichtBytes(URL_AKTUELL);
    expect(n).toBeLessThan(60);
    expect(n).toBeLessThanOrEqual(NFC_NTAG213_NUTZBYTES);
    // 2 (TLV) + 4 (Kopf) + 1 (Präfix) + 41 (Rest) + 1 (Terminator)
    expect(n).toBe(2 + 4 + 1 + 'app.readyloop.de/g/'.length + 22 + 1);
  });
  it('http:// nutzt ebenfalls einen Präfixcode', () => {
    expect(ndefNachrichtBytes('http://a.de/')).toBe(2 + 4 + 1 + 5 + 1);
  });
  it('200 Zeichen → > 144', () => {
    expect(ndefNachrichtBytes(`https://${'a'.repeat(192)}`)).toBeGreaterThan(NFC_NTAG213_NUTZBYTES);
  });
  it('lange Nutzlast (> 255) → langer Datensatzkopf und 4-Byte-TLV', () => {
    const rest = 'a'.repeat(300);
    expect(ndefNachrichtBytes(`https://${rest}`)).toBe(4 + 7 + 1 + 300 + 1);
  });
});

describe('nfcCsv', () => {
  const csv = nfcCsv([
    { inventarnummer: 'L-001', bezeichnung: 'Leiter "groß"', url: URL_AKTUELL },
    { inventarnummer: null, bezeichnung: '=HYPERLINK("x")', url: `https://app.readyloop.de/g/${ANDERER}` },
    { inventarnummer: '+49', bezeichnung: 'A;B', url: 'https://x.de/g/1' },
    { inventarnummer: '@x', bezeichnung: '-1', url: 'https://x.de/g/2' },
  ]);
  it('BOM, Kopf, Trennzeichen ;, Zeilenende \\r\\n', () => {
    expect(csv.startsWith('﻿Inventarnummer;Bezeichnung;URL\r\n')).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(csv.split('\r\n')).toHaveLength(6);
    expect(csv).not.toMatch(/[^\r]\n/);
  });
  it('Anführungszeichen-Escaping', () => {
    expect(csv).toContain(`L-001;"Leiter ""groß""";${URL_AKTUELL}`);
    expect(csv).toContain(`'+49;"A;B"`);
  });
  it('Formel-Präfix \' für = + - @', () => {
    const z = csv.split('\r\n');
    expect(z[2]).toBe(`;"'=HYPERLINK(""x"")";https://app.readyloop.de/g/${ANDERER}`);
    expect(z[3].startsWith("'+49;")).toBe(true);
    expect(z[4]).toBe("'@x;'-1;https://x.de/g/2");
  });
  it('Dateiname', () => expect(nfcCsvDateiname('2026-12-02')).toBe('nfc-urls-2026-12-02.csv'));
});
