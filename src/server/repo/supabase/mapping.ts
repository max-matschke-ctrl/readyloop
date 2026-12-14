// Mapping Postgres (snake_case) ↔ Vertrag (BE-13). Reine Funktionen, ohne Supabase-Abhängigkeit.
import { istStandard } from '@/domain/erinnerungen';
import { AUSGEMUSTERT_FEHLER } from '@/domain/types';
import type {
  MangelFoto,
  GeraetVorschlag,
  GeraetVorschlagStatus,
  MangelFotoMime,
  Anlass,
  AufbewahrungEinstellung,
  GeraetDokument,
  StammdatenFeld,
  Benutzer,
  ErinnerungEinstellung,
  ErinnerungLauf,
  ErinnerungPosten,
  MailVersand,
  Rolle,
  Bereich,
  Ereignis,
  FestgelegteFrist,
  GbuDokument,
  Geraet,
  GeraetImport,
  KiEinstellung,
  GeraetPruefart,
  GeraetToken,
  KatalogEintrag,
  Mangel,
  Mitgliedschaft,
  Nachweis,
  Organisation,
  Uebernahme,
} from '@/domain/types';
import type { ImportBestand, ImportGeraetAnlage } from '@/domain/import';
import type { ExportProtokollDaten, KurzRohdaten, ProtokollRohdaten, StatusRohdaten, TokenRohdaten, UebernahmeVerlaufEintrag } from '../types';

// ---------- Zeilentypen (Spalten wie in den Migrationen) ----------

export interface OrganisationZeile { id: string; name: string; bg: string | null }
export interface BereichZeile { id: string; organisation_id: string; standort_id: string; name: string; einsatzort: Bereich['einsatzort'] }
export interface MitgliedschaftZeile {
  id: string;
  organisation_id: string;
  benutzer_id: string;
  anzeigename: string;
  email: string;
  rolle: Mitgliedschaft['rolle'];
  aktiv: boolean;
  pruefer_typen: Mitgliedschaft['prueferTypen'];
}
/** Lesbare Spalten für Mitglieder: email nur über RPC mitglied_emails (Admins, Befund I2-5). */
export type MitgliedschaftLeseZeile = Omit<MitgliedschaftZeile, 'email'>;
export interface KatalogZeile {
  id: string;
  schluessel: string;
  version: number;
  geraetegruppe: string;
  geraetegruppe_label: string;
  pruefart: string;
  einsatzort: KatalogEintrag['einsatzort'];
  intervall_monate: number | null;
  stufe: KatalogEintrag['stufe'];
  fundstelle: string;
  quelle_url: string;
  pruefer_typen: KatalogEintrag['prueferTypen'];
  hinweis: string | null;
  freigabestatus: KatalogEintrag['freigabestatus'];
  freigegeben_von: string | null;
  freigegeben_am: string | null;
}
export interface GeraetZeile {
  id: string;
  organisation_id: string;
  bereich_id: string;
  bezeichnung: string;
  inventarnummer: string | null;
  geraetegruppe: string;
  kategorie: Geraet['kategorie'];
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  baujahr: number | null;
  einsatzort: Geraet['einsatzort'];
  betriebsstatus: Geraet['betriebsstatus'];
  angelegt_am: string;
  zugeordnet_an: string | null;
  import_id?: string | null; // I4a (BE-35): gelesen über SPALTEN.geraet; optional für ältere Testzeilen
  ausgemustert_am?: string | null; // I4e (BE-56): nur lesen; gesetzt/geleert nur über RPCs
  ausgemustert_grund?: string | null;
}
export interface FristSpalten {
  frist_monate: number | null;
  frist_quelle: FestgelegteFrist['quelle'] | null;
  frist_stufe: FestgelegteFrist['stufe'] | null;
  frist_fundstelle: string | null;
  frist_quelle_url: string | null;
  frist_katalog_eintrag_id: string | null;
  frist_katalog_version: number | null;
  frist_begruendung: string | null;
}
export interface PruefartZeile extends FristSpalten {
  id: string;
  organisation_id: string;
  geraet_id: string;
  katalog_schluessel: string | null;
  bezeichnung: string;
  herstellerfrist_monate: number | null;
  herstellerfrist_quelle: string | null;
  frist_freigegeben_von: string | null;
  frist_freigegeben_von_name: string | null;
  frist_freigegeben_am: string | null;
  letzte_pruefung: string | null;
  letzte_pruefung_herkunft: GeraetPruefart['letztePruefungHerkunft'];
  zugewiesener_pruefer_id: string | null;
  gbu_dokument_titel: string | null;
  gbu_dokument_url: string | null;
}
export interface NachweisZeile {
  id: string;
  organisation_id: string;
  geraet_id: string;
  geraet_pruefart_id: string;
  pruefdatum: string;
  ergebnis: Nachweis['ergebnis'];
  pruefumfang: string;
  pruefer_name: string;
  pruefer_benutzer_id: string | null;
  unterschrift_im_pdf: boolean;
  pdf_pfad: string;
  pdf_dateiname: string;
  pdf_sha256: string;
  frist_empfehlung_monate: number | null;
  erfasst_von: string;
  erfasst_am: string;
}
export interface EreignisZeile {
  id: string;
  organisation_id: string;
  geraet_id: string | null;
  typ: Ereignis['typ'];
  akteur_id: string | null;
  akteur_name: string;
  zeitpunkt: string;
  daten: Record<string, unknown>;
}
export interface AnlassZeile {
  id: string;
  organisation_id: string;
  geraet_id: string;
  geraet_pruefart_id: string;
  art: Anlass['art'];
  datum: string;
  beschreibung: string;
  erfasst_von: string;
  erfasst_von_name: string;
  erfasst_am: string;
  aufgehoben_von: string | null;
  aufgehoben_von_name: string | null;
  aufgehoben_am: string | null;
  aufhebungsgrund: string | null;
}
export interface MangelZeile {
  id: string;
  organisation_id: string;
  geraet_id: string;
  geraet_pruefart_id: string | null;
  nachweis_id: string | null;
  beschreibung: string;
  schwere: Mangel['schwere'];
  termin: string;
  status: Mangel['status'];
  verantwortlich_id: string | null;
  erfasst_von: string;
  erfasst_von_name: string;
  erfasst_am: string;
  kenntnis_von: string | null;
  kenntnis_von_name: string | null;
  kenntnis_am: string | null;
  behoben_am: string | null;
  behoben_durch: string | null;
  behebung: string | null;
  behebung_erfasst_von: string | null;
  behebung_erfasst_von_name: string | null;
  behebung_erfasst_am: string | null;
}

// I3M
export interface GeraetTokenZeile {
  id: string;
  organisation_id: string;
  geraet_id: string;
  token: string;
  aktiv: boolean;
  erstellt_am: string;
  deaktiviert_am: string | null;
}
export interface UebernahmeZeile {
  id: string;
  organisation_id: string;
  geraet_id: string;
  benutzer_id: string | null;
  benutzer_name: string | null;
  von: string;
  bis: string | null;
  ende_art: Uebernahme['endeArt'];
  beendet_von: string | null;
}
/** JSON aus app.geraet_status_json (geraet_oeffentlich, ma_kurzansichten), snake_case, ohne interne IDs (F-24). */
export interface StatusRohJson {
  geraet: {
    bezeichnung: string;
    inventarnummer: string | null;
    hersteller: string | null;
    typ: string | null;
    kategorie: Geraet['kategorie'];
    betriebsstatus: Geraet['betriebsstatus'];
  };
  pruefarten: {
    nr: number;
    bezeichnung: string;
    letzte_pruefung: string | null;
    letzte_pruefung_herkunft: GeraetPruefart['letztePruefungHerkunft'];
    frist: { monate: number; quelle: FestgelegteFrist['quelle']; stufe: FestgelegteFrist['stufe']; fundstelle: string } | null;
  }[];
  nachweise: {
    pruefart_nr: number;
    pruefdatum: string;
    ergebnis: Nachweis['ergebnis'];
    erfasst_am: string;
    pruefer_name: string | null;
  }[];
  anlaesse: { pruefart_nr: number; datum: string; erfasst_am: string; aufgehoben_am: string | null }[];
  offene_maengel: { schwere: Mangel['schwere'] }[];
}
export interface KurzRohJson extends StatusRohJson {
  geraet_id: string;
  bereich_name: string;
  zugeordnet_mir: boolean;
  offene_uebernahme: { von_mir: boolean; seit: string | null } | null;
}
/** geraet_id/gleiche_organisation nur für aktive Mitglieder der Geräte-Organisation. */
export interface TokenRohJson extends StatusRohJson {
  organisation_name: string;
  geraet_id?: string;
  gleiche_organisation?: boolean;
}
/** Zeile aus RPC uebernahmen_verlauf (ohne beendet_von). */
export type UebernahmeVerlaufZeile = Omit<UebernahmeZeile, 'beendet_von'>;

