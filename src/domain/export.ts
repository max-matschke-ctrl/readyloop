// Vertrag §17.4 – Inhalt des Exports zum Stichtag (F-68–F-70). Rein und deterministisch, ohne Framework-Abhängigkeit.
// BE-42: Konstanten, Spalten und Texte; BE-44: Zeilen, Pfade, Texte. Fristwerte erscheinen nie ohne Quelle und Stufe.
// Datensparsamkeit (F-68, R-45): kein Melder, kein Halter, keine Zuordnung, keine Übernahme – die Eingabetypen haben diese
// Felder nicht.
import { heuteBerlin } from './datum';
import {
  BETRIEBSSTATUS_LABEL,
  DATUMSHERKUNFT,
  DATUMSHERKUNFT_LABEL,
  FRIST_QUELLE_LABEL,
  FRIST_STATUS,
  KATEGORIE_LABEL,
  MANGEL_SCHWERE_LABEL,
  MANGEL_STATUS_LABEL,
  PRUEF_ERGEBNIS_LABEL,
  STATUS_LABEL,
  STUFEN,
  STUFE_LABEL,
  VOR_NUTZUNG_GRUND_LABEL,
} from './types';
import type {
  ExportManifestDatei,
  ExportNachweisUmfang,
  ExportStand,
  FestgelegteFrist,
  IsoDate,
  IsoDateTime,
  StichtagGeraet,
  StichtagNachweis,
  StichtagPruefart,
} from './types';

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

// ---------------------------------------------------------------------------
// Zellen
// ---------------------------------------------------------------------------

const text = (wert: string | null | undefined): ExportZelle =>
  wert === null || wert === undefined || wert.trim() === '' ? { art: 'leer' } : { art: 'text', wert };
const zahl = (wert: number | null | undefined): ExportZelle =>
  wert === null || wert === undefined ? { art: 'leer' } : { art: 'zahl', wert };
const datum = (wert: IsoDate | null | undefined): ExportZelle => (wert ? { art: 'datum', wert } : { art: 'leer' });
const LEER: ExportZelle = { art: 'leer' };
const ja = (b: boolean): ExportZelle => (b ? { art: 'text', wert: EXPORT_JA } : LEER);

/** Kalendertag eines UTC-Zeitpunkts in Europe/Berlin. */
function tagVon(zeitpunkt: IsoDateTime | null | undefined): IsoDate | null {
  if (!zeitpunkt) return null;
  const t = new Date(zeitpunkt);
  return Number.isNaN(t.getTime()) ? null : heuteBerlin(t);
}

const ZEIT_BERLIN = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** 'TT.MM.JJJJ HH:MM' (Europe/Berlin). */
export function exportZeitText(zeitpunkt: IsoDateTime): string {
  return ZEIT_BERLIN.format(new Date(zeitpunkt)).replace(',', '');
}

function datumText(d: IsoDate): string {
  const [j, m, t] = d.split('-');
  return `${t}.${m}.${j}`;
}

/**
 * F-68: Frist (Monate) · Quelle · Stufe · Fundstelle · Quelle-URL · Katalog-Version · Begründung · freigegeben von · am.
 * Ohne Frist: „Frist über GBU festlegen“, alle übrigen Zellen leer (nie eine Zahl ohne Quelle und Stufe).
 */
export function fristZellen(frist: FestgelegteFrist | null): ExportZelle[] {
  if (frist === null) return [text(EXPORT_FRIST_GBU), LEER, LEER, LEER, LEER, LEER, LEER, LEER, LEER];
  return [
    zahl(frist.monate),
    text(FRIST_QUELLE_LABEL[frist.quelle]),
    text(frist.stufe),
    text(frist.fundstelle),
    text(frist.quelleUrl),
    zahl(frist.katalogVersion),
    text(frist.quelle === 'gbu' ? frist.begruendung : null),
    text(frist.freigegebenVonName),
    datum(tagVon(frist.freigegebenAm)),
  ];
}

