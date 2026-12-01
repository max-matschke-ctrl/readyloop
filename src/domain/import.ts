// Vertrag Inkrement I4a – siehe docs/backlog.md §13.4 (F-49–F-57)
// Rein: keine Abhängigkeit zu Next, Supabase, src/server oder Bibliotheken; kein Date.now() (heute wird übergeben).
// BE-30: Konstanten, Synonymlisten und Typen; BE-31: Funktionen.
import { istIsoDate } from './datum';
import {
  GERAETE_KATEGORIEN,
  IMPORT_MAX_ZEILEN,
  IMPORT_PRUEFART_STANDARD,
  IMPORT_ZIELFELDER,
  IMPORT_ZIELFELD_LABEL,
  KATEGORIE_LABEL,
  KI_GRUPPE_SCHWELLE,
  type Bereich,
  type Datumsherkunft,
  type GeraeteKategorie,
  type GeraetegruppeOption,
  type Id,
  type ImportDublette,
  type ImportEntwurf,
  type ImportMeldung,
  type ImportPruefartVorschau,
  type ImportVorschau,
  type ImportZeile,
  type ImportZeilenErgebnis,
  type ImportZielfeld,
  type ImportZuordnung,
  type IsoDate,
  type KiZeilenMeta,
} from './types';

/** Normalisierte Synonyme je Zielfeld (F-51); Vergleich exakt vor „beginnt mit“, bei Gleichstand die linke Spalte.
 *  Mehrdeutige Köpfe („Name“, „Nr.“, „ID“) stehen bewusst in keiner Liste.
 *  herstellerfristMonate und herstellerfristQuelle: [] – nie automatisch (F-55, Q-69). */
export const IMPORT_SPALTEN_SYNONYME: Record<ImportZielfeld, readonly string[]> = {
  bezeichnung: ['bezeichnung', 'geraetebezeichnung', 'geraet', 'geraetename', 'gegenstand', 'arbeitsmittel', 'beschreibung', 'benennung'],
  inventarnummer: ['inventarnummer', 'invnr', 'inventarnr', 'inventar', 'invnummer', 'anlagennummer', 'anlagennr', 'geraetenummer', 'geraetenr'],
  seriennummer: ['seriennummer', 'seriennr', 'sn', 'serialnumber', 'serial', 'fabriknummer', 'fabriknr', 'herstellnummer'],
  hersteller: ['hersteller', 'fabrikat', 'marke', 'manufacturer'],
  typ: ['typ', 'typbezeichnung', 'modell', 'type', 'model'],
  baujahr: ['baujahr', 'herstellungsjahr', 'bj'],
  bereich: ['bereich', 'abteilung', 'kostenstelle', 'standort', 'halle'],
  kategorie: ['kategorie', 'geraetekategorie', 'art'],
  geraetegruppe: ['geraetegruppe', 'gruppe', 'geraeteart', 'geraetetyp'],
  pruefart: ['pruefart', 'pruefung', 'pruefungsart'],
  letztePruefung: ['letztepruefung', 'pruefdatum', 'geprueftam', 'geprueft', 'letztespruefdatum', 'datumletztepruefung', 'zuletztgeprueft'],
  herstellerfristMonate: [],
  herstellerfristQuelle: [],
};

/** Normalisierte Synonyme je Kategorie (F-52); Abgleich exakt. */
export const KATEGORIE_SYNONYME: Record<GeraeteKategorie, readonly string[]> = {
  personenbezogen: ['personenbezogen', 'psa', 'persoenlich', 'personengebunden'],
  ortsgebunden: ['ortsgebunden', 'fest', 'stationaer', 'ortsfest'],
  wechselnd: ['wechselnd', 'mobil', 'pool', 'ortsveraenderlich'],
};

// ---------------------------------------------------------------- Normalisierung

/** Klein, ä→ae, ö→oe, ü→ue, ß→ss, nur [a-z0-9]. */
export function normalisiereText(s: string): string {
  return s
    .normalize('NFC')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/[ßẞ]/g, 'ss')
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '');
}

/** Trim, klein, Leerraum und Bindestriche entfernt – „l 003“ = „L-003“ (Entscheidung Max 01.12.2026).
 *  = SQL in import_dubletten: lower(regexp_replace(trim(x), '[\s-]+', '', 'g')). */
export function normalisiereNummer(s: string): string {
  return s.trim().replace(/[\s-]+/g, '').toLowerCase();
}

// ---------------------------------------------------------------- Spaltenvorschlag (F-51)

/** Köpfe mit diesen Bestandteilen werden nie vorgeschlagen (Frist-/Intervallspalten, F-55, Q-69). */
const NIE_VORSCHLAGEN = ['frist', 'intervall', 'turnus', 'naechste', 'faellig'];
/** „beginnt mit“ nur für Synonyme ab dieser Länge (kurze wie „art“, „typ“, „sn“ nur exakt). */
const PRAEFIX_MIN = 5;