/** Spaltenlisten für select() – nur benötigte Spalten. */
export const SPALTEN = {
  organisation: 'id, name, bg',
  bereich: 'id, organisation_id, standort_id, name, einsatzort',
  mitgliedschaft: 'id, organisation_id, benutzer_id, anzeigename, rolle, aktiv, pruefer_typen', // ohne email (nur Admin, RPC)
  katalog:
    'id, schluessel, version, geraetegruppe, geraetegruppe_label, pruefart, einsatzort, intervall_monate, stufe, fundstelle, quelle_url, pruefer_typen, hinweis, freigabestatus, freigegeben_von, freigegeben_am',
  geraet:
    'id, organisation_id, bereich_id, bezeichnung, inventarnummer, geraetegruppe, kategorie, hersteller, typ, seriennummer, baujahr, einsatzort, betriebsstatus, angelegt_am, zugeordnet_an, import_id, ausgemustert_am, ausgemustert_grund',
  pruefart:
    'id, organisation_id, geraet_id, katalog_schluessel, bezeichnung, herstellerfrist_monate, herstellerfrist_quelle, frist_monate, frist_quelle, frist_stufe, frist_fundstelle, frist_quelle_url, frist_katalog_eintrag_id, frist_katalog_version, frist_begruendung, frist_freigegeben_von, frist_freigegeben_von_name, frist_freigegeben_am, letzte_pruefung, letzte_pruefung_herkunft, zugewiesener_pruefer_id, gbu_dokument_titel, gbu_dokument_url',
  nachweis:
    'id, organisation_id, geraet_id, geraet_pruefart_id, pruefdatum, ergebnis, pruefumfang, pruefer_name, pruefer_benutzer_id, unterschrift_im_pdf, pdf_pfad, pdf_dateiname, pdf_sha256, frist_empfehlung_monate, erfasst_von, erfasst_am',
  ereignis: 'id, organisation_id, geraet_id, typ, akteur_id, akteur_name, zeitpunkt, daten',
  anlass:
    'id, organisation_id, geraet_id, geraet_pruefart_id, art, datum, beschreibung, erfasst_von, erfasst_von_name, erfasst_am, aufgehoben_von, aufgehoben_von_name, aufgehoben_am, aufhebungsgrund',
  mangel:
    'id, organisation_id, geraet_id, geraet_pruefart_id, nachweis_id, beschreibung, schwere, termin, status, verantwortlich_id, erfasst_von, erfasst_von_name, erfasst_am, kenntnis_von, kenntnis_von_name, kenntnis_am, behoben_am, behoben_durch, behebung, behebung_erfasst_von, behebung_erfasst_von_name, behebung_erfasst_am',
  token: 'id, organisation_id, geraet_id, token, aktiv, erstellt_am, deaktiviert_am',
  uebernahme: 'id, organisation_id, geraet_id, benutzer_id, benutzer_name, von, bis, ende_art, beendet_von',
} as const;

// ---------- Hilfen ----------

/** Postgres-timestamptz ('2026-11-19 08:30:00+00' o. ä.) → ISO 8601 UTC mit Millisekunden. */
export function isoZeit(wert: string): string {
  const d = new Date(wert);
  if (Number.isNaN(d.getTime())) throw new Error(`Ungültiger Zeitpunkt: ${wert}`);
  return d.toISOString();
}
const isoZeitOderNull = (w: string | null) => (w === null ? null : isoZeit(w));
/** date-Spalten kommen als 'YYYY-MM-DD'; Sicherheitshalber kürzen. */
const datum = (w: string) => w.slice(0, 10);
const datumOderNull = (w: string | null) => (w === null ? null : datum(w));

/** Pfad im Bucket 'nachweise' (Prüfart im Pfad, damit Storage-RLS pro Prüfart greift). */
export function nachweisPfad(n: Pick<Nachweis, 'organisationId' | 'geraetId' | 'geraetPruefartId' | 'id'>): string {
  return `${n.organisationId}/${n.geraetId}/${n.geraetPruefartId}/${n.id}.pdf`;
}

// ---------- Stammdaten ----------

export const zuOrganisation = (z: OrganisationZeile): Organisation => ({ id: z.id, name: z.name, bg: z.bg });

export const zuBereich = (z: BereichZeile): Bereich => ({
  id: z.id,
  organisationId: z.organisation_id,
  standortId: z.standort_id,
  name: z.name,
  einsatzort: z.einsatzort,
});
export const vonBereich = (b: Bereich): BereichZeile => ({
  id: b.id,
  organisation_id: b.organisationId,
  standort_id: b.standortId,
  name: b.name,
  einsatzort: b.einsatzort,
});

export function zuMitgliedschaft(z: MitgliedschaftLeseZeile, bereichIds: string[]): Mitgliedschaft {
  return {
    id: z.id,
    organisationId: z.organisation_id,
    benutzerId: z.benutzer_id,
    rolle: z.rolle,
    bereichIds: z.rolle === 'verantwortlicher' ? [...bereichIds].sort() : [],
    prueferTypen: z.rolle === 'pruefer' ? [...(z.pruefer_typen ?? [])] : [],
    aktiv: z.aktiv,
  };
}
export function vonMitgliedschaft(m: Mitgliedschaft, b: Benutzer): MitgliedschaftZeile {
  return {
    id: m.id,
    organisation_id: m.organisationId,
    benutzer_id: m.benutzerId,
    anzeigename: b.name,
    email: b.email,
    rolle: m.rolle,
    aktiv: m.aktiv,
    pruefer_typen: [...m.prueferTypen],
  };
}
/**
 * Benutzer im Kontext einer Organisation: Name = anzeigename (F-8). E-Mail nur für Admins (mitglied_emails),
 * sonst '' (Befund I2-5).
 */
export const zuBenutzer = (z: Pick<MitgliedschaftZeile, 'benutzer_id' | 'anzeigename'>, email = ''): Benutzer => ({
  id: z.benutzer_id,
  name: z.anzeigename,
  email,
});

export const zuKatalog = (z: KatalogZeile): KatalogEintrag => ({
  id: z.id,
  schluessel: z.schluessel,
  version: z.version,
  geraetegruppe: z.geraetegruppe,
  geraetegruppeLabel: z.geraetegruppe_label,
  pruefart: z.pruefart,
  einsatzort: z.einsatzort,
  intervallMonate: z.intervall_monate,
  stufe: z.stufe,
  fundstelle: z.fundstelle,
  quelleUrl: z.quelle_url,
  prueferTypen: [...z.pruefer_typen],
  hinweis: z.hinweis,
  freigabestatus: z.freigabestatus,
  freigegebenVon: z.freigegeben_von,
  freigegebenAm: datumOderNull(z.freigegeben_am),
});

// ---------- Geräte, Prüfarten ----------

