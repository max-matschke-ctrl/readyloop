// Repository-Interface (intern, BE-5, §5.6). I1: In-Memory-Demo; I2: Supabase-Adapter mit gleicher Schnittstelle.
// Nachweise und Ereignisse sind append-only: es gibt bewusst keine Methoden zum Ändern oder Löschen.
// Supabase: Ereignisse entstehen per Trigger; der Parameter `ereignis` wird dort ignoriert und dient der Demo.
// Gleiche Ereignisdaten in beiden Implementierungen (F-19).
import type { BisherigerPosten } from '@/domain/erinnerungen';
import type { ImportBestand, ImportGeraetAnlage } from '@/domain/import';
import type { MangelSofortEingabe } from '@/domain/mangel-sofort';
import type {
  AbbestellbareMailArt,
  Anlass,
  AufbewahrungEinstellung,
  Bereich,
  Benutzer,
  ErinnerungEinstellung,
  ErinnerungLauf,
  ErinnerungPosten,
  Ereignis,
  ExportFormat,
  FestgelegteFrist,
  GbuDokument,
  Geraet,
  GeraetDokument,
  GeraetVorschlag,
  MangelFoto,
  GeraetImport,
  GeraetPruefart,
  GeraetToken,
  Id,
  IsoDate,
  IsoDateTime,
  KatalogEintrag,
  KiEinstellung,
  KiKontingent,
  KiQuelle,
  LaufAusloeser,
  LaufStatus,
  MailFehlerCode,
  MailVersand,
  Mangel,
  MangelSchwere,
  Mitgliedschaft,
  Nachweis,
  OeffentlicheFrist,
  Organisation,
  ProtokollFilter,
  Rolle,
  StammdatenFeld,
  Uebernahme,
  VersandStatus,
  WaehlbarerBetriebsstatus,
} from '@/domain/types';

// ---------- I4c (§17.7 Teil A) ----------

/** Rohdaten des Exports (F-67): nur Geräte im Geltungsbereich bzw. der Bereichsauswahl (RLS), Nachweise nur Metadaten. */
export interface ExportRohdaten {
  organisation: Organisation;
  bereiche: Bereich[];
  geraete: Geraet[];
  pruefarten: GeraetPruefart[];
  nachweise: Nachweis[]; // nur Metadaten
  anlaesse: Anlass[];
  maengel: Mangel[];
  ereignisse: Ereignis[]; // frist_freigegeben, betriebsstatus_geaendert, geraet_verschoben der Geräte
  katalog: KatalogEintrag[];
  namen: Record<Id, string>; // Benutzer-ID → Name (nur Verantwortliche von Mängeln)
  aufbewahrungJahre: number | null; // bis I4e immer null
}

/** Daten des Ereignisses export_erstellt (F-71). `nachweise` nur bei zip, sonst 0. */
export interface ExportProtokollDaten {
  format: ExportFormat;
  stichtag: IsoDate;
  bereichIds: Id[];
  geraete: number;
  pruefarten: number;
  nachweise: number;
  mitAusgemusterten: boolean;
}

// ---------- I4d (§17.7 Teil B) ----------

/** Eingabe für planeMangelSofort aus dem System-Repository (Service-Role). */
export type MangelSofortDaten = Omit<MangelSofortEingabe, 'bisherigeErfolgreich'> & { bisherigeErfolgreich: string[] };

// ---------- I3M (§7.7) ----------

export type KurzAuswahl =
  | { art: 'meine' }
  | { art: 'suche'; suche: string } // ≥ 2 Zeichen, höchstens 50 Treffer
  | { art: 'ids'; geraetIds: Id[] };

/** Höchstzahl Treffer der Suche (F-26/US-28). */
export const SUCHE_MAX = 50;

/**
 * Öffentliche Statusdaten (F-21, F-24), wie app.geraet_status_json: keine Personennamen außer Prüfernamen und
 * KEINE internen IDs (Review I3M). Prüfarten tragen eine laufende Nummer je Gerät (nr, ab 1); Nachweise und Anlässe
 * verweisen über pruefartNr darauf.
 */