export function spaltenVorschlag(spalten: readonly string[]): ImportZuordnung {
  const norm = spalten.map((s) => normalisiereText(s));
  const gesperrt = norm.map((n) => n === '' || NIE_VORSCHLAGEN.some((w) => n.includes(w)));
  const vergeben = new Set<number>();
  const zuordnung: ImportZuordnung = {};

  const runde = (passt: (kopf: string, synonym: string) => boolean) => {
    for (const feld of IMPORT_ZIELFELDER) {
      if (zuordnung[feld] !== undefined) continue;
      const synonyme = IMPORT_SPALTEN_SYNONYME[feld];
      if (synonyme.length === 0) continue;
      const index = norm.findIndex((kopf, i) => !gesperrt[i] && !vergeben.has(i) && synonyme.some((s) => passt(kopf, s)));
      if (index >= 0) {
        zuordnung[feld] = index;
        vergeben.add(index);
      }
    }
  };
  runde((kopf, s) => kopf === s);
  runde((kopf, s) => s.length >= PRAEFIX_MIN && kopf.startsWith(s));
  return zuordnung;
}

// ---------------------------------------------------------------- CSV (RFC 4180)

type Trennzeichen = ';' | ',' | '\t';
const TRENNZEICHEN: readonly Trennzeichen[] = [';', ',', '\t']; // Reihenfolge = Vorrang bei Gleichstand

function erkenneTrennzeichen(text: string): Trennzeichen {
  const anzahl = new Map<Trennzeichen, number>(TRENNZEICHEN.map((t) => [t, 0]));
  let inAnf = false;
  for (const z of text) {
    if (z === '"') inAnf = !inAnf;
    else if (!inAnf && (z === '\n' || z === '\r')) break;
    else if (!inAnf && anzahl.has(z as Trennzeichen)) anzahl.set(z as Trennzeichen, anzahl.get(z as Trennzeichen)! + 1);
  }
  let bestes: Trennzeichen = ';';
  for (const t of TRENNZEICHEN) if (anzahl.get(t)! > anzahl.get(bestes)!) bestes = t;
  return bestes;
}

/** RFC 4180; Trennzeichen = häufigstes von ';', ',', Tab in der ersten Zeile außerhalb von Anführungszeichen.
 *  Leere Zeilen bleiben als [''] erhalten (Zeilennummern wie in Excel); ein abschließender Zeilenumbruch erzeugt keine Zeile. */
export function parseCsv(text: string): { trennzeichen: Trennzeichen; zeilen: string[][] } {
  const quelle = text.startsWith('﻿') ? text.slice(1) : text;
  const trennzeichen = erkenneTrennzeichen(quelle);
  const zeilen: string[][] = [];
  let zeile: string[] = [];
  let feld = '';
  let inAnf = false;
  let i = 0;
  const zeileFertig = () => {
    zeile.push(feld);
    zeilen.push(zeile);
    zeile = [];
    feld = '';
  };
  while (i < quelle.length) {
    const z = quelle[i]!;
    if (inAnf) {
      if (z === '"') {
        if (quelle[i + 1] === '"') {
          feld += '"';
          i += 2;
          continue;
        }
        inAnf = false;
      } else {
        feld += z;
      }
      i += 1;
      continue;
    }
    if (z === '"') {
      inAnf = true;
    } else if (z === trennzeichen) {
      zeile.push(feld);
      feld = '';
    } else if (z === '\r') {
      zeileFertig();
      if (quelle[i + 1] === '\n') i += 1;
    } else if (z === '\n') {
      zeileFertig();
    } else {
      feld += z;
    }
    i += 1;
  }
  if (feld !== '' || zeile.length > 0 || inAnf) zeileFertig();
  return { trennzeichen, zeilen };
}

// ---------------------------------------------------------------- Datum (F-52, Q-74)

const FRUEHESTES_DATUM = '1950-01-01';

function iso(j: number, m: number, t: number): string {
  return `${String(j).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(t).padStart(2, '0')}`;
}