export const zuGeraet = (z: GeraetZeile): Geraet => ({
  id: z.id,
  organisationId: z.organisation_id,
  bereichId: z.bereich_id,
  bezeichnung: z.bezeichnung,
  inventarnummer: z.inventarnummer,
  geraetegruppe: z.geraetegruppe,
  kategorie: z.kategorie,
  hersteller: z.hersteller,
  typ: z.typ,
  seriennummer: z.seriennummer,
  baujahr: z.baujahr,
  einsatzort: z.einsatzort,
  betriebsstatus: z.betriebsstatus,
  angelegtAm: isoZeit(z.angelegt_am),
  zugeordnetAn: z.zugeordnet_an ?? null,
  importId: z.import_id ?? null,
  ausgemustertAm: z.ausgemustert_am ? isoZeit(z.ausgemustert_am) : null,
  ausgemustertGrund: z.ausgemustert_grund ?? null,
});
export const vonGeraet = (g: Geraet): GeraetZeile => ({
  id: g.id,
  organisation_id: g.organisationId,
  bereich_id: g.bereichId,
  bezeichnung: g.bezeichnung,
  inventarnummer: g.inventarnummer,
  geraetegruppe: g.geraetegruppe,
  kategorie: g.kategorie,
  hersteller: g.hersteller,
  typ: g.typ,
  seriennummer: g.seriennummer,
  baujahr: g.baujahr,
  einsatzort: g.einsatzort,
  betriebsstatus: g.betriebsstatus,
  angelegt_am: g.angelegtAm,
  zugeordnet_an: g.zugeordnetAn,
  import_id: g.importId,
});

/** Frist-Snapshot aus den Spalten; null, solange nicht freigegeben. */
export function zuFrist(z: PruefartZeile): FestgelegteFrist | null {
  if (z.frist_monate === null || z.frist_quelle === null || z.frist_stufe === null || z.frist_fundstelle === null) return null;
  return {
    monate: z.frist_monate,
    quelle: z.frist_quelle,
    stufe: z.frist_stufe,
    fundstelle: z.frist_fundstelle,
    quelleUrl: z.frist_quelle_url,
    katalogEintragId: z.frist_katalog_eintrag_id,
    katalogVersion: z.frist_katalog_version,
    begruendung: z.frist_begruendung,
    freigegebenVon: z.frist_freigegeben_von ?? '',
    freigegebenVonName: z.frist_freigegeben_von_name ?? '',
    freigegebenAm: z.frist_freigegeben_am ? isoZeit(z.frist_freigegeben_am) : '',
  };
}
/** Nur die vom Client schreibbaren Frist-Spalten; Freigabe-Metadaten stempelt der Trigger. */
export function vonFrist(f: FestgelegteFrist | null): FristSpalten {
  return {
    frist_monate: f?.monate ?? null,
    frist_quelle: f?.quelle ?? null,
    frist_stufe: f?.stufe ?? null,
    frist_fundstelle: f?.fundstelle ?? null,
    frist_quelle_url: f?.quelleUrl ?? null,
    frist_katalog_eintrag_id: f?.katalogEintragId ?? null,
    frist_katalog_version: f?.katalogVersion ?? null,
    frist_begruendung: f?.begruendung ?? null,
  };
}

export const zuGbuDokument = (z: Pick<PruefartZeile, 'gbu_dokument_titel' | 'gbu_dokument_url'>): GbuDokument | null =>
  z.gbu_dokument_titel === null ? null : { titel: z.gbu_dokument_titel, url: z.gbu_dokument_url };
export const vonGbuDokument = (d: GbuDokument | null): Pick<PruefartZeile, 'gbu_dokument_titel' | 'gbu_dokument_url'> => ({
  gbu_dokument_titel: d?.titel ?? null,
  gbu_dokument_url: d?.url ?? null,
});

export const zuPruefart = (z: PruefartZeile): GeraetPruefart => ({
  id: z.id,
  organisationId: z.organisation_id,
  geraetId: z.geraet_id,
  katalogSchluessel: z.katalog_schluessel,
  bezeichnung: z.bezeichnung,
  herstellerfristMonate: z.herstellerfrist_monate,
  herstellerfristQuelle: z.herstellerfrist_quelle,
  frist: zuFrist(z),
  letztePruefung: datumOderNull(z.letzte_pruefung),
  letztePruefungHerkunft: z.letzte_pruefung_herkunft,
  zugewiesenerPrueferId: z.zugewiesener_pruefer_id,
  gbuDokument: zuGbuDokument(z),
});
export const vonPruefart = (p: GeraetPruefart): PruefartZeile => ({
  id: p.id,
  organisation_id: p.organisationId,
  geraet_id: p.geraetId,
  katalog_schluessel: p.katalogSchluessel,
  bezeichnung: p.bezeichnung,
  herstellerfrist_monate: p.herstellerfristMonate,
  herstellerfrist_quelle: p.herstellerfristQuelle,
  ...vonFrist(p.frist),
  frist_freigegeben_von: p.frist?.freigegebenVon ?? null,
  frist_freigegeben_von_name: p.frist?.freigegebenVonName ?? null,
  frist_freigegeben_am: p.frist?.freigegebenAm ?? null,
  letzte_pruefung: p.letztePruefung,
  letzte_pruefung_herkunft: p.letztePruefungHerkunft,
  zugewiesener_pruefer_id: p.zugewiesenerPrueferId,
  ...vonGbuDokument(p.gbuDokument),
});

// ---------- Nachweise, Ereignisse ----------

export const zuNachweis = (z: NachweisZeile): Nachweis => ({
  id: z.id,
  organisationId: z.organisation_id,
  geraetId: z.geraet_id,
  geraetPruefartId: z.geraet_pruefart_id,
  pruefdatum: datum(z.pruefdatum),
  ergebnis: z.ergebnis,
  pruefumfang: z.pruefumfang,
  prueferName: z.pruefer_name,
  prueferBenutzerId: z.pruefer_benutzer_id,
  unterschriftImPdf: z.unterschrift_im_pdf,
  pdfDateiname: z.pdf_dateiname,
  pdfSha256: z.pdf_sha256,
  fristEmpfehlungMonate: z.frist_empfehlung_monate,
  erfasstVon: z.erfasst_von,
  erfasstAm: isoZeit(z.erfasst_am),
});
export const vonNachweis = (n: Nachweis): NachweisZeile => ({
  id: n.id,
  organisation_id: n.organisationId,
  geraet_id: n.geraetId,
  geraet_pruefart_id: n.geraetPruefartId,
  pruefdatum: n.pruefdatum,
  ergebnis: n.ergebnis,
  pruefumfang: n.pruefumfang,
  pruefer_name: n.prueferName,
  pruefer_benutzer_id: n.prueferBenutzerId,
  unterschrift_im_pdf: n.unterschriftImPdf,
  pdf_pfad: nachweisPfad(n),
  pdf_dateiname: n.pdfDateiname,
  pdf_sha256: n.pdfSha256,
  frist_empfehlung_monate: n.fristEmpfehlungMonate,
  erfasst_von: n.erfasstVon,
  erfasst_am: n.erfasstAm,
});

export const zuEreignis = (z: EreignisZeile): Ereignis => ({
  id: z.id,
  organisationId: z.organisation_id,
  geraetId: z.geraet_id,
  typ: z.typ,
  akteurId: z.akteur_id ?? '',
  akteurName: z.akteur_name,
  zeitpunkt: isoZeit(z.zeitpunkt),
  daten: z.daten ?? {},
});

// ---------- Anlass, Mangel ----------

export const zuAnlass = (z: AnlassZeile): Anlass => ({
  id: z.id,
  organisationId: z.organisation_id,
  geraetId: z.geraet_id,
  geraetPruefartId: z.geraet_pruefart_id,
  art: z.art,
  datum: datum(z.datum),
  beschreibung: z.beschreibung,
  erfasstVon: z.erfasst_von,
  erfasstVonName: z.erfasst_von_name,
  erfasstAm: isoZeit(z.erfasst_am),
  aufgehobenVon: z.aufgehoben_von,
  aufgehobenVonName: z.aufgehoben_von_name,
  aufgehobenAm: isoZeitOderNull(z.aufgehoben_am),
  aufhebungsgrund: z.aufhebungsgrund,
});
export const vonAnlass = (a: Anlass): AnlassZeile => ({
  id: a.id,
  organisation_id: a.organisationId,
  geraet_id: a.geraetId,
  geraet_pruefart_id: a.geraetPruefartId,
  art: a.art,
  datum: a.datum,
  beschreibung: a.beschreibung,
  erfasst_von: a.erfasstVon,
  erfasst_von_name: a.erfasstVonName,
  erfasst_am: a.erfasstAm,
  aufgehoben_von: a.aufgehobenVon,
  aufgehoben_von_name: a.aufgehobenVonName,
  aufgehoben_am: a.aufgehobenAm,
  aufhebungsgrund: a.aufhebungsgrund,
});

