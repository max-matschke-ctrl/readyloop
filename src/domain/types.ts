// Vertrag Inkrement 1 + 2 + I3M + I3 + I4 – siehe docs/backlog.md §3.1, §5.1, §7.1, §9.1 und §17.1

export type Id = string; // UUID
export type IsoDate = string; // 'YYYY-MM-DD'
export type IsoDateTime = string; // ISO 8601 UTC, z. B. '2026-11-19T08:30:00.000Z'

// ---------- Aufzählungen ----------

export const ROLLEN = ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'] as const;
export type Rolle = (typeof ROLLEN)[number];

// Mitarbeiter in der Demo-Rollenwahl (F-20)
export const DEMO_ROLLEN = ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'] as const;
export type DemoRolle = (typeof DEMO_ROLLEN)[number];

export const ROLLE_LABEL: Record<Rolle, string> = {
  admin: 'Admin',
  sifa: 'Sifa',
  verantwortlicher: 'Verantwortlicher',
  pruefer: 'Prüfer',
  mitarbeiter: 'Mitarbeiter',
};

export const STUFEN = ['A', 'B', 'C', 'D'] as const;
export type Stufe = (typeof STUFEN)[number];

export const STUFE_LABEL: Record<Stufe, string> = {
  A: 'Höchstfrist aus Gesetz/UVV',
  B: 'Richtwert DGUV/TRBS/ASR, Abweichung nur mit Begründung',
  C: 'Gefährdungsbeurteilung oder Herstellerangabe',
  D: 'Empfehlung',
};

export const EINSATZORTE = ['buero', 'werkstatt_fertigung', 'lager_logistik', 'baustelle', 'aussenbereich'] as const;
export type Einsatzort = (typeof EINSATZORTE)[number];

export const EINSATZORT_LABEL: Record<Einsatzort, string> = {
  buero: 'Büro',
  werkstatt_fertigung: 'Werkstatt/Fertigung',
  lager_logistik: 'Lager/Logistik',
  baustelle: 'Baustelle',
  aussenbereich: 'Außenbereich',
};

export const GERAETE_KATEGORIEN = ['personenbezogen', 'ortsgebunden', 'wechselnd'] as const;
export type GeraeteKategorie = (typeof GERAETE_KATEGORIEN)[number];

export const KATEGORIE_LABEL: Record<GeraeteKategorie, string> = {
  personenbezogen: 'Personenbezogen',
  ortsgebunden: 'Ortsgebunden',
  wechselnd: 'Wechselnder Einsatzort',
};

export const BETRIEBSSTATUS = ['in_betrieb', 'ausser_betrieb', 'ausgemustert'] as const;
export type Betriebsstatus = (typeof BETRIEBSSTATUS)[number];

export const KATALOG_FREIGABESTATUS = ['entwurf', 'freigegeben', 'zurueckgezogen'] as const;
export type KatalogFreigabestatus = (typeof KATALOG_FREIGABESTATUS)[number];

export const PRUEFER_TYPEN = ['zbp', 'sachkundiger', 'efk', 'eup', 'ps', 'zues', 'sachkundiger_din14406', 'benutzer'] as const;
export type PrueferTyp = (typeof PRUEFER_TYPEN)[number];

export const PRUEFER_TYP_LABEL: Record<PrueferTyp, string> = {
  zbp: 'Zur Prüfung befähigte Person',
  sachkundiger: 'Sachkundiger',
  efk: 'Elektrofachkraft',
  eup: 'Elektrotechnisch unterwiesene Person',
  ps: 'Prüfsachverständiger',
  zues: 'Zugelassene Überwachungsstelle',
  sachkundiger_din14406: 'Sachkundiger nach DIN 14406-4',
  benutzer: 'Benutzer',
};

export const DATUMSHERKUNFT = ['nachweis', 'pruefbericht', 'plakette', 'import', 'ki_vorschlag', 'unbekannt'] as const; // I4a: + 'import' (F-55); I4b: + 'ki_vorschlag' (F-62)
export type Datumsherkunft = (typeof DATUMSHERKUNFT)[number];

/** Herkunftswerte, die bei der Ersterfassung wählbar sind ('nachweis' entsteht nur durch erfassten Nachweis,
 *  'import' nur durch den Import). */
export const ERSTERFASSUNG_HERKUNFT = ['pruefbericht', 'plakette', 'unbekannt'] as const;
export type ErsterfassungHerkunft = (typeof ERSTERFASSUNG_HERKUNFT)[number];

export const DATUMSHERKUNFT_LABEL: Record<Datumsherkunft, string> = {
  nachweis: 'Nachweis in Readyloop',
  pruefbericht: 'Prüfbericht (Altbestand)',
  plakette: 'Prüfplakette am Gerät',
  import: 'Import aus Datei',
  ki_vorschlag: 'KI-Vorschlag aus Dokument (bestätigt)',
  unbekannt: 'unbekannt',
};

export const FRIST_QUELLEN = ['katalog', 'hersteller', 'gbu'] as const;
export type FristQuelle = (typeof FRIST_QUELLEN)[number];

export const FRIST_QUELLE_LABEL: Record<FristQuelle, string> = {
  katalog: 'Prüfkatalog',
  hersteller: 'Herstellerangabe',
  gbu: 'Gefährdungsbeurteilung',
};

export const PRUEF_ERGEBNISSE = ['ohne_maengel', 'maengel_weiterbetrieb', 'nicht_bestanden'] as const;
export type PruefErgebnis = (typeof PRUEF_ERGEBNISSE)[number];

export const PRUEF_ERGEBNIS_LABEL: Record<PruefErgebnis, string> = {
  ohne_maengel: 'Ohne Mängel',
  maengel_weiterbetrieb: 'Mängel, Weiterbetrieb zulässig',
  nicht_bestanden: 'Nicht bestanden, Weiterbetrieb nicht zulässig',
};

/** Reihenfolge = Schwere absteigend (F-9). */
export const FRIST_STATUS = ['ueberfaellig', 'vor_nutzung_pruefen', 'unbekannt', 'gbu', 'bald_faellig', 'ok'] as const;
export type FristStatus = (typeof FRIST_STATUS)[number];

export const STATUS_LABEL: Record<FristStatus, string> = {
  ueberfaellig: 'Überfällig – nicht verwenden',
  vor_nutzung_pruefen: 'Vor Nutzung prüfen – nicht verwenden',
  unbekannt: 'Prüfdatum unbekannt – Prüfung veranlassen',
  gbu: 'Frist über GBU festlegen',
  bald_faellig: 'Bald fällig',
  ok: 'In Ordnung',
};

export const VOR_NUTZUNG_GRUENDE = ['anlass', 'nicht_bestanden', 'ausser_betrieb', 'gefaehrlicher_mangel'] as const;
export type VorNutzungGrund = (typeof VOR_NUTZUNG_GRUENDE)[number];

export const VOR_NUTZUNG_GRUND_LABEL: Record<VorNutzungGrund, string> = {
  anlass: 'Anlassprüfung offen',
  nicht_bestanden: 'Letzte Prüfung nicht bestanden',
  ausser_betrieb: 'Außer Betrieb, Frist abgelaufen',
  gefaehrlicher_mangel: 'Gefährlicher Mangel offen',
};

// ---------- Betrieb, Rollen (I2) ----------

export const BETRIEBSSTATUS_LABEL: Record<Betriebsstatus, string> = {
  in_betrieb: 'In Betrieb',
  ausser_betrieb: 'Außer Betrieb',
  ausgemustert: 'Ausgemustert',
};

/** In I2 setzbar; 'ausgemustert' folgt in I4. */
export const WAEHLBARER_BETRIEBSSTATUS = ['in_betrieb', 'ausser_betrieb'] as const;
export type WaehlbarerBetriebsstatus = (typeof WAEHLBARER_BETRIEBSSTATUS)[number];

/** 'mitarbeiter' einladbar (F-20). Verantwortliche dürfen nur 'mitarbeiter' einladen (darfEinladen). */
export const EINLADBARE_ROLLEN = ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'] as const;
export type EinladbareRolle = (typeof EINLADBARE_ROLLEN)[number];

export type Betriebsmodus = 'demo' | 'supabase' | 'unkonfiguriert';
export type Anmeldestatus = 'unkonfiguriert' | 'abgemeldet' | 'ohne_mitgliedschaft' | 'angemeldet';

// ---------- Anlass (F-10) ----------

export const ANLASS_ARTEN = [
  'inbetriebnahme',
  'aenderung_instandsetzung',
  'unfall_schadensfall',
  'laengere_nichtbenutzung',
  'naturereignis',
  'sonstiges',
] as const;
export type AnlassArt = (typeof ANLASS_ARTEN)[number];

export const ANLASS_ART_LABEL: Record<AnlassArt, string> = {
  inbetriebnahme: 'Vor (Wieder-)Inbetriebnahme',
  aenderung_instandsetzung: 'Prüfpflichtige Änderung/Instandsetzung',
  unfall_schadensfall: 'Unfall oder Schadensfall',
  laengere_nichtbenutzung: 'Längere Nichtbenutzung',
  naturereignis: 'Naturereignis',
  sonstiges: 'Sonstiges außergewöhnliches Ereignis',
};

// ---------- Mängel (F-14) ----------

/** Reihenfolge = Schwere absteigend. */
export const MANGEL_SCHWEREN = ['gefaehrlich', 'erheblich', 'gering'] as const;
export type MangelSchwere = (typeof MANGEL_SCHWEREN)[number];

export const MANGEL_SCHWERE_LABEL: Record<MangelSchwere, string> = {
  gefaehrlich: 'Gefährlich – Weiterbetrieb nicht zulässig',
  erheblich: 'Erheblich – zeitnah beheben',
  gering: 'Gering – bis Termin beheben',
};

/** Vorschlag Termin = heute + Tage (Q-16). */
export const MANGEL_TERMIN_TAGE: Record<MangelSchwere, number> = { gefaehrlich: 0, erheblich: 30, gering: 90 };

export const MANGEL_STATUS = ['offen', 'in_bearbeitung', 'behoben'] as const;
export type MangelStatus = (typeof MANGEL_STATUS)[number];

export const MANGEL_STATUS_LABEL: Record<MangelStatus, string> = {
  offen: 'Offen',
  in_bearbeitung: 'In Bearbeitung',
  behoben: 'Behoben',
};

// ---------- Ereignisse und Aktionen ----------

export const EREIGNIS_TYPEN = [
  'geraet_angelegt',
  'frist_freigegeben',
  'nachweis_erfasst',
  'pruefer_zugewiesen',
  'gbu_dokument_gesetzt',
  'geraet_verschoben',
  'betriebsstatus_geaendert',
  'anlass_erfasst',
  'anlass_aufgehoben',
  'mangel_erfasst',
  'mangel_kenntnis',
  'mangel_behoben',
  'bereich_gespeichert',
  'mitglied_gespeichert',
  'zuordnung_geaendert',
  'etikett_erneuert',
  'erinnerung_einstellung_gespeichert', // I3 (F-42)
  'geraete_importiert', // I4a (F-56)
  'ki_import_eingestellt', // I4b (F-65)
  'export_erstellt', // I4c (F-71)
  'stammdaten_geaendert', // I4e (F-83)
  'aufbewahrung_eingestellt', // I4e (F-82)
  'dokument_hochgeladen', // I4e (F-84)
  'mangel_foto_hinzugefuegt', // I5 (F-96)
  'mangel_foto_entfernt', // I5 (F-96)
  'nfc_beschrieben', // I5 (F-96)
] as const;
export type EreignisTyp = (typeof EREIGNIS_TYPEN)[number];