/** 1900-System, 1–100000 (Nachkommastellen = Uhrzeit, abgeschnitten). 60 = 29.02.1900 gibt es nicht → null. */
export function excelSerienzahl(n: number): IsoDate | null {
  if (!Number.isFinite(n) || n < 1 || n > 100000) return null;
  const tage = Math.floor(n);
  if (tage === 60) return null;
  const basis = tage < 60 ? Date.UTC(1899, 11, 31) : Date.UTC(1899, 11, 30);
  const d = new Date(basis + tage * 86_400_000);
  return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

const MONATSNAMEN = [
  'januar', 'jan', 'februar', 'feb', 'maerz', 'mrz', 'mar', 'april', 'apr', 'mai', 'juni', 'jun', 'juli', 'jul',
  'august', 'aug', 'september', 'sep', 'sept', 'oktober', 'okt', 'november', 'nov', 'dezember', 'dez',
];

function meldungDatum(art: ImportMeldung['art'], text: string): ImportMeldung {
  return { art, feld: 'letztePruefung', text };
}

function nurMonat(wert: string): boolean {
  if (/^\d{1,2}\s*[./-]\s*\d{4}$/.test(wert) || /^\d{4}\s*[./-]\s*\d{1,2}$/.test(wert)) return true;
  const m = /^([a-zäöüß.]+)\s*\d{2,4}$/i.exec(wert);
  return m !== null && MONATSNAMEN.includes(normalisiereText(m[1]!));
}

export function datumAusZelle(wert: string, heute: IsoDate): { datum: IsoDate | null; meldung: ImportMeldung | null } {
  const w = wert.trim();
  if (w === '') return { datum: null, meldung: null };
  const unbekannt = (text: string) => ({ datum: null, meldung: meldungDatum('warnung', text) });
  const ungueltig = (text: string) => ({ datum: null, meldung: meldungDatum('fehler', text) });

  let kandidat: string | null = null;
  let warnung: ImportMeldung | null = null;
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(w))) {
    kandidat = iso(Number(m[1]), Number(m[2]), Number(m[3]));
  } else if ((m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(w))) {
    kandidat = iso(Number(m[3]), Number(m[2]), Number(m[1]));
  } else if ((m = /^(\d{1,2})\.(\d{1,2})\.(\d{2})$/.exec(w))) {
    kandidat = iso(2000 + Number(m[3]), Number(m[2]), Number(m[1]));
    if (istIsoDate(kandidat)) {
      const [j, mo, t] = kandidat.split('-');
      warnung = meldungDatum('warnung', `Letzte Prüfung „${w}“: Jahr zweistellig – gelesen als ${t}.${mo}.${j}.`);
    }
  } else if (/^\d{4}$/.test(w) && Number(w) >= 1900 && Number(w) <= 2100) {
    return unbekannt(`Letzte Prüfung „${w}“: nur Jahr angegeben – Prüfdatum unbekannt.`);
  } else if (/^\d+(\.\d+)?$/.test(w)) {
    const datum = excelSerienzahl(Number(w));
    if (datum === null) return ungueltig(`Letzte Prüfung „${w}“ ist kein gültiges Datum.`);
    kandidat = datum;
  } else if (nurMonat(w)) {
    return unbekannt(`Letzte Prüfung „${w}“: nur Monat angegeben – Prüfdatum unbekannt.`);
  } else {
    return unbekannt(`Letzte Prüfung „${w}“ ist kein Datum – Prüfdatum unbekannt.`);
  }

  if (!istIsoDate(kandidat)) return ungueltig(`Letzte Prüfung „${w}“ ist kein gültiges Datum.`);
  if (kandidat > heute) return ungueltig(`Letzte Prüfung „${w}“ liegt in der Zukunft.`);
  if (kandidat < FRUEHESTES_DATUM) return ungueltig(`Letzte Prüfung „${w}“ liegt vor 1950.`);
  return { datum: kandidat, meldung: warnung };
}

/** Datumsangaben in einem Fließtext (dd.mm.yyyy, dd.mm.yy, yyyy-mm-dd) – für KI-Zitate (F-62). */
export const DATUM_IM_TEXT = /\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\.\d{1,2}\.\d{2,4}/g;

/** Q-74 für KI-Vorschläge: Ergibt sich `datum` im Zitat nur aus einer zweistelligen Jahreszahl, dieselbe Warnung wie
 *  beim Datei-Import (datumAusZelle). Steht das Datum auch vierstellig im Zitat, keine Warnung. */
export function zweistelligesJahrImZitat(zitat: string, datum: IsoDate, heute: IsoDate): ImportMeldung | null {
  let warnung: ImportMeldung | null = null;
  for (const t of zitat.match(DATUM_IM_TEXT) ?? []) {
    const r = datumAusZelle(t, heute);
    if (r.datum !== datum) continue;
    if (r.meldung === null) return null;
    warnung ??= r.meldung;
  }
  return warnung;
}

// ---------------------------------------------------------------- Werte abgleichen (F-52)

export function kategorieAus(wert: string): GeraeteKategorie | null {
  const n = normalisiereText(wert);
  if (n === '') return null;
  for (const k of GERAETE_KATEGORIEN) {
    if (KATEGORIE_SYNONYME[k].includes(n) || normalisiereText(KATEGORIE_LABEL[k]) === n) return k;
  }
  return null;
}

/** Schlüssel oder Label, normalisiert, exakt. Kein unscharfer Abgleich (I4b). */
export function gruppeAus(wert: string, gruppen: readonly GeraetegruppeOption[]): GeraetegruppeOption | null {
  const n = normalisiereText(wert);
  if (n === '') return null;
  return gruppen.find((g) => normalisiereText(g.schluessel) === n || normalisiereText(g.label) === n) ?? null;
}

export function bereichAus(wert: string, bereiche: readonly Bereich[]): Bereich | null {
  const n = normalisiereText(wert);
  if (n === '') return null;
  return bereiche.find((b) => normalisiereText(b.name) === n) ?? null;
}

// ---------------------------------------------------------------- Prüfung

export interface ImportBestand {
  inventarnummern: { wert: string; geraetId: Id | null }[]; // wert normalisiert
  seriennummern: { wert: string; geraetId: Id | null }[];
}

export interface ImportPruefKontext {
  heute: IsoDate;
  alleBereiche: Bereich[]; // der Organisation
  erlaubteBereichIds: Id[];
  gruppen: GeraetegruppeOption[];
  bestand: ImportBestand;
}