export const zuMangel = (z: MangelZeile): Mangel => ({
  id: z.id,
  organisationId: z.organisation_id,
  geraetId: z.geraet_id,
  geraetPruefartId: z.geraet_pruefart_id,
  nachweisId: z.nachweis_id,
  beschreibung: z.beschreibung,
  schwere: z.schwere,
  termin: datum(z.termin),
  status: z.status,
  verantwortlichId: z.verantwortlich_id,
  erfasstVon: z.erfasst_von,
  erfasstVonName: z.erfasst_von_name,
  erfasstAm: isoZeit(z.erfasst_am),
  kenntnisVon: z.kenntnis_von,
  kenntnisVonName: z.kenntnis_von_name,
  kenntnisAm: isoZeitOderNull(z.kenntnis_am),
  behobenAm: datumOderNull(z.behoben_am),
  behobenDurch: z.behoben_durch,
  behebung: z.behebung,
  behebungErfasstVon: z.behebung_erfasst_von,
  behebungErfasstVonName: z.behebung_erfasst_von_name,
  behebungErfasstAm: isoZeitOderNull(z.behebung_erfasst_am),
});
export const vonMangel = (m: Mangel): MangelZeile => ({
  id: m.id,
  organisation_id: m.organisationId,
  geraet_id: m.geraetId,
  geraet_pruefart_id: m.geraetPruefartId,
  nachweis_id: m.nachweisId,
  beschreibung: m.beschreibung,
  schwere: m.schwere,
  termin: m.termin,
  status: m.status,
  verantwortlich_id: m.verantwortlichId,
  erfasst_von: m.erfasstVon,
  erfasst_von_name: m.erfasstVonName,
  erfasst_am: m.erfasstAm,
  kenntnis_von: m.kenntnisVon,
  kenntnis_von_name: m.kenntnisVonName,
  kenntnis_am: m.kenntnisAm,
  behoben_am: m.behobenAm,
  behoben_durch: m.behobenDurch,
  behebung: m.behebung,
  behebung_erfasst_von: m.behebungErfasstVon,
  behebung_erfasst_von_name: m.behebungErfasstVonName,
  behebung_erfasst_am: m.behebungErfasstAm,
});

// ---------- I3M: Token, Übernahme, Rohdaten der Kurz-/öffentlichen Ansicht ----------

export const zuGeraetToken = (z: GeraetTokenZeile): GeraetToken => ({
  id: z.id,
  organisationId: z.organisation_id,
  geraetId: z.geraet_id,
  token: z.token,
  aktiv: z.aktiv,
  erstelltAm: isoZeit(z.erstellt_am),
  deaktiviertAm: isoZeitOderNull(z.deaktiviert_am),
});
export const vonGeraetToken = (t: GeraetToken): GeraetTokenZeile => ({
  id: t.id,
  organisation_id: t.organisationId,
  geraet_id: t.geraetId,
  token: t.token,
  aktiv: t.aktiv,
  erstellt_am: t.erstelltAm,
  deaktiviert_am: t.deaktiviertAm,
});

export const zuUebernahme = (z: UebernahmeZeile): Uebernahme => ({
  id: z.id,
  organisationId: z.organisation_id,
  geraetId: z.geraet_id,
  benutzerId: z.benutzer_id,
  benutzerName: z.benutzer_name,
  von: isoZeit(z.von),
  bis: isoZeitOderNull(z.bis),
  endeArt: z.ende_art,
  beendetVon: z.beendet_von,
});
export const vonUebernahme = (u: Uebernahme): UebernahmeZeile => ({
  id: u.id,
  organisation_id: u.organisationId,
  geraet_id: u.geraetId,
  benutzer_id: u.benutzerId,
  benutzer_name: u.benutzerName,
  von: u.von,
  bis: u.bis,
  ende_art: u.endeArt,
  beendet_von: u.beendetVon,
});

export const zuUebernahmeVerlauf = (z: UebernahmeVerlaufZeile): UebernahmeVerlaufEintrag => ({
  ...zuUebernahme({ ...z, beendet_von: null }),
  beendetVon: null,
});

function zuStatusRoh(j: StatusRohJson): StatusRohdaten {
  return {
    geraet: {
      bezeichnung: j.geraet.bezeichnung,
      inventarnummer: j.geraet.inventarnummer,
      hersteller: j.geraet.hersteller,
      typ: j.geraet.typ,
      kategorie: j.geraet.kategorie,
      betriebsstatus: j.geraet.betriebsstatus,
    },
    pruefarten: (j.pruefarten ?? []).map((p) => ({
      nr: p.nr,
      bezeichnung: p.bezeichnung,
      letztePruefung: datumOderNull(p.letzte_pruefung),
      letztePruefungHerkunft: p.letzte_pruefung_herkunft,
      frist: p.frist ? { monate: p.frist.monate, quelle: p.frist.quelle, stufe: p.frist.stufe, fundstelle: p.frist.fundstelle } : null,
    })),
    nachweise: (j.nachweise ?? []).map((n) => ({
      pruefartNr: n.pruefart_nr,
      pruefdatum: datum(n.pruefdatum),
      ergebnis: n.ergebnis,
      erfasstAm: isoZeit(n.erfasst_am),
      prueferName: n.pruefer_name,
    })),
    anlaesse: (j.anlaesse ?? []).map((a) => ({
      pruefartNr: a.pruefart_nr,
      datum: datum(a.datum),
      erfasstAm: isoZeit(a.erfasst_am),
      aufgehobenAm: isoZeitOderNull(a.aufgehoben_am),
    })),
    offeneMaengel: (j.offene_maengel ?? []).map((m) => ({ schwere: m.schwere })),
  };
}
function vonStatusRoh(r: StatusRohdaten): StatusRohJson {
  return {
    geraet: {
      bezeichnung: r.geraet.bezeichnung,
      inventarnummer: r.geraet.inventarnummer,
      hersteller: r.geraet.hersteller,
      typ: r.geraet.typ,
      kategorie: r.geraet.kategorie,
      betriebsstatus: r.geraet.betriebsstatus,
    },
    pruefarten: r.pruefarten.map((p) => ({
      nr: p.nr,
      bezeichnung: p.bezeichnung,
      letzte_pruefung: p.letztePruefung,
      letzte_pruefung_herkunft: p.letztePruefungHerkunft,
      frist: p.frist ? { ...p.frist } : null,
    })),
    nachweise: r.nachweise.map((n) => ({
      pruefart_nr: n.pruefartNr,
      pruefdatum: n.pruefdatum,
      ergebnis: n.ergebnis,
      erfasst_am: n.erfasstAm,
      pruefer_name: n.prueferName,
    })),
    anlaesse: r.anlaesse.map((a) => ({
      pruefart_nr: a.pruefartNr,
      datum: a.datum,
      erfasst_am: a.erfasstAm,
      aufgehoben_am: a.aufgehobenAm,
    })),
    offene_maengel: r.offeneMaengel.map((m) => ({ schwere: m.schwere })),
  };
}

export const zuKurzRohdaten = (j: KurzRohJson): KurzRohdaten => ({
  ...zuStatusRoh(j),
  geraetId: j.geraet_id,
  bereichName: j.bereich_name,
  zugeordnetMir: j.zugeordnet_mir === true,
  offeneUebernahme: j.offene_uebernahme
    ? { vonMir: j.offene_uebernahme.von_mir === true, seit: j.offene_uebernahme.von_mir ? isoZeitOderNull(j.offene_uebernahme.seit) : null }
    : null,
});
export const vonKurzRohdaten = (r: KurzRohdaten): KurzRohJson => ({
  ...vonStatusRoh(r),
  geraet_id: r.geraetId,
  bereich_name: r.bereichName,
  zugeordnet_mir: r.zugeordnetMir,
  offene_uebernahme: r.offeneUebernahme ? { von_mir: r.offeneUebernahme.vonMir, seit: r.offeneUebernahme.seit } : null,
});