export const EREIGNIS_LABEL: Record<EreignisTyp, string> = {
  geraet_angelegt: 'Gerät angelegt',
  frist_freigegeben: 'Frist freigegeben',
  nachweis_erfasst: 'Nachweis erfasst',
  pruefer_zugewiesen: 'Prüfer zugewiesen',
  gbu_dokument_gesetzt: 'GBU-Verweis gesetzt',
  geraet_verschoben: 'Gerät verschoben',
  betriebsstatus_geaendert: 'Betriebsstatus geändert',
  anlass_erfasst: 'Anlass erfasst',
  anlass_aufgehoben: 'Anlass aufgehoben',
  mangel_erfasst: 'Mangel erfasst',
  mangel_kenntnis: 'Mangel zur Kenntnis genommen',
  mangel_behoben: 'Mangel behoben',
  bereich_gespeichert: 'Bereich gespeichert',
  mitglied_gespeichert: 'Mitglied gespeichert',
  zuordnung_geaendert: 'Zuordnung geändert',
  etikett_erneuert: 'Aufkleber erneuert',
  erinnerung_einstellung_gespeichert: 'Erinnerungen eingestellt',
  geraete_importiert: 'Geräte importiert',
  ki_import_eingestellt: 'KI-Import eingestellt',
  export_erstellt: 'Export erstellt',
  stammdaten_geaendert: 'Stammdaten geändert',
  aufbewahrung_eingestellt: 'Aufbewahrung eingestellt',
  dokument_hochgeladen: 'Betriebsanleitung hochgeladen',
  mangel_foto_hinzugefuegt: 'Foto zum Mangel hinzugefügt',
  mangel_foto_entfernt: 'Foto zum Mangel entfernt',
  nfc_beschrieben: 'NFC-Aufkleber beschrieben',
};

export const AKTIONEN = [
  'geraet.lesen',
  'geraet.anlegen',
  'geraet.bearbeiten', // verschieben, Betriebsstatus
  'frist.freigeben', // inkl. GBU-Verweis
  'nachweis.lesen',
  'nachweis.erfassen',
  'pruefaufgaben.lesen',
  'pruefer.zuweisen',
  'anlass.erfassen', // inkl. aufheben
  'mangel.lesen',
  'mangel.erfassen', // MA: nur über mangelMelden (F-26)
  'mangel.bearbeiten', // Kenntnisnahme, Behebung
  'verlauf.lesen',
  'katalog.lesen',
  'katalog.freigeben',
  'bereich.verwalten',
  'mitglied.verwalten',
  'meine_geraete.lesen', // I3M
  'geraet.suchen', // I3M: Kurzansicht für MA
  'geraet.uebernehmen', // I3M: inkl. zurückgeben
  'geraet.zuordnen', // I3M: personenbezogen zuordnen/lösen, fremde Übernahme beenden
  'uebernahmen.lesen', // I3M: abgeschlossene Übernahmen, 90 Tage
  'etikett.verwalten', // I3M: drucken, erneuern
  'mitarbeiter.einladen', // I3M
  'erinnerung.einstellen', // I3: Staffel, Eskalation, Empfänger je Bereich (F-39)
  'erinnerung.protokoll', // I3: Versandprotokoll (F-41)
  'mail.vorschau', // I3: /admin/mails, nur Mail-Modus 'vorschau' (F-37)
  'benachrichtigung.eigene', // I3: eigene Mails ansehen, abbestellbare ab-/anbestellen (F-40)
  'geraet.importieren', // I4a: Excel/CSV-Import (F-49–F-57)
  'ki.einstellen', // I4b: KI-Import ein-/ausschalten (F-58), nur ADM
  'export.erstellen', // I4c: Export zum Stichtag (F-66); VER nur eigene Bereiche
  'geraet.reaktivieren', // I4e: Ausmusterung zurücknehmen (F-81), nur ADM
  'aufbewahrung.einstellen', // I4e: Aufbewahrungs-Nachfrist (F-82), nur ADM
  'mangel.foto_entfernen', // I5: Foto zum Mangel entfernen (F-95), nur ADM
  'geraet.vorschlagen', // Geräte-Vorschlag: MA/VER/ADM schlagen ein Gerät vor (kein direktes Anlegen durch MA)
  'geraet.vorschlag.entscheiden', // Geräte-Vorschlag: ADM/VER nehmen an oder lehnen ab
] as const;
export type Aktion = (typeof AKTIONEN)[number];

// ---------- Stammdaten ----------

export interface Organisation {
  id: Id;
  name: string;
  bg: string | null; // zuständige Berufsgenossenschaft
}

export interface Standort {
  id: Id;
  organisationId: Id;
  name: string;
}

export interface Bereich {
  id: Id;
  organisationId: Id;
  standortId: Id;
  name: string;
  einsatzort: Einsatzort;
}

export interface Benutzer {
  id: Id;
  name: string;
  email: string;
}

export interface Mitgliedschaft {
  id: Id;
  organisationId: Id;
  benutzerId: Id;
  rolle: Rolle;
  bereichIds: Id[]; // nur für 'verantwortlicher' befüllt
  prueferTypen: PrueferTyp[]; // nur für 'pruefer' befüllt (R-10)
  aktiv: boolean;
}

export interface OrganisationOption {
  id: Id;
  name: string;
  rolle: Rolle;
}

export interface Sitzung {
  benutzer: Benutzer;
  organisation: Organisation;
  mitgliedschaftId: Id;
  rolle: Rolle;
  bereichIds: Id[];
  organisationen: OrganisationOption[]; // alle aktiven Mitgliedschaften, alphabetisch
  demo: boolean;
}

// ---------- Katalog ----------

export interface KatalogEintrag {
  id: Id;
  schluessel: string; // Prüfart-Schlüssel, z. B. 'regal.experteninspektion'
  version: number;
  geraetegruppe: string; // z. B. 'regal'
  geraetegruppeLabel: string;
  pruefart: string; // Anzeigename der Prüfart
  einsatzort: Einsatzort | null; // null = gilt für alle Einsatzorte
  intervallMonate: number | null; // null = keine Zahl → Frist über GBU
  stufe: Stufe;
  fundstelle: string;
  quelleUrl: string;
  prueferTypen: PrueferTyp[];
  hinweis: string | null;
  freigabestatus: KatalogFreigabestatus;
  freigegebenVon: string | null;
  freigegebenAm: IsoDate | null;
}

// ---------- Geräte und Prüfarten ----------

export interface Geraet {
  id: Id;
  organisationId: Id;
  bereichId: Id;
  bezeichnung: string;
  inventarnummer: string | null;
  geraetegruppe: string; // Katalog-geraetegruppe oder 'sonstiges'
  kategorie: GeraeteKategorie;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  baujahr: number | null;
  einsatzort: Einsatzort | null; // Override; null = Einsatzort des Bereichs
  betriebsstatus: Betriebsstatus;
  angelegtAm: IsoDateTime;
  zugeordnetAn: Id | null; // Benutzer-ID eines Mitarbeiters; nur kategorie 'personenbezogen' (F-22)
  importId: Id | null; // I4a: gesetzt nur bei Anlage durch Import
  ausgemustertAm: IsoDateTime | null; // I4e (F-79): nur bei 'ausgemustert'; null dort = Bestand vor I4e, Zeitpunkt unbekannt
  ausgemustertGrund: string | null; // I4e (F-79): gesetzt ⇔ betriebsstatus 'ausgemustert'
}

/** Snapshot einer freigegebenen Frist (R-04). */
export interface FestgelegteFrist {
  monate: number;
  quelle: FristQuelle;
  stufe: Stufe;
  fundstelle: string;
  quelleUrl: string | null;
  katalogEintragId: Id | null; // bei gbu: Orientierungseintrag, falls vorhanden
  katalogVersion: number | null;
  begruendung: string | null; // Pflicht bei quelle 'gbu'
  freigegebenVon: Id; // Benutzer-ID
  freigegebenVonName: string;
  freigegebenAm: IsoDateTime;
}

export type FristEntwurf = Omit<FestgelegteFrist, 'freigegebenVon' | 'freigegebenVonName' | 'freigegebenAm'>;

/** R-11: Verweis auf die Gefährdungsbeurteilung, kein Upload in I2. */
export interface GbuDokument {
  titel: string; // z. B. 'GBU Lager 2025, Abschn. 3'
  url: string | null; // nur https://
}

export interface GeraetPruefart {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  katalogSchluessel: string | null; // null = freie Prüfart ohne Katalogeintrag
  bezeichnung: string;
  herstellerfristMonate: number | null;
  herstellerfristQuelle: string | null; // z. B. 'Betriebsanleitung Kap. 9'
  frist: FestgelegteFrist | null; // null = nicht freigegeben
  letztePruefung: IsoDate | null;
  letztePruefungHerkunft: Datumsherkunft; // 'unbekannt' ⇔ letztePruefung === null
  zugewiesenerPrueferId: Id | null; // Benutzer-ID
  gbuDokument: GbuDokument | null;
}

export interface Nachweis {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  geraetPruefartId: Id;
  pruefdatum: IsoDate;
  ergebnis: PruefErgebnis;
  pruefumfang: string;
  prueferName: string;
  prueferBenutzerId: Id | null;
  unterschriftImPdf: boolean;
  pdfDateiname: string;
  pdfSha256: string;
  fristEmpfehlungMonate: number | null; // Empfehlung des Prüfers, wirkt nie selbst (F-13)
  erfasstVon: Id;
  erfasstAm: IsoDateTime;
}

export interface Anlass {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  geraetPruefartId: Id;
  art: AnlassArt;
  datum: IsoDate;
  beschreibung: string;
  erfasstVon: Id;
  erfasstVonName: string;
  erfasstAm: IsoDateTime;
  aufgehobenVon: Id | null;
  aufgehobenVonName: string | null;
  aufgehobenAm: IsoDateTime | null;
  aufhebungsgrund: string | null;
}

export interface AnlassAnsicht extends Anlass {
  pruefartBezeichnung: string;
  offen: boolean; // F-10
  erledigtDurchNachweisId: Id | null;
}

export interface Mangel {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  geraetPruefartId: Id | null; // null = freier Mangel am Gerät
  nachweisId: Id | null;
  beschreibung: string;
  schwere: MangelSchwere;
  termin: IsoDate;
  status: MangelStatus;
  verantwortlichId: Id | null; // Benutzer-ID; null bis Kenntnisnahme, wenn vom Prüfer erfasst
  erfasstVon: Id;
  erfasstVonName: string;
  erfasstAm: IsoDateTime;
  kenntnisVon: Id | null;
  kenntnisVonName: string | null;
  kenntnisAm: IsoDateTime | null;
  behobenAm: IsoDate | null; // Datum der Behebung
  behobenDurch: string | null; // Person oder Firma, die behoben hat
  behebung: string | null; // Maßnahme
  behebungErfasstVon: Id | null;
  behebungErfasstVonName: string | null;
  behebungErfasstAm: IsoDateTime | null;
}

export interface Ereignis {
  id: Id;
  organisationId: Id;
  geraetId: Id | null;
  typ: EreignisTyp;
  akteurId: Id;
  akteurName: string;
  zeitpunkt: IsoDateTime;
  daten: Record<string, unknown>; // z. B. { pruefartId, alt: FestgelegteFrist | null, neu: FestgelegteFrist }
}

// ---------- Regel-Engine ----------

export type FristVorschlag =
  | { art: 'katalog'; monate: number; stufe: Stufe; fundstelle: string; quelleUrl: string; eintrag: KatalogEintrag }
  | { art: 'hersteller'; monate: number; stufe: 'C'; fundstelle: string; verdraengt: KatalogEintrag | null }
  | {
      art: 'gbu';
      grund: 'kein_eintrag' | 'nur_entwurf' | 'ohne_intervall';
      orientierung: KatalogEintrag | null; // Entwurf oder freigegebener Eintrag ohne Intervall
    };

export type FristFestlegungEingabe =
  | { modus: 'vorschlag' }
  | { modus: 'gbu'; monate: number; fundstelle: string; begruendung: string };

export type FristFestlegungErgebnis = { ok: true; frist: FristEntwurf } | { ok: false; fehler: string };

export interface StatusErgebnis {
  status: FristStatus;
  faelligAm: IsoDate | null;
  restTage: number | null; // faelligAm − heute; negativ = überfällig
  grund?: VorNutzungGrund; // nur bei status 'vor_nutzung_pruefen'
}

// ---------- Lesemodelle für die UI ----------

