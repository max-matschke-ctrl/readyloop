// Vertrag §17.10 – Excel-Datei des Exports (F-68) mit write-excel-file (Q-85), BE-44.
// Datumszellen als echte Excel-Daten (dd.mm.yyyy), Texte immer als Textzellen (keine Formeln, auch bei '=', '+', '-', '@').
// Kopfzeile fixiert; Autofilter wird nachträglich in die Blatt-XML eingetragen (write-excel-file kennt ihn nicht).
// Kein Logging von Inhalten.
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import writeExcelFile, { type Cell, type Row, type Sheet } from 'write-excel-file/node';
import {
  EXPORT_BLAETTER,
  EXPORT_SPALTEN_MAENGEL,
  EXPORT_SPALTEN_NACHWEISE,
  EXPORT_SPALTEN_PRUEFUNGEN,
  exportZeilen,
  type ExportZelle,
} from '@/domain/export';
import type { ExportManifestDatei, ExportStand, StichtagNachweis } from '@/domain/types';

const DATUM_FORMAT = 'dd.mm.yyyy';

function zelle(z: ExportZelle): Cell {
  switch (z.art) {
    case 'text':
      return { type: String, value: z.wert };
    case 'zahl':
      return { type: Number, value: z.wert };
    case 'datum': {
      const [j, m, t] = z.wert.split('-').map(Number);
      return { type: Date, value: new Date(Date.UTC(j, m - 1, t)), format: DATUM_FORMAT };
    }
    case 'leer':
      return null;
  }
}

const kopf = (spalten: readonly string[]): Row => spalten.map((s) => ({ type: String, value: s, fontWeight: 'bold' }) as Cell);

function breiten(spalten: readonly string[], schmal: readonly string[] = []): { width: number }[] {
  return spalten.map((s) => ({ width: schmal.includes(s) ? 12 : Math.min(40, Math.max(14, s.length + 2)) }));
}

/** Spaltenbuchstabe (1 = A). */
function spalte(n: number): string {
  let s = '';
  for (let i = n; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s;
  return s;
}

/** Trägt `<autoFilter ref="A1:Xn"/>` direkt nach `</sheetData>` ein (Reihenfolge CT_Worksheet). */
function mitAutofilter(xlsx: Uint8Array, filter: { blatt: number; spalten: number; zeilen: number }[]): Uint8Array {
  const dateien = unzipSync(xlsx);
  for (const f of filter) {
    const name = `xl/worksheets/sheet${f.blatt}.xml`;
    const inhalt = dateien[name];
    if (!inhalt) continue;
    const xml = strFromU8(inhalt);
    if (xml.includes('<autoFilter')) continue;
    const ref = `A1:${spalte(f.spalten)}${Math.max(1, f.zeilen)}`;
    dateien[name] = strToU8(xml.replace('</sheetData>', `</sheetData><autoFilter ref="${ref}"/>`));
  }
  const neu: Zippable = {};
  for (const [name, inhalt] of Object.entries(dateien)) neu[name] = [inhalt, { level: 6 }];
  return zipSync(neu);
}

/**
 * F-68: vier Blätter Info, Prüfungen, Offene Mängel, Nachweise.
 * `nachweise` = Metadaten im Umfang (xlsx allein: 'letzte'); `pfade` füllt beim ZIP „Pfad im ZIP“.
 */
export async function erzeugeExportXlsx(
  stand: ExportStand,
  nachweise: StichtagNachweis[],
  pfade: ExportManifestDatei[] = [],
): Promise<Uint8Array> {
  const z = exportZeilen(stand, nachweise, pfade);
  const info: Row[] = [kopf(['Angabe', 'Wert']), ...z.info.map(([label, wert]) => [{ type: String, value: label } as Cell, zelle(wert)])];
  const daten = (spalten: readonly string[], zeilen: ExportZelle[][]): Row[] => [kopf(spalten), ...zeilen.map((r) => r.map(zelle))];

  const blaetter: Sheet<Buffer>[] = [
    { sheet: EXPORT_BLAETTER[0], data: info, columns: [{ width: 48 }, { width: 90 }], stickyRowsCount: 1 },
    {
      sheet: EXPORT_BLAETTER[1],
      data: daten(EXPORT_SPALTEN_PRUEFUNGEN, z.pruefungen),
      columns: breiten(EXPORT_SPALTEN_PRUEFUNGEN, ['Stufe', 'Baujahr', 'Katalog-Version', 'Katalog-Entwurf']),
      stickyRowsCount: 1,
    },
    { sheet: EXPORT_BLAETTER[2], data: daten(EXPORT_SPALTEN_MAENGEL, z.maengel), columns: breiten(EXPORT_SPALTEN_MAENGEL), stickyRowsCount: 1 },
    {
      sheet: EXPORT_BLAETTER[3],
      data: daten(EXPORT_SPALTEN_NACHWEISE, z.nachweise),
      columns: breiten(EXPORT_SPALTEN_NACHWEISE),
      stickyRowsCount: 1,
    },
  ];
  const puffer = await writeExcelFile(blaetter, { fontFamily: 'Arial', fontSize: 10 }).toBuffer();
  return mitAutofilter(new Uint8Array(puffer), [
    { blatt: 2, spalten: EXPORT_SPALTEN_PRUEFUNGEN.length, zeilen: z.pruefungen.length + 1 },
    { blatt: 3, spalten: EXPORT_SPALTEN_MAENGEL.length, zeilen: z.maengel.length + 1 },
    { blatt: 4, spalten: EXPORT_SPALTEN_NACHWEISE.length, zeilen: z.nachweise.length + 1 },
  ]);
}