function zellwert(zeile: ImportZeile, zuordnung: ImportZuordnung, feld: ImportZielfeld): string {
  const index = zuordnung[feld];
  if (index === undefined) return '';
  return (zeile.zellen[index] ?? '').trim();
}

function eindeutigNormalisiert(werte: readonly string[]): string[] {
  const set = new Set<string>();
  for (const w of werte) {
    const n = normalisiereNummer(w);
    if (n !== '') set.add(n);
  }
  return [...set].slice(0, IMPORT_MAX_ZEILEN);
}

/** Werte für die Bestandsabfrage (normalisiert, eindeutig, je ≤ IMPORT_MAX_ZEILEN). */
export function dublettenWerte(roh: ImportEntwurf): { inventarnummern: string[]; seriennummern: string[] } {
  const entwurf = wirksamerEntwurf(roh);
  const { zeilen } = entwurf.tabelle;
  return {
    inventarnummern: eindeutigNormalisiert(zeilen.map((z) => zellwert(z, entwurf.zuordnung, 'inventarnummer'))),
    seriennummern: eindeutigNormalisiert(zeilen.map((z) => zellwert(z, entwurf.zuordnung, 'seriennummer'))),
  };
}

/** I4b: Bei Tabellen aus KI-Vorschlägen (quelle 'ki_dokument') gilt immer die feste 1:1-Zuordnung über die Spaltenköpfe –
 *  eine vom Browser geänderte Zuordnung (z. B. auf Herstellerfrist, Q-82) wird ignoriert. Gleiche Logik wie
 *  kiZuordnungFuerTabelle (ki-import.ts), hier ohne Import, um einen Modulzyklus zu vermeiden. */
export function wirksamerEntwurf(entwurf: ImportEntwurf): ImportEntwurf {
  if (entwurf.tabelle.quelle !== 'ki_dokument') return entwurf;
  const zuordnung: ImportZuordnung = {};
  for (const feld of IMPORT_ZIELFELDER) {
    if (feld === 'herstellerfristMonate' || feld === 'herstellerfristQuelle') continue;
    const i = entwurf.tabelle.spalten.indexOf(IMPORT_ZIELFELD_LABEL[feld]);
    if (i >= 0) zuordnung[feld] = i;
  }
  return { ...entwurf, zuordnung };
}

/** Konfidenz als ganze Prozent, abgerundet (Design §6.36). */
export function konfidenzProzent(k: number): number {
  return Math.floor(k * 100 + 1e-9);
}

export const KI_HINWEIS_ABGEWAEHLT = 'Alle KI-Vorschläge sind abgewählt. Prüfen Sie jede Zeile, bevor Sie sie auswählen.';

const SONSTIGES = 'sonstiges';
const SONSTIGES_LABEL = 'Sonstiges (ohne Katalogeintrag)';
const QUELLE_MAX = 200;
export const IMPORT_HINWEIS_DATUM_ERSTE_PRUEFART = 'Datum gilt bei mehreren Prüfarten nur für die erste.';
export const IMPORT_HINWEIS_HERSTELLERFRIST_ERSTE_PRUEFART = 'Herstellerfrist gilt bei mehreren Prüfarten nur für die erste.';

/** Quelle der Herstellerfrist mit Importvermerk (F-55), gekürzt auf 200 Zeichen. */
function quelleMitVermerk(quelle: string, dateiname: string): string {
  const vermerk = ` (Import ${dateiname})`;
  const platz = Math.max(QUELLE_MAX - vermerk.length, 3);
  return `${quelle.slice(0, platz)}${vermerk}`.slice(0, QUELLE_MAX);
}

interface ZeilenKontext {
  entwurf: ImportEntwurf;
  kontext: ImportPruefKontext;
  bestandInventar: Map<string, Id | null>;
  bestandSerie: Map<string, Id | null>;
  ersteInventar: Map<string, number>;
  ersteSerie: Map<string, number>;
  hinweise: Set<string>;
}