/** Hinweise für Blatt „Info“, LIESMICH.txt und Berichtskopf (Rekonstruktion, Entwurf, Aufbewahrung). */
export function exportHinweise(stand: ExportStand): string[] {
  const hinweise: string[] = [];
  if (stand.rekonstruiert) hinweise.push(EXPORT_REKONSTRUKTION_HINWEIS);
  if (stand.katalogEntwuerfe > 0) hinweise.push(exportEntwurfHinweis(stand.katalogEntwuerfe));
  hinweise.push(`Aufbewahrung der Nachweise ausgemusterter Geräte: ${aufbewahrungText(stand.aufbewahrungJahre)}.`);
  return hinweise;
}

function aufbewahrungText(jahre: number | null): string {
  if (jahre === null) return 'unbegrenzt';
  return `${jahre} ${jahre === 1 ? 'Jahr' : 'Jahre'} nach der Ausmusterung`;
}

function bereicheText(stand: ExportStand): string {
  const namen = stand.bereiche.map((b) => b.name).join(', ');
  if (stand.auswahl.bereichIds.length === 0) return namen === '' ? 'Alle im Geltungsbereich' : `Alle im Geltungsbereich (${namen})`;
  return namen;
}

/** Blatt „Info“ als Paare Angabe → Wert (F-68). */
export function infoZeilen(stand: ExportStand): [string, ExportZelle][] {
  const zeilen: [string, ExportZelle][] = [
    ['Betrieb', text(stand.organisation.name)],
    ['Berufsgenossenschaft', text(stand.organisation.bg)],
    ['Stichtag', datum(stand.auswahl.stichtag)],
    ['Erstellt am', text(exportZeitText(stand.erstelltAm))],
    ['Erstellt von', text(stand.erstelltVonName)],
    ['Bereiche', text(bereicheText(stand))],
    ['Ausgemusterte Geräte', text(stand.auswahl.mitAusgemusterten ? 'eingeschlossen' : 'nicht eingeschlossen')],
    ['Geräte', zahl(stand.geraete.length)],
    ['Prüfart-Zeilen', zahl(pruefartZeilen(stand))],
  ];
  for (const s of FRIST_STATUS) zeilen.push([`Status: ${STATUS_LABEL[s]}`, zahl(stand.zaehler[s])]);
  zeilen.push(
    ['Ausgemustert', zahl(stand.zaehler.ausgemustert)],
    ['Offene Mängel', zahl(stand.zaehler.offeneMaengel)],
    ['davon gefährlich', zahl(stand.zaehler.gefaehrlich)],
  );
  for (const h of exportHinweise(stand)) zeilen.push(['Hinweis', text(h)]);
  for (const st of STUFEN) zeilen.push([`Stufe ${st}`, text(STUFE_LABEL[st])]);
  for (const h of DATUMSHERKUNFT) zeilen.push([`Herkunft: ${DATUMSHERKUNFT_LABEL[h]}`, text(herkunftErklaerung(h))]);
  zeilen.push(['Aufbewahrungs-Nachfrist', text(aufbewahrungText(stand.aufbewahrungJahre))]);
  return zeilen;
}

function herkunftErklaerung(h: (typeof DATUMSHERKUNFT)[number]): string {
  switch (h) {
    case 'nachweis':
      return 'Datum aus einem in Readyloop erfassten Prüfnachweis.';
    case 'pruefbericht':
      return 'Datum aus einem Prüfbericht vor der Einführung von Readyloop.';
    case 'plakette':
      return 'Datum von der Prüfplakette am Gerät abgelesen.';
    case 'import':
      return 'Datum aus einer importierten Datei übernommen.';
    case 'ki_vorschlag':
      return 'Datum aus einem Dokument vorgeschlagen und von einer Person bestätigt.';
    case 'unbekannt':
      return 'Kein Prüfdatum bekannt.';
  }
}

/** Anzahl Prüfart-Zeilen (Gerät ohne Prüfart = 1 Zeile), Grundlage der Grenzen F-69/F-72. */
export function pruefartZeilen(stand: Pick<ExportStand, 'geraete'>): number {
  return stand.geraete.reduce((n, g) => n + Math.max(1, g.pruefarten.length), 0);
}