export interface MangelAnsicht extends Mangel {
  geraetBezeichnung: string;
  inventarnummer: string | null;
  bereichId: Id;
  bereichName: string;
  pruefartBezeichnung: string | null;
  verantwortlichName: string | null;
  terminUeberschritten: boolean; // status ≠ behoben und termin < heute
  fotos: MangelFotoAnsicht[]; // I5: nur mit mangel.lesen; sonst gibt es keine MangelAnsicht
  darfFotoNachreichen: boolean; // I5: mangel.bearbeiten + Geltungsbereich, status ≠ 'behoben', < 3 nicht entfernte
  darfFotoEntfernen: boolean; // I5: mangel.foto_entfernen
}

export interface MangelFilter {
  status?: 'offen' | 'behoben' | 'alle'; // Default 'offen' = offen + in_bearbeitung
  bereichId?: Id;
  schwere?: MangelSchwere;
}

export interface PersonOption {
  benutzerId: Id;
  name: string;
  rolle: Rolle;
}

export interface PrueferOption {
  benutzerId: Id;
  name: string;
  prueferTypen: PrueferTyp[];
}

export interface MangelFormularKontext {
  geraet: Pick<Geraet, 'id' | 'bezeichnung' | 'inventarnummer'>;
  bereichName: string;
  pruefarten: { id: Id; bezeichnung: string }[]; // im Geltungsbereich; Prüfer: nur zugewiesene
  nachweis: Pick<Nachweis, 'id' | 'geraetPruefartId' | 'pruefdatum' | 'ergebnis'> | null;
  vorbelegtePruefartId: Id | null;
  verantwortliche: PersonOption[]; // leer für Prüfer → Feld ausblenden
  heute: IsoDate;
}

export interface BereichAnsicht {
  bereich: Bereich;
  geraeteAnzahl: number;
  verantwortliche: PersonOption[];
}

export interface MitgliedAnsicht {
  mitgliedschaftId: Id;
  benutzer: Benutzer;
  rolle: Rolle;
  bereichIds: Id[];
  bereichNamen: string[];
  prueferTypen: PrueferTyp[];
  aktiv: boolean;
  istEigeneMitgliedschaft: boolean;
}

export interface PruefartAnsicht {
  pruefart: GeraetPruefart;
  vorschlag: FristVorschlag;
  status: StatusErgebnis; // nach F-9 (Kontext: Betriebsstatus, Anlass, nicht bestanden)
  katalogEintrag: KatalogEintrag | null; // passender Eintrag (freigegeben oder Entwurf) für Prüfertyp/Hinweis
  weiterbetriebUnzulaessig: boolean; // letzter Nachweis 'nicht_bestanden'
  zugewiesenerPrueferName: string | null;
  /**
   * Review I2 (Befund 2): true nur, wenn ein Prüfer zugewiesen ist UND seine Prüfer-Mitgliedschaft aktiv ist.
   * false bei fehlender Zuweisung oder deaktiviertem Prüfer. Deaktivierter Prüfer ⇔
   * pruefart.zugewiesenerPrueferId !== null && !zugewiesenerPrueferAktiv → Hinweis „Prüfer deaktiviert – neu zuweisen“;
   * die Prüfart gilt dann als nicht versorgt. Die Zuweisung bleibt bestehen (wird nie still entfernt).
   */
  zugewiesenerPrueferAktiv: boolean;
  qualifikationsWarnung: string | null; // F-15
  offeneAnlaesse: AnlassAnsicht[];
  offeneMaengel: number; // offen + in_bearbeitung an dieser Prüfart
  letzterNachweis: Pick<Nachweis, 'id' | 'pruefdatum' | 'ergebnis' | 'fristEmpfehlungMonate' | 'erfasstAm'> | null;
  fristHinweis: 'empfehlung_abweichend' | 'kuerzerer_vorschlag' | null; // F-13, F-16
  maengelErfassenFuerNachweisId: Id | null; // F-12: letzter Nachweis ≠ ohne_maengel ohne verknüpften Mangel
}

export interface GeraetListenEintrag {
  geraet: Geraet;
  bereichName: string;
  gesamtStatus: FristStatus;
  naechsteFaelligkeit: IsoDate | null;
  offeneMaengel: number;
  pruefarten: { id: Id; bezeichnung: string; status: FristStatus; faelligAm: IsoDate | null }[];
}

export interface NachweisAnsicht extends Nachweis {
  pruefartBezeichnung: string;
  pdfUrl: string; // '/api/nachweise/{id}'
}

export interface GeraetDetail {
  geraet: Geraet;
  bereich: Bereich;
  einsatzort: Einsatzort; // wirksam (F-1)
  gesamtStatus: FristStatus;
  gesamtStatusGrund: VorNutzungGrund | null; // gesetzt bei gesamtStatus 'vor_nutzung_pruefen'
  naechsteFaelligkeit: IsoDate | null;
  pruefarten: PruefartAnsicht[];
  nachweise: NachweisAnsicht[]; // absteigend nach pruefdatum
  maengel: MangelAnsicht[]; // offene zuerst, dann nach termin; leer ohne 'mangel.lesen'
  anlaesse: AnlassAnsicht[]; // absteigend nach datum
  verlauf: Ereignis[]; // absteigend nach zeitpunkt; leer ohne 'verlauf.lesen'
  nutzung: GeraetNutzung | null; // null für Rolle pruefer (F-27)
  // I4e (§17.1 Teil C)
  dokumente: GeraetDokument[]; // neueste zuerst
  ausmusterung: Ausmusterung | null;
  folgen: LebenszyklusFolgen; // für den Ausmustern-Dialog (ohne Namen)
  darfAusmustern: boolean;
  darfReaktivieren: boolean;
  darfDokumentHochladen: boolean;
}

export interface PrueferAufgabe {
  pruefartAnsicht: PruefartAnsicht;
  geraet: Pick<Geraet, 'id' | 'bezeichnung' | 'inventarnummer' | 'hersteller' | 'typ' | 'seriennummer'>;
  bereichName: string;
  gruppe: 'faellig' | 'spaeter'; // faellig = alles außer ok (inkl. vor_nutzung_pruefen)
}

export interface GeraetegruppeOption {
  schluessel: string; // geraetegruppe
  label: string;
  pruefarten: {
    schluessel: string;
    bezeichnung: string;
    stufe: Stufe;
    intervallMonate: number | null;
    freigabestatus: KatalogFreigabestatus;
  }[]; // je Prüfart-Schlüssel ein Eintrag (einsatzort null bevorzugt)
}

export interface GeraeteFilter {
  bereichId?: Id;
  status?: FristStatus;
  suche?: string; // Bezeichnung, Inventarnummer, Hersteller, Seriennummer; case-insensitiv
  ausgemustert?: boolean; // I4e (F-80): true = ausgemusterte zusätzlich anzeigen (Default: ausblenden)
}

// ---------- Nutzbarkeit (F-21) ----------

export const NUTZUNG = ['nicht_verwenden', 'unklar', 'verwendbar'] as const;
export type Nutzung = (typeof NUTZUNG)[number];

export const NUTZUNG_LABEL: Record<Nutzung, string> = {
  nicht_verwenden: 'Nicht verwenden',
  unklar: 'Prüfstatus unklar – vor Nutzung Verantwortlichen fragen',
  verwendbar: 'Verwendbar',
};

// ---------- Übernahme (F-23, F-27) ----------

export const UEBERNAHME_ENDE_ARTEN = ['rueckgabe', 'uebergabe', 'beendet_verwaltung', 'austritt'] as const;
export type UebernahmeEndeArt = (typeof UEBERNAHME_ENDE_ARTEN)[number];

export const UEBERNAHME_ENDE_LABEL: Record<UebernahmeEndeArt, string> = {
  rueckgabe: 'Zurückgegeben',
  uebergabe: 'Von anderer Person übernommen',
  beendet_verwaltung: 'Durch Verantwortlichen beendet',
  austritt: 'Zugang beendet',
};

/** Gründe, warum „Gerät übernehmen“ nicht angeboten wird; Prüfreihenfolge wie im Array. */
export const UEBERNAHME_HINWEISE = ['nicht_wechselnd', 'ausser_betrieb', 'nicht_verwenden'] as const;
export type UebernahmeHinweis = (typeof UEBERNAHME_HINWEISE)[number];

export const UEBERNAHME_HINWEIS_LABEL: Record<UebernahmeHinweis, string> = {
  nicht_wechselnd: 'Nur Geräte mit wechselndem Einsatzort werden übernommen.',
  ausser_betrieb: 'Gerät ist außer Betrieb – nicht verwenden.',
  nicht_verwenden: 'Prüfung überfällig oder vor Nutzung zu prüfen – nicht verwenden. Bitte Verantwortlichen informieren.',
};

export const UEBERNAHME_ZUSTAENDE = ['frei', 'von_mir', 'von_anderen'] as const;
export type UebernahmeZustand = (typeof UEBERNAHME_ZUSTAENDE)[number];

/** F-27: abgeschlossene Übernahmen mit Person nur so lange (ADM), danach pseudonymisiert. */
export const UEBERNAHME_AUFBEWAHRUNG_TAGE = 90;

export interface Uebernahme {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  benutzerId: Id | null; // null nach Pseudonymisierung
  benutzerName: string | null; // null nach Pseudonymisierung
  von: IsoDateTime;
  bis: IsoDateTime | null; // null = offen
  endeArt: UebernahmeEndeArt | null; // null ⇔ bis === null
  beendetVon: Id | null; // Benutzer-ID der beendenden Person; null bei offen oder nach Pseudonymisierung
}

// ---------- Token und Etikett (F-24, F-25) ----------

export interface GeraetToken {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  token: string; // 22 Zeichen base64url (16 Zufallsbytes)
  aktiv: boolean;
  erstelltAm: IsoDateTime;
  deaktiviertAm: IsoDateTime | null;
}

/** QR-Code als Modulraster, zeilenweise, groesse × groesse Einträge, true = dunkel; ohne Ruhezone. */
export interface QrMatrix {
  groesse: number;
  module: boolean[];
}

export const ETIKETTEN_MAX = 120;

export interface EtikettenFilter {
  geraetIds?: Id[]; // hat Vorrang vor bereichId/kategorie
  bereichId?: Id;
  kategorie?: GeraeteKategorie; // fehlt = alle Kategorien (Abnahme FE-15: „leer bzw. alle → alle Geräte“)
}

/**
 * Rückgabe von holeEtiketten (Vertrag geändert in I3M-Befunden, vorher Etikett[]).
 * etiketten: höchstens ETIKETTEN_MAX, sortiert; gesamt: Anzahl aller passenden Geräte vor der Kappung;
 * gekappt: gesamt > ETIKETTEN_MAX (UI zeigt „nur die ersten 120“).
 */
export interface EtikettenErgebnis {
  etiketten: Etikett[];
  gesamt: number;
  gekappt: boolean;
}

export interface Etikett {
  geraetId: Id;
  bezeichnung: string;
  inventarnummer: string | null;
  organisationName: string;
  url: string; // absolute Token-URL
  kurzUrl: string; // ohne Schema, z. B. 'app.readyloop.de/g/AbC…'
  qr: QrMatrix;
  status: FristStatus; // Gesamtstatus (F-9) zum Druckzeitpunkt, für die Plakette
  faelligAm: IsoDate | null; // nächste Fälligkeit zum Druckzeitpunkt
  stand: IsoDate; // Druckdatum
}

// ---------- Öffentliche Ansicht und Kurzansicht (F-21, F-24) ----------

export interface OeffentlicheFrist {
  monate: number;
  quelle: FristQuelle;
  stufe: Stufe;
  fundstelle: string;
}

export interface OeffentlichePruefart {
  bezeichnung: string;
  status: StatusErgebnis; // F-9
  frist: OeffentlicheFrist | null; // null = keine freigegebene Frist → „Frist über GBU festlegen“
  letztePruefung: IsoDate | null;
  letztePruefungHerkunft: Datumsherkunft;
  letzterNachweis: { pruefdatum: IsoDate; ergebnis: PruefErgebnis; prueferName: string } | null;
}