function pruefeZeile(zeile: ImportZeile, zk: ZeilenKontext): ImportZeilenErgebnis {
  const { entwurf, kontext } = zk;
  const { zuordnung, vorgaben } = entwurf;
  const meldungen: ImportMeldung[] = [];
  const dubletten: ImportDublette[] = [];
  const fehler = (feld: ImportZielfeld | null, text: string) => meldungen.push({ art: 'fehler', feld, text });
  const warnung = (feld: ImportZielfeld | null, text: string) => meldungen.push({ art: 'warnung', feld, text });
  const hinweis = (feld: ImportZielfeld | null, text: string) => meldungen.push({ art: 'hinweis', feld, text });
  const wert = (feld: ImportZielfeld) => zellwert(zeile, zuordnung, feld);
  const ueber = [...entwurf.ueberschreibungen].reverse().find((u) => u.nr === zeile.nr);
  // I4b: KI-Zeile (nur quelle 'ki_dokument'); 'ki_tabelle' verhält sich wie eine Datei (Werte aus der Datei, F-60).
  const kiDokument = entwurf.tabelle.quelle === 'ki_dokument';
  const ki: KiZeilenMeta | null = kiDokument
    ? (entwurf.tabelle.ki?.zeilen.find((z) => z.nr === zeile.nr)?.meta ?? { gruppeVorschlag: null, datumZitat: null, entfernt: [] })
    : null;
  if (ki) {
    for (const feld of ki.entfernt) warnung(feld, 'Angabe entfernt (Personenbezug)');
  }

  // Gekürzte Zellen (F-50) – nur zugeordnete Spalten zählen
  for (const feld of IMPORT_ZIELFELDER) {
    const index = zuordnung[feld];
    if (index !== undefined && zeile.gekuerzt.includes(index)) {
      warnung(feld, `${IMPORT_FELD_TEXT[feld]} wurde auf 500 Zeichen gekürzt.`);
    }
  }

  // Bezeichnung (Pflicht, 2–120)
  const bezeichnungRoh = wert('bezeichnung');
  let bezeichnung: string | null = null;
  if (bezeichnungRoh === '') fehler('bezeichnung', 'Bezeichnung fehlt.');
  else if (bezeichnungRoh.length < 2 || bezeichnungRoh.length > 120) {
    fehler('bezeichnung', `Bezeichnung „${kurz(bezeichnungRoh)}“ muss 2 bis 120 Zeichen haben.`);
  } else bezeichnung = bezeichnungRoh;

  // Freitextfelder mit Längengrenzen (geraetAnlegenSchema)
  const text = (feld: 'inventarnummer' | 'seriennummer' | 'hersteller' | 'typ', max: number): string | null => {
    const w = wert(feld);
    if (w === '') return null;
    if (w.length > max) {
      fehler(feld, `${IMPORT_FELD_TEXT[feld]} „${kurz(w)}“ ist länger als ${max} Zeichen.`);
      return null;
    }
    return w;
  };
  const inventarnummer = text('inventarnummer', 60);
  const seriennummer = text('seriennummer', 120);
  const hersteller = text('hersteller', 120);
  const typ = text('typ', 120);

  // Baujahr 1950–2100
  let baujahr: number | null = null;
  const baujahrRoh = wert('baujahr');
  if (baujahrRoh !== '') {
    const n = /^\d{4}(\.0+)?$/.test(baujahrRoh) ? Number.parseInt(baujahrRoh, 10) : Number.NaN;
    if (Number.isInteger(n) && n >= 1950 && n <= 2100) baujahr = n;
    else fehler('baujahr', `Baujahr „${kurz(baujahrRoh)}“ ist kein Jahr zwischen 1950 und 2100.`);
  }

  // Bereich: Überschreibung > Spalte > Vorgabe
  let bereich: Bereich | null = null;
  const erlaubt = (b: Bereich) => kontext.erlaubteBereichIds.includes(b.id);
  const bereichSpalte = wert('bereich');
  if (ueber?.bereichId !== undefined) {
    const b = kontext.alleBereiche.find((x) => x.id === ueber.bereichId) ?? null;
    if (!b) fehler('bereich', 'Den gewählten Bereich gibt es nicht.');
    else if (!erlaubt(b)) fehler('bereich', `Bereich „${b.name}“ gehört nicht zu Ihren Bereichen.`);
    else bereich = b;
  } else if (bereichSpalte !== '') {
    const b = bereichAus(bereichSpalte, kontext.alleBereiche);
    if (!b) fehler('bereich', `Bereich „${kurz(bereichSpalte)}“ gibt es nicht.`);
    else if (!erlaubt(b)) fehler('bereich', `Bereich „${b.name}“ gehört nicht zu Ihren Bereichen.`);
    else bereich = b;
  } else if (vorgaben.bereichId !== null) {
    const b = kontext.alleBereiche.find((x) => x.id === vorgaben.bereichId) ?? null;
    if (!b) fehler('bereich', 'Den vorgegebenen Bereich gibt es nicht.');
    else if (!erlaubt(b)) fehler('bereich', `Bereich „${b.name}“ gehört nicht zu Ihren Bereichen.`);
    else bereich = b;
  } else {
    fehler('bereich', 'Bereich fehlt.');
  }

  // Kategorie: Überschreibung > Spalte > Vorgabe
  let kategorie: GeraeteKategorie | null = null;
  const kategorieSpalte = wert('kategorie');
  if (ueber?.kategorie !== undefined) kategorie = ueber.kategorie;
  else if (kategorieSpalte !== '') {
    kategorie = kategorieAus(kategorieSpalte);
    if (!kategorie) fehler('kategorie', `Kategorie „${kurz(kategorieSpalte)}“ ist unbekannt.`);
  } else if (vorgaben.kategorie !== null) kategorie = vorgaben.kategorie;
  else fehler('kategorie', 'Kategorie fehlt.');

  // Gerätegruppe: Überschreibung > Spalte > Vorgabe > Sonstiges
  let gruppe: GeraetegruppeOption | null = null;
  let gruppeGueltig = true;
  const gruppeSpalte = wert('geraetegruppe');
  const ausSchluessel = (s: string) => kontext.gruppen.find((g) => g.schluessel === s) ?? null;
  if (ueber?.geraetegruppe !== undefined) {
    if (ueber.geraetegruppe !== SONSTIGES) {
      gruppe = ausSchluessel(ueber.geraetegruppe);
      if (!gruppe) {
        gruppeGueltig = false;
        fehler('geraetegruppe', 'Die gewählte Gerätegruppe gibt es nicht im Katalog.');
      }
    }
  } else if (gruppeSpalte !== '') {
    if (normalisiereText(gruppeSpalte) !== SONSTIGES) {
      gruppe = gruppeAus(gruppeSpalte, kontext.gruppen);
      if (!gruppe) {
        warnung('geraetegruppe', `Gerätegruppe „${kurz(gruppeSpalte)}“ nicht erkannt – angelegt als Sonstiges (ohne Katalogeintrag).`);
      }
    }
  } else if (vorgaben.geraetegruppe !== null && vorgaben.geraetegruppe !== SONSTIGES) {
    gruppe = ausSchluessel(vorgaben.geraetegruppe);
    if (!gruppe) {
      gruppeGueltig = false;
      fehler('geraetegruppe', 'Die vorgegebene Gerätegruppe gibt es nicht.');
    }
  }
  // I4b (F-62, Q-81): KI-Vermutung unter der Schwelle nur als Hinweis; die Zelle ist dann leer (kiGeraeteZuTabelle).
  const vermutung = ki?.gruppeVorschlag ?? null;
  if (vermutung && vermutung.konfidenz < KI_GRUPPE_SCHWELLE && ueber?.geraetegruppe === undefined) {
    hinweis('geraetegruppe', `KI vermutet: ${vermutung.label} (${konfidenzProzent(vermutung.konfidenz)} %). Bitte selbst wählen.`);
  }

  // Prüfarten (F-52): Katalog-Gruppe → alle Prüfarten der Gruppe; Sonstiges → eine freie Prüfart
  const pruefartSpalte = wert('pruefart');
  const vorlagen: { katalogSchluessel: string | null; bezeichnung: string; katalogEntwurf: boolean }[] = [];
  if (gruppe) {
    for (const p of gruppe.pruefarten) {
      vorlagen.push({ katalogSchluessel: p.schluessel, bezeichnung: p.bezeichnung, katalogEntwurf: p.freigabestatus !== 'freigegeben' });
    }
    if (pruefartSpalte !== '') hinweis('pruefart', `Prüfart „${kurz(pruefartSpalte)}“ nicht übernommen – die Prüfarten kommen aus der Gerätegruppe.`);
    if (vorlagen.length === 0) fehler('pruefart', `Gerätegruppe „${gruppe.label}“ hat keine Prüfart im Katalog.`);
  } else if (gruppeGueltig) {
    const bez = pruefartSpalte !== '' ? pruefartSpalte : vorgaben.pruefartBezeichnung === null ? IMPORT_PRUEFART_STANDARD : vorgaben.pruefartBezeichnung.trim();
    if (bez === '') fehler('pruefart', 'Prüfart fehlt.');
    else if (bez.length < 2 || bez.length > 120) fehler('pruefart', `Prüfart „${kurz(bez)}“ muss 2 bis 120 Zeichen haben.`);
    else vorlagen.push({ katalogSchluessel: null, bezeichnung: bez, katalogEntwurf: false });
  }

  // Letzte Prüfung – nur für die erste Prüfart (Q-71)
  const datumRoh = wert('letztePruefung');
  const { datum, meldung: datumMeldung } = datumAusZelle(datumRoh, kontext.heute);
  if (datumMeldung) meldungen.push(datumMeldung);
  else if (ki?.datumZitat && datum !== null) {
    // KI-Zelle ist ISO; die zweistellige Jahreszahl steht nur im Zitat (Q-74).
    const zitatWarnung = zweistelligesJahrImZitat(ki.datumZitat, datum, kontext.heute);
    if (zitatWarnung) meldungen.push(zitatWarnung);
  }

  // Herstellerfrist (F-55) – nur ausdrücklich zugeordnet, bestätigt und mit Quelle
  let herstellerfristMonate: number | null = null;
  let herstellerfristQuelle: string | null = null;
  const fristRoh = wert('herstellerfristMonate');
  if (zuordnung.herstellerfristMonate !== undefined && fristRoh !== '') {
    const quelleSpalte = wert('herstellerfristQuelle');
    const quelle = (quelleSpalte !== '' ? quelleSpalte : (vorgaben.herstellerfristQuelle ?? '')).trim();
    const n = /^\d+(\.0+)?$/.test(fristRoh) ? Number.parseInt(fristRoh, 10) : Number.NaN;
    if (!vorgaben.herstellerfristBestaetigt) {
      fehler('herstellerfristMonate', `Herstellerfrist „${kurz(fristRoh)}“ nur mit Bestätigung „Angaben des Herstellers“.`);
    } else if (quelle.length < 3) {
      fehler('herstellerfristQuelle', `Herstellerfrist „${kurz(fristRoh)}“ ohne Quelle.`);
    } else if (!Number.isInteger(n) || n < 1 || n > 120) {
      fehler('herstellerfristMonate', `Herstellerfrist „${kurz(fristRoh)}“ ist keine Monatszahl von 1 bis 120.`);
    } else {
      herstellerfristMonate = n;
      herstellerfristQuelle = quelleMitVermerk(quelle, entwurf.tabelle.dateiname);
    }
  }

  const pruefarten: ImportPruefartVorschau[] = vorlagen.map((v, i) => ({
    katalogSchluessel: v.katalogSchluessel,
    bezeichnung: v.bezeichnung,
    katalogEntwurf: v.katalogEntwurf,
    letztePruefung: i === 0 ? datum : null,
    letztePruefungHerkunft: i === 0 && datum !== null ? (kiDokument ? 'ki_vorschlag' : 'import') : 'unbekannt',
    herstellerfristMonate: i === 0 ? herstellerfristMonate : null,
    herstellerfristQuelle: i === 0 ? herstellerfristQuelle : null,
  }));
  if (pruefarten.length > 1 && datum !== null) {
    hinweis('letztePruefung', `Datum gilt für: ${pruefarten[0]!.bezeichnung}.`);
    zk.hinweise.add(IMPORT_HINWEIS_DATUM_ERSTE_PRUEFART);
  }
  if (pruefarten.length > 1 && herstellerfristMonate !== null) {
    hinweis('herstellerfristMonate', `Herstellerfrist gilt für: ${pruefarten[0]!.bezeichnung}.`);
    zk.hinweise.add(IMPORT_HINWEIS_HERSTELLERFRIST_ERSTE_PRUEFART);
  }

  // Dubletten (F-53): Inventarnummer → Fehler, Seriennummer → Warnung (Q-72)
  if (inventarnummer !== null) {
    const n = normalisiereNummer(inventarnummer);
    if (zk.bestandInventar.has(n)) {
      const geraetId = zk.bestandInventar.get(n) ?? null;
      dubletten.push({ feld: 'inventarnummer', ort: 'bestand', geraetId, zeileNr: null });
      fehler('inventarnummer', geraetId
        ? `Inventarnummer ${inventarnummer} gibt es im Betrieb schon.`
        : `Inventarnummer ${inventarnummer} ist in einem anderen Bereich vorhanden.`);
    }
    const erste = zk.ersteInventar.get(n);
    if (erste !== undefined && erste !== zeile.nr) {
      dubletten.push({ feld: 'inventarnummer', ort: 'datei', geraetId: null, zeileNr: erste });
      fehler('inventarnummer', `Inventarnummer ${inventarnummer} steht schon in Zeile ${erste}.`);
    }
  }
  if (seriennummer !== null) {
    const n = normalisiereNummer(seriennummer);
    if (zk.bestandSerie.has(n)) {
      const geraetId = zk.bestandSerie.get(n) ?? null;
      dubletten.push({ feld: 'seriennummer', ort: 'bestand', geraetId, zeileNr: null });
      warnung('seriennummer', geraetId
        ? `Seriennummer ${seriennummer} gibt es im Betrieb schon.`
        : `Seriennummer ${seriennummer} ist in einem anderen Bereich vorhanden.`);
    }
    const erste = zk.ersteSerie.get(n);
    if (erste !== undefined && erste !== zeile.nr) {
      dubletten.push({ feld: 'seriennummer', ort: 'datei', geraetId: null, zeileNr: erste });
      warnung('seriennummer', `Seriennummer ${seriennummer} steht schon in Zeile ${erste}.`);
    }
  }

  const status = meldungen.some((m) => m.art === 'fehler') ? 'fehler' : meldungen.some((m) => m.art === 'warnung') ? 'warnung' : 'bereit';
  const geraetegruppe = gruppe ? gruppe.schluessel : gruppeGueltig ? SONSTIGES : null;
  return {
    nr: zeile.nr,
    status,
    waehlbar: status !== 'fehler',
    vorausgewaehlt: status === 'bereit' && !kiDokument, // F-60: KI-Zeilen sind nie vorausgewählt
    bezeichnung,
    inventarnummer,
    seriennummer,
    hersteller,
    typ,
    baujahr,
    bereichId: bereich?.id ?? null,
    bereichName: bereich?.name ?? null,
    kategorie,
    geraetegruppe,
    geraetegruppeLabel: gruppe ? gruppe.label : gruppeGueltig ? SONSTIGES_LABEL : null,
    pruefarten,
    meldungen,
    dubletten,
    ki,
  };
}