export interface StatusRohdaten {
  geraet: Pick<Geraet, 'bezeichnung' | 'inventarnummer' | 'hersteller' | 'typ' | 'kategorie' | 'betriebsstatus'>;
  pruefarten: (Pick<GeraetPruefart, 'bezeichnung' | 'letztePruefung' | 'letztePruefungHerkunft'> & { nr: number; frist: OeffentlicheFrist | null })[];
  nachweise: (Pick<Nachweis, 'pruefdatum' | 'ergebnis' | 'erfasstAm'> & { pruefartNr: number; prueferName: string | null })[]; // nur neuester je Prüfart
  anlaesse: (Pick<Anlass, 'datum' | 'erfasstAm' | 'aufgehobenAm'> & { pruefartNr: number })[]; // nur offene
  offeneMaengel: { schwere: MangelSchwere }[];
}

/** Kurzansicht für Mitarbeiter derselben Organisation (RPC ma_kurzansichten): Statusdaten + Geräte-ID + eigener Bezug. */
export interface KurzRohdaten extends StatusRohdaten {
  geraetId: Id;
  bereichName: string;
  zugeordnetMir: boolean;
  offeneUebernahme: { vonMir: boolean; seit: IsoDateTime | null } | null; // seit nur bei vonMir
}

/** Öffentliche Ansicht (RPC geraet_oeffentlich). */
export interface TokenRohdaten extends StatusRohdaten {
  organisationName: string;
  /** Nur wenn die aktuelle Organisation des Aufrufers die Geräte-Organisation ist und er dort aktives Mitglied ist;
   *  sonst null (anon, fremde Organisation). */
  eigeneOrganisation: { geraetId: Id } | null;
}

// ---------- I3 (§9.6) ----------

/** Wirksamer Protokollfilter (von/bis gesetzt). */
export type WirksamerProtokollFilter = Required<Pick<ProtokollFilter, 'von' | 'bis'>> & Omit<ProtokollFilter, 'von' | 'bis'>;

/** Rohdaten des Protokolls. Supabase: RPC mail_protokoll (maskiert bereits); Demo: ungefiltert, der Dienst maskiert. */
export interface ProtokollRohdaten {
  versand: (MailVersand & { empfaengerName: string | null; empfaengerRolle: Rolle | null })[];
  posten: ErinnerungPosten[]; // nur zu den gelieferten Versänden, ohne ma_hinweis
  gesamt: number;
  letzterLauf: { laufDatum: IsoDate; status: LaufStatus; beendetAm: IsoDateTime | null } | null;
}

/** Alles, was der Lauf für eine Organisation braucht (ein Lesevorgang je Organisation). */
export interface LaufDaten {
  organisation: Organisation;
  bereiche: Bereich[];
  einstellungen: ErinnerungEinstellung[]; // nur gespeicherte
  mitgliedschaften: Mitgliedschaft[]; // alle; der Dienst filtert aktive
  benutzer: Benutzer[];
  katalog: KatalogEintrag[];
  geraete: Geraet[];
  pruefarten: GeraetPruefart[];
  nachweise: Nachweis[];
  anlaesse: Anlass[];
  maengel: Mangel[];
  offeneUebernahmen: Uebernahme[];
  betriebsstatusEreignisse: Pick<Ereignis, 'id' | 'geraetId' | 'zeitpunkt'>[]; // nur typ betriebsstatus_geaendert
  abmeldungen: { benutzerId: Id; art: AbbestellbareMailArt }[]; // nur abgemeldet = true
  bisherigePosten: BisherigerPosten[]; // VERSAND_ERFOLGREICH; frist: bezugDatum ≥ heute − 730; pruefer_woche: ab Montag der Woche; ma_hinweis: alle mit Empfänger
}

export type LaufStartErgebnis = { ergebnis: 'gestartet'; lauf: ErinnerungLauf } | { ergebnis: 'bereits_gelaufen' } | { ergebnis: 'laeuft' };