function geraeteZellen(g: StichtagGeraet): ExportZelle[] {
  return [
    text(g.bereichName),
    text(g.bereichAmStichtag?.name ?? null),
    text(g.inventarnummer),
    text(g.bezeichnung),
    text(g.geraetegruppeLabel),
    text(KATEGORIE_LABEL[g.kategorie]),
    text(g.hersteller),
    text(g.typ),
    text(g.seriennummer),
    zahl(g.baujahr),
    text(BETRIEBSSTATUS_LABEL[g.betriebsstatus]),
  ];
}

function geraetEndeZellen(g: StichtagGeraet): ExportZelle[] {
  const gefaehrlich = g.offeneMaengel.filter((m) => m.schwere === 'gefaehrlich').length;
  return [
    zahl(g.offeneMaengel.length),
    zahl(gefaehrlich),
    datum(g.ausgemustertAm),
    g.aufbewahrungBis === null ? LEER : g.aufbewahrungBis === 'unbegrenzt' ? text('unbegrenzt') : datum(g.aufbewahrungBis),
  ];
}

function pruefartZellen(g: StichtagGeraet, p: StichtagPruefart): ExportZelle[] {
  const f = fristZellen(p.frist);
  const n = p.letzterNachweis;
  const grund = p.status.status === 'vor_nutzung_pruefen' && p.status.grund ? VOR_NUTZUNG_GRUND_LABEL[p.status.grund] : null;
  return [
    ...geraeteZellen(g),
    text(p.bezeichnung),
    f[0], // Frist (Monate)
    f[1], // Quelle
    f[2], // Stufe
    f[3], // Fundstelle
    f[4], // Quelle-URL
    f[5], // Katalog-Version
    ja(p.katalogEntwurf),
    f[6], // Begründung
    f[7], // freigegeben von
    f[8], // freigegeben am
    text(p.gbuDokument?.titel ?? null),
    text(p.gbuDokument?.url ?? null),
    zahl(p.herstellerfrist?.monate ?? null),
    text(p.herstellerfrist?.quelle ?? null),
    datum(p.letztePruefung),
    text(DATUMSHERKUNFT_LABEL[p.letztePruefungHerkunft]),
    datum(p.status.faelligAm),
    text(STATUS_LABEL[p.status.status]),
    text(grund),
    datum(n?.pruefdatum ?? null),
    text(n ? PRUEF_ERGEBNIS_LABEL[n.ergebnis] : null),
    text(n?.prueferName ?? null),
    datum(tagVon(n?.erfasstAm ?? null)),
    zahl(p.offeneAnlaesse),
    ...geraetEndeZellen(g),
  ];
}

/** Gerät ohne Prüfart: eine Zeile mit „Frist über GBU festlegen“ und dem Gesamtstatus. */
function ohnePruefartZellen(g: StichtagGeraet): ExportZelle[] {
  const f = fristZellen(null);
  const grund = g.gesamtStatus === 'vor_nutzung_pruefen' && g.gesamtStatusGrund ? VOR_NUTZUNG_GRUND_LABEL[g.gesamtStatusGrund] : null;
  return [
    ...geraeteZellen(g),
    LEER,
    ...f.slice(0, 6),
    LEER,
    ...f.slice(6, 9),
    LEER,
    LEER,
    LEER,
    LEER,
    LEER,
    LEER,
    LEER,
    text(STATUS_LABEL[g.gesamtStatus]),
    text(grund),
    LEER,
    LEER,
    LEER,
    LEER,
    zahl(0),
    ...geraetEndeZellen(g),
  ];
}

/** Sortierschlüssel der Nachweise: Reihenfolge der Geräte und Prüfarten im Stand, dann Prüfdatum absteigend. */
function nachweisOrte(stand: ExportStand): Map<string, { g: StichtagGeraet; p: StichtagPruefart; rang: number }> {
  const orte = new Map<string, { g: StichtagGeraet; p: StichtagPruefart; rang: number }>();
  let rang = 0;
  for (const g of stand.geraete) {
    for (const p of g.pruefarten) orte.set(p.pruefartId, { g, p, rang: rang++ });
  }
  return orte;
}