/** Gemeinsamer Kern der öffentlichen Ansicht und der Kurzansicht; enthält keine Personennamen außer Prüfernamen. */
export interface GeraetStatusKern {
  bezeichnung: string;
  inventarnummer: string | null;
  hersteller: string | null;
  typ: string | null;
  kategorie: GeraeteKategorie;
  betriebsstatus: Betriebsstatus;
  gesamtStatus: FristStatus; // über alle Prüfarten und alle offenen Mängel (F-21)
  gesamtStatusGrund: VorNutzungGrund | null;
  naechsteFaelligkeit: IsoDate | null;
  nutzung: Nutzung;
  pruefarten: OeffentlichePruefart[]; // nach Status-Schwere (FRIST_STATUS), dann Bezeichnung
  offeneMaengel: number; // I3K: offen + in_bearbeitung, ohne Details (auch öffentliche Ansicht, Q-61)
  gefaehrlicherMangelOffen: boolean; // I3K
}

export interface OeffentlicheGeraeteansicht extends GeraetStatusKern {
  organisationName: string;
  stand: IsoDateTime; // Zeitpunkt der Berechnung
}

export interface GeraetKurzansicht extends GeraetStatusKern {
  geraetId: Id;
  bereichName: string;
  zugeordnetMir: boolean; // offeneMaengel kommt seit I3K aus GeraetStatusKern
  uebernahme: UebernahmeZustand | null; // null = nicht kategorie 'wechselnd'
  /** null = Übernahme möglich. FE zeigt „Gerät übernehmen“ nur bei uebernahme ∈ {frei, von_anderen} und uebernahmeHinweis === null. */
  uebernahmeHinweis: UebernahmeHinweis | null;
}

// ---------- Kompakte MA-Ansicht (I3K, F-44–F-48) ----------

export type MaengelAussage =
  | { art: 'keine' }
  | { art: 'offen'; anzahl: number } // ≥ 1, kein gefährlicher
  | { art: 'gefaehrlich'; anzahl: number }; // ≥ 1 gefährlicher; anzahl = alle offenen

export type PruefAussage =
  | { art: 'geprueft_bis'; datum: IsoDate } // alle Prüfarten ok/bald_faellig
  | { art: 'ueberfaellig'; seit: IsoDate } // frühestes überschrittenes faelligAm (auch außer Betrieb)
  | { art: 'vor_nutzung_pruefen'; grund: 'anlass' | 'nicht_bestanden' }
  | { art: 'unbekannt' } // Prüfdatum unbekannt
  | { art: 'nicht_festgelegt' }; // keine freigegebene Frist oder keine Prüfart

export const KOMPAKT_NUTZUNG_GRUENDE = ['ausgemustert', 'ausser_betrieb', 'gefaehrlicher_mangel', 'pruefung_ueberfaellig', 'nicht_bestanden', 'anlass'] as const;
export type KompaktNutzungGrund = (typeof KOMPAKT_NUTZUNG_GRUENDE)[number];

export interface KompaktAussagen {
  nutzung: Nutzung; // F-21, unverändert berechnet
  nutzungGrund: KompaktNutzungGrund | null; // nur bei nicht_verwenden (F-45 Nr. 2)
  pruefung: PruefAussage;
  maengel: MaengelAussage;
}

export interface KompaktTexte {
  nutzung: string; // 'Verwendbar' | 'Vor Nutzung Verantwortlichen fragen' | 'Nicht verwenden – {Grund}'
  nutzungZusatz: string | null; // bei verwendbar: SICHTKONTROLLE_HINWEIS (Q-64)
  pruefung: string; // z. B. 'Geprüft bis 12.03.2027', 'Prüfung überfällig seit 01.11.2026'
  maengel: string; // 'Keine offenen Mängel' | '1 Mangel gemeldet' | 'Gefährlicher Mangel gemeldet · 2 Mängel offen'
}

export const KOMPAKT_NUTZUNG_LABEL: Record<Nutzung, string> = {
  nicht_verwenden: 'Nicht verwenden',
  unklar: 'Vor Nutzung Verantwortlichen fragen',
  verwendbar: 'Verwendbar',
};

export const KOMPAKT_NUTZUNG_GRUND_LABEL: Record<KompaktNutzungGrund, string> = {
  ausgemustert: 'Ausgemustert',
  ausser_betrieb: 'Außer Betrieb',
  gefaehrlicher_mangel: 'Gefährlicher Mangel gemeldet',
  pruefung_ueberfaellig: 'Prüfung überfällig',
  nicht_bestanden: 'Letzte Prüfung nicht bestanden',
  anlass: 'Muss vor der Nutzung geprüft werden',
};

export const SICHTKONTROLLE_HINWEIS = 'Vor Benutzung auf sichtbare Schäden prüfen.';

export interface MeinGeraet extends GeraetKurzansicht {
  bezug: 'zugeordnet' | 'uebernommen';
  uebernommenSeit: IsoDateTime | null; // nur bei bezug 'uebernommen'
}

export interface TokenSeite {
  token: string;
  ansicht: OeffentlicheGeraeteansicht;
  angemeldet: boolean;
  andereOrganisation: boolean; // angemeldet, Gerät gehört nicht zur aktuellen Organisation → nur öffentliche Ansicht
  kurz: GeraetKurzansicht | null; // nur Rolle mitarbeiter derselben Organisation (Aktionen)
  akteUrl: string | null; // '/geraete/{id}' bei geraet.lesen + Geltungsbereich
}

// ---------- Geräteakte (F-22, F-27) ----------

export interface GeraetNutzung {
  zugeordnet: PersonOption | null; // nur kategorie 'personenbezogen'
  uebernahme: { benutzerName: string; seit: IsoDateTime } | null; // offene Übernahme
  verlauf: Uebernahme[]; // nur uebernahmen.lesen: abgeschlossen, Person vorhanden, ≤ 90 Tage nach Ende, neueste zuerst; sonst []
  darfZuordnen: boolean; // geraet.zuordnen + Geltungsbereich
  etikett: { token: string; url: string } | null; // nur etikett.verwalten + Geltungsbereich
}

// ---------- Erinnerungen: Einstellungen (F-31, F-32, F-39) ----------

export const ERINNERUNG_STAFFEL_STANDARD: readonly number[] = [90, 60, 30];
export const STAFFEL_MAX_WERTE = 3;
export const STAFFEL_MAX_TAGE = 365;
export const ESKALATION_MAX_TAGE = 90;

export const ESKALATIONS_EBENEN = ['verantwortlicher', 'sifa', 'admin'] as const;
export type EskalationsEbene = (typeof ESKALATIONS_EBENEN)[number];

export const ESKALATION_STANDARD: Readonly<Record<EskalationsEbene, number>> = { verantwortlicher: 0, sifa: 7, admin: 14 };

export const ESKALATIONS_EBENE_LABEL: Record<EskalationsEbene, string> = {
  verantwortlicher: 'Verantwortliche des Bereichs',
  sifa: 'Sifa',
  admin: 'Admin/Geschäftsführung',
};

export interface ErinnerungEinstellung {
  organisationId: Id;
  bereichId: Id;
  staffelTage: number[]; // 1–3 Werte, je 1–365, verschieden, absteigend
  eskalationTage: Record<EskalationsEbene, number>; // 0 ≤ verantwortlicher ≤ sifa ≤ admin ≤ 90
  sifaInKopie: boolean;
  sifaEmpfaengerIds: Id[] | null; // Benutzer-IDs; null = alle aktiven SIF
  adminEmpfaengerIds: Id[] | null; // Benutzer-IDs; null = alle aktiven ADM
  standard: boolean; // true = keine gespeicherte Zeile oder Werte = Standard
  geaendertVon: Id | null;
  geaendertVonName: string | null;
  geaendertAm: IsoDateTime | null;
}

/** Stufe einer Fristerinnerung. Code: 'v{tage}' bzw. 'e_{ebene}' (stufeCode). */
export type ErinnerungStufe = { art: 'vorlauf'; tage: number } | { art: 'eskalation'; ebene: EskalationsEbene };

// ---------- Erinnerungen: Mails und Posten (F-30, F-33, F-38) ----------

export const MAIL_ARTEN = ['frist_digest', 'pruefer_woche', 'ma_hinweis', 'mangel_sofort'] as const; // I4d: + mangel_sofort (F-74)
export type MailArt = (typeof MAIL_ARTEN)[number];
/** Mailarten des täglichen Erinnerungslaufs (Sammelmails, F-30); `mangel_sofort` wird einzeln versendet (F-77). */
export type LaufMailArt = Exclude<MailArt, 'mangel_sofort'>;

export const MAIL_ART_LABEL: Record<MailArt, string> = {
  frist_digest: 'Fristen-Erinnerung',
  pruefer_woche: 'Wochenübersicht für Prüfer',
  ma_hinweis: 'Hinweis „Nicht verwenden“',
  mangel_sofort: 'Sofortmeldung gefährlicher Mangel',
};

export const MAIL_ART_BESCHREIBUNG: Record<MailArt, string> = {
  frist_digest: 'Vorlauf vor Fälligkeiten und Eskalation überfälliger Prüfungen in Ihren Bereichen.',
  pruefer_woche: 'Montags eine Übersicht der Ihnen zugewiesenen fälligen Prüfungen.',
  ma_hinweis: 'Nachricht, wenn ein Gerät, das Sie haben, nicht mehr verwendet werden darf.',
  mangel_sofort: 'Sofort, wenn an einem Gerät Ihrer Bereiche ein gefährlicher Mangel gemeldet wird.',
};

export const ABBESTELLBARE_MAIL_ARTEN = ['pruefer_woche', 'ma_hinweis'] as const;
export type AbbestellbareMailArt = (typeof ABBESTELLBARE_MAIL_ARTEN)[number];

/** F-30: Rollen sind je Organisation exklusiv → genau eine Lauf-Mailart je Mitgliedschaft (Sofort-Arten: SOFORT_MAIL_ARTEN_FUER_ROLLE). */
export const MAIL_ART_FUER_ROLLE: Record<Rolle, LaufMailArt> = {
  admin: 'frist_digest',
  sifa: 'frist_digest',
  verantwortlicher: 'frist_digest',
  pruefer: 'pruefer_woche',
  mitarbeiter: 'ma_hinweis',
};

export const PFLICHTMAIL_BEGRUENDUNG =
  'Diese Erinnerung gehört zur Fristenüberwachung Ihres Betriebs (§ 3 Abs. 6, § 14 BetrSichV) und kann nicht abbestellt werden. Empfänger und Zeitpunkte legt der Admin je Bereich fest.';

export const POSTEN_ARTEN = ['frist', 'pruefer_woche', 'ma_hinweis', 'mangel_sofort'] as const; // I4d: + mangel_sofort
export type PostenArt = (typeof POSTEN_ARTEN)[number];

export const POSTEN_ROLLEN = ['zustaendig', 'kopie'] as const;
export type PostenRolle = (typeof POSTEN_ROLLEN)[number];

export const POSTEN_ROLLE_LABEL: Record<PostenRolle, string> = {
  zustaendig: 'Sie sind zuständig',
  kopie: 'Zur Kenntnis',
};

/** Gruppen der Sammelmail; Reihenfolge = Dringlichkeit absteigend (F-38). */
export const DRINGLICHKEITEN = ['nicht_verwenden', 'ueberfaellig', 'heute_faellig', 'bald_faellig', 'vorlauf', 'ohne_termin'] as const;
export type Dringlichkeit = (typeof DRINGLICHKEITEN)[number];

export const DRINGLICHKEIT_LABEL: Record<Dringlichkeit, string> = {
  nicht_verwenden: 'Nicht verwenden',
  ueberfaellig: 'Überfällig',
  heute_faellig: 'Heute fällig',
  bald_faellig: 'In den nächsten 30 Tagen fällig',
  vorlauf: 'Vorlauf',
  ohne_termin: 'Ohne Termin',
};

/** Höchstens so viele Posten stehen einzeln in einer Mail (D-I3a M-10); gekappte gelten als erinnert (F-33, `inSumme`). */
export const MAIL_MAX_POSTEN = 50;

// ---------- Erinnerungen: Versand und Protokoll (F-36, F-41) ----------