/** Ohne Benutzersitzung (F-43). Demo: In-Memory über alle Organisationen. Supabase: Service-Role-Client (system.ts). */
export interface ErinnerungsSystemRepository {
  /** Organisationen mit mindestens einer aktiven Mitgliedschaft. Reihenfolge (F-36): zuerst Betriebe ohne Versand am
   *  Datum `heute` (Fortsetzung nach `teilweise`), dann die übrigen; innerhalb nach ID. */
  listeOrganisationIds(heute: IsoDate): Promise<Id[]>;
  holeLaufDaten(organisationId: Id, heute: IsoDate): Promise<LaufDaten>;
  /** F-36: hängende Läufe (> 15 Min. `laeuft`) → `fehler`; danach „vorbereitet“-Versände nicht laufender Läufe → `fehler`
   *  (Code `abgebrochen`, Posten kommen nach F-33/F-36 am nächsten Werktag erneut). `bereits_gelaufen` nur bei einem
   *  `fertig`en, nicht manuellen Lauf desselben Datums (außer erzwingen); `teilweise` blockiert nicht. */
  starteLauf(daten: { laufDatum: IsoDate; ausloeser: LaufAusloeser; erzwingen: boolean; jetzt: IsoDateTime }): Promise<LaufStartErgebnis>;
  beendeLauf(daten: { laufId: Id; status: 'fertig' | 'teilweise' | 'fehler'; jetzt: IsoDateTime }): Promise<void>;
  /** Atomar Versand + Posten. false bei Konflikt (Organisation, Empfänger, Datum) – dann nichts geschrieben. */
  reserviereVersand(daten: { versand: MailVersand; posten: ErinnerungPosten[] }): Promise<boolean>;
  setzeVersandStatus(daten: {
    versandId: Id;
    status: VersandStatus;
    versuche: number;
    anbieterId: string | null;
    fehlerCode: MailFehlerCode | null;
    jetzt: IsoDateTime;
  }): Promise<void>;
  /** Webhook. false bei unbekannter Anbieter-ID oder unzulässigem Übergang. */
  setzeStatusPerAnbieterId(daten: { anbieterId: string; status: 'zugestellt' | 'bounce' | 'beschwerde'; jetzt: IsoDateTime }): Promise<boolean>;
  /** Token-Abmeldung ohne Sitzung. null, wenn die Person kein aktives Mitglied mit passender Rolle ist. */
  holeAbmeldeKontext(d: { organisationId: Id; benutzerId: Id; art: AbbestellbareMailArt }): Promise<{ organisationName: string; abgemeldet: boolean } | null>;
  setzeAbmeldungSystem(d: { organisationId: Id; benutzerId: Id; art: AbbestellbareMailArt; abgemeldet: boolean; jetzt: IsoDateTime }): Promise<boolean>;
  /** Demo: Empfänger von ma_hinweis älter als 90 Tage entfernen. Supabase: No-op (pg_cron). */
  pseudonymisiereMaHinweise(jetzt: Date): Promise<void>;

  // I4d (§17.7 Teil B, F-75, F-77)
  /** null, wenn der Mangel nicht zur Organisation gehört. */
  holeMangelSofortDaten(organisationId: Id, mangelId: Id, heute: IsoDate): Promise<MangelSofortDaten | null>;
  /** Nachholung: offen/in_bearbeitung, Schwere gefaehrlich, erfasst ab `seit`, Gerät nicht ausgemustert. */
  offeneGefaehrlicheMaengel(organisationId: Id, seit: IsoDate): Promise<Id[]>;
  /** Atomar Versand + Posten unter Sperre je Schlüssel; 'bereits' bei vorhandenem vorbereitetem/erfolgreichem Posten,
   *  'limit' bei MANGEL_SOFORT_MAX_STUNDE. Supabase: RPC mangel_sofort_reservieren (BE-50). */
  reserviereMangelSofort(daten: { versand: MailVersand; posten: ErinnerungPosten[] }): Promise<'ok' | 'bereits' | 'limit'>;
}