function sortiereNachweise(stand: ExportStand, nachweise: readonly StichtagNachweis[]): StichtagNachweis[] {
  const orte = nachweisOrte(stand);
  return nachweise
    .filter((n) => orte.has(n.pruefartId))
    .sort(
      (a, b) =>
        orte.get(a.pruefartId)!.rang - orte.get(b.pruefartId)!.rang ||
        b.pruefdatum.localeCompare(a.pruefdatum) ||
        b.erfasstAm.localeCompare(a.erfasstAm) ||
        a.id.localeCompare(b.id),
    );
}

/**
 * Zeilen der drei Datenblätter in Spaltenreihenfolge F-68 und das Blatt „Info“.
 * `nachweise` = Metadaten der Nachweise im Umfang (xlsx allein: nachweiseFuerZip(…, letzte)); `pfade` (nur ZIP) füllt
 * „Pfad im ZIP“.
 */
export function exportZeilen(
  stand: ExportStand,
  nachweise: readonly StichtagNachweis[],
  pfade: readonly ExportManifestDatei[] = [],
): {
  info: [string, ExportZelle][];
  pruefungen: ExportZelle[][];
  maengel: ExportZelle[][];
  nachweise: ExportZelle[][];
} {
  const pruefungen: ExportZelle[][] = [];
  const maengel: ExportZelle[][] = [];
  for (const g of stand.geraete) {
    if (g.pruefarten.length === 0) pruefungen.push(ohnePruefartZellen(g));
    for (const p of g.pruefarten) pruefungen.push(pruefartZellen(g, p));
    for (const m of g.offeneMaengel) {
      maengel.push([
        text(g.bereichName),
        text(g.inventarnummer),
        text(g.bezeichnung),
        text(m.pruefartBezeichnung),
        text(MANGEL_SCHWERE_LABEL[m.schwere]),
        text(m.beschreibung),
        datum(tagVon(m.erfasstAm)),
        datum(m.termin),
        ja(m.terminUeberschritten),
        text(MANGEL_STATUS_LABEL[m.statusAmStichtag]),
        text(m.verantwortlichName),
        datum(m.ausNachweisVom),
      ]);
    }
  }
  const orte = nachweisOrte(stand);
  const pfadVon = new Map(pfade.map((d) => [d.nachweisId, d.pfad]));
  const nachweisZeilen = sortiereNachweise(stand, nachweise).map((n) => {
    const { g, p } = orte.get(n.pruefartId)!;
    return [
      text(g.bereichName),
      text(g.inventarnummer),
      text(g.bezeichnung),
      text(p.bezeichnung),
      datum(n.pruefdatum),
      text(PRUEF_ERGEBNIS_LABEL[n.ergebnis]),
      text(n.pruefumfang),
      text(n.prueferName),
      zahl(n.fristEmpfehlungMonate),
      datum(tagVon(n.erfasstAm)),
      text(n.pdfDateiname),
      text(n.pdfSha256),
      text(pfadVon.get(n.id) ?? null),
    ];
  });
  return { info: infoZeilen(stand), pruefungen, maengel, nachweise: nachweisZeilen };
}

// ---------------------------------------------------------------------------
// Dateinamen und Pfade
// ---------------------------------------------------------------------------

const UMSCHRIFT: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss', ẞ: 'SS' };

/** ASCII-Umschrift: deutsche Umlaute ausgeschrieben, übrige diakritische Zeichen entfernt. */
function umschrift(s: string): string {
  return s
    .replace(/[äöüÄÖÜßẞ]/g, (z) => UMSCHRIFT[z])
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
}

const RECHTSFORMEN = new Set(['gmbh', 'mbh', 'ag', 'kg', 'kgaa', 'ug', 'ohg', 'gbr', 'ek', 'ev', 'se', 'co', 'haftungsbeschraenkt', 'partg', 'eg']);