const IMPORT_FELD_TEXT: Record<ImportZielfeld, string> = {
  bezeichnung: 'Bezeichnung',
  inventarnummer: 'Inventarnummer',
  seriennummer: 'Seriennummer',
  hersteller: 'Hersteller',
  typ: 'Typ',
  baujahr: 'Baujahr',
  bereich: 'Bereich',
  kategorie: 'Kategorie',
  geraetegruppe: 'Gerätegruppe',
  pruefart: 'Prüfart',
  letztePruefung: 'Letzte Prüfung',
  herstellerfristMonate: 'Herstellerfrist',
  herstellerfristQuelle: 'Quelle der Herstellerfrist',
};

/** Wert in Meldungen höchstens 60 Zeichen. */
function kurz(w: string): string {
  return w.length > 60 ? `${w.slice(0, 59)}…` : w;
}

/** F-52, F-53: deterministisch; gleiche Eingabe → gleiche Ausgabe. Setzt nie eine Frist. */
export function pruefeImport(roh: ImportEntwurf, kontext: ImportPruefKontext): ImportVorschau {
  const entwurf = wirksamerEntwurf(roh);
  const { zuordnung, tabelle } = entwurf;
  const bestandInventar = new Map(kontext.bestand.inventarnummern.map((d) => [normalisiereNummer(d.wert), d.geraetId] as const));
  const bestandSerie = new Map(kontext.bestand.seriennummern.map((d) => [normalisiereNummer(d.wert), d.geraetId] as const));
  const ersteInventar = new Map<string, number>();
  const ersteSerie = new Map<string, number>();
  for (const z of tabelle.zeilen) {
    const inv = normalisiereNummer(zellwert(z, zuordnung, 'inventarnummer'));
    if (inv !== '' && !ersteInventar.has(inv)) ersteInventar.set(inv, z.nr);
    const sn = normalisiereNummer(zellwert(z, zuordnung, 'seriennummer'));
    if (sn !== '' && !ersteSerie.has(sn)) ersteSerie.set(sn, z.nr);
  }
  const zk: ZeilenKontext = { entwurf, kontext, bestandInventar, bestandSerie, ersteInventar, ersteSerie, hinweise: new Set() };
  const zeilen = tabelle.zeilen.map((z) => pruefeZeile(z, zk));
  const zugeordnet = new Set(Object.values(zuordnung));
  return {
    zeilen,
    zaehler: {
      gesamt: zeilen.length,
      bereit: zeilen.filter((z) => z.status === 'bereit').length,
      warnung: zeilen.filter((z) => z.status === 'warnung').length,
      fehler: zeilen.filter((z) => z.status === 'fehler').length,
    },
    ignorierteSpalten: tabelle.spalten.filter((_, i) => !zugeordnet.has(i)),
    hinweise: tabelle.quelle === 'ki_dokument' && zeilen.length > 0 ? [KI_HINWEIS_ABGEWAEHLT, ...zk.hinweise] : [...zk.hinweise],
  };
}