/** Abgeschlossene Übernahme im Verlauf (F-27): ohne beendetVon. */
export type UebernahmeVerlaufEintrag = Omit<Uebernahme, 'beendetVon'> & { beendetVon: null };

export interface Repository {
  // Lesen
  holeOrganisation(id: Id): Promise<Organisation | null>;
  holeBenutzer(id: Id): Promise<Benutzer | null>;
  listeBenutzer(organisationId: Id): Promise<Benutzer[]>;
  listeMitgliedschaften(organisationId: Id): Promise<Mitgliedschaft[]>;
  mitgliedschaftenVonBenutzer(benutzerId: Id): Promise<Mitgliedschaft[]>;
  listeBereiche(organisationId: Id): Promise<Bereich[]>;
  listeKatalog(): Promise<KatalogEintrag[]>;
  listeGeraete(organisationId: Id): Promise<Geraet[]>;
  holeGeraet(id: Id): Promise<Geraet | null>;
  listePruefarten(organisationId: Id): Promise<GeraetPruefart[]>;
  holePruefart(id: Id): Promise<GeraetPruefart | null>;
  listeNachweise(organisationId: Id): Promise<Nachweis[]>;
  holeNachweis(id: Id): Promise<Nachweis | null>;
  holeNachweisPdf(id: Id): Promise<Uint8Array | null>;
  listeEreignisse(organisationId: Id, geraetId?: Id): Promise<Ereignis[]>;

  // Schreiben (je Aufruf atomar)
  /** I3M: + token. Supabase: Token per Trigger, Parameter ignoriert. */
  legeGeraetAn(daten: { geraet: Geraet; pruefarten: GeraetPruefart[]; ereignis: Ereignis; token: GeraetToken }): Promise<void>;
  setzeFrist(daten: { pruefartId: Id; frist: FestgelegteFrist; nachweisId: Id | null; ereignis: Ereignis }): Promise<void>;
  erfasseNachweis(daten: {
    nachweis: Nachweis;
    pdf: Uint8Array;
    /** gesetzt, wenn F-7 die letzte Prüfung fortschreibt */
    letztePruefung: IsoDate | null;
    ereignis: Ereignis;
  }): Promise<void>;

  // Lesen I2
  listeAnlaesse(organisationId: Id): Promise<Anlass[]>;
  holeAnlass(id: Id): Promise<Anlass | null>;
  listeMaengel(organisationId: Id): Promise<Mangel[]>;
  holeMangel(id: Id): Promise<Mangel | null>;

  // Schreiben I2 (je Aufruf atomar)
  speichereBereich(daten: { bereich: Bereich; neu: boolean; ereignis: Ereignis }): Promise<void>;
  ladeBenutzerEin(daten: { email: string; name: string }): Promise<{ benutzerId: Id; neu: boolean }>;
  speichereMitgliedschaft(daten: {
    mitgliedschaft: Mitgliedschaft;
    benutzer: Benutzer;
    neu: boolean;
    ereignis: Ereignis;
  }): Promise<void>;
  setzePruefer(daten: { pruefartId: Id; prueferId: Id | null; ereignis: Ereignis }): Promise<void>;
  setzeGbuDokument(daten: { pruefartId: Id; gbuDokument: GbuDokument | null; ereignis: Ereignis }): Promise<void>;
  verschiebeGeraet(daten: { geraetId: Id; bereichId: Id; begruendung: string | null; ereignis: Ereignis }): Promise<void>;
  setzeBetriebsstatus(daten: {
    geraetId: Id;
    betriebsstatus: WaehlbarerBetriebsstatus;
    begruendung: string | null;
    ereignis: Ereignis;
  }): Promise<void>;
  erfasseAnlaesse(daten: { anlaesse: Anlass[]; ereignisse: Ereignis[] }): Promise<void>;
  /** anlass mit gesetzten aufgehoben*-Feldern */
  hebeAnlassAuf(daten: { anlass: Anlass; ereignis: Ereignis }): Promise<void>;
  erfasseMangel(daten: { mangel: Mangel; ereignis: Ereignis }): Promise<void>;
  /** nur Übergänge nach F-14 */
  aktualisiereMangel(daten: { mangel: Mangel; ereignis: Ereignis }): Promise<void>;