export const zuTokenRohdaten = (j: TokenRohJson): TokenRohdaten => ({
  ...zuStatusRoh(j),
  organisationName: j.organisation_name,
  eigeneOrganisation: j.gleiche_organisation === true && typeof j.geraet_id === 'string' ? { geraetId: j.geraet_id } : null,
});
export const vonTokenRohdaten = (r: TokenRohdaten): TokenRohJson => ({
  ...vonStatusRoh(r),
  organisation_name: r.organisationName,
  ...(r.eigeneOrganisation ? { geraet_id: r.eigeneOrganisation.geraetId, gleiche_organisation: true } : {}),
});

// ---------- I3: Erinnerungen (BE-28) ----------

export interface ErinnerungEinstellungZeile {
  bereich_id: string;
  organisation_id: string;
  staffel_tage: number[];
  eskalation_verantwortlicher: number;
  eskalation_sifa: number;
  eskalation_admin: number;
  sifa_in_kopie: boolean;
  sifa_empfaenger: string[] | null;
  admin_empfaenger: string[] | null;
  geaendert_von: string | null;
  geaendert_von_name: string | null;
  geaendert_am: string;
}
export interface MailVersandZeile {
  id: string;
  organisation_id: string;
  lauf_id: string | null; // null nur bei art mangel_sofort (I4d)
  lauf_datum: string;
  art: MailVersand['art'];
  empfaenger_benutzer_id: string | null;
  status: MailVersand['status'];
  versuche: number;
  anbieter_id: string | null;
  fehler_code: MailVersand['fehlerCode'];
  posten_anzahl: number;
  erstellt_am: string;
  versendet_am: string | null;
  status_am: string;
}
export interface ErinnerungPostenZeile {
  id: string;
  organisation_id: string;
  versand_id: string;
  schluessel: string;
  art: ErinnerungPosten['art'];
  stufe: string;
  geraet_id: string;
  geraet_pruefart_id: string | null;
  bereich_id: string;
  bezug_datum: string | null;
  rolle: ErinnerungPosten['rolle'];
  empfaenger_benutzer_id: string | null;
  in_summe?: boolean | null; // fehlt bei älteren Antworten → false
  erstellt_am: string;
}
export interface ErinnerungLaufZeile {
  id: string;
  lauf_datum: string;
  ausloeser: ErinnerungLauf['ausloeser'];
  status: ErinnerungLauf['status'];
  gestartet_am: string;
  beendet_am: string | null;
}
/** Antwort der RPC mail_protokoll (maskiert bereits MA-Hinweise, F-41). */
export interface ProtokollJson {
  gesamt: number;
  versand: (MailVersandZeile & { empfaenger_name: string | null; empfaenger_rolle: Rolle | null })[];
  posten: ErinnerungPostenZeile[];
  letzter_lauf: { lauf_datum: string; status: ErinnerungLauf['status']; beendet_am: string | null } | null;
}

export const SPALTEN_I3 = {
  einstellung:
    'bereich_id, organisation_id, staffel_tage, eskalation_verantwortlicher, eskalation_sifa, eskalation_admin, sifa_in_kopie, sifa_empfaenger, admin_empfaenger, geaendert_von, geaendert_von_name, geaendert_am',
  posten:
    'id, organisation_id, versand_id, schluessel, art, stufe, geraet_id, geraet_pruefart_id, bereich_id, bezug_datum, rolle, empfaenger_benutzer_id, in_summe, erstellt_am',
} as const;

export function zuErinnerungEinstellung(z: ErinnerungEinstellungZeile): ErinnerungEinstellung {
  const werte = {
    staffelTage: [...z.staffel_tage],
    eskalationTage: { verantwortlicher: z.eskalation_verantwortlicher, sifa: z.eskalation_sifa, admin: z.eskalation_admin },
    sifaInKopie: z.sifa_in_kopie,
    sifaEmpfaengerIds: z.sifa_empfaenger ? [...z.sifa_empfaenger] : null,
    adminEmpfaengerIds: z.admin_empfaenger ? [...z.admin_empfaenger] : null,
  };
  return {
    organisationId: z.organisation_id,
    bereichId: z.bereich_id,
    ...werte,
    standard: istStandard(werte),
    geaendertVon: z.geaendert_von,
    geaendertVonName: z.geaendert_von_name,
    geaendertAm: isoZeit(z.geaendert_am),
  };
}
export const vonErinnerungEinstellung = (e: ErinnerungEinstellung): ErinnerungEinstellungZeile => ({
  bereich_id: e.bereichId,
  organisation_id: e.organisationId,
  staffel_tage: [...e.staffelTage],
  eskalation_verantwortlicher: e.eskalationTage.verantwortlicher,
  eskalation_sifa: e.eskalationTage.sifa,
  eskalation_admin: e.eskalationTage.admin,
  sifa_in_kopie: e.sifaInKopie,
  sifa_empfaenger: e.sifaEmpfaengerIds ? [...e.sifaEmpfaengerIds] : null,
  admin_empfaenger: e.adminEmpfaengerIds ? [...e.adminEmpfaengerIds] : null,
  geaendert_von: e.geaendertVon,
  geaendert_von_name: e.geaendertVonName,
  geaendert_am: e.geaendertAm ?? new Date(0).toISOString(),
});

export const zuMailVersand = (z: MailVersandZeile): MailVersand => ({
  id: z.id,
  organisationId: z.organisation_id,
  laufId: z.lauf_id,
  laufDatum: datum(z.lauf_datum),
  art: z.art,
  empfaengerBenutzerId: z.empfaenger_benutzer_id,
  status: z.status,
  versuche: z.versuche,
  anbieterId: z.anbieter_id,
  fehlerCode: z.fehler_code,
  postenAnzahl: z.posten_anzahl,
  erstelltAm: isoZeit(z.erstellt_am),
  versendetAm: isoZeitOderNull(z.versendet_am),
  statusAm: isoZeit(z.status_am),
});
export const vonMailVersand = (v: MailVersand): MailVersandZeile => ({
  id: v.id,
  organisation_id: v.organisationId,
  lauf_id: v.laufId,
  lauf_datum: v.laufDatum,
  art: v.art,
  empfaenger_benutzer_id: v.empfaengerBenutzerId,
  status: v.status,
  versuche: v.versuche,
  anbieter_id: v.anbieterId,
  fehler_code: v.fehlerCode,
  posten_anzahl: v.postenAnzahl,
  erstellt_am: v.erstelltAm,
  versendet_am: v.versendetAm,
  status_am: v.statusAm,
});

export const zuErinnerungPosten = (z: ErinnerungPostenZeile): ErinnerungPosten => ({
  id: z.id,
  organisationId: z.organisation_id,
  versandId: z.versand_id,
  schluessel: z.schluessel,
  art: z.art,
  stufe: z.stufe,
  geraetId: z.geraet_id,
  geraetPruefartId: z.geraet_pruefart_id,
  bereichId: z.bereich_id,
  bezugDatum: datumOderNull(z.bezug_datum),
  rolle: z.rolle,
  empfaengerBenutzerId: z.empfaenger_benutzer_id,
  inSumme: z.in_summe === true,
  erstelltAm: isoZeit(z.erstellt_am),
});
export const vonErinnerungPosten = (p: ErinnerungPosten): ErinnerungPostenZeile => ({
  id: p.id,
  organisation_id: p.organisationId,
  versand_id: p.versandId,
  schluessel: p.schluessel,
  art: p.art,
  stufe: p.stufe,
  geraet_id: p.geraetId,
  geraet_pruefart_id: p.geraetPruefartId,
  bereich_id: p.bereichId,
  bezug_datum: p.bezugDatum,
  rolle: p.rolle,
  empfaenger_benutzer_id: p.empfaengerBenutzerId,
  in_summe: p.inSumme,
  erstellt_am: p.erstelltAm,
});

export const zuErinnerungLauf = (z: ErinnerungLaufZeile): ErinnerungLauf => ({
  id: z.id,
  laufDatum: datum(z.lauf_datum),
  ausloeser: z.ausloeser,
  status: z.status,
  gestartetAm: isoZeit(z.gestartet_am),
  beendetAm: isoZeitOderNull(z.beendet_am),
});

