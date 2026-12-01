// Vertrag Inkrement I4b – siehe docs/backlog.md §15.4 (F-60–F-62).
// Rein: keine Abhängigkeit zu Next, Supabase, src/server oder dem SDK; kein Date.now() (heute wird übergeben).
// Namensentfernung (F-61) vor jedem KI-Aufruf, Prüfung der KI-Ausgabe (F-62) und Umwandlung in eine Import-Tabelle.
// Die KI erzeugt nie Fristen: Ausgabeschema ohne Frist-, Intervall- oder Vorschriftsfelder; zusätzliche Felder werden verworfen.
import { z } from 'zod';
import { istIsoDate } from './datum';
import { datumAusZelle, normalisiereText } from './import';
import {
  IMPORT_MAX_KOPFZEILE,
  IMPORT_MAX_ZELLE,
  IMPORT_ZIELFELDER,
  IMPORT_ZIELFELD_LABEL,
  KI_BEISPIELZEILEN,
  KI_MAX_VORSCHLAEGE,
  type ImportTabelle,
  type ImportZielfeld,
  type ImportZuordnung,
  type IsoDate,
  type KiAusgabe,
  type KiEingabe,
  type KiGeraetVorschlag,
  type KiKatalogGruppe,
  type KiQuelle,
  type KiTabellenMeta,
} from './types';

// ---------------------------------------------------------------- Muster (F-61)

/** F-61 (a): Spaltenköpfe mit Personenbezug, geprüft auf normalisierte Köpfe (normalisiereText: nur [a-z0-9]).
 *  „Name“ nur allein oder als Vor-/Nach-/Personenname – „Gerätename“ bleibt. „Prüfergebnis“ ist kein Prüfer. */
export const PERSONEN_SPALTEN_MUSTER: readonly RegExp[] = [
  /^(vor|nach|familien|mitarbeiter|personen|benutzer|nutzer|pruefer)?name[n]?$/,
  /^name(des|der|von)/,
  /mitarbeiter/,
  /verantwortlich/,
  /pruefer(?!gebnis)/,
  /sachkundig/,
  /befaehigteperson/,
  /nutzer/, // auch Benutzer
  /inhaber/,
  /ansprechpartner/,
  /bearbeiter/,
  /zugeordnet/,
  /zugewiesen/,
  /ausgegebenan/,
  /unterschrift/,
  /e?mail/,
  /telefon/,
  /^tel(nr|nummer)?$/,
  /^mobil/,
  /handy/,
];

const L = '[\\p{L}\\d]';
const VOR = `(?<!${L})`;
const NACH = `(?!${L})`;

/** F-61 (c): Personen-Bezeichner; Text dahinter bis Zeilenende wird ersetzt. */
export const PERSONEN_BEZEICHNER_MUSTER: readonly RegExp[] = [
  new RegExp(`${VOR}pr(?:ü|ue)fer(?:\\/in|\\(in\\)|in)?${NACH}`, 'iu'),
  new RegExp(`${VOR}gepr(?:ü|ue)ft\\s+(?:von|durch)${NACH}`, 'iu'),
  new RegExp(`${VOR}sachkundige(?:r|\\(r\\))?${NACH}`, 'iu'),
  new RegExp(`${VOR}bef(?:ä|ae)higte\\s+person${NACH}`, 'iu'),
  new RegExp(`${VOR}(?:vor|nach|familien)?name(?=\\s*:)`, 'iu'),
  new RegExp(`${VOR}unterschrift${NACH}`, 'iu'),
  new RegExp(`${VOR}ansprechpartner(?:in)?${NACH}`, 'iu'),
  new RegExp(`${VOR}bearbeiter(?:in)?${NACH}`, 'iu'),
  new RegExp(`${VOR}bearbeitet\\s+von${NACH}`, 'iu'),
  new RegExp(`${VOR}erstellt\\s+von${NACH}`, 'iu'),
  new RegExp(`${VOR}verantwortlich(?:e[rn]?)?${NACH}`, 'iu'),
];