  // Lesen I3M
  /** RLS: ADM, VER (Bereich). */
  listeTokens(organisationId: Id): Promise<GeraetToken[]>;
  /** Nur OFFENE Übernahmen. RLS: MA eigene; ADM/SIF alle der Organisation; VER Bereich; PRF keine. */
  listeOffeneUebernahmen(organisationId: Id, geraetId?: Id): Promise<Uebernahme[]>;
  /** F-27/US-32: abgeschlossene Übernahmen genau eines Geräts, nur admin, Ende innerhalb der letzten 90 Tage, Person
   *  vorhanden, neueste zuerst. Supabase: RPC uebernahmen_verlauf (Nicht-Admin → []). Demo: ohne Rollenprüfung, Dienst prüft. */
  listeUebernahmeVerlauf(geraetId: Id, jetzt: Date): Promise<UebernahmeVerlaufEintrag[]>;
  /** Nur für Rolle mitarbeiter. Supabase: RPC ma_kurzansichten. */
  listeKurzRohdaten(organisationId: Id, auswahl: KurzAuswahl, fuerBenutzerId: Id): Promise<KurzRohdaten[]>;
  /** Ohne Sitzung aufrufbar (fuer = null). Nur aktive Tokens. Supabase: RPC geraet_oeffentlich(p_token, p_organisation);
   *  der Benutzer ergibt sich dort aus dem JWT. eigeneOrganisation nur, wenn fuer.organisationId die Geräte-Organisation ist
   *  und der Benutzer dort aktives Mitglied ist; die Geräte-ID geht nie an anonyme oder fremde Aufrufer. */
  holeTokenRohdaten(token: string, fuer: { benutzerId: Id; organisationId: Id } | null): Promise<TokenRohdaten | null>;

  // Schreiben I3M (je Aufruf atomar)
  /** vorherige: fremde offene Übernahme mit gesetztem bis/endeArt 'uebergabe'. Supabase: RPC uebernahme_starten. */
  starteUebernahme(daten: { uebernahme: Uebernahme; vorherige: Uebernahme | null }): Promise<void>;
  /** uebernahme mit gesetztem bis/endeArt/beendetVon. Supabase: RPC uebernahme_beenden. */
  beendeUebernahme(daten: { uebernahme: Uebernahme }): Promise<void>;
  setzeZuordnung(daten: { geraetId: Id; benutzerId: Id | null; ereignis: Ereignis }): Promise<void>;
  /** Supabase: RPC etikett_erneuern (erzeugt den Token selbst; neu.token wird durch den Rückgabewert ersetzt). */
  erneuereToken(daten: { geraetId: Id; neu: GeraetToken; ereignis: Ereignis }): Promise<string>;
  /** F-20 Austritt. Demo: Zuordnungen lösen, offene Übernahmen 'austritt'. Supabase: No-op (Trigger). */
  loeseNutzungen(daten: { organisationId: Id; benutzerId: Id; jetzt: IsoDateTime }): Promise<void>;

  // I3 (§9.6)
  /** Nur gespeicherte Einstellungen. RLS: ADM/SIF alle, VER eigene Bereiche. */
  listeErinnerungEinstellungen(organisationId: Id): Promise<ErinnerungEinstellung[]>;
  /** Upsert je Bereich. Supabase: Trigger stempelt geaendert_* und schreibt das Ereignis (Parameter ereignis ignoriert). */
  speichereErinnerungEinstellung(daten: { einstellung: ErinnerungEinstellung; ereignis: Ereignis }): Promise<void>;
  /** Nur abgemeldete Arten der Person. RLS: nur eigene Zeilen. */
  listeEigeneAbmeldungen(organisationId: Id, benutzerId: Id): Promise<AbbestellbareMailArt[]>;
  setzeEigeneAbmeldung(daten: { organisationId: Id; benutzerId: Id; art: AbbestellbareMailArt; abgemeldet: boolean; jetzt: IsoDateTime }): Promise<void>;
  /** Supabase: RPC mail_protokoll; 42501 für Nicht-ADM/SIF → RepositoryFehler. */
  listeMailProtokoll(organisationId: Id, filter: WirksamerProtokollFilter): Promise<ProtokollRohdaten>;