/** F-68: ASCII-Umschrift, nur [A-Za-z0-9-], ≤ 30 Zeichen; Rechtsformen entfallen. */
export function betriebKurz(name: string): string {
  const woerter = umschrift(name)
    .replace(/\b([A-Za-z])\.(?=[A-Za-z]\.?)/g, '$1') // e.K. → eK, e.V. → eV
    .split(/[^A-Za-z0-9]+/)
    .filter((w) => w !== '' && !RECHTSFORMEN.has(w.toLowerCase()));
  let kurz = '';
  for (const w of woerter) {
    const naechst = kurz === '' ? w : `${kurz}-${w}`;
    if (naechst.length > 30) {
      if (kurz === '') kurz = w.slice(0, 30);
      break;
    }
    kurz = naechst;
  }
  return kurz === '' ? 'Betrieb' : kurz;
}

/** F-70: ASCII-Umschrift, nur [A-Za-z0-9._-], ≤ max Zeichen (Default 60), nie '..', nie mit '.' oder '_' am Rand. */
export function sichererPfadteil(text: string, max = 60): string {
  const saeubern = (s: string) =>
    s
      .replace(/[^A-Za-z0-9._-]+/g, '_')
      .replace(/\.{2,}/g, '.')
      .replace(/^[._]+|[._]+$/g, '');
  const teil = saeubern(saeubern(umschrift(text)).slice(0, Math.max(1, max)));
  return teil === '' ? 'unbenannt' : teil;
}

/** Nachweis, auf dem die letzte Prüfung am Stichtag beruht (Herkunft „nachweis“), sonst undefined. */
function nachweisDerLetztenPruefung(p: StichtagPruefart, alle: readonly StichtagNachweis[]): StichtagNachweis | undefined {
  if (p.letztePruefungHerkunft !== 'nachweis' || p.letztePruefung === null) return undefined;
  return alle
    .filter((n) => n.pruefartId === p.pruefartId && n.ergebnis !== 'nicht_bestanden' && n.pruefdatum === p.letztePruefung)
    .sort((a, b) => b.erfasstAm.localeCompare(a.erfasstAm) || a.id.localeCompare(b.id))[0];
}

/** F-70 / Q-89: Nachweise im Umfang 'letzte' oder 'zeitraum' (nur Prüfarten des Stands, Prüfdatum ≤ Stichtag). */
export function nachweiseFuerZip(stand: ExportStand, umfang: ExportNachweisUmfang, alle: StichtagNachweis[]): StichtagNachweis[] {
  const s = stand.auswahl.stichtag;
  const pruefarten = stand.geraete.flatMap((g) => g.pruefarten);
  const ids = new Set(pruefarten.map((p) => p.pruefartId));
  const bisS = alle.filter((n) => ids.has(n.pruefartId) && n.pruefdatum <= s);
  if (umfang.umfang === 'zeitraum') return sortiereNachweise(stand, bisS.filter((n) => n.pruefdatum >= umfang.von));
  const gewaehlt = new Map<string, StichtagNachweis>();
  for (const p of pruefarten) {
    const eigene = bisS
      .filter((n) => n.pruefartId === p.pruefartId)
      .sort((a, b) => b.pruefdatum.localeCompare(a.pruefdatum) || b.erfasstAm.localeCompare(a.erfasstAm) || b.id.localeCompare(a.id));
    if (eigene[0]) gewaehlt.set(eigene[0].id, eigene[0]);
    const basis = nachweisDerLetztenPruefung(p, eigene);
    if (basis) gewaehlt.set(basis.id, basis);
  }
  return sortiereNachweise(stand, [...gewaehlt.values()]);
}