export const zuProtokollRohdaten = (j: ProtokollJson): ProtokollRohdaten => ({
  versand: (j.versand ?? []).map((v) => ({ ...zuMailVersand(v), empfaengerName: v.empfaenger_name ?? null, empfaengerRolle: v.empfaenger_rolle ?? null })),
  posten: (j.posten ?? []).map(zuErinnerungPosten),
  gesamt: Number(j.gesamt ?? 0),
  letzterLauf: j.letzter_lauf
    ? { laufDatum: datum(j.letzter_lauf.lauf_datum), status: j.letzter_lauf.status, beendetAm: isoZeitOderNull(j.letzter_lauf.beendet_am) }
    : null,
});
export const vonProtokollRohdaten = (r: ProtokollRohdaten): ProtokollJson => ({
  gesamt: r.gesamt,
  versand: r.versand.map((v) => ({ ...vonMailVersand(v), empfaenger_name: v.empfaengerName, empfaenger_rolle: v.empfaengerRolle })),
  posten: r.posten.map(vonErinnerungPosten),
  letzter_lauf: r.letzterLauf ? { lauf_datum: r.letzterLauf.laufDatum, status: r.letzterLauf.status, beendet_am: r.letzterLauf.beendetAm } : null,
});

// ---------- I4a (BE-35) ----------

export interface GeraetImportZeile {
  id: string;
  organisation_id: string;
  quelle: GeraetImport['quelle'];
  dateiname: string;
  datei_typ: GeraetImport['dateiTyp'];
  datei_groesse: number;
  datei_sha256: string;
  zeilen_gesamt: number;
  angelegt: number;
  erstellt_von: string;
  erstellt_von_name: string;
  erstellt_am: string;
  ki_modell?: string | null; // I4b; ältere Lesezugriffe ohne Spalte → null
}

export const SPALTEN_I4A = {
  geraetImport:
    'id, organisation_id, quelle, dateiname, datei_typ, datei_groesse, datei_sha256, zeilen_gesamt, angelegt, erstellt_von, erstellt_von_name, erstellt_am, ki_modell',
} as const;

export const zuGeraetImport = (z: GeraetImportZeile): GeraetImport => ({
  id: z.id,
  organisationId: z.organisation_id,
  quelle: z.quelle,
  dateiname: z.dateiname,
  dateiTyp: z.datei_typ,
  dateiGroesse: Number(z.datei_groesse),
  dateiSha256: z.datei_sha256,
  zeilenGesamt: Number(z.zeilen_gesamt),
  angelegt: Number(z.angelegt),
  erstelltVon: z.erstellt_von,
  erstelltVonName: z.erstellt_von_name,
  erstelltAm: isoZeit(z.erstellt_am),
  kiModell: z.ki_modell ?? null, // I4b
});
export const vonGeraetImport = (i: GeraetImport): GeraetImportZeile => ({
  id: i.id,
  organisation_id: i.organisationId,
  quelle: i.quelle,
  dateiname: i.dateiname,
  datei_typ: i.dateiTyp,
  datei_groesse: i.dateiGroesse,
  datei_sha256: i.dateiSha256,
  zeilen_gesamt: i.zeilenGesamt,
  angelegt: i.angelegt,
  erstellt_von: i.erstelltVon,
  erstellt_von_name: i.erstelltVonName,
  erstellt_am: i.erstelltAm,
  ki_modell: i.kiModell,
});

/** p_import der RPC geraete_importieren. erstellt_von/_name/_am und angelegt setzt die Datenbank (Trigger, Anzahl). */
export const vonImportKopf = (i: Omit<GeraetImport, 'erstelltVonName' | 'erstelltAm'>) => ({
  id: i.id,
  organisation_id: i.organisationId,
  quelle: i.quelle,
  dateiname: i.dateiname,
  datei_typ: i.dateiTyp,
  datei_groesse: i.dateiGroesse,
  datei_sha256: i.dateiSha256,
  zeilen_gesamt: i.zeilenGesamt,
  ...(i.kiModell !== null ? { ki_modell: i.kiModell } : {}), // I4b: nur bei KI-Quelle (Check in der Datenbank)
});

/** p_geraete[i] der RPC geraete_importieren (snake_case wie geraet_anlegen). Bewusst ohne Frist-Felder (F-55). */
export const vonImportAnlage = (a: ImportGeraetAnlage) => ({
  zeile_nr: a.zeileNr,
  geraet: {
    bereich_id: a.geraet.bereichId,
    bezeichnung: a.geraet.bezeichnung,
    inventarnummer: a.geraet.inventarnummer,
    seriennummer: a.geraet.seriennummer,
    hersteller: a.geraet.hersteller,
    typ: a.geraet.typ,
    baujahr: a.geraet.baujahr,
    kategorie: a.geraet.kategorie,
    geraetegruppe: a.geraet.geraetegruppe,
  },
  pruefarten: a.pruefarten.map((p) => ({
    katalog_schluessel: p.katalogSchluessel,
    bezeichnung: p.bezeichnung,
    herstellerfrist_monate: p.herstellerfristMonate,
    herstellerfrist_quelle: p.herstellerfristQuelle,
    letzte_pruefung: p.letztePruefung,
    letzte_pruefung_herkunft: p.letztePruefungHerkunft,
  })),
});

export interface ImportDublettenJson {
  inventarnummern?: { wert: string; geraet_id: string | null }[] | null;
  seriennummern?: { wert: string; geraet_id: string | null }[] | null;
}
export const zuImportBestand = (j: ImportDublettenJson | null): ImportBestand => ({
  inventarnummern: (j?.inventarnummern ?? []).map((d) => ({ wert: d.wert, geraetId: d.geraet_id ?? null })),
  seriennummern: (j?.seriennummern ?? []).map((d) => ({ wert: d.wert, geraetId: d.geraet_id ?? null })),
});

/** Fehler der RPC geraete_importieren: „Zeile n: …“ → deutsche Meldung mit Zeilennummer (F-54). */
export function importFehlerText(code: string | undefined, nachricht: string | undefined): string {
  const m = /^Zeile (\d+|\?): ([\s\S]*)$/.exec(nachricht ?? '');
  if (!m) return pgFehlerText(code, nachricht);
  const grund = code === '23505' ? 'Inventarnummer ist bereits vergeben.' : pgFehlerText(code, m[2]);
  return `Zeile ${m[1]}: ${grund}`;
}

// ---------- I4b (BE-41) ----------

export interface KiEinstellungZeile {
  organisation_id: string;
  aktiv: boolean;
  zustimmung_version: number | null;
  modell: string | null;
  geaendert_von: string | null;
  geaendert_von_name: string | null;
  geaendert_am: string | null;
}

export const SPALTEN_I4B = {
  kiEinstellung: 'organisation_id, aktiv, zustimmung_version, modell, geaendert_von, geaendert_von_name, geaendert_am',
} as const;

/** Fehlende Zeile → aus (F-58). */
export const kiEinstellungStandard = (organisationId: string): KiEinstellung => ({
  organisationId,
  aktiv: false,
  zustimmungVersion: null,
  modell: null,
  geaendertVon: null,
  geaendertVonName: null,
  geaendertAm: null,
});

export const zuKiEinstellung = (z: KiEinstellungZeile): KiEinstellung => ({
  organisationId: z.organisation_id,
  aktiv: z.aktiv === true,
  zustimmungVersion: z.zustimmung_version === null || z.zustimmung_version === undefined ? null : Number(z.zustimmung_version),
  modell: z.modell ?? null,
  geaendertVon: z.geaendert_von ?? null,
  geaendertVonName: z.geaendert_von_name ?? null,
  geaendertAm: z.geaendert_am ? isoZeit(z.geaendert_am) : null,
});
export const vonKiEinstellung = (e: KiEinstellung): KiEinstellungZeile => ({
  organisation_id: e.organisationId,
  aktiv: e.aktiv,
  zustimmung_version: e.zustimmungVersion,
  modell: e.modell,
  geaendert_von: e.geaendertVon,
  geaendert_von_name: e.geaendertVonName,
  geaendert_am: e.geaendertAm,
});