  // I4a (§13.6)
  /** Normalisierte Werte; existiert über alle Geräte der Organisation, geraetId nur im Geltungsbereich.
   *  Supabase: RPC import_dubletten (security definer); 42501 für Nicht-ADM/VER → RepositoryFehler. */
  importDubletten(organisationId: Id, inventarnummern: string[], seriennummern: string[]): Promise<ImportBestand>;
  /** Atomar: Import-Zeile + alle Geräte mit Prüfarten (+ Token, Ereignisse). Wirft mit Zeilennummer bei Verletzung.
   *  Supabase: RPC geraete_importieren; Ereignisse per Trigger. Setzt nie frist_*. */
  geraeteImportieren(imp: Omit<GeraetImport, 'erstelltVonName' | 'erstelltAm'>, anlagen: ImportGeraetAnlage[]): Promise<Id>;
  /** Neueste zuerst; nurVon = nur Importe dieser Person (VER). RLS: ADM alle, VER eigene. */
  listeImporte(organisationId: Id, nurVon: Id | null): Promise<GeraetImport[]>;
  holeImport(id: Id): Promise<GeraetImport | null>;
  listeGeraeteVonImport(importId: Id): Promise<Geraet[]>;

  // I4b (§15.6, F-58, F-61, F-63)
  /** Fehlt die Zeile → aktiv false, alles andere null. Supabase: Tabelle ki_einstellung (SELECT ADM/VER). */
  holeKiEinstellung(organisationId: Id): Promise<KiEinstellung>;
  /** Upsert; stempelt geaendert_* und schreibt ki_import_eingestellt (Supabase: Trigger mit auth.uid(), `akteur` ignoriert;
   *  Demo: aus `akteur`). Nur ADM (RLS). */
  speichereKiEinstellung(
    organisationId: Id,
    aktiv: boolean,
    zustimmungVersion: number | null,
    modell: string | null,
    akteur?: { id: Id; name: string },
  ): Promise<KiEinstellung>;
  /** Atomar (Limit KI_MAX_AUFRUFE_TAG je Organisation und Tag Europe/Berlin, darin höchstens KI_MAX_AUFRUFE_MA_TAG für
   *  das Kontingent 'mitarbeiter'); null = Limit erreicht oder KI nicht aktiv. Supabase: RPC ki_aufruf_reservieren
   *  (heute = app.heute() und Kontingent aus der Rolle bestimmt die Datenbank; `heute` und `kontingent` dienen der Demo). */
  kiAufrufReservieren(organisationId: Id, quelle: KiQuelle, modell: string, heute: IsoDate, kontingent: KiKontingent): Promise<Id | null>;
  /** Nur Zeilen im Status 'reserviert' der eigenen Organisation. Supabase: RPC ki_aufruf_abschliessen. */
  kiAufrufAbschliessen(id: Id, status: 'ok' | 'fehler', tokenEin: number | null, tokenAus: number | null): Promise<void>;
  /** Nur ja/nein, ob die Admin-Einwilligung gilt; auch für Mitarbeiter (Typenschild-Foto). Supabase: RPC ki_import_aktiv. */
  kiImportAktiv(organisationId: Id): Promise<boolean>;
  /** Supabase: RPC ki_aufrufe_heute. */
  kiAufrufeHeute(organisationId: Id, heute: IsoDate): Promise<number>;
  /** F-61 (b): Anzeigenamen aller Mitgliedschaften (auch inaktive) + Prüfernamen aus Nachweisen. Verlässt den Server nie.
   *  Supabase: RPC ki_bekannte_namen (nur ADM/VER). */
  bekannteNamen(organisationId: Id): Promise<string[]>;

