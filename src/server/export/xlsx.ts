// Vertrag §17.10 – Excel-Datei des Exports (F-68) mit write-excel-file (Q-85). BE-42: Stub; Umsetzung in BE-44.
// Kein Logging von Inhalten.
import type { ExportManifestDatei, ExportStand, StichtagNachweis } from '@/domain/types';

export async function erzeugeExportXlsx(stand: ExportStand, nachweise: StichtagNachweis[] | ExportManifestDatei[]): Promise<Uint8Array> {
  void stand;
  void nachweise;
  throw new Error('nicht implementiert (BE-44)');
}