/** F-61 (d). */
export const EMAIL_MUSTER = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** F-61 (d): „+49 351 123456“, „0351/123456“, „0351 123456“; mindestens ein Trenner oder „+“ – reine Ziffernfolgen
 *  (Serien-, Inventarnummern) bleiben. */
export const TELEFON_MUSTER =
  /(?<![\p{L}\d+])(?:\+\d{1,3}(?:[ \t]?\(0\))?[ \t/-]?\d{2,5}|0\d{2,5})(?:[ \t]*[/-][ \t]*|[ \t]+)\d{3,}(?:[ \t-]?\d{2,})*(?![\p{L}\d])/gu;

export const KI_ERSATZ_NAME = '[Name]';
export const KI_ERSATZ_ENTFERNT = '[entfernt]';
export const KI_ERSATZ_EMAIL = '[E-Mail]';
export const KI_ERSATZ_TELEFON = '[Telefon]';
export const KI_MELDUNG_PERSONENBEZUG = 'Angabe entfernt (Personenbezug)';

export interface Bereinigung {
  spaltenEntfernt: string[];
  ersetzungen: number;
}

// ---------------------------------------------------------------- bekannte Namen (F-61 b)

const TITEL = /^(dr|prof|dipl|ing|med|rer|nat|hc|mag|msc|bsc|ba|ma|herr|frau)\.?$|^dipl\.?-/i;