  // I4c (§17.7 Teil A, F-66, F-71)
  /** bereichIds null = alle sichtbaren Bereiche (RLS); sonst nur Geräte, deren aktueller Bereich in der Liste ist. */
  holeExportRohdaten(organisationId: Id, bereichIds: readonly Id[] | null): Promise<ExportRohdaten>;
  /** Ereignis export_erstellt (geraetId null). Supabase: RPC export_protokollieren (BE-46), `ereignis` ignoriert; Demo: speichert `ereignis`. */
  protokolliereExport(organisationId: Id, daten: ExportProtokollDaten, ereignis: Ereignis): Promise<void>;

  // I4e (§17.7 Teil C, F-79–F-85)
  /** F-79, eine Transaktion: Status 'ausgemustert', ausgemustert_am/_grund, Zuordnung lösen, offene Übernahme
   *  'beendet_verwaltung'. Supabase: RPC geraet_ausmustern (Ereignisse per Trigger, `ereignisse` ignoriert);
   *  Demo: speichert `ereignisse` (zuordnung_geaendert, betriebsstatus_geaendert). Wirft bei ausgemustertem Gerät. */
  ausmustern(daten: { geraetId: Id; grund: string; jetzt: IsoDateTime; ereignisse: Ereignis[] }): Promise<void>;
  /** F-81: nur ADM; Ergebnis 'ausser_betrieb', ausgemustert_* leer. Supabase: RPC geraet_reaktivieren. */
  reaktivieren(daten: { geraetId: Id; grund: string; ereignis: Ereignis }): Promise<void>;
  /** F-83, eine Transaktion inkl. Zuordnung/Übernahme. Supabase: RPC geraet_stammdaten_speichern (22023 ohne
   *  Bestätigung bei Folgen); Demo: speichert `ereignisse`. */
  speichereStammdaten(daten: {
    geraetId: Id;
    werte: Record<StammdatenFeld, string | number | null>;
    folgenBestaetigt: boolean;
    jetzt: IsoDateTime;
    ereignisse: Ereignis[];
  }): Promise<void>;
  /** Fehlt die Zeile → jahre null (unbegrenzt), geaendert_* null. */
  holeAufbewahrung(organisationId: Id): Promise<AufbewahrungEinstellung>;
  /** Upsert; Supabase: Trigger stempelt geaendert_* und schreibt aufbewahrung_eingestellt (`ereignis` ignoriert). */
  speichereAufbewahrung(organisationId: Id, jahre: number | null, ereignis: Ereignis): Promise<AufbewahrungEinstellung>;
  /** Dokumente eines Geräts, neueste zuerst. RLS: app.sieht_geraet. */
  listeDokumente(geraetId: Id): Promise<GeraetDokument[]>;
  /** Supabase: Upload in Bucket `dokumente` ({org}/{geraet}/{id}.pdf), danach INSERT (Trigger: Stempel, ≤ 10, Sperre,
   *  Ereignis). Demo: speichert Inhalt im Prozess und `ereignis`. */
  speichereDokument(dokument: GeraetDokument, inhalt: Uint8Array, ereignis: Ereignis): Promise<void>;
  holeDokumentInhalt(dokumentId: Id): Promise<{ dokument: GeraetDokument; inhalt: Uint8Array } | null>;

