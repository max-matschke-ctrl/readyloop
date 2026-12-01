// Vertrag §17.4 – Inhalt des Exports zum Stichtag (F-68–F-70). Rein und deterministisch, ohne Framework-Abhängigkeit.
// BE-42: Konstanten, Spalten und Texte fertig; Funktionen folgen in BE-44.
import type { ExportManifestDatei, ExportNachweisUmfang, ExportStand, IsoDate, StichtagNachweis } from './types';

export type ExportZelle =
  | { art: 'text'; wert: string }
  | { art: 'zahl'; wert: number }
  | { art: 'datum'; wert: IsoDate }
  | { art: 'leer' };

/** Blattnamen der Excel-Datei in dieser Reihenfolge (F-68). */
export const EXPORT_BLAETTER = ['Info', 'Prüfungen', 'Offene Mängel', 'Nachweise'] as const;

/** F-68 „Prüfungen“: eine Zeile je Gerät × Prüfart, genau diese Reihenfolge. */
export const EXPORT_SPALTEN_PRUEFUNGEN: readonly string[] = [
  'Bereich',
  'Bereich am Stichtag',
  'Inventarnummer',
  'Bezeichnung',
  'Gerätegruppe',
  'Kategorie',
  'Hersteller',
  'Typ',
  'Seriennummer',
  'Baujahr',
  'Betriebsstatus am Stichtag',
  'Prüfart',
  'Frist (Monate)',
  'Quelle',
  'Stufe',
  'Fundstelle',
  'Quelle-URL',
  'Katalog-Version',
  'Katalog-Entwurf',
  'Begründung',
  'Frist freigegeben von',
  'Frist freigegeben am',
  'GBU-Verweis',
  'GBU-Link',
  'Herstellerfrist (Monate)',
  'Quelle Herstellerfrist',
  'Letzte Prüfung',
  'Herkunft des Prüfdatums',
  'Fällig am',
  'Status am Stichtag',
  'Grund „vor Nutzung prüfen“',
  'Letzter Nachweis: Prüfdatum',
  'Letzter Nachweis: Ergebnis',
  'Letzter Nachweis: Prüfer',
  'Letzter Nachweis: erfasst am',
  'Offene Anlässe',
  'Offene Mängel',
  'davon gefährlich',
  'Ausgemustert am',
  'Nachweise aufzubewahren bis',
];

/** F-68 „Offene Mängel“ am Stichtag; ohne Melder (R-45). */
export const EXPORT_SPALTEN_MAENGEL: readonly string[] = [
  'Bereich',
  'Inventarnummer',
  'Gerät',
  'Prüfart',
  'Schwere',
  'Beschreibung',
  'Erfasst am',
  'Termin',
  'Termin überschritten',
  'Status am Stichtag',
  'Verantwortlich',
  'Aus Nachweis vom',
];

/** F-68 „Nachweise“; „Pfad im ZIP“ nur beim ZIP befüllt. */
export const EXPORT_SPALTEN_NACHWEISE: readonly string[] = [
  'Bereich',
  'Inventarnummer',
  'Gerät',
  'Prüfart',
  'Prüfdatum',
  'Ergebnis',
  'Prüfumfang',
  'Prüfer',
  'Frist-Empfehlung (Monate)',
  'Erfasst am',
  'PDF-Dateiname',
  'SHA-256',
  'Pfad im ZIP',
];

/** F-67 Nr. 8 wörtlich (LIESMICH.txt, Blatt „Info“, Berichtskopf; nur bei Stichtag < heute). */
export const EXPORT_REKONSTRUKTION_HINWEIS =
  'Stand zum Stichtag aus den in Readyloop erfassten Daten rekonstruiert. Stammdaten in aktueller Fassung. Ein beim Anlegen übernommenes Prüfdatum, das später durch einen Nachweis ersetzt wurde, ist für frühere Stichtage nicht mehr enthalten.';

/** Fristzelle ohne freigegebene Frist (nie eine Zahl ohne Quelle und Stufe). */
export const EXPORT_FRIST_GBU = 'Frist über GBU festlegen';
export const EXPORT_JA = 'ja';

/** Entwurfshinweis wie F-38, bezogen auf den Export. */
export function exportEntwurfHinweis(n: number): string {
  return `Der Readyloop-Prüfkatalog ist für ${n} ${n === 1 ? 'Prüfart' : 'Prüfarten'} dieses Exports noch nicht fachlich freigegeben (Entwurf). Maßgeblich sind die in Readyloop freigegebenen Fristen mit der angegebenen Quelle und Ihre Gefährdungsbeurteilung.`;
}