/** Antwort von ki_aufruf_reservieren: uuid oder null (Limit). */
export const zuKiAufrufId = (daten: unknown): string | null => (typeof daten === 'string' && daten !== '' ? daten : null);

/** Antwort von ki_bekannte_namen: text[]; Leerwerte verworfen. */
export const zuBekannteNamen = (daten: unknown): string[] =>
  Array.isArray(daten) ? daten.filter((n): n is string => typeof n === 'string' && n.trim() !== '').map((n) => n.trim()) : [];

// ---------- Fehler ----------

/** Deutsche Meldung zu Postgres-Fehlercodes. Fachliche Trigger-Meldungen (23514) sind bereits deutsch. */
export function pgFehlerText(code: string | undefined, nachricht?: string): string {
  switch (code) {
    case '23505':
      return nachricht === INVENTARNUMMER_VERGEBEN_TEXT ? nachricht : 'Eintrag bereits vorhanden.';
    case 'P0001':
      return nachricht === AUSGEMUSTERT_FEHLER ? AUSGEMUSTERT_FEHLER : 'Die Eingabe verletzt eine fachliche Regel.';
    case '42501':
      return 'Keine Berechtigung für diese Aktion.';
    case '23514':
      return nachricht && /[äöüÄÖÜß]|\b(Frist|Prüf|Mangel|Anlass|Admin|Mitglied|Termin|Gerät|Bereich)/.test(nachricht)
        ? `${nachricht.replace(/\.$/, '')}.`
        : 'Die Eingabe verletzt eine fachliche Regel.';
    case '23503':
      return 'Bezug nicht gefunden.';
    case 'PGRST116':
      return 'Eintrag nicht gefunden.';
    default:
      return 'Datenbankfehler. Bitte erneut versuchen.';
  }
}

/** Fehler aus dem Supabase-Repository mit deutscher Meldung (Actions zeigen meldung an). */
// ---------- I4c Export (BE-47)

/** Ereignistypen für die Rekonstruktion zum Stichtag (F-67); stammdaten_geaendert (I4e) wie im Demo-Repository. */
export const EXPORT_EREIGNIS_TYPEN = ['frist_freigegeben', 'betriebsstatus_geaendert', 'geraet_verschoben', 'stammdaten_geaendert'] as const;

/** p_daten der RPC export_protokollieren (Schlüssel wie das Ereignis export_erstellt, F-71). */
export function vonExportProtokoll(d: ExportProtokollDaten): Record<string, unknown> {
  return {
    format: d.format,
    stichtag: d.stichtag,
    bereichIds: [...d.bereichIds],
    geraete: d.geraete,
    pruefarten: d.pruefarten,
    nachweise: d.nachweise,
    mitAusgemusterten: d.mitAusgemusterten,
  };
}

/** Namen nur der Verantwortlichen offener/behobener Mängel (nie Melder, F-68); Anzeigename der Mitgliedschaft. */
export function zuExportNamen(
  mitglieder: readonly Pick<MitgliedschaftLeseZeile, 'benutzer_id' | 'anzeigename'>[],
  maengel: readonly Pick<MangelZeile, 'verantwortlich_id'>[],
): Record<string, string> {
  const gesucht = new Set(maengel.map((m) => m.verantwortlich_id).filter((id): id is string => id !== null));
  const namen: Record<string, string> = {};
  for (const m of mitglieder) if (gesucht.has(m.benutzer_id)) namen[m.benutzer_id] = m.anzeigename;
  return namen;
}

export class RepositoryFehler extends Error {
  constructor(
    readonly meldung: string,
    readonly code?: string,
  ) {
    super(`${meldung}${code ? ` (${code})` : ''}`);
    this.name = 'RepositoryFehler';
  }
}

// ---------- I4d: Sofortmeldung (BE-51, RPC mangel_sofort_reservieren aus BE-50) ----------

/** Argumente der RPC: Art/Stufe setzt die Datenbank selbst ('mangel_sofort'/'gefaehrlich'), lauf_id ist immer null. */
export function vonMangelSofortReservierung(versand: MailVersand, posten: ErinnerungPosten[]): { p_versand: Record<string, unknown>; p_posten: Record<string, unknown>[] } {
  if (versand.art !== 'mangel_sofort' || versand.laufId !== null) throw new RepositoryFehler('Nur Sofortmeldungen ohne Lauf.');
  return {
    p_versand: {
      id: versand.id,
      organisation_id: versand.organisationId,
      lauf_id: null,
      lauf_datum: versand.laufDatum,
      art: 'mangel_sofort',
      empfaenger_benutzer_id: versand.empfaengerBenutzerId,
    },
    p_posten: posten.map((p) => ({
      id: p.id,
      organisation_id: p.organisationId,
      schluessel: p.schluessel,
      geraet_id: p.geraetId,
      geraet_pruefart_id: p.geraetPruefartId,
      bereich_id: p.bereichId,
      bezug_datum: p.bezugDatum,
      rolle: p.rolle,
    })),
  };
}

const RESERVIERUNG_ERGEBNISSE = ['ok', 'bereits', 'limit'] as const;
export function zuMangelSofortReservierung(wert: unknown): (typeof RESERVIERUNG_ERGEBNISSE)[number] {
  if (typeof wert === 'string' && (RESERVIERUNG_ERGEBNISSE as readonly string[]).includes(wert)) return wert as (typeof RESERVIERUNG_ERGEBNISSE)[number];
  throw new RepositoryFehler('Unerwartete Antwort der Sofort-Reservierung.');
}

// ---------- I4e Lebenszyklus und Dokumente (BE-59)

/** Meldung der RPC geraet_stammdaten_speichern bei Dublette (23505); gleich INVENTARNUMMER_VERGEBEN im Dienst. */
export const INVENTARNUMMER_VERGEBEN_TEXT = 'Diese Inventarnummer gibt es schon.';

export const DOKUMENT_BUCKET = 'dokumente';

export const SPALTEN_I4E = {
  aufbewahrung: 'organisation_id, nachweis_aufbewahrung_jahre, geaendert_von, geaendert_von_name, geaendert_am',
  dokument: 'id, organisation_id, geraet_id, art, titel, dateiname, groesse, sha256, pfad, hochgeladen_von, hochgeladen_von_name, hochgeladen_am',
} as const;

export interface AufbewahrungZeile {
  organisation_id: string;
  nachweis_aufbewahrung_jahre: number | null;
  geaendert_von: string | null;
  geaendert_von_name: string | null;
  geaendert_am: string | null;
}

export interface GeraetDokumentZeile {
  id: string;
  organisation_id: string;
  geraet_id: string;
  art: GeraetDokument['art'];
  titel: string;
  dateiname: string;
  groesse: number;
  sha256: string;
  pfad: string;
  hochgeladen_von: string | null;
  hochgeladen_von_name: string;
  hochgeladen_am: string;
}

/** Fehlende Zeile → unbegrenzt (F-82, Q-100). */
export const aufbewahrungStandard = (organisationId: string): AufbewahrungEinstellung => ({
  organisationId,
  jahre: null,
  geaendertVon: null,
  geaendertVonName: null,
  geaendertAm: null,
});

export const zuAufbewahrung = (z: AufbewahrungZeile): AufbewahrungEinstellung => ({
  organisationId: z.organisation_id,
  jahre: z.nachweis_aufbewahrung_jahre === null || z.nachweis_aufbewahrung_jahre === undefined ? null : Number(z.nachweis_aufbewahrung_jahre),
  geaendertVon: z.geaendert_von ?? null,
  geaendertVonName: z.geaendert_von_name ?? null,
  geaendertAm: z.geaendert_am ?? null,
});

/** Pfad im Bucket `dokumente`: {organisation_id}/{geraet_id}/{dokument_id}.pdf (Check geraet_dokument_pfad). */
export const dokumentPfad = (d: Pick<GeraetDokument, 'id' | 'organisationId' | 'geraetId'>): string =>
  `${d.organisationId}/${d.geraetId}/${d.id}.pdf`;