export const VERSAND_STATUS = ['vorbereitet', 'versendet', 'zugestellt', 'fehler', 'bounce', 'beschwerde', 'vorschau'] as const;
export type VersandStatus = (typeof VERSAND_STATUS)[number];

export const VERSAND_STATUS_LABEL: Record<VersandStatus, string> = {
  vorbereitet: 'In Vorbereitung',
  versendet: 'Versendet',
  zugestellt: 'Zugestellt',
  fehler: 'Fehler – nächster Werktag erneut',
  bounce: 'Nicht zustellbar – E-Mail-Adresse prüfen',
  beschwerde: 'Als Spam gemeldet',
  vorschau: 'Nur Vorschau, nicht versendet',
};

/** F-33: Posten dieser Versände gelten als gesendet (Supabase-Modus). `vorschau` zählt hier bewusst NICHT: Im Supabase-Modus
 *  ist die Vorschau ein Trockenlauf ohne Datensätze; Altbestände mit `vorschau` dürfen echte Mails nicht blockieren. */
export const VERSAND_ERFOLGREICH: readonly VersandStatus[] = ['versendet', 'zugestellt', 'bounce', 'beschwerde'];
/** F-33: nur Demo-Modus – dort ersetzt die Vorschau den Versand, `vorschau` zählt als erinnert. */
export const VERSAND_ERFOLGREICH_DEMO: readonly VersandStatus[] = [...VERSAND_ERFOLGREICH, 'vorschau'];
/** F-41: Filter „Probleme“; MA-Hinweise zeigen nur dann den Namen. */
export const VERSAND_PROBLEME: readonly VersandStatus[] = ['fehler', 'bounce', 'beschwerde'];

export const VERSAND_MAX_VERSUCHE = 3;
export const MA_HINWEIS_AUFBEWAHRUNG_TAGE = 90;

export const MAIL_FEHLER_CODES = ['netzwerk', 'rate_limit', 'anbieter_fehler', 'abgelehnt', 'ungueltige_adresse', 'konfiguration', 'abgebrochen'] as const;
export type MailFehlerCode = (typeof MAIL_FEHLER_CODES)[number];

export const MAIL_FEHLER_LABEL: Record<MailFehlerCode, string> = {
  netzwerk: 'Versanddienst nicht erreichbar',
  rate_limit: 'Versanddienst ausgelastet',
  anbieter_fehler: 'Fehler beim Versanddienst',
  abgelehnt: 'Vom Versanddienst abgelehnt',
  ungueltige_adresse: 'E-Mail-Adresse ungültig',
  konfiguration: 'Mailversand falsch eingerichtet',
  abgebrochen: 'Erinnerungslauf abgebrochen',
};

export interface MailVersand {
  id: Id;
  organisationId: Id;
  laufId: Id | null; // null nur bei art 'mangel_sofort' (F-77)
  laufDatum: IsoDate;
  art: MailArt;
  empfaengerBenutzerId: Id | null; // null nach Pseudonymisierung (nur ma_hinweis)
  status: VersandStatus;
  versuche: number; // 0–3
  anbieterId: string | null;
  fehlerCode: MailFehlerCode | null;
  postenAnzahl: number;
  erstelltAm: IsoDateTime;
  versendetAm: IsoDateTime | null;
  statusAm: IsoDateTime;
  // bewusst KEIN Betreff, KEIN Inhalt, KEINE E-Mail-Adresse (F-41)
}

export interface ErinnerungPosten {
  id: Id;
  organisationId: Id;
  versandId: Id;
  schluessel: string; // F-33
  art: PostenArt;
  stufe: string; // 'v90' | 'e_sifa' | … | 'woche' | 'nicht_verwenden'
  geraetId: Id;
  geraetPruefartId: Id | null; // null bei ma_hinweis
  bereichId: Id;
  bezugDatum: IsoDate | null; // frist: faelligAm; pruefer_woche: Montag der ISO-Woche; ma_hinweis: null
  rolle: PostenRolle;
  empfaengerBenutzerId: Id | null; // null nach Pseudonymisierung (nur ma_hinweis)
  inSumme: boolean; // F-33: wegen MAIL_MAX_POSTEN nicht einzeln gezeigt, nur in Summe genannt; gilt trotzdem als erinnert
  erstelltAm: IsoDateTime;
}

/** Kennzeichen im Versandprotokoll für Posten mit `inSumme` (F-33). */
export const POSTEN_IN_SUMME_LABEL = 'in Summe genannt';

export const LAUF_AUSLOESER = ['vercel_cron', 'pg_cron', 'manuell'] as const;
export type LaufAusloeser = (typeof LAUF_AUSLOESER)[number];

/** F-36: `teilweise` = Zeitbudget erschöpft, der nächste Auslöser (05:20 UTC) setzt fort. */
export const LAUF_STATUS = ['laeuft', 'fertig', 'teilweise', 'fehler'] as const;
export type LaufStatus = (typeof LAUF_STATUS)[number];

export interface ErinnerungLauf {
  id: Id;
  laufDatum: IsoDate;
  ausloeser: LaufAusloeser;
  status: LaufStatus;
  gestartetAm: IsoDateTime;
  beendetAm: IsoDateTime | null;
}

/** F-37. */
export type MailModus = 'resend' | 'vorschau' | 'aus';

// ---------- Erinnerungen: Lesemodelle für die UI ----------

export interface ErinnerungEinstellungAnsicht {
  bereich: Bereich;
  einstellung: ErinnerungEinstellung; // bei fehlender Zeile standardEinstellung(), standard = true
  verantwortliche: PersonOption[]; // aktive VER des Bereichs (immer zuständig)
  sifaOptionen: PersonOption[]; // aktive SIF der Organisation, alphabetisch
  adminOptionen: PersonOption[]; // aktive ADM der Organisation, alphabetisch
  warnungen: string[]; // z. B. 'Kein aktiver Verantwortlicher – Erinnerungen gehen an die Sifa.'
}

export interface EigeneBenachrichtigung {
  art: MailArt;
  label: string; // MAIL_ART_LABEL
  beschreibung: string; // MAIL_ART_BESCHREIBUNG
  abbestellbar: boolean;
  abgemeldet: boolean; // immer false bei Pflicht
  pflichtBegruendung: string | null; // PFLICHTMAIL_BEGRUENDUNG bei frist_digest, MANGEL_SOFORT_BEGRUENDUNG bei mangel_sofort
}

export interface BereichsRegel {
  bereichName: string;
  staffelTage: number[];
  eskalationTage: Record<EskalationsEbene, number>;
  sifaInKopie: boolean;
  standard: boolean;
}

export interface EigeneBenachrichtigungen {
  organisationName: string;
  email: string;
  rolle: Rolle;
  benachrichtigung: EigeneBenachrichtigung; // genau eine (MAIL_ART_FUER_ROLLE)
  weitere: EigeneBenachrichtigung[]; // F-78: ADM/SIF/VER [mangel_sofort], sonst []
  bereichsRegeln: BereichsRegel[]; // ADM/SIF alle Bereiche, VER eigene, PRF/MA []
  mailModus: MailModus;
}

export interface ProtokollFilter {
  von?: IsoDate; // Default heute − 30
  bis?: IsoDate; // Default heute
  status?: VersandStatus | 'probleme';
  art?: MailArt;
  bereichId?: Id;
  seite?: number; // ab 1
}

export const PROTOKOLL_PRO_SEITE = 50;

export interface ProtokollPosten {
  geraetId: Id;
  geraetBezeichnung: string;
  inventarnummer: string | null;
  bereichName: string;
  pruefartBezeichnung: string | null;
  stufe: string;
  stufeLabel: string; // stufeLabel()
  faelligAm: IsoDate | null; // bezugDatum bei art 'frist'; bei 'mangel_sofort' das Meldedatum (Spaltenkopf „Gemeldet am“)
  rolle: PostenRolle;
  inSumme: boolean; // R-I3-1: Kennzeichen POSTEN_IN_SUMME_LABEL
}

export interface ProtokollEintrag {
  versandId: Id;
  laufDatum: IsoDate;
  art: MailArt;
  status: VersandStatus;
  statusAm: IsoDateTime;
  versuche: number;
  fehlerCode: MailFehlerCode | null;
  /** ma_hinweis: null außer bei Status in VERSAND_PROBLEME; null auch nach Pseudonymisierung oder unbekannter Person. */
  empfaenger: { name: string; rolle: Rolle } | null;
  postenAnzahl: number;
  posten: ProtokollPosten[]; // ma_hinweis: immer []
}

export interface ProtokollSeite {
  eintraege: ProtokollEintrag[]; // neueste zuerst (laufDatum, erstelltAm)
  gesamt: number;
  seite: number;
  proSeite: number;
  filter: Required<Pick<ProtokollFilter, 'von' | 'bis'>> & Omit<ProtokollFilter, 'von' | 'bis'>; // wirksame Werte
  letzterLauf: { laufDatum: IsoDate; status: LaufStatus; beendetAm: IsoDateTime | null } | null;
  mailModus: MailModus;
}

export interface VorschauMail {
  id: Id;
  erstelltAm: IsoDateTime;
  laufDatum: IsoDate;
  organisationId: Id; // Filter der Vorschau (nicht der Name – Namen sind nicht eindeutig)
  organisationName: string;
  art: MailArt;
  an: string; // E-Mail-Adresse (nur im Prozessspeicher, nie in der DB)
  betreff: string;
  text: string;
  html: string;
  listUnsubscribe: string | null;
}

export interface MailVorschauSeite {
  mails: VorschauMail[]; // neueste zuerst; FE zeigt nur Mails der aktuellen Organisation (BE filtert)
  heute: IsoDate;
  datumWaehlbar: boolean; // nur Demo-Modus
}

export interface AbmeldeSeite {
  token: string;
  organisationName: string;
  art: AbbestellbareMailArt;
  artLabel: string;
  abgemeldet: boolean;
}

// ---------- Server Actions ----------

export interface ActionState {
  status: 'idle' | 'ok' | 'fehler';
  meldung?: string;
  feldfehler?: Partial<Record<string, string[]>>; // Schlüssel = Formularfeldname
  id?: Id;
}

export const INITIAL_ACTION_STATE: ActionState = { status: 'idle' };

// ---------- Import (I4a, F-49–F-57) ----------

export const IMPORT_MAX_ZEILEN = 500;
export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const IMPORT_MAX_ENTPACKT_BYTES = 50 * 1024 * 1024;
export const IMPORT_MAX_SPALTEN = 50;
export const IMPORT_MAX_ZELLE = 500;
export const IMPORT_MAX_KOPFZEILE = 20;
export const IMPORT_PRUEFART_STANDARD = 'Wiederkehrende Prüfung';

export const IMPORT_DATEITYPEN = ['xlsx', 'csv', 'pdf', 'bild'] as const; // I4b: + 'pdf', 'bild'
export type ImportDateiTyp = (typeof IMPORT_DATEITYPEN)[number];

export const IMPORT_QUELLEN = ['datei', 'ki_tabelle', 'ki_dokument'] as const; // I4b: + 'ki_tabelle', 'ki_dokument'
export type ImportQuelle = (typeof IMPORT_QUELLEN)[number];

export const IMPORT_ZIELFELDER = [
  'bezeichnung',
  'inventarnummer',
  'seriennummer',
  'hersteller',
  'typ',
  'baujahr',
  'bereich',
  'kategorie',
  'geraetegruppe',
  'pruefart',
  'letztePruefung',
  'herstellerfristMonate',
  'herstellerfristQuelle',
] as const;
export type ImportZielfeld = (typeof IMPORT_ZIELFELDER)[number];

export const IMPORT_ZIELFELD_LABEL: Record<ImportZielfeld, string> = {
  bezeichnung: 'Bezeichnung',
  inventarnummer: 'Inventarnummer',
  seriennummer: 'Seriennummer',
  hersteller: 'Hersteller',
  typ: 'Typ',
  baujahr: 'Baujahr',
  bereich: 'Bereich',
  kategorie: 'Kategorie',
  geraetegruppe: 'Gerätegruppe',
  pruefart: 'Prüfart (nur bei „Sonstiges“)',
  letztePruefung: 'Letzte Prüfung',
  herstellerfristMonate: 'Herstellerfrist (Monate)',
  herstellerfristQuelle: 'Quelle der Herstellerfrist',
};

