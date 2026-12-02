// BE-44: Excel-Rundlauf (F-68) – erzeugen mit write-excel-file, lesen mit read-excel-file.
import { strFromU8, unzipSync } from 'fflate';
import readExcelFile from 'read-excel-file/node';
import { describe, expect, it } from 'vitest';
import { EXPORT_BLAETTER, EXPORT_SPALTEN_MAENGEL, EXPORT_SPALTEN_NACHWEISE, EXPORT_SPALTEN_PRUEFUNGEN } from '@/domain/export';
import { erzeugeExportXlsx } from '@/server/export/xlsx';
import { geraetFixture, nachweisFixture, pruefartFixture, standFixture } from './hilfen/export-stand';

const n1 = nachweisFixture({ id: 'n-1', pruefartId: 'p-1', pruefdatum: '2026-06-01', prueferName: '+49 Prüfer' });
const stand = standFixture([
  geraetFixture({
    geraetId: 'g-1',
    bezeichnung: '=HYPERLINK("x")',
    pruefarten: [pruefartFixture({ pruefartId: 'p-1', letzterNachweis: n1 })],
    offeneMaengel: [
      { id: 'm-1', pruefartBezeichnung: 'Wiederkehrende Prüfung', schwere: 'gering', beschreibung: '@Kommentar', erfasstAm: '2026-11-01T08:00:00.000Z',
        termin: '2026-12-15', terminUeberschritten: false, statusAmStichtag: 'in_bearbeitung', verantwortlichName: 'Marco Lindner', ausNachweisVom: '2026-06-01' },
    ],
  }),
]);

async function blatt(datei: Uint8Array, name: string) {
  const blaetter = await readExcelFile(Buffer.from(datei));
  const b = blaetter.find((x) => x.sheet === name);
  if (!b) throw new Error(`Blatt ${name} fehlt`);
  return b.data;
}

describe('Excel-Rundlauf', () => {
  it('Blätter, Kopfzeilen, Datum, Text, Autofilter', async () => {
    const datei = await erzeugeExportXlsx(stand, [n1]);
    const blaetter = await readExcelFile(Buffer.from(datei));
    expect(blaetter.map((b) => b.sheet)).toEqual([...EXPORT_BLAETTER]);

    const pruefungen = await blatt(datei, 'Prüfungen');
    expect(pruefungen[0]).toEqual([...EXPORT_SPALTEN_PRUEFUNGEN]);
    const zeile = pruefungen[1];
    expect(zeile[EXPORT_SPALTEN_PRUEFUNGEN.indexOf('Bezeichnung')]).toBe('=HYPERLINK("x")');
    expect(zeile[EXPORT_SPALTEN_PRUEFUNGEN.indexOf('Frist (Monate)')]).toBe(12);
    const letzte = zeile[EXPORT_SPALTEN_PRUEFUNGEN.indexOf('Letzte Prüfung')];
    expect(letzte).toBeInstanceOf(Date);
    expect((letzte as Date).toISOString().slice(0, 10)).toBe('2026-06-01');

    const maengel = await blatt(datei, 'Offene Mängel');
    expect(maengel[0]).toEqual([...EXPORT_SPALTEN_MAENGEL]);
    expect(maengel[1][EXPORT_SPALTEN_MAENGEL.indexOf('Beschreibung')]).toBe('@Kommentar');

    const nachweise = await blatt(datei, 'Nachweise');
    expect(nachweise[0]).toEqual([...EXPORT_SPALTEN_NACHWEISE]);
    expect(nachweise[1][EXPORT_SPALTEN_NACHWEISE.indexOf('Prüfer')]).toBe('+49 Prüfer');

    const xml = unzipSync(datei);
    const sheet2 = strFromU8(xml['xl/worksheets/sheet2.xml']);
    expect(sheet2).toContain('<autoFilter ref="A1:AN2"/>');
    expect(sheet2).not.toMatch(/<f>/);
    expect(sheet2).toContain('ySplit="1"');
  });

  it('5 000 Zeilen < 2 MB und < 5 s', async () => {
    const geraete = Array.from({ length: 5_000 }, (_, i) =>
      geraetFixture({
        geraetId: `g-${i}`,
        inventarnummer: `L-${String(i).padStart(5, '0')}`,
        pruefarten: [pruefartFixture({ pruefartId: `p-${i}` })],
      }),
    );
    const gross = standFixture(geraete);
    const start = performance.now();
    const datei = await erzeugeExportXlsx(gross, []);
    expect(performance.now() - start).toBeLessThan(5_000);
    expect(datei.byteLength).toBeLessThan(2 * 1024 * 1024);
  }, 20_000);
});