export const zuGeraetDokument = (z: GeraetDokumentZeile): GeraetDokument => ({
  id: z.id,
  organisationId: z.organisation_id,
  geraetId: z.geraet_id,
  art: z.art,
  titel: z.titel,
  dateiname: z.dateiname,
  groesse: Number(z.groesse),
  sha256: z.sha256,
  hochgeladenVon: z.hochgeladen_von ?? '',
  hochgeladenVonName: z.hochgeladen_von_name,
  hochgeladenAm: z.hochgeladen_am,
});

/** INSERT-Zeile; hochgeladen_von_name/_am stempelt der Trigger, hochgeladen_von muss auth.uid() sein. */
export const vonGeraetDokument = (d: GeraetDokument): Omit<GeraetDokumentZeile, 'hochgeladen_von_name' | 'hochgeladen_am'> => ({
  id: d.id,
  organisation_id: d.organisationId,
  geraet_id: d.geraetId,
  art: d.art,
  titel: d.titel,
  dateiname: d.dateiname,
  groesse: d.groesse,
  sha256: d.sha256,
  pfad: dokumentPfad(d),
  hochgeladen_von: d.hochgeladenVon,
});

/** p_daten der RPC geraet_stammdaten_speichern: nur STAMMDATEN_FELDER (snake_case = camelCase, Q-101). */
export const vonStammdaten = (werte: Record<StammdatenFeld, string | number | null>): Record<StammdatenFeld, string | number | null> => ({
  bezeichnung: werte.bezeichnung,
  inventarnummer: werte.inventarnummer,
  hersteller: werte.hersteller,
  typ: werte.typ,
  seriennummer: werte.seriennummer,
  baujahr: werte.baujahr,
  einsatzort: werte.einsatzort,
  kategorie: werte.kategorie,
});

// ---------- I5 Foto zum Mangel, NFC (BE-66)

export const MANGEL_FOTO_BUCKET = 'mangel_fotos';

export const SPALTEN_I5 = {
  foto:
    'id, organisation_id, geraet_id, mangel_id, mime, groesse, sha256, breite, hoehe, pfad, hochgeladen_von, hochgeladen_von_name, hochgeladen_am, entfernt_am, entfernt_von_name, entfernt_grund, datei_geloescht_am',
} as const;

export interface MangelFotoZeile {
  id: string;
  organisation_id: string;
  geraet_id: string;
  mangel_id: string;
  mime: MangelFotoMime;
  groesse: number;
  sha256: string;
  breite: number;
  hoehe: number;
  pfad: string;
  hochgeladen_von: string | null;
  hochgeladen_von_name: string;
  hochgeladen_am: string;
  entfernt_am: string | null;
  entfernt_von_name: string | null;
  entfernt_grund: string | null;
  datei_geloescht_am: string | null;
}

const FOTO_ENDUNG: Record<MangelFotoMime, 'jpg' | 'png' | 'webp'> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** Pfad im Bucket `mangel_fotos`: {organisation_id}/{geraet_id}/{mangel_id}/{foto_id}.{jpg|png|webp} (Check mangel_foto_pfad). */
export const mangelFotoPfad = (f: Pick<MangelFoto, 'id' | 'organisationId' | 'geraetId' | 'mangelId' | 'mime'>): string =>
  `${f.organisationId}/${f.geraetId}/${f.mangelId}/${f.id}.${FOTO_ENDUNG[f.mime]}`;

export const zuMangelFoto = (z: MangelFotoZeile): MangelFoto => ({
  id: z.id,
  organisationId: z.organisation_id,
  geraetId: z.geraet_id,
  mangelId: z.mangel_id,
  mime: z.mime,
  groesse: Number(z.groesse),
  sha256: z.sha256,
  breite: Number(z.breite),
  hoehe: Number(z.hoehe),
  hochgeladenVon: z.hochgeladen_von ?? '',
  hochgeladenVonName: z.hochgeladen_von_name,
  hochgeladenAm: z.hochgeladen_am,
  entferntAm: z.entfernt_am ?? null,
  entferntVonName: z.entfernt_am ? (z.entfernt_von_name ?? '') : null,
  entferntGrund: z.entfernt_am ? (z.entfernt_grund ?? '') : null,
  dateiGeloeschtAm: z.entfernt_am ? (z.datei_geloescht_am ?? null) : null,
});

/** p_foto der RPC mangel_foto_anlegen; Organisation, Gerät und Stempel setzt die Datenbank aus dem Mangel. */
export const vonMangelFotoRpc = (f: MangelFoto): Record<string, string | number> => ({
  id: f.id,
  mangelId: f.mangelId,
  mime: f.mime,
  groesse: f.groesse,
  sha256: f.sha256,
  breite: f.breite,
  hoehe: f.hoehe,
});

// ---------- Geräte-Vorschlag durch Mitarbeiter

export const VORSCHLAG_SPALTEN =
  'id, organisation_id, bereich_id, bezeichnung, hersteller, typ, seriennummer, inventarnummer, foto_mime, foto_groesse, foto_sha256, foto_breite, foto_hoehe, foto_pfad, vorgeschlagen_von, vorgeschlagen_von_name, vorgeschlagen_am, status, geraet_id, entschieden_von, entschieden_von_name, entschieden_am, ablehn_grund';

export interface GeraetVorschlagZeile {
  id: string;
  organisation_id: string;
  bereich_id: string;
  bezeichnung: string;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  inventarnummer: string | null;
  foto_mime: MangelFotoMime | null;
  foto_groesse: number | null;
  foto_sha256: string | null;
  foto_breite: number | null;
  foto_hoehe: number | null;
  foto_pfad: string | null;
  vorgeschlagen_von: string;
  vorgeschlagen_von_name: string;
  vorgeschlagen_am: string;
  status: GeraetVorschlagStatus;
  geraet_id: string | null;
  entschieden_von: string | null;
  entschieden_von_name: string | null;
  entschieden_am: string | null;
  ablehn_grund: string | null;
}

/** Pfad im Bucket `geraet_vorschlag_fotos`: {organisation_id}/{vorschlag_id}.{jpg|png|webp} (Check geraet_vorschlag_foto_pfad). */
export const vorschlagFotoPfad = (v: Pick<GeraetVorschlag, 'id' | 'organisationId'> & { foto: { mime: MangelFotoMime } }): string =>
  `${v.organisationId}/${v.id}.${FOTO_ENDUNG[v.foto.mime]}`;

export const zuGeraetVorschlag = (z: GeraetVorschlagZeile): GeraetVorschlag => ({
  id: z.id,
  organisationId: z.organisation_id,
  bereichId: z.bereich_id,
  bezeichnung: z.bezeichnung,
  hersteller: z.hersteller ?? null,
  typ: z.typ ?? null,
  seriennummer: z.seriennummer ?? null,
  inventarnummer: z.inventarnummer ?? null,
  foto:
    z.foto_mime && z.foto_sha256
      ? { mime: z.foto_mime, groesse: Number(z.foto_groesse), sha256: z.foto_sha256, breite: Number(z.foto_breite), hoehe: Number(z.foto_hoehe) }
      : null,
  vorgeschlagenVon: z.vorgeschlagen_von,
  vorgeschlagenVonName: z.vorgeschlagen_von_name,
  vorgeschlagenAm: z.vorgeschlagen_am,
  status: z.status,
  geraetId: z.geraet_id ?? null,
  entschiedenVon: z.entschieden_von ?? null,
  entschiedenVonName: z.entschieden_von_name ?? null,
  entschiedenAm: z.entschieden_am ?? null,
  ablehnGrund: z.ablehn_grund ?? null,
});

/** p_vorschlag der RPC geraet_vorschlag_anlegen; Organisation, Stempel und Pfad setzt die Datenbank. */
export const vonGeraetVorschlagRpc = (v: GeraetVorschlag): Record<string, unknown> => ({
  id: v.id,
  bereichId: v.bereichId,
  bezeichnung: v.bezeichnung,
  hersteller: v.hersteller,
  typ: v.typ,
  seriennummer: v.seriennummer,
  inventarnummer: v.inventarnummer,
  foto: v.foto,
});