/** Spaltenindex (0-basiert) je Zielfeld; fehlend = nicht zugeordnet. */
export type ImportZuordnung = Partial<Record<ImportZielfeld, number>>;

export interface ImportZeile {
  nr: number; // Zeilennummer in der Datei, 1-basiert
  zellen: string[]; // Länge = spalten.length, Text normalisiert (F-50)
  gekuerzt: number[]; // Spaltenindizes, deren Zelle auf IMPORT_MAX_ZELLE gekürzt wurde
}

export interface ImportTabelle {
  quelle: ImportQuelle;
  dateiname: string; // ohne Pfad, ≤ 200 Zeichen
  dateiTyp: ImportDateiTyp;
  dateiGroesse: number; // Bytes
  dateiSha256: string; // hex, 64 Zeichen
  blatt: string | null; // nur xlsx
  blaetter: string[]; // xlsx: alle Blattnamen; sonst []
  kopfzeile: number; // 1-basiert
  spalten: string[];
  zeilen: ImportZeile[]; // ≤ IMPORT_MAX_ZEILEN
  ki: KiTabellenMeta | null; // I4b
  signatur: string; // base64url HMAC-SHA256 über alle übrigen Felder (F-50)
}

export interface ImportVorgaben {
  bereichId: Id | null;
  kategorie: GeraeteKategorie | null;
  geraetegruppe: string | null; // Schlüssel oder 'sonstiges'
  pruefartBezeichnung: string | null; // null = IMPORT_PRUEFART_STANDARD; '' = keine Vorgabe
  herstellerfristBestaetigt: boolean; // F-55
  herstellerfristQuelle: string | null; // Pflicht (≥ 3), wenn herstellerfristMonate zugeordnet und herstellerfristQuelle nicht
}

export interface ImportUeberschreibung {
  nr: number;
  bereichId?: Id;
  kategorie?: GeraeteKategorie;
  geraetegruppe?: string;
}

export interface ImportEntwurf {
  tabelle: ImportTabelle;
  zuordnung: ImportZuordnung;
  vorgaben: ImportVorgaben;
  ueberschreibungen: ImportUeberschreibung[];
}

export const IMPORT_MELDUNG_ARTEN = ['fehler', 'warnung', 'hinweis'] as const;
export type ImportMeldungArt = (typeof IMPORT_MELDUNG_ARTEN)[number];
export interface ImportMeldung {
  art: ImportMeldungArt;
  feld: ImportZielfeld | null;
  text: string; // ein Satz, nennt den Wert, nicht die Zeilennummer (die steht an der Zeile)
}

export interface ImportDublette {
  feld: 'inventarnummer' | 'seriennummer';
  ort: 'bestand' | 'datei';
  geraetId: Id | null; // nur 'bestand' und im Geltungsbereich
  zeileNr: number | null; // nur 'datei': erste Zeile mit demselben Wert
}

export interface ImportPruefartVorschau {
  katalogSchluessel: string | null;
  bezeichnung: string;
  katalogEntwurf: boolean; // passender Katalogeintrag nur als Entwurf
  letztePruefung: IsoDate | null;
  letztePruefungHerkunft: Datumsherkunft; // I4a: 'import' | 'unbekannt'
  herstellerfristMonate: number | null;
  herstellerfristQuelle: string | null;
}

export const IMPORT_ZEILEN_STATUS = ['bereit', 'warnung', 'fehler'] as const;
export type ImportZeilenStatus = (typeof IMPORT_ZEILEN_STATUS)[number];

export interface ImportZeilenErgebnis {
  nr: number;
  status: ImportZeilenStatus;
  waehlbar: boolean; // status !== 'fehler'
  vorausgewaehlt: boolean; // status === 'bereit' (I4b: KI-Zeilen nie)
  bezeichnung: string | null;
  inventarnummer: string | null;
  seriennummer: string | null;
  hersteller: string | null;
  typ: string | null;
  baujahr: number | null;
  bereichId: Id | null;
  bereichName: string | null;
  kategorie: GeraeteKategorie | null;
  geraetegruppe: string | null;
  geraetegruppeLabel: string | null;
  pruefarten: ImportPruefartVorschau[];
  meldungen: ImportMeldung[];
  dubletten: ImportDublette[];
  ki: KiZeilenMeta | null; // I4b
}

export interface ImportVorschau {
  zeilen: ImportZeilenErgebnis[];
  zaehler: { gesamt: number; bereit: number; warnung: number; fehler: number };
  ignorierteSpalten: string[];
  hinweise: string[]; // z. B. 'Datum gilt bei mehreren Prüfarten nur für die erste.'
}

export interface GeraetImport {
  id: Id;
  organisationId: Id;
  quelle: ImportQuelle;
  dateiname: string;
  dateiTyp: ImportDateiTyp;
  dateiGroesse: number;
  dateiSha256: string;
  zeilenGesamt: number;
  angelegt: number;
  erstelltVon: Id;
  erstelltVonName: string;
  erstelltAm: IsoDateTime;
  kiModell: string | null; // gesetzt nur bei KI-Quelle (I4b)
}

export interface ImportProtokoll {
  import: GeraetImport;
  geraete: { id: Id; bezeichnung: string; inventarnummer: string | null; bereichName: string }[];
}

export interface ImportKontext {
  eingerichtet: boolean; // Signatur-Schlüssel vorhanden (Q-75)
  bereiche: Bereich[]; // nur Bereiche, in denen die Sitzung anlegen darf
  gruppen: GeraetegruppeOption[];
  beispielVerfuegbar: boolean; // nur Demo-Modus
  ki: KiStatus | null; // I4b: null = kiModus() === null
}

export interface ImportDateiState extends ActionState {
  tabelle?: ImportTabelle;
  zuordnung?: ImportZuordnung; // Vorschlag (F-51)
  zuordnungKonfidenz?: Partial<Record<ImportZielfeld, number>>; // I4b: nur nach KI-Spaltenvorschlag
}

/** Typenschild-Foto lesen (Gerät vorschlagen / anlegen): genau ein Gerät, nur Stammdaten, nichts gespeichert, keine Frist. */
export interface TypenschildFelder {
  bezeichnung: string | null;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  baujahr: number | null;
}

export interface TypenschildState extends ActionState {
  felder?: TypenschildFelder;
  /** true: KI ist nicht eingerichtet oder nicht eingeschaltet; die Felder werden von Hand ausgefüllt (Warnung statt Fehler). */
  kiAus?: boolean;
}

export interface ImportVorschauState extends ActionState {
  vorschau?: ImportVorschau;
}

// ---------- KI-Import (I4b, F-58–F-65) ----------

export type KiModus = 'claude' | 'fake' | null;

export const KI_QUELLEN = ['tabelle', 'pdf', 'bild'] as const; // Q-78: 'bild' streichen = Fotos aus
export type KiQuelle = (typeof KI_QUELLEN)[number];

export const KI_MODELL_STANDARD = 'claude-sonnet-5-5';
export const KI_MAX_AUFRUFE_TAG = 20;
/** Teilkontingent der Mitarbeiter-Aufrufe (Typenschild-Foto) innerhalb von KI_MAX_AUFRUFE_TAG; der Rest bleibt dem Büro. */
export const KI_MAX_AUFRUFE_MA_TAG = 8;
/** Zählung nach Rollenart, nicht nach Person: 'buero' = ADM/VER, 'mitarbeiter' = MA. */
export type KiKontingent = 'buero' | 'mitarbeiter';
export const KI_MAX_AUSGABE_TOKEN = 8_000;
export const KI_ZEITLIMIT_MS = 45_000; // unter maxDuration 60 s der Import-Seite (Puffer für Lesen, Prüfen, Signieren)
export const KI_BEISPIELZEILEN = 5;
export const KI_MAX_VORSCHLAEGE = 200;
export const KI_PDF_MAX_BYTES = 10 * 1024 * 1024;
export const KI_PDF_MAX_SEITEN = 20;
export const KI_TEXT_MAX_ZEICHEN = 60_000;
export const KI_BILD_MAX_BYTES = 5 * 1024 * 1024; // nach Verkleinerung
export const KI_BILD_MAX_KANTE = 1568;
export const KI_GRUPPE_SCHWELLE = 0.8;

export const KI_ZUSTIMMUNG_VERSION = 1;
/** Fassung 1 (docs/design/designsystem-i3k-i4.md §8.27), rechtlich mit G-7 abstimmen. Platzhalter {betrieb}, {modell}.
 *  Absätze durch Leerzeile getrennt, Zeilen mit „- “ sind Listenpunkte. */
export const KI_ZUSTIMMUNG_TEXT = `Mit dem KI-Import schlägt Readyloop Gerätedaten aus Ihren Dateien vor. Dafür sendet Readyloop Inhalte an den KI-Anbieter Anthropic (Modell {modell}).

Übertragen werden:
- bei Excel- oder CSV-Dateien nur die Spaltenköpfe und höchstens 5 Beispielzeilen,
- bei PDF-Dateien nur der Text, nicht die Datei,
- bei Fotos das Foto des Typenschilds.

Vorher entfernt Readyloop Spalten mit Personenbezug, die Namen der Personen in {betrieb}, E-Mail-Adressen und Telefonnummern. Auf Fotos lassen sich Namen nicht sicher entfernen. Fotografieren Sie deshalb nur das Typenschild.

Die Verarbeitung beim Anbieter kann außerhalb der EU stattfinden. Readyloop speichert die hochgeladene Datei nicht, nur Dateiname, Größe, Prüfsumme und die Gerätedaten, die Sie bestätigen.

Für {betrieb} sind höchstens 20 KI-Vorschläge je Tag möglich.

Die KI macht nur Vorschläge. Sie legt keine Fristen fest. Jede Zeile prüfen und bestätigen Sie selbst.

Sie können den KI-Import jederzeit ausschalten.`;
export const KI_FOTO_BESTAETIGUNG = 'Auf dem Foto sind keine Personen und keine Namen zu sehen (nur das Typenschild).';

export interface KiEinstellung {
  organisationId: Id;
  aktiv: boolean; // Default false
  zustimmungVersion: number | null;
  modell: string | null; // Modell bei der Einschaltung
  geaendertVon: Id | null;
  geaendertVonName: string | null;
  geaendertAm: IsoDateTime | null;
}

export interface KiStatus {
  modus: Exclude<KiModus, null>;
  modell: string;
  einstellung: KiEinstellung;
  verfuegbar: boolean; // einstellung.aktiv
  aufrufeHeute: number;
  maxAufrufe: number; // KI_MAX_AUFRUFE_TAG
}

export interface KiZeilenMeta {
  gruppeVorschlag: { schluessel: string; label: string; konfidenz: number } | null;
  datumZitat: string | null;
  entfernt: ImportZielfeld[]; // wegen Personenbezug verworfene Felder
}

export interface KiTabellenMeta {
  modell: string;
  quelle: KiQuelle;
  bereinigung: { spaltenEntfernt: string[]; ersetzungen: number };
  zeilen: { nr: number; meta: KiZeilenMeta }[]; // nur ki_dokument; bei ki_tabelle []
}

// Ein- und Ausgabe des KiAdapters (§15.5). Hier statt in src/server/ki/types.ts, damit die Domäne nichts aus
// src/server importiert (BE-36); src/server/ki/types.ts exportiert sie erneut.
export interface KiKatalogGruppe {
  schluessel: string;
  label: string;
}

export type KiEingabe =
  | { art: 'spalten'; spalten: string[]; beispiele: string[][]; zielfelder: ImportZielfeld[] } // ohne herstellerfrist*
  | { art: 'text'; text: string; gruppen: KiKatalogGruppe[] } // PDF-Text nach Namensentfernung
  | { art: 'bild'; daten: Uint8Array; mime: 'image/jpeg' | 'image/png' | 'image/webp'; gruppen: KiKatalogGruppe[] };

export interface KiGeraetVorschlag {
  bezeichnung: string | null;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  inventarnummer: string | null;
  baujahr: number | null;
  geraetegruppe: { schluessel: string; konfidenz: number } | null;
  letztePruefung: { datum: IsoDate; zitat: string } | null;
}