// Meldungen (F-69, F-70, F-72)
export const EXPORT_XLSX_ZU_GROSS = 'Bitte nach Bereichen aufteilen.';
export const EXPORT_ZIP_ZU_GROSS = 'Bitte Zeitraum oder Bereiche verkleinern.';
export const EXPORT_STICHTAG_ZUKUNFT = 'Der Stichtag darf nicht in der Zukunft liegen.';
export const EXPORT_STICHTAG_ZU_ALT = 'Der Stichtag darf höchstens 10 Jahre zurückliegen.';
export const EXPORT_STICHTAG_UNGUELTIG = 'Bitte ein gültiges Datum angeben.';
export const EXPORT_BEREICH_FREMD = 'Sie können nur Ihre eigenen Bereiche exportieren.';
export const EXPORT_BERICHT_PDF_HINWEIS = 'Zum Speichern als PDF: Drucken → Als PDF speichern';
export function exportBerichtZuGross(n: number): string {
  return `Der Bericht hätte ${n} Zeilen. Bitte nach Bereichen aufteilen oder Excel verwenden.`;
}

/** LIESMICH.txt: Überschrift des Abschnitts, den der Browser bei Ladefehlern oder Prüfsummen-Abweichung ergänzt (F-70). */
export const EXPORT_LIESMICH_FEHLEND_TITEL = 'Nicht enthalten / Abweichung';

const NICHT_IMPLEMENTIERT = 'nicht implementiert (BE-44)';

export function exportZeilen(
  stand: ExportStand,
  nachweise: ExportManifestDatei[] | StichtagNachweis[],
): {
  info: [string, ExportZelle][];
  pruefungen: ExportZelle[][];
  maengel: ExportZelle[][];
  nachweise: ExportZelle[][];
} {
  void stand;
  void nachweise;
  throw new Error(NICHT_IMPLEMENTIERT);
}

export function exportHinweise(stand: ExportStand): string[] {
  void stand;
  throw new Error(NICHT_IMPLEMENTIERT);
}

/** F-68: ASCII-Umschrift, nur [A-Za-z0-9-], ≤ 30 Zeichen. */
export function betriebKurz(name: string): string {
  void name;
  throw new Error(NICHT_IMPLEMENTIERT);
}

/** F-70: ASCII-Umschrift, nur [A-Za-z0-9._-], ≤ max Zeichen (Default 60), nie '..'. */
export function sichererPfadteil(text: string, max = 60): string {
  void text;
  void max;
  throw new Error(NICHT_IMPLEMENTIERT);
}

/** F-70 / Q-89: Nachweise im Umfang 'letzte' oder 'zeitraum'. */
export function nachweiseFuerZip(stand: ExportStand, umfang: ExportNachweisUmfang, alle: StichtagNachweis[]): StichtagNachweis[] {
  void stand;
  void umfang;
  void alle;
  throw new Error(NICHT_IMPLEMENTIERT);
}

/** F-70: eindeutige Pfade `nachweise/{Bereich}/{Inventarnummer oder Bezeichnung}/{Prüfart}/{Prüfdatum}_{Ergebnis}_{ID-8}.pdf`. */
export function zipPfade(stand: ExportStand, nachweise: StichtagNachweis[]): ExportManifestDatei[] {
  void stand;
  void nachweise;
  throw new Error(NICHT_IMPLEMENTIERT);
}

export function liesmichText(stand: ExportStand, dateien: number): string {
  void stand;
  void dateien;
  throw new Error(NICHT_IMPLEMENTIERT);
}

/** „{sha256}  {pfad}“ je Zeile. */
export function pruefsummenText(dateien: ExportManifestDatei[]): string {
  void dateien;
  throw new Error(NICHT_IMPLEMENTIERT);
}

/** `readyloop-pruefstand_{Betrieb-kurz}_{S}.xlsx` */
export function dateinameXlsx(stand: ExportStand): string {
  void stand;
  throw new Error(NICHT_IMPLEMENTIERT);
}

/** `readyloop-export_{Betrieb-kurz}_{S}.zip` */
export function dateinameZip(stand: ExportStand): string {
  void stand;
  throw new Error(NICHT_IMPLEMENTIERT);
}
