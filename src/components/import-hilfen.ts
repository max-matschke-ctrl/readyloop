// Reine Hilfen für den Import-Assistenten (FE-25–FE-28). Keine Abhängigkeit zu React oder zum Server.
import {
  IMPORT_PRUEFART_STANDARD,
  type ImportEntwurf,
  type ImportTabelle,
  type ImportUeberschreibung,
  type ImportVorgaben,
  type ImportVorschau,
  type ImportZielfeld,
  type ImportZuordnung,
} from '@/domain/types';

/** Spaltenbuchstabe wie in Excel: 0 → A, 25 → Z, 26 → AA. */
export function spaltenBuchstabe(index: number): string {
  let n = index + 1;
  let s = '';
  while (n > 0) {
    const rest = (n - 1) % 26;
    s = String.fromCharCode(65 + rest) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Option-Text einer Spalte (§6.29): „B · Bezeichnung“. */
export function spaltenOption(spalten: readonly string[], index: number): string {
  const kopf = spalten[index]?.trim();
  return kopf ? `${spaltenBuchstabe(index)} · ${kopf}` : spaltenBuchstabe(index);
}

/** Kürzt auf `max` Zeichen mit „…“. */
export function kuerze(wert: string, max: number): string {
  return wert.length > max ? `${wert.slice(0, max - 1)}…` : wert;
}

/** Die ersten `anzahl` nicht leeren Werte einer Spalte, je höchstens `max` Zeichen (§6.29). */
export function beispielWerte(tabelle: Pick<ImportTabelle, 'zeilen'>, spalte: number, anzahl = 3, max = 24): string[] {
  const werte: string[] = [];
  for (const z of tabelle.zeilen) {
    const w = z.zellen[spalte]?.trim();
    if (w) werte.push(kuerze(w, max));
    if (werte.length >= anzahl) break;
  }
  return werte;
}

/** Zielfelder der Zuordnungstabelle (§6.29): ohne die beiden Herstellerfrist-Felder (§6.30). */
export const HERSTELLERFRIST_FELDER: readonly ImportZielfeld[] = ['herstellerfristMonate', 'herstellerfristQuelle'];

/** Köpfe der Spalten, die keinem Zielfeld zugeordnet sind (Hinweis „Nicht übernommen: …“). */
export function nichtUebernommen(spalten: readonly string[], zuordnung: ImportZuordnung): string[] {
  const belegt = new Set(Object.values(zuordnung).filter((i): i is number => i !== undefined));
  return spalten.map((kopf, i) => (belegt.has(i) ? null : kopf.trim() || spaltenBuchstabe(i))).filter((k): k is string => k !== null);
}

/** Zielfeld, dem eine Spalte gerade zugeordnet ist (für „(bei Hersteller)“). */
export function belegtVon(zuordnung: ImportZuordnung, spalte: number): ImportZielfeld | null {
  for (const [feld, i] of Object.entries(zuordnung) as [ImportZielfeld, number | undefined][]) {
    if (i === spalte) return feld;
  }
  return null;
}

/** Setzt oder löscht die Zuordnung eines Zielfelds; eine Spalte gehört höchstens einem Feld. */
export function zuordnungSetzen(zuordnung: ImportZuordnung, feld: ImportZielfeld, spalte: number | null): ImportZuordnung {
  const neu: ImportZuordnung = { ...zuordnung };
  if (spalte === null) {
    delete neu[feld];
    return neu;
  }
  for (const [f, i] of Object.entries(neu) as [ImportZielfeld, number | undefined][]) {
    if (i === spalte && f !== feld) delete neu[f];
  }
  neu[feld] = spalte;
  return neu;
}

/** Ausgangswerte der Vorgaben; bei genau einem erlaubten Bereich ist er vorausgewählt (§6.30). */
export function startVorgaben(bereichIds: readonly string[]): ImportVorgaben {
  return {
    bereichId: bereichIds.length === 1 ? bereichIds[0]! : null,
    kategorie: null,
    geraetegruppe: null,
    pruefartBezeichnung: null,
    herstellerfristBestaetigt: false,
    herstellerfristQuelle: null,
  };
}

/**
 * Entwurf für importPruefen/importUebernehmen. Ohne Haken bei der Herstellerfrist werden deren Spalten
 * nicht mitgeschickt (F-55); der Quelltext gilt nur ohne Quell-Spalte.
 */
export function entwurfBauen(
  tabelle: ImportTabelle,
  zuordnung: ImportZuordnung,
  vorgaben: ImportVorgaben,
  ueberschreibungen: ImportUeberschreibung[],
): ImportEntwurf {
  const z: ImportZuordnung = { ...zuordnung };
  const v: ImportVorgaben = { ...vorgaben };
  if (!v.herstellerfristBestaetigt) {
    delete z.herstellerfristMonate;
    delete z.herstellerfristQuelle;
    v.herstellerfristQuelle = null;
  } else if (z.herstellerfristQuelle !== undefined || z.herstellerfristMonate === undefined) {
    v.herstellerfristQuelle = null;
  } else {
    const q = v.herstellerfristQuelle?.trim() ?? '';
    v.herstellerfristQuelle = q === '' ? null : q;
  }
  if (v.pruefartBezeichnung !== null) {
    const p = v.pruefartBezeichnung.trim();
    v.pruefartBezeichnung = p === IMPORT_PRUEFART_STANDARD ? null : p;
  }
  return { tabelle, zuordnung: z, vorgaben: v, ueberschreibungen };
}

export type Schritt2Fehler = Partial<Record<'bezeichnung' | 'herstellerfristQuelle', string>>;

/** Prüfung vor „Weiter zur Vorschau“ (§6.29, §6.30). Der Server prüft unabhängig davon. */
export function pruefeSchritt2(zuordnung: ImportZuordnung, vorgaben: ImportVorgaben): Schritt2Fehler {
  const fehler: Schritt2Fehler = {};
  if (zuordnung.bezeichnung === undefined) fehler.bezeichnung = 'Bitte eine Spalte für die Bezeichnung wählen.';
  if (
    vorgaben.herstellerfristBestaetigt &&
    zuordnung.herstellerfristMonate !== undefined &&
    zuordnung.herstellerfristQuelle === undefined &&
    (vorgaben.herstellerfristQuelle?.trim().length ?? 0) < 3
  ) {
    fehler.herstellerfristQuelle = 'Bitte die Quelle der Herstellerfrist angeben (mindestens 3 Zeichen).';
  }
  return fehler;
}

export type UeberschreibFeld = 'bereichId' | 'kategorie' | 'geraetegruppe';

/** Ersetzt die Überschreibung einer Zeile; ohne Felder entfällt sie. */
export function ueberschreibungSetzen(
  liste: readonly ImportUeberschreibung[],
  ueberschreibung: ImportUeberschreibung,
): ImportUeberschreibung[] {
  const rest = liste.filter((u) => u.nr !== ueberschreibung.nr);
  const hatWert = ueberschreibung.bereichId !== undefined || ueberschreibung.kategorie !== undefined || ueberschreibung.geraetegruppe !== undefined;
  return hatWert ? [...rest, ueberschreibung].sort((a, b) => a.nr - b.nr) : rest;
}

/**
 * Auswahl nach einer (Neu-)Prüfung (§6.31): Erste Prüfung → vorausgewählte Zeilen. Danach bleibt die Auswahl,
 * soweit die Zeilen wählbar sind; Zeilen, die vorher nicht wählbar waren und jetzt vorausgewählt sind, kommen dazu.
 */
export function auswahlNachPruefung(alt: readonly number[] | null, altVorschau: ImportVorschau | null, neu: ImportVorschau): number[] {
  if (alt === null || altVorschau === null) return neu.zeilen.filter((z) => z.vorausgewaehlt).map((z) => z.nr);
  const vorher = new Map(altVorschau.zeilen.map((z) => [z.nr, z.waehlbar]));
  const gewaehlt = new Set(alt);
  return neu.zeilen
    .filter((z) => z.waehlbar && (gewaehlt.has(z.nr) || (z.vorausgewaehlt && vorher.get(z.nr) !== true)))
    .map((z) => z.nr);
}

/** Text des Bestätigungsbuttons (§6.31). */
export function anlegenText(n: number): string {
  return n === 1 ? '1 Gerät anlegen' : `${n} Geräte anlegen`;
}

/** Zähler über der Tabelle (§6.31): „8 ausgewählt“ bzw. „8 ausgewählt, davon 2 ausgeblendet“. */
export function auswahlText(ausgewaehlt: number, ausgeblendet: number): string {
  return ausgeblendet > 0 ? `${ausgewaehlt} ausgewählt, davon ${ausgeblendet} ausgeblendet` : `${ausgewaehlt} ausgewählt`;
}

/** Bytes als „12 KB“ bzw. „1,2 MB“. */
export function groesseText(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB`;
}

/** Anker-ID einer Vorschauzeile; `karte` für die Kartenansicht unter `lg`. */
export function zeilenAnker(nr: number, karte = false): string {
  return karte ? `import-zeile-${nr}-karte` : `import-zeile-${nr}`;
}