export type KiAusgabe =
  | { art: 'spalten'; zuordnung: { zielfeld: ImportZielfeld; spalte: number; konfidenz: number }[]; kopfzeile: number | null }
  | { art: 'geraete'; geraete: KiGeraetVorschlag[] };

// ===================== I4c: Export zum Stichtag (F-66–F-73, §17.1 Teil A) =====================

export const EXPORT_FORMATE = ['xlsx', 'bericht', 'zip'] as const;
export type ExportFormat = (typeof EXPORT_FORMATE)[number];
export const EXPORT_FORMAT_LABEL: Record<ExportFormat, string> = {
  xlsx: 'Excel',
  bericht: 'Prüfbericht (PDF)',
  zip: 'ZIP mit Nachweisen',
};

export const EXPORT_MAX_JAHRE_ZURUECK = 10;
export const EXPORT_XLSX_MAX_ZEILEN = 5_000; // Prüfart-Zeilen
export const EXPORT_BERICHT_MAX_ZEILEN = 1_000;
export const EXPORT_ZIP_MAX_DATEIEN = 500;
export const EXPORT_ZIP_MAX_BYTES = 300 * 1024 * 1024;

export type ExportNachweisUmfang = { umfang: 'letzte' } | { umfang: 'zeitraum'; von: IsoDate };

export interface ExportAuswahl {
  stichtag: IsoDate;
  bereichIds: Id[]; // leer = alle im Geltungsbereich
  mitAusgemusterten: boolean;
  nachweise: ExportNachweisUmfang; // für xlsx allein immer 'letzte'
}

export interface StichtagNachweis {
  id: Id;
  pruefartId: Id;
  pruefdatum: IsoDate;
  ergebnis: PruefErgebnis;
  pruefumfang: string;
  prueferName: string; // Pflichtinhalt § 14 Abs. 7 BetrSichV
  fristEmpfehlungMonate: number | null;
  erfasstAm: IsoDateTime;
  pdfDateiname: string;
  pdfSha256: string;
}

export interface StichtagPruefart {
  pruefartId: Id;
  bezeichnung: string;
  katalogSchluessel: string | null;
  katalogEntwurf: boolean; // Schlüssel gesetzt, kein freigegebener Eintrag (wie F-38)
  frist: FestgelegteFrist | null; // am Stichtag (F-67 Nr. 2); null = „Frist über GBU festlegen“
  herstellerfrist: { monate: number; quelle: string } | null;
  gbuDokument: GbuDokument | null;
  letztePruefung: IsoDate | null; // F-67 Nr. 3
  letztePruefungHerkunft: Datumsherkunft;
  status: StatusErgebnis; // F-9 mit heute = Stichtag
  letzterNachweis: StichtagNachweis | null; // neuester mit Prüfdatum ≤ Stichtag
  offeneAnlaesse: number;
}

export interface StichtagMangel {
  id: Id;
  pruefartBezeichnung: string | null;
  schwere: MangelSchwere;
  beschreibung: string;
  erfasstAm: IsoDateTime;
  termin: IsoDate;
  terminUeberschritten: boolean; // termin < Stichtag
  statusAmStichtag: 'offen' | 'in_bearbeitung';
  verantwortlichName: string | null; // nie der Melder (F-68)
  ausNachweisVom: IsoDate | null;
}

export interface StichtagGeraet {
  geraetId: Id;
  bezeichnung: string;
  inventarnummer: string | null;
  geraetegruppe: string;
  geraetegruppeLabel: string;
  kategorie: GeraeteKategorie;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  baujahr: number | null;
  bereichId: Id; // aktuell (Filter, Geltungsbereich)
  bereichName: string;
  bereichAmStichtag: { id: Id; name: string } | null; // nur bei Abweichung
  betriebsstatus: Betriebsstatus; // am Stichtag
  ausgemustertAm: IsoDate | null; // nur wenn ≤ Stichtag
  aufbewahrungBis: IsoDate | 'unbegrenzt' | null; // null = nicht ausgemustert
  gesamtStatus: FristStatus;
  gesamtStatusGrund: VorNutzungGrund | null;
  naechsteFaelligkeit: IsoDate | null;
  pruefarten: StichtagPruefart[]; // nach Bezeichnung
  offeneMaengel: StichtagMangel[];
}

export interface ExportStand {
  organisation: { name: string; bg: string | null };
  auswahl: ExportAuswahl;
  heute: IsoDate;
  erstelltAm: IsoDateTime;
  erstelltVonName: string;
  bereiche: { id: Id; name: string }[]; // tatsächlich exportierte Bereiche
  rekonstruiert: boolean; // stichtag < heute
  geraete: StichtagGeraet[]; // Bereich, Inventarnummer, Bezeichnung
  zaehler: Record<FristStatus, number> & { ausgemustert: number; offeneMaengel: number; gefaehrlich: number };
  katalogEntwuerfe: number;
  aufbewahrungJahre: number | null; // bis I4e immer null
}

export interface ExportKontext {
  heute: IsoDate;
  minStichtag: IsoDate; // heute − 10 Jahre
  bereiche: Bereich[]; // im Geltungsbereich
  grenzen: { xlsxZeilen: number; berichtZeilen: number; zipDateien: number; zipBytes: number };
}

export interface ExportManifestDatei {
  nachweisId: Id;
  pfad: string; // im ZIP, nach zipPfade()
  sha256: string;
  url: string; // '/api/nachweise/{id}'
}

export interface ExportManifest {
  zipDateiname: string;
  xlsxPfad: string; // 'pruefstand_{S}.xlsx'
  xlsxUrl: string; // '/api/export/xlsx?…&zip=1'
  dateien: ExportManifestDatei[];
  liesmich: string; // ohne Abschnitt „Nicht enthalten / Abweichung“ (ergänzt der Browser)
  pruefsummen: string;
}

export type ExportErgebnis<T> = { ok: true; wert: T } | { ok: false; meldung: string; feldfehler: Record<string, string> };

// ===================== I4d: Sofortmeldung gefährlicher Mangel (F-74–F-78, §17.1 Teil B) =====================
// MAIL_ART_FUER_ROLLE bleibt die Lauf-Art je Rolle; ABBESTELLBARE_MAIL_ARTEN unverändert (mangel_sofort ist Pflicht).

export const SOFORT_MAIL_ARTEN_FUER_ROLLE: Record<Rolle, readonly MailArt[]> = {
  admin: ['mangel_sofort'],
  sifa: ['mangel_sofort'],
  verantwortlicher: ['mangel_sofort'],
  pruefer: [],
  mitarbeiter: [],
};

export const MANGEL_SOFORT_STUFE = 'gefaehrlich'; // ErinnerungPosten.stufe; stufeLabel → 'Gefährlicher Mangel'
export const MANGEL_SOFORT_VERSUCHE = 2;
export const MANGEL_SOFORT_NACHHOLEN_TAGE = 7;
export const MANGEL_SOFORT_MAX_STUNDE = 30;
export const MANGEL_SOFORT_BEGRUENDUNG =
  'Diese Sofortmeldung gehört zur Organisation des Arbeitsschutzes Ihres Betriebs (§ 16 ArbSchG) und kann nicht abbestellt werden. Empfänger legt der Admin je Bereich fest.';
export const MANGEL_GEMELDET_MIT_MAIL =
  'Mangel gemeldet. Der Verantwortliche erhält sofort eine E-Mail. Bei unmittelbarer Gefahr bitte zusätzlich direkt Bescheid geben.';

/** F-76: Rolle des Melders unbekannt (ohne Sitzung erfasst, Mitgliedschaft fehlt). */
export const MELDER_UNBEKANNT = 'Mitglied des Betriebs';
/** F-76: Rolle statt Name in der Sofortmail. */
export const MELDER_ROLLE_LABEL: Record<Rolle, string> = {
  admin: 'Admin',
  sifa: 'Sifa',
  verantwortlicher: 'Verantwortliche/r',
  pruefer: 'Prüfer/in',
  mitarbeiter: 'Mitarbeiter/in',
};

// ===================== I4e: Gerätelebenszyklus (F-79–F-85, §17.1 Teil C) =====================

export const AUSGEMUSTERT_FEHLER = 'Das Gerät ist ausgemustert.';
export const AUSMUSTERUNG_BESTAETIGUNG = 'Das Gerät wird nicht mehr verwendet. Nachweise und Verlauf bleiben erhalten.';
export const AUFBEWAHRUNG_MAX_JAHRE = 30;
export const AUFBEWAHRUNG_HINWEIS =
  'Readyloop löscht keine Nachweise. Die Nachfrist dokumentiert, wie lange Sie Nachweise ausgemusterter Geräte mindestens aufbewahren. Eine Löschfunktion folgt erst nach rechtlicher Klärung.';
/** F-82: Anzeige nach Ablauf der Nachfrist (keine Löschfunktion in I4, Q-100). */
export const NACHFRIST_ABGELAUFEN_HINWEIS =
  'Nachfrist abgelaufen – Löschung nach Ihrem Löschkonzept (Funktion folgt nach rechtlicher Klärung)';
/** F-83: Hinweis bei geänderter Bezeichnung oder Inventarnummer. */
export const ETIKETT_NEUDRUCK_HINWEIS = 'Aufkleber zeigen die alten Angaben, bis Sie sie neu drucken.';
/** F-84: Hinweis nach dem Upload einer Betriebsanleitung. */
export const DOKUMENT_HERSTELLERFRIST_HINWEIS =
  'Enthält die Anleitung eine Prüffrist des Herstellers? Diese wirkt nur, wenn sie an der Prüfart als Herstellerfrist eingetragen und freigegeben ist.';

export interface LebenszyklusFolgen {
  zuordnungLoesen: boolean;
  uebernahmeBeenden: boolean;
  offeneMaengel: number;
  offeneAnlaesse: number;
}

export interface Ausmusterung {
  am: IsoDate | null; // null = vor I4e ausgemustert, Zeitpunkt unbekannt (Aufbewahrung dann unbegrenzt)
  grund: string;
  aufbewahrungBis: IsoDate | 'unbegrenzt';
  nachfristAbgelaufen: boolean;
}

export const STAMMDATEN_FELDER = ['bezeichnung', 'inventarnummer', 'hersteller', 'typ', 'seriennummer', 'baujahr', 'einsatzort', 'kategorie'] as const;
export type StammdatenFeld = (typeof STAMMDATEN_FELDER)[number];
export const STAMMDATEN_FELD_LABEL: Record<StammdatenFeld, string> = {
  bezeichnung: 'Bezeichnung',
  inventarnummer: 'Inventarnummer',
  hersteller: 'Hersteller',
  typ: 'Typ',
  seriennummer: 'Seriennummer',
  baujahr: 'Baujahr',
  einsatzort: 'Einsatzort',
  kategorie: 'Kategorie',
};

export interface StammdatenAenderung {
  feld: StammdatenFeld;
  alt: string | number | null;
  neu: string | number | null;
}

export interface AufbewahrungEinstellung {
  organisationId: Id;
  jahre: number | null; // null = unbegrenzt
  geaendertVon: Id | null;
  geaendertVonName: string | null;
  geaendertAm: IsoDateTime | null;
}

export const DOKUMENT_ARTEN = ['betriebsanleitung'] as const;
export type DokumentArt = (typeof DOKUMENT_ARTEN)[number];
export const DOKUMENT_ART_LABEL: Record<DokumentArt, string> = { betriebsanleitung: 'Betriebsanleitung' };
export const DOKUMENT_MAX_BYTES = 10 * 1024 * 1024;
export const DOKUMENT_MAX_JE_GERAET = 10;
/** Q-104: Vercel begrenzt Anfragen und Antworten auf 4,5 MB. Ohne signierten Direkt-Upload (eigenes Paket) erreichen
 *  größere Dateien dort den Server nicht. Gilt für Nachweise und Dokumente; Demo und andere Hosts unverändert. */