export interface ImportGeraetAnlage {
  zeileNr: number;
  geraet: {
    bezeichnung: string;
    inventarnummer: string | null;
    seriennummer: string | null;
    hersteller: string | null;
    typ: string | null;
    baujahr: number | null;
    bereichId: Id;
    kategorie: GeraeteKategorie;
    geraetegruppe: string;
  };
  pruefarten: {
    katalogSchluessel: string | null;
    bezeichnung: string;
    herstellerfristMonate: number | null;
    herstellerfristQuelle: string | null;
    letztePruefung: IsoDate | null;
    letztePruefungHerkunft: Datumsherkunft; // nur 'import' | 'ki_vorschlag' (I4b) | 'unbekannt'
  }[];
}

/** F-54: nur gewählte, wählbare Zeilen; eine Fehlerzeile in der Auswahl oder leere Auswahl → ok: false. */
export function importAnlagen(
  vorschau: ImportVorschau,
  zeilen: readonly number[],
): { ok: true; anlagen: ImportGeraetAnlage[] } | { ok: false; fehler: string } {
  const auswahl = [...new Set(zeilen)].sort((a, b) => a - b);
  if (auswahl.length === 0) return { ok: false, fehler: 'Bitte mindestens eine Zeile auswählen.' };
  const nachNr = new Map(vorschau.zeilen.map((z) => [z.nr, z] as const));
  const anlagen: ImportGeraetAnlage[] = [];
  for (const nr of auswahl) {
    const z = nachNr.get(nr);
    if (!z) return { ok: false, fehler: `Zeile ${nr} gibt es nicht.` };
    if (z.status === 'fehler' || !z.waehlbar) return { ok: false, fehler: `Zeile ${nr} hat Fehler und kann nicht angelegt werden.` };
    if (!z.bezeichnung || !z.bereichId || !z.kategorie || !z.geraetegruppe || z.pruefarten.length === 0) {
      return { ok: false, fehler: `Zeile ${nr} ist unvollständig.` };
    }
    anlagen.push({
      zeileNr: z.nr,
      geraet: {
        bezeichnung: z.bezeichnung,
        inventarnummer: z.inventarnummer,
        seriennummer: z.seriennummer,
        hersteller: z.hersteller,
        typ: z.typ,
        baujahr: z.baujahr,
        bereichId: z.bereichId,
        kategorie: z.kategorie,
        geraetegruppe: z.geraetegruppe,
      },
      // Kein Feld für Fristen (F-55); Herkunft nur 'import'/'ki_vorschlag' (mit Datum) oder 'unbekannt'.
      pruefarten: z.pruefarten.map((p) => ({
        katalogSchluessel: p.katalogSchluessel,
        bezeichnung: p.bezeichnung,
        herstellerfristMonate: p.herstellerfristMonate,
        herstellerfristQuelle: p.herstellerfristMonate === null ? null : p.herstellerfristQuelle,
        letztePruefung: p.letztePruefung,
        letztePruefungHerkunft: p.letztePruefung === null ? 'unbekannt' : p.letztePruefungHerkunft === 'ki_vorschlag' ? 'ki_vorschlag' : 'import',
      })),
    });
  }
  return { ok: true, anlagen };
}