function regexText(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Umlaute in beiden Schreibweisen (Krüger = Krueger), Leerraum flexibel. */
function namensMuster(teile: readonly string[], trenner: string): string {
  return teile
    .map((t) =>
      regexText(t)
        .replace(/ä|ae/gi, '(?:ä|ae)')
        .replace(/ö|oe/gi, '(?:ö|oe)')
        .replace(/ü|ue/gi, '(?:ü|ue)')
        .replace(/ß|ss/gi, '(?:ß|ss)'),
    )
    .join(trenner);
}

/** Varianten je Name: wie gespeichert, ohne Titel, „Nachname, Vorname“. Nur Namen aus mindestens zwei Teilen
 *  (ein Nachname allein wird nicht ersetzt – Restrisiko Q-78, bewusst: „lindner“ allein bleibt). */
function namensVarianten(bekannteNamen: readonly string[]): RegExp | null {
  const muster = new Set<string>();
  for (const roh of bekannteNamen) {
    const teile = roh.trim().split(/\s+/).filter((t) => t !== '');
    if (teile.length < 2) continue;
    muster.add(namensMuster(teile, '\\s+'));
    const kern = teile.filter((t) => !TITEL.test(t));
    if (kern.length < 2) continue;
    const nachname = kern[kern.length - 1]!;
    const vornamen = kern.slice(0, -1);
    muster.add(namensMuster(kern, '\\s+'));
    muster.add(`${namensMuster([nachname], '')}\\s*,\\s*${namensMuster(vornamen, '\\s+')}`);
    muster.add(`${namensMuster([nachname], '')}\\s*,\\s*${namensMuster(teile.slice(0, -1), '\\s+')}`);
  }
  if (muster.size === 0) return null;
  const sortiert = [...muster].sort((a, b) => b.length - a.length || a.localeCompare(b));
  return new RegExp(`${VOR}(?:${sortiert.join('|')})${NACH}`, 'giu');
}

interface Zaehler {
  n: number;
}

function ersetze(text: string, muster: RegExp | null, ersatz: string, z: Zaehler): string {
  if (!muster) return text;
  muster.lastIndex = 0;
  return text.replace(muster, () => {
    z.n += 1;
    return ersatz;
  });
}

/** (c) je Zeile: Text hinter dem ersten Bezeichner bis Zeilenende → [entfernt]. */
function ersetzeBezeichner(text: string, z: Zaehler): string {
  return text
    .split('\n')
    .map((zeile) => {
      let bestes: { ende: number } | null = null;
      for (const m of PERSONEN_BEZEICHNER_MUSTER) {
        const t = m.exec(zeile);
        if (t && (bestes === null || t.index + t[0].length < bestes.ende)) bestes = { ende: t.index + t[0].length };
      }
      if (!bestes) return zeile;
      const trenner = /^[ \t]*[:.\-–]?[ \t]*/.exec(zeile.slice(bestes.ende))![0];
      const start = bestes.ende + trenner.length;
      const rest = zeile.slice(start);
      if (rest.trim() === '') return zeile;
      z.n += 1;
      return `${zeile.slice(0, start)}${KI_ERSATZ_ENTFERNT}`;
    })
    .join('\n');
}

function bereinigeWert(wert: string, namen: RegExp | null, z: Zaehler): string {
  let w = ersetzeBezeichner(wert, z);
  w = ersetze(w, namen, KI_ERSATZ_NAME, z);
  w = ersetze(w, EMAIL_MUSTER, KI_ERSATZ_EMAIL, z);
  w = ersetze(w, TELEFON_MUSTER, KI_ERSATZ_TELEFON, z);
  return w;
}

/** Spaltenkopf mit Personenbezug (F-61 a)? */
export function istPersonenSpalte(kopf: string): boolean {
  const n = normalisiereText(kopf);
  return n !== '' && PERSONEN_SPALTEN_MUSTER.some((m) => m.test(n));
}

/** F-61 (a)–(d) für Spaltenvorschlag: Köpfe + höchstens KI_BEISPIELZEILEN Zeilen (nur Zeilen mit Inhalt). */
export function entferneNamenTabelle(
  spalten: readonly string[],
  zeilen: readonly string[][],
  bekannteNamen: readonly string[],
): { spalten: string[]; spaltenIndex: number[]; zeilen: string[][]; bereinigung: Bereinigung } {
  const namen = namensVarianten(bekannteNamen);
  const z: Zaehler = { n: 0 };
  const spaltenIndex: number[] = [];
  const spaltenEntfernt: string[] = [];
  spalten.forEach((kopf, i) => {
    if (istPersonenSpalte(kopf)) spaltenEntfernt.push(kopf);
    else spaltenIndex.push(i);
  });
  const neueSpalten = spaltenIndex.map((i) => bereinigeWert(spalten[i] ?? '', namen, z));
  const neueZeilen: string[][] = [];
  for (const zeile of zeilen) {
    if (neueZeilen.length >= KI_BEISPIELZEILEN) break;
    const werte = spaltenIndex.map((i) => zeile[i] ?? '');
    if (werte.every((w) => w.trim() === '')) continue;
    neueZeilen.push(werte.map((w) => bereinigeWert(w, namen, z)));
  }
  return { spalten: neueSpalten, spaltenIndex, zeilen: neueZeilen, bereinigung: { spaltenEntfernt, ersetzungen: z.n } };
}

/** F-61 (b)–(d) für PDF-Text. Reihenfolge: Bezeichner (c) vor Namen (b), damit eine Angabe nur einmal zählt –
 *  „geprüft von Hans Beispiel am 12.03.2026“ verliert dabei auch das Datum (gewollt: im Zweifel Name schützen). */
export function entferneNamenText(text: string, bekannteNamen: readonly string[]): { text: string; bereinigung: Bereinigung } {
  const z: Zaehler = { n: 0 };
  const sauber = bereinigeWert(text, namensVarianten(bekannteNamen), z);
  return { text: sauber, bereinigung: { spaltenEntfernt: [], ersetzungen: z.n } };
}

/** Enthält der Wert einen bekannten Namen oder eine E-Mail-Adresse (Ausgabeseite, F-61)? */
export function hatPersonenbezug(wert: string, bekannteNamen: readonly string[]): boolean {
  const namen = namensVarianten(bekannteNamen);
  EMAIL_MUSTER.lastIndex = 0;
  if (EMAIL_MUSTER.test(wert)) return true;
  if (!namen) return false;
  namen.lastIndex = 0;
  return namen.test(wert);
}

// ---------------------------------------------------------------- Prüfung der KI-Ausgabe (F-62)

/** Zielfelder, die die KI für den Spaltenvorschlag bekommt: ohne Herstellerfrist (Q-82). */
export const KI_SPALTEN_ZIELFELDER: readonly ImportZielfeld[] = IMPORT_ZIELFELDER.filter(
  (f) => f !== 'herstellerfristMonate' && f !== 'herstellerfristQuelle',
);

/** Feste Spalten einer Tabelle aus KI-Vorschlägen (ohne Herstellerfrist, Bereich, Kategorie, Prüfart). */
export const KI_TABELLEN_FELDER = [
  'bezeichnung',
  'inventarnummer',
  'seriennummer',
  'hersteller',
  'typ',
  'baujahr',
  'geraetegruppe',
  'letztePruefung',
] as const satisfies readonly ImportZielfeld[];
type KiTabellenFeld = (typeof KI_TABELLEN_FELDER)[number];

const TEXTFELDER = ['bezeichnung', 'hersteller', 'typ', 'seriennummer', 'inventarnummer'] as const;
const GERAET_FELDER = new Set<string>([...TEXTFELDER, 'baujahr', 'geraetegruppe', 'letztePruefung']);

const spaltenRohSchema = z.looseObject({
  zuordnung: z.array(z.looseObject({ zielfeld: z.string(), spalte: z.number(), konfidenz: z.number() })).max(100),
  kopfzeile: z.number().nullable().optional(),
});
const geraeteRohSchema = z.looseObject({ geraete: z.array(z.record(z.string(), z.unknown())) });

export interface KiPruefKontext {
  art: KiEingabe['art'];
  gruppen: readonly KiKatalogGruppe[];
  quelltext: string | null; // bereinigter Text bzw. Tabelle als Text; null bei bild
  bekannteNamen: readonly string[];
  heute: IsoDate;
  spaltenAnzahl: number; // nur art 'spalten'
}

export type KiPruefErgebnis =
  | { ok: true; ausgabe: KiAusgabe; verworfen: string[]; entfernt: ImportZielfeld[][] }
  | { ok: false; fehler: string };

const UNGUELTIG = 'Die Antwort der KI hat nicht das erwartete Format.';

function leerraum(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

const konfidenzOk = (k: unknown): k is number => typeof k === 'number' && Number.isFinite(k) && k >= 0 && k <= 1;

/** Alle Datumsangaben eines Zitats nach F-52 (dd.mm.yyyy, dd.mm.yy, yyyy-mm-dd). */
function datenAusZitat(zitat: string, heute: IsoDate): IsoDate[] {
  const treffer = zitat.match(/\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\.\d{1,2}\.\d{2,4}/g) ?? [];
  const daten: IsoDate[] = [];
  for (const t of treffer) {
    const { datum } = datumAusZelle(t, heute);
    if (datum) daten.push(datum);
  }
  return daten;
}

function pruefeSpalten(roh: unknown, k: KiPruefKontext): KiPruefErgebnis {
  const p = spaltenRohSchema.safeParse(roh);
  if (!p.success) return { ok: false, fehler: UNGUELTIG };
  const verworfen: string[] = [];
  for (const schluessel of Object.keys(p.data)) {
    if (schluessel !== 'zuordnung' && schluessel !== 'kopfzeile') verworfen.push(`Feld „${schluessel}“ verworfen.`);
  }
  const erlaubt = new Set<string>(KI_SPALTEN_ZIELFELDER);
  const kandidaten = p.data.zuordnung
    .map((e, i) => ({ ...e, i }))
    .filter((e) => {
      if (!erlaubt.has(e.zielfeld)) {
        verworfen.push(`Zielfeld „${e.zielfeld}“ verworfen.`);
        return false;
      }
      if (!Number.isInteger(e.spalte) || e.spalte < 0 || e.spalte >= k.spaltenAnzahl) {
        verworfen.push(`Spalte ${e.spalte} für „${e.zielfeld}“ gibt es nicht.`);
        return false;
      }
      if (!konfidenzOk(e.konfidenz)) {
        verworfen.push(`Konfidenz für „${e.zielfeld}“ ungültig.`);
        return false;
      }
      return true;
    })
    // Höhere Konfidenz zuerst; bei Gleichstand Reihenfolge der Antwort – je Zielfeld und je Spalte nur einmal.
    .sort((a, b) => b.konfidenz - a.konfidenz || a.i - b.i);
  const felder = new Set<string>();
  const spalten = new Set<number>();
  const zuordnung: { zielfeld: ImportZielfeld; spalte: number; konfidenz: number }[] = [];
  for (const e of kandidaten) {
    if (felder.has(e.zielfeld) || spalten.has(e.spalte)) {
      verworfen.push(`Doppelte Zuordnung für „${e.zielfeld}“ verworfen.`);
      continue;
    }
    felder.add(e.zielfeld);
    spalten.add(e.spalte);
    zuordnung.push({ zielfeld: e.zielfeld as ImportZielfeld, spalte: e.spalte, konfidenz: e.konfidenz });
  }
  zuordnung.sort((a, b) => IMPORT_ZIELFELDER.indexOf(a.zielfeld) - IMPORT_ZIELFELDER.indexOf(b.zielfeld));
  const kz = p.data.kopfzeile;
  const kopfzeile = typeof kz === 'number' && Number.isInteger(kz) && kz >= 1 && kz <= IMPORT_MAX_KOPFZEILE ? kz : null;
  return { ok: true, ausgabe: { art: 'spalten', zuordnung, kopfzeile }, verworfen, entfernt: [] };
}

function textfeld(wert: unknown, max: number): string | null {
  if (typeof wert === 'number' && Number.isFinite(wert)) wert = String(wert);
  if (typeof wert !== 'string') return null;
  const w = leerraum(wert);
  return w === '' ? null : w.slice(0, max);
}

function pruefeGeraete(roh: unknown, k: KiPruefKontext): KiPruefErgebnis {
  const p = geraeteRohSchema.safeParse(roh);
  if (!p.success) return { ok: false, fehler: UNGUELTIG };
  const verworfen = new Set<string>();
  for (const schluessel of Object.keys(p.data)) {
    if (schluessel !== 'geraete') verworfen.add(`Feld „${schluessel}“ verworfen.`);
  }
  const gruppen = new Map(k.gruppen.map((g) => [g.schluessel, g] as const));
  const quelle = k.quelltext === null ? null : leerraum(k.quelltext);
  let liste = p.data.geraete;
  const max = k.art === 'bild' ? 1 : KI_MAX_VORSCHLAEGE;
  if (liste.length > max) {
    verworfen.add(`Mehr als ${max} ${max === 1 ? 'Vorschlag' : 'Vorschläge'} – nur ${max === 1 ? 'der erste' : `die ersten ${max}`} übernommen.`);
    liste = liste.slice(0, max);
  }
  const geraete: KiGeraetVorschlag[] = [];
  const entfernt: ImportZielfeld[][] = [];
  for (const g of liste) {
    for (const schluessel of Object.keys(g)) {
      if (!GERAET_FELDER.has(schluessel)) verworfen.add(`Feld „${schluessel}“ verworfen.`);
    }
    const weg: ImportZielfeld[] = [];
    const persoenlich = (feld: ImportZielfeld, wert: string | null): string | null => {
      if (wert !== null && hatPersonenbezug(wert, k.bekannteNamen)) {
        weg.push(feld);
        verworfen.add(KI_MELDUNG_PERSONENBEZUG);
        return null;
      }
      return wert;
    };
    const v: KiGeraetVorschlag = {
      bezeichnung: persoenlich('bezeichnung', textfeld(g.bezeichnung, 120)),
      hersteller: persoenlich('hersteller', textfeld(g.hersteller, 120)),
      typ: persoenlich('typ', textfeld(g.typ, 120)),
      seriennummer: persoenlich('seriennummer', textfeld(g.seriennummer, 120)),
      inventarnummer: persoenlich('inventarnummer', textfeld(g.inventarnummer, 60)),
      baujahr: null,
      geraetegruppe: null,
      letztePruefung: null,
    };
    // Baujahr: ganze Zahl 1950–2100
    const bj = typeof g.baujahr === 'string' && /^\d{4}$/.test(g.baujahr.trim()) ? Number(g.baujahr.trim()) : g.baujahr;
    if (typeof bj === 'number' && Number.isInteger(bj) && bj >= 1950 && bj <= 2100) v.baujahr = bj;
    // Gerätegruppe nur aus der mitgegebenen Liste, Konfidenz 0–1
    const gr = g.geraetegruppe;
    if (gr !== null && gr !== undefined) {
      const o = typeof gr === 'object' ? (gr as Record<string, unknown>) : {};
      const schluessel = typeof o.schluessel === 'string' ? o.schluessel : null;
      if (schluessel === null || !gruppen.has(schluessel)) verworfen.add(`Gerätegruppe „${schluessel ?? '?'}“ ist nicht im Katalog – verworfen.`);
      else if (!konfidenzOk(o.konfidenz)) verworfen.add('Konfidenz der Gerätegruppe ungültig – verworfen.');
      else v.geraetegruppe = { schluessel, konfidenz: o.konfidenz };
    }
    // Letzte Prüfung nur mit wörtlichem Zitat, das im Quelltext steht und genau dieses Datum ergibt; Fotos nie.
    const lp = g.letztePruefung;
    if (lp !== null && lp !== undefined && k.art !== 'bild' && quelle !== null) {
      const o = typeof lp === 'object' ? (lp as Record<string, unknown>) : {};
      const datum = typeof o.datum === 'string' ? o.datum.trim() : '';
      const zitat = typeof o.zitat === 'string' ? leerraum(o.zitat) : '';
      if (zitat !== '' && hatPersonenbezug(zitat, k.bekannteNamen)) {
        weg.push('letztePruefung');
        verworfen.add(KI_MELDUNG_PERSONENBEZUG);
      } else if (
        istIsoDate(datum) &&
        zitat !== '' &&
        zitat.length <= IMPORT_MAX_ZELLE &&
        quelle.includes(zitat) &&
        datenAusZitat(zitat, k.heute).includes(datum)
      ) {
        v.letztePruefung = { datum, zitat };
      } else {
        verworfen.add('Prüfdatum ohne passende Fundstelle im Dokument – Prüfdatum unbekannt.');
      }
    }
    const leer = v.bezeichnung === null && v.hersteller === null && v.typ === null && v.seriennummer === null && v.inventarnummer === null;
    if (leer && weg.length === 0) continue;
    geraete.push(v);
    entfernt.push(weg);
  }
  return { ok: true, ausgabe: { art: 'geraete', geraete }, verworfen: [...verworfen], entfernt };
}

/** F-62: Zod-Prüfung, Gruppe nur aus Liste, Datum nur mit Zitat im Quelltext (bild: nie), Namen/E-Mail in Feldern verwerfen.
 *  entfernt[i] = Felder des i-ten Geräts, die wegen Personenbezug verworfen wurden (für KiZeilenMeta.entfernt). */
export function pruefeKiAusgabe(roh: unknown, kontext: KiPruefKontext): KiPruefErgebnis {
  return kontext.art === 'spalten' ? pruefeSpalten(roh, kontext) : pruefeGeraete(roh, kontext);
}

// ---------------------------------------------------------------- Umwandlung in eine Import-Tabelle (F-60)

function zelle(wert: string): { text: string; gekuerzt: boolean } {
  return wert.length > IMPORT_MAX_ZELLE ? { text: wert.slice(0, IMPORT_MAX_ZELLE), gekuerzt: true } : { text: wert, gekuerzt: false };
}

/** F-60: Vorschläge → Tabelle mit festen Spalten (ohne signatur). Gerätegruppe steht nur ab KI_GRUPPE_SCHWELLE in der
 *  Zelle (sonst Vorgabe bzw. Sonstiges); der Vorschlag steht immer in ki.zeilen[].meta.gruppeVorschlag. */
export function kiGeraeteZuTabelle(
  geraete: KiGeraetVorschlag[],
  datei: { name: string; groesse: number; sha256: string; typ: 'pdf' | 'bild' },
  meta: {
    modell: string;
    quelle: KiQuelle;
    bereinigung: Bereinigung;
    gruppen?: readonly KiKatalogGruppe[];
    entfernt?: readonly (readonly ImportZielfeld[])[];
    schwelle?: number;
  },
): Omit<ImportTabelle, 'signatur'> {
  const schwelle = meta.schwelle ?? 0.8;
  const label = new Map((meta.gruppen ?? []).map((g) => [g.schluessel, g.label] as const));
  const zeilen: ImportTabelle['zeilen'] = [];
  const kiZeilen: KiTabellenMeta['zeilen'] = [];
  geraete.forEach((g, i) => {
    const nr = i + 1;
    const werte: Record<KiTabellenFeld, string> = {
      bezeichnung: g.bezeichnung ?? '',
      inventarnummer: g.inventarnummer ?? '',
      seriennummer: g.seriennummer ?? '',
      hersteller: g.hersteller ?? '',
      typ: g.typ ?? '',
      baujahr: g.baujahr === null ? '' : String(g.baujahr),
      geraetegruppe: g.geraetegruppe && g.geraetegruppe.konfidenz >= schwelle ? g.geraetegruppe.schluessel : '',
      letztePruefung: g.letztePruefung?.datum ?? '',
    };
    const zellen: string[] = [];
    const gekuerzt: number[] = [];
    KI_TABELLEN_FELDER.forEach((f, s) => {
      const z = zelle(werte[f]);
      zellen.push(z.text);
      if (z.gekuerzt) gekuerzt.push(s);
    });
    zeilen.push({ nr, zellen, gekuerzt });
    kiZeilen.push({
      nr,
      meta: {
        gruppeVorschlag: g.geraetegruppe
          ? { schluessel: g.geraetegruppe.schluessel, label: label.get(g.geraetegruppe.schluessel) ?? g.geraetegruppe.schluessel, konfidenz: g.geraetegruppe.konfidenz }
          : null,
        datumZitat: g.letztePruefung ? zelle(g.letztePruefung.zitat).text : null,
        entfernt: [...(meta.entfernt?.[i] ?? [])],
      },
    });
  });
  return {
    quelle: 'ki_dokument',
    dateiname: datei.name,
    dateiTyp: datei.typ,
    dateiGroesse: datei.groesse,
    dateiSha256: datei.sha256,
    blatt: null,
    blaetter: [],
    kopfzeile: 1,
    spalten: KI_TABELLEN_FELDER.map((f) => IMPORT_ZIELFELD_LABEL[f]),
    zeilen,
    ki: {
      modell: meta.modell,
      quelle: meta.quelle,
      bereinigung: { spaltenEntfernt: [...meta.bereinigung.spaltenEntfernt], ersetzungen: meta.bereinigung.ersetzungen },
      zeilen: kiZeilen,
    },
  };
}

/** Zuordnung 1:1 für Tabellen aus kiGeraeteZuTabelle (über die Spaltenköpfe = Labels der Zielfelder). */
export function kiZuordnungFuerTabelle(t: Pick<ImportTabelle, 'spalten'>): ImportZuordnung {
  const zuordnung: ImportZuordnung = {};
  for (const feld of KI_TABELLEN_FELDER) {
    const i = t.spalten.indexOf(IMPORT_ZIELFELD_LABEL[feld]);
    if (i >= 0) zuordnung[feld] = i;
  }
  return zuordnung;
}

/** Tabelle als Text für die Zitatprüfung bzw. als Kontext (Spalte: Wert je Zeile). */
export function tabelleAlsText(spalten: readonly string[], zeilen: readonly string[][]): string {
  return [spalten.join(' | '), ...zeilen.map((z) => z.join(' | '))].join('\n');
}