/** F-70: eindeutige Pfade `nachweise/{Bereich}/{Inventarnummer oder Bezeichnung}/{Prüfart}/{Prüfdatum}_{Ergebnis}_{ID-8}.pdf`. */
export function zipPfade(stand: ExportStand, nachweise: StichtagNachweis[]): ExportManifestDatei[] {
  const orte = nachweisOrte(stand);
  const vergeben = new Set<string>();
  const dateien: ExportManifestDatei[] = [];
  for (const n of sortiereNachweise(stand, nachweise)) {
    const { g, p } = orte.get(n.pruefartId)!;
    const ordner = [
      'nachweise',
      sichererPfadteil(g.bereichName),
      sichererPfadteil(g.inventarnummer?.trim() ? g.inventarnummer : g.bezeichnung),
      sichererPfadteil(p.bezeichnung),
    ].join('/');
    const basis = `${n.pruefdatum}_${n.ergebnis}`;
    const kandidaten = [`${basis}_${sichererPfadteil(n.id, 8)}`, `${basis}_${sichererPfadteil(n.id, 60)}`];
    let pfad = '';
    for (const k of kandidaten) {
      const versuch = `${ordner}/${k}.pdf`;
      if (!vergeben.has(versuch.toLowerCase())) {
        pfad = versuch;
        break;
      }
    }
    for (let i = 2; pfad === ''; i += 1) {
      const versuch = `${ordner}/${kandidaten[1]}_${i}.pdf`;
      if (!vergeben.has(versuch.toLowerCase())) pfad = versuch;
    }
    vergeben.add(pfad.toLowerCase());
    dateien.push({ nachweisId: n.id, pfad, sha256: n.pdfSha256, url: `/api/nachweise/${n.id}` });
  }
  return dateien;
}

/** LIESMICH.txt ohne den Abschnitt „Nicht enthalten / Abweichung“ (ergänzt der Browser, F-70). Zeilenende LF. */
export function liesmichText(stand: ExportStand, dateien: number): string {
  const s = stand.auswahl;
  const umfang =
    s.nachweise.umfang === 'letzte'
      ? 'je Prüfart der neueste Nachweis bis zum Stichtag und der Nachweis der letzten bestandenen Prüfung'
      : `alle Nachweise mit Prüfdatum vom ${datumText(s.nachweise.von)} bis ${datumText(s.stichtag)}`;
  const zeilen = [
    'Readyloop – Export des Prüfstands',
    '',
    `Betrieb: ${stand.organisation.name}`,
    `Berufsgenossenschaft: ${stand.organisation.bg ?? '–'}`,
    `Stichtag: ${datumText(s.stichtag)}`,
    `Erstellt am: ${exportZeitText(stand.erstelltAm)}`,
    `Erstellt von: ${stand.erstelltVonName}`,
    `Bereiche: ${bereicheText(stand)}`,
    `Ausgemusterte Geräte: ${s.mitAusgemusterten ? 'eingeschlossen' : 'nicht eingeschlossen'}`,
    `Geräte: ${stand.geraete.length}`,
    `Prüfart-Zeilen: ${pruefartZeilen(stand)}`,
    '',
    'Inhalt',
    `- pruefstand_${s.stichtag}.xlsx: Übersicht (Blätter Info, Prüfungen, Offene Mängel, Nachweise)`,
    `- nachweise/: ${dateien} ${dateien === 1 ? 'Nachweis' : 'Nachweise'} als PDF (Umfang: ${umfang})`,
    '- pruefsummen.txt: SHA-256 je Nachweis-PDF (prüfbar mit „sha256sum -c pruefsummen.txt“)',
    '',
    'Hinweise',
    ...exportHinweise(stand).map((h) => `- ${h}`),
    '- Fristen erscheinen immer mit Quelle und Stufe (A–D). Ohne freigegebene Frist steht „Frist über GBU festlegen“.',
    '',
  ];
  return zeilen.join('\n');
}

/** „{sha256}  {pfad}“ je Zeile (Format sha256sum). */
export function pruefsummenText(dateien: ExportManifestDatei[]): string {
  return dateien.map((d) => `${d.sha256}  ${d.pfad}\n`).join('');
}

/** `readyloop-pruefstand_{Betrieb-kurz}_{S}.xlsx` */
export function dateinameXlsx(stand: ExportStand): string {
  return `readyloop-pruefstand_${betriebKurz(stand.organisation.name)}_${stand.auswahl.stichtag}.xlsx`;
}

/** `readyloop-export_{Betrieb-kurz}_{S}.zip` */
export function dateinameZip(stand: ExportStand): string {
  return `readyloop-export_${betriebKurz(stand.organisation.name)}_${stand.auswahl.stichtag}.zip`;
}