export const HOSTING_UPLOAD_GRENZE_BYTES = 4.5 * 1024 * 1024;
export const HOSTING_UPLOAD_HINWEIS =
  'Die Datei ist größer als 4,5 MB. Auf dem aktuellen Hosting sind größere Uploads noch nicht möglich. Bitte die PDF verkleinern (z. B. „Als PDF speichern“ mit geringerer Auflösung).';

export interface GeraetDokument {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  art: DokumentArt;
  titel: string;
  dateiname: string;
  groesse: number;
  sha256: string;
  hochgeladenVon: Id;
  hochgeladenVonName: string;
  hochgeladenAm: IsoDateTime;
}

// ===================== Inkrement 5 =====================
// ---------- Teil A: Foto zum Mangel (F-94, F-95) ----------
export const MANGEL_FOTO_MAX_JE_MANGEL = 3;
export const MANGEL_FOTO_MAX_BYTES = 4 * 1024 * 1024;
export const MANGEL_FOTO_MAX_ANFRAGE_BYTES = 4 * 1024 * 1024;
export const MANGEL_FOTO_MAX_KANTE = 1600; // Browser-Verkleinerung
export const MANGEL_FOTO_JPEG_QUALITAET = [0.8, 0.7] as const; // zweite Stufe über MANGEL_FOTO_ZIEL_BYTES
export const MANGEL_FOTO_ZIEL_BYTES = 1.5 * 1024 * 1024;
export const MANGEL_FOTO_MIN_PX = 32;
export const MANGEL_FOTO_MAX_PX = 10_000;
export const MANGEL_FOTO_MAX_MEGAPIXEL = 40;
export const MANGEL_FOTO_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type MangelFotoMime = (typeof MANGEL_FOTO_MIME)[number];
export const MANGEL_FOTO_HINWEIS = 'Nur den Schaden fotografieren – keine Personen, Gesichter, Namensschilder oder Kennzeichen.';
export const MANGEL_FOTO_TEXTE = {
  format: 'Nur Fotos im Format JPEG, PNG oder WebP.',
  heic: 'Dieses Fotoformat kann der Browser nicht öffnen. Bitte als JPEG aufnehmen (iPhone: Einstellungen › Kamera › Formate › Maximale Kompatibilität).',
  beschaedigt: 'Das Foto ist beschädigt.',
  abmessung: 'Das Foto ist zu klein oder zu groß (32 bis 10 000 Pixel je Seite).',
  zuGross: 'Ein Foto ist größer als 4 MB. Bitte ein kleineres Foto wählen oder JavaScript aktivieren.',
  anfrageZuGross: 'Die Fotos sind zusammen größer als 4 MB. Bitte weniger oder kleinere Fotos wählen.',
  zuViele: 'Höchstens 3 Fotos.',
  nichtGespeichert: 'Mangel gemeldet. Das Foto konnte nicht gespeichert werden.',
  entfernenGrund: 'Bitte einen Grund mit 10 bis 500 Zeichen angeben.',
  /** F-95: Zeile ist als entfernt markiert, die Datei liegt aber noch im Speicher (Löschen gescheitert). */
  dateiNichtGeloescht: 'Datei konnte nicht gelöscht werden, bitte erneut versuchen.',
  dateiGeloescht: 'Datei gelöscht.',
} as const;

export interface MangelFoto {
  id: Id;
  organisationId: Id;
  geraetId: Id;
  mangelId: Id;
  mime: MangelFotoMime;
  groesse: number; // Bytes nach Bereinigung
  sha256: string;
  breite: number;
  hoehe: number;
  hochgeladenVon: Id;
  hochgeladenVonName: string;
  hochgeladenAm: IsoDateTime;
  entferntAm: IsoDateTime | null;
  entferntVonName: string | null;
  entferntGrund: string | null;
  /** Datei im Speicher gelöscht (nur bei entfernten Fotos). entfernt, aber null = Löschen noch offen. */
  dateiGeloeschtAm: IsoDateTime | null;
}

export interface MangelFotoAnsicht {
  id: Id;
  nr: number; // 1..n nach hochgeladenAm
  url: string | null; // '/api/maengel/fotos/{id}', null wenn entfernt
  breite: number;
  hoehe: number;
  hochgeladenAm: IsoDateTime;
  hochgeladenVonName: string | null; // null für PRF (F-95: Prüfer sehen keine Namen)
  /** dateiNichtGeloescht: Zeile entfernt, Datei noch im Speicher → Hinweis und erneuter Versuch (nur ADM). */
  entfernt: { am: IsoDateTime; vonName: string | null; grund: string; dateiNichtGeloescht: boolean } | null;
}

// ---------- Teil B: PWA und Offline (F-89–F-93) ----------
export const OFFLINE_ABLAUF_TAGE = 7;
export const OFFLINE_FRISCH_STUNDEN = 12;
export const OFFLINE_MAX_QR_SEITEN = 20;
export const OFFLINE_NETZ_TIMEOUT_MS = 6_000;
export const OFFLINE_CACHE_DATEN = 'readyloop-daten-v1';
export const OFFLINE_CACHE_SHELL_PRAEFIX = 'readyloop-shell-';
export const OFFLINE_SEITE = '/offline';
/** Schlüssel-URLs der synthetischen Cache-Einträge: `${OFFLINE_DATEN_URL}meine-geraete`, `${OFFLINE_DATEN_URL}g/{token}`, `${OFFLINE_DATEN_URL}schluessel`. Nie vom Server ausgeliefert. */
export const OFFLINE_DATEN_URL = '/__readyloop-offline/';

export interface OfflineNachweis {
  pruefart: string;
  pruefdatum: IsoDate | null; // null = unbekannt
  ergebnis: PruefErgebnis | null; // ohne Prüfername (Q-122)
}

export interface OfflineGeraet {
  bezeichnung: string;
  inventarnummer: string | null;
  kategorie: GeraeteKategorie;
  betriebsstatus: Betriebsstatus;
  aussagen: KompaktAussagen; // aus kompaktAussagen(kern), unverändert
  naechsteFaelligkeit: IsoDate | null;
  nachweise: OfflineNachweis[];
  bezug: 'zugeordnet' | 'uebernommen' | null; // nur art 'meine_geraete'
}

export interface OfflineSchnappschuss {
  version: 1;
  art: 'meine_geraete' | 'qr';
  schluessel: string; // offlineSchluessel(sitzung)
  token: string | null; // nur art 'qr'
  stand: IsoDateTime; // Serverzeit der Berechnung
  organisationName: string;
  eintraege: OfflineGeraet[]; // art 'qr': genau 1
}

export type OfflineNutzungGrund = KompaktNutzungGrund | 'veraltet';

export interface OfflineAnzeige {
  nutzung: Nutzung; // nach F-92; nie 'verwendbar', wenn veraltet
  nutzungGrund: OfflineNutzungGrund | null;
  texte: KompaktTexte; // nutzung-Text enthält bei verwendbar „laut Stand HH:MM Uhr“
  zusatz: string | null; // „Seitdem gemeldete Mängel sind nicht berücksichtigt.“ bzw. null
  standText: string; // „Stand von 02.12.2026, 08:00 Uhr“
  veraltet: boolean;
  zeitlichUeberfaellig: boolean; // Regel 3
}

export const OFFLINE_TEXTE = {
  band: 'Offline',
  keineAktionen: 'Übernehmen, Zurückgeben und Mangel melden brauchen eine Verbindung.',
  veraltet: 'Aktueller Stand unbekannt – vor Nutzung Verantwortlichen fragen',
  seitdem: 'Seitdem gemeldete Mängel sind nicht berücksichtigt.',
  ohneName: 'Prüfername und vollständiger Nachweis nur mit Verbindung.',
  keineDatenQr:
    'Für dieses Gerät liegen auf diesem Gerät keine gespeicherten Daten vor. Ohne Verbindung ist keine Aussage zur Verwendbarkeit möglich. Prüfplakette auf dem Aufkleber beachten; im Zweifel nicht verwenden und Verantwortlichen fragen.',
  keineDatenMeine: 'Keine gespeicherten Daten. Bitte mit Verbindung öffnen.',
  keineVerbindung: 'Keine Verbindung. Nichts wurde gespeichert. Bitte erneut senden, sobald Sie Netz haben.',
  /** Netzfehler während des Sendens: Die Anfrage kann den Server erreicht haben. */
  verbindungUnterbrochen: 'Verbindung unterbrochen. Möglicherweise nicht gespeichert – bitte prüfen, bevor Sie erneut senden.',
  gefahr: 'Bei Gefahr: Gerät nicht verwenden und den Verantwortlichen sofort ansprechen.',
} as const;

// ---------- Teil C: NFC (F-86–F-88) ----------
export const NFC_NTAG213_NUTZBYTES = 144;
export const NFC_CSV_KOPF = ['Inventarnummer', 'Bezeichnung', 'URL'] as const;
export const NFC_BESTELLHINWEIS: readonly string[] = [
  'Chip NTAG213 genügt (144 Byte); NTAG215 oder NTAG216 gehen ebenfalls.',
  'An Metallgeräten „On-Metal“-Aufkleber mit Ferritschicht verwenden.',
  'Je Aufkleber ein NDEF-Datensatz vom Typ URI mit der URL aus der Liste.',
  'Nach dem Beschreiben schreibschützen lassen.',
  'QR-Code und Kurz-URL zusätzlich aufdrucken.',
  'Beständigkeit gegen Öl, Reinigungsmittel, UV und Temperatur beim Lieferanten erfragen.',
];
export const NFC_PRUEF_ERGEBNISSE = ['passt', 'alte_adresse', 'fremd', 'leer'] as const;
export type NfcPruefErgebnis = (typeof NFC_PRUEF_ERGEBNISSE)[number];
export const NFC_PRUEF_TEXT: Record<NfcPruefErgebnis, string> = {
  passt: 'Der Aufkleber gehört zu diesem Gerät.',
  alte_adresse: 'Der Aufkleber zeigt auf eine alte oder andere Geräte-Adresse – neu beschreiben oder ersetzen.',
  fremd: 'Kein Readyloop-Aufkleber.',
  leer: 'Der Aufkleber ist leer.',
};
export const NFC_ERNEUERN_HINWEIS =
  'Ein NFC-Aufkleber an diesem Gerät zeigt danach ebenfalls auf die alte Adresse und muss neu beschrieben oder – wenn schreibgeschützt – ersetzt werden.';
export const NFC_OHNE_WEB_NFC =
  'NFC-Aufkleber beschreiben Sie mit einer NFC-App oder lassen sie beim Lieferanten beschreiben (URL-Liste unter Etiketten).';


// ---------- Geräte-Vorschlag durch Mitarbeiter ----------

export const GERAET_VORSCHLAG_STATUS = ['offen', 'angenommen', 'abgelehnt'] as const;
export type GeraetVorschlagStatus = (typeof GERAET_VORSCHLAG_STATUS)[number];

export interface GeraetVorschlag {
  id: Id;
  organisationId: Id;
  bereichId: Id;
  bezeichnung: string;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  inventarnummer: string | null;
  /** Typenschild-Foto (bereinigt, ohne EXIF/GPS); null = kein Foto. */
  foto: { mime: MangelFotoMime; groesse: number; sha256: string; breite: number; hoehe: number } | null;
  vorgeschlagenVon: Id;
  vorgeschlagenVonName: string;
  vorgeschlagenAm: IsoDateTime;
  status: GeraetVorschlagStatus;
  /** Nur bei status 'angenommen'. */
  geraetId: Id | null;
  entschiedenVon: Id | null;
  entschiedenVonName: string | null;
  entschiedenAm: IsoDateTime | null;
  /** Nur bei 'abgelehnt', optional. */
  ablehnGrund: string | null;
}

export const GERAET_VORSCHLAG_TEXTE = {
  keinRecht: 'Keine Berechtigung, Geräte vorzuschlagen.',
  keinRechtEntscheiden: 'Keine Berechtigung, Vorschläge zu entscheiden.',
  nichtGefunden: 'Vorschlag nicht gefunden.',
  bereitsEntschieden: 'Der Vorschlag wurde bereits entschieden.',
  einFoto: 'Bitte höchstens ein Foto wählen.',
  inventarnummerVergeben: 'Inventarnummer bereits vergeben.',
} as const;