  // I5 (§20.6, F-94–F-96)
  /** Fotos eines Mangels inkl. entfernte, nach hochgeladenAm. Supabase: RLS app.sieht_mangel. */
  listeMangelFotos(mangelId: Id): Promise<MangelFoto[]>;
  /** Supabase: Upload in Bucket `mangel_fotos` ({org}/{geraet}/{mangel}/{id}.{endung}), danach RPC mangel_foto_anlegen
   *  (Trigger: Stempel, ≤ 3, Ereignis; `ereignis` ignoriert). Demo: speichert Inhalt im Prozess und `ereignis`. */
  speichereMangelFoto(foto: MangelFoto, inhalt: Uint8Array, ereignis: Ereignis): Promise<void>;
  /** Nur Metadaten (ohne Datei), auch entfernte. Supabase: RLS app.sieht_mangel. */
  holeMangelFoto(fotoId: Id): Promise<MangelFoto | null>;
  /** null auch bei entferntem Foto. */
  holeMangelFotoInhalt(fotoId: Id): Promise<{ foto: MangelFoto; inhalt: Uint8Array } | null>;
  /**
   * Supabase: RPC mangel_foto_entfernen (nur ADM), danach Datei per Service-Rolle löschen und als gelöscht markieren.
   * Demo: Inhalt löschen, entfernt_* setzen. dateiGeloescht = false: Zeile entfernt, Datei noch vorhanden.
   */
  entferneMangelFoto(daten: { fotoId: Id; grund: string; jetzt: Date; ereignis: Ereignis }): Promise<{ dateiGeloescht: boolean }>;
  /** Erneuter Versuch, die Datei eines entfernten Fotos zu löschen (F-95). true = gelöscht (auch: war schon gelöscht). */
  loescheEntfernteMangelFotoDatei(fotoId: Id, jetzt: Date): Promise<boolean>;
  /** Supabase: RPC nfc_beschrieben_protokollieren (`ereignis` → nur geraetId/schreibgeschuetzt). Demo: speichert `ereignis`. */
  protokolliereNfcBeschrieben(ereignis: Ereignis): Promise<void>;

  // Geräte-Vorschlag durch Mitarbeiter (kein Löschen, nur Status; Ereignis 'geraet_angelegt' erzeugt der Anlegen-Pfad)
  /** Neueste zuerst. Supabase: RLS (MA/VER nur eigene bzw. eigene Bereiche, ADM alle). Demo: ungefiltert, der Dienst filtert. */
  listeGeraetVorschlaege(organisationId: Id): Promise<GeraetVorschlag[]>;
  holeGeraetVorschlag(id: Id): Promise<GeraetVorschlag | null>;
  /** Supabase: Upload in Bucket `geraet_vorschlag_fotos` ({org}/{id}.{endung}), danach RPC geraet_vorschlag_anlegen
   *  (Recht, Bereich, Datei vorhanden). Status immer 'offen'. Demo: speichert Zeile und Inhalt im Prozess. */
  speichereGeraetVorschlag(vorschlag: GeraetVorschlag, foto: Uint8Array | null): Promise<void>;
  /** Zählt offene Vorschläge (nur Anzahl, ohne Zeilen). Supabase: RLS (nur sichtbare). Demo: alle der Organisation;
   *  optional nur in `bereichIds` (Geltungsbereich VER). */
  zaehleOffeneGeraetVorschlaege(organisationId: Id, bereichIds: Id[] | null): Promise<number>;
  /** Atomar: Vorschlag sperren, offen prüfen, Gerät wie legeGeraetAn anlegen, Status angenommen + geraetId setzen.
   *  Ist der Vorschlag nicht (mehr) offen, entsteht kein Gerät (Fehler). Supabase: RPC geraet_vorschlag_annehmen. */
  nimmGeraetVorschlagAn(daten: {
    vorschlagId: Id;
    anlage: Parameters<Repository['legeGeraetAn']>[0];
    jetzt: Date;
    akteurId: Id;
    akteurName: string;
  }): Promise<void>;
  /** Einmaliger Übergang offen → abgelehnt (grund optional). Sonst Fehler. Supabase: RPC geraet_vorschlag_ablehnen. */
  lehneGeraetVorschlagAb(daten: { id: Id; grund: string | null; jetzt: Date; akteurId: Id; akteurName: string }): Promise<void>;
  /** Supabase: Datei über den Benutzer-Client (Storage-RLS wie Zeile). */
  holeGeraetVorschlagFotoInhalt(id: Id): Promise<{ vorschlag: GeraetVorschlag; inhalt: Uint8Array } | null>;
}
