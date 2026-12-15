// In-Memory-Repository für den Demo-Modus (BE-5). Gibt Kopien heraus, damit Aufrufer den Store nicht verändern.
import { randomUUID } from 'node:crypto';
import { anlassErledigtDurch } from '@/domain/anlass';
import { normalisiereNummer, type ImportBestand, type ImportGeraetAnlage } from '@/domain/import';
import { mangelUebergangErlaubt } from '@/domain/maengel';
import { imUebernahmeVerlauf } from '@/domain/nutzung';
import {
  AUFBEWAHRUNG_MAX_JAHRE,
  AUSGEMUSTERT_FEHLER,
  DOKUMENT_MAX_JE_GERAET,
  MANGEL_FOTO_MAX_JE_MANGEL,
  IMPORT_MAX_ZEILEN,
  KI_MAX_AUFRUFE_MA_TAG,
  KI_MAX_AUFRUFE_TAG,
  PROTOKOLL_PRO_SEITE,
  VERSAND_PROBLEME,
  type AbbestellbareMailArt,
  type Anlass,
  type AufbewahrungEinstellung,
  type ErinnerungEinstellung,
  type Ereignis,
  type Geraet,
  type GeraetDokument,
  type GeraetImport,
  type GeraetPruefart,
  type GeraetToken,
  type Id,
  type IsoDate,
  type KiEinstellung,
  type KiKontingent,
  type KiQuelle,
  type Mangel,
  type MangelFoto,
  type GeraetVorschlag,
  type Nachweis,
  type Uebernahme,
} from '@/domain/types';
import {
  SUCHE_MAX,
  type ExportProtokollDaten,
  type ExportRohdaten,
  type KurzAuswahl,
  type KurzRohdaten,
  type ProtokollRohdaten,
  type Repository,
  type WirksamerProtokollFilter,
  type StatusRohdaten,
  type TokenRohdaten,
  type UebernahmeVerlaufEintrag,
} from '../types';
import { neuerToken } from '../../token';
import { erzeugeDemoStand, type DemoStand } from './daten';

const kopie = <T>(wert: T): T => structuredClone(wert);
/** Ereignistypen für die Rekonstruktion zum Stichtag (F-67). */
const EXPORT_EREIGNIS_TYPEN: readonly Ereignis['typ'][] = ['frist_freigegeben', 'betriebsstatus_geaendert', 'geraet_verschoben', 'stammdaten_geaendert'];
const nachNeuestem = (a: Nachweis, b: Nachweis) => b.pruefdatum.localeCompare(a.pruefdatum) || b.erfasstAm.localeCompare(a.erfasstAm);

/** Höchstzahl hochgeladener PDFs im Speicher; danach wird das älteste verworfen. Demo-PDFs bleiben erhalten. */
export const DEMO_MAX_HOCHGELADENE_PDFS = 50;

export class DemoRepository implements Repository {
  /** Reihenfolge der hochgeladenen PDFs (älteste zuerst). */
  private readonly hochgeladen: Id[] = [];
  /** I4e: Reihenfolge der hochgeladenen Betriebsanleitungen (älteste zuerst), gleiche Höchstzahl wie Nachweise. */
  private readonly hochgeladeneDokumente: Id[] = [];
  /** I5: Reihenfolge der hochgeladenen Mangel-Fotos (älteste zuerst), gleiche Höchstzahl; Demo-Foto bleibt erhalten. */
  private readonly hochgeladeneFotos: Id[] = [];

  constructor(
    private readonly stand: DemoStand,
    private readonly maxPdfs: number = DEMO_MAX_HOCHGELADENE_PDFS,
  ) {}

  async holeOrganisation(id: Id) {
    return kopie(this.stand.organisationen.find((o) => o.id === id) ?? null);
  }
  async holeBenutzer(id: Id) {
    return kopie(this.stand.benutzer.find((b) => b.id === id) ?? null);
  }
  async listeBenutzer(organisationId: Id) {
    const ids = new Set(this.stand.mitgliedschaften.filter((m) => m.organisationId === organisationId).map((m) => m.benutzerId));
    return kopie(this.stand.benutzer.filter((b) => ids.has(b.id)));
  }
  async listeMitgliedschaften(organisationId: Id) {
    return kopie(this.stand.mitgliedschaften.filter((m) => m.organisationId === organisationId));
  }
  async mitgliedschaftenVonBenutzer(benutzerId: Id) {
    return kopie(this.stand.mitgliedschaften.filter((m) => m.benutzerId === benutzerId));
  }
  async listeBereiche(organisationId: Id) {
    return kopie(this.stand.bereiche.filter((b) => b.organisationId === organisationId));
  }
  async listeKatalog() {
    return kopie(this.stand.katalog);
  }
  async listeGeraete(organisationId: Id) {
    return kopie(this.stand.geraete.filter((g) => g.organisationId === organisationId));
  }
  async holeGeraet(id: Id) {
    return kopie(this.stand.geraete.find((g) => g.id === id) ?? null);
  }
  async listePruefarten(organisationId: Id) {
    return kopie(this.stand.pruefarten.filter((p) => p.organisationId === organisationId));
  }
  async holePruefart(id: Id) {
    return kopie(this.stand.pruefarten.find((p) => p.id === id) ?? null);
  }
  async listeNachweise(organisationId: Id) {
    return kopie(this.stand.nachweise.filter((n) => n.organisationId === organisationId));
  }
  async holeNachweis(id: Id) {
    return kopie(this.stand.nachweise.find((n) => n.id === id) ?? null);
  }
  async holeNachweisPdf(id: Id) {
    const pdf = this.stand.pdfs.get(id);
    return pdf ? new Uint8Array(pdf) : null;
  }
  async listeEreignisse(organisationId: Id, geraetId?: Id) {
    return kopie(
      this.stand.ereignisse.filter(
        (e) => e.organisationId === organisationId && (geraetId === undefined || e.geraetId === geraetId),
      ),
    );
  }

  /** nachweisId nur für Supabase (Trigger-Kontext); in der Demo steht der Bezug im Ereignis. */
  async setzeFrist({ pruefartId, frist, ereignis }: Parameters<Repository['setzeFrist']>[0]) {
    const p = this.stand.pruefarten.find((x) => x.id === pruefartId);
    if (!p) throw new Error('Prüfart nicht gefunden');
    p.frist = kopie(frist);
    this.stand.ereignisse.push(kopie(ereignis));
  }

  async erfasseNachweis({ nachweis, pdf, letztePruefung, ereignis }: Parameters<Repository['erfasseNachweis']>[0]) {
    const p = this.stand.pruefarten.find((x) => x.id === nachweis.geraetPruefartId);
    if (!p) throw new Error('Prüfart nicht gefunden');
    this.stand.nachweise.push(kopie(nachweis));
    this.stand.pdfs.set(nachweis.id, new Uint8Array(pdf));
    this.hochgeladen.push(nachweis.id);
    while (this.hochgeladen.length > this.maxPdfs) {
      const aeltestes = this.hochgeladen.shift();
      if (aeltestes !== undefined) this.stand.pdfs.delete(aeltestes);
    }
    if (letztePruefung !== null) {
      p.letztePruefung = letztePruefung;
      p.letztePruefungHerkunft = 'nachweis';
    }
    this.stand.ereignisse.push(kopie(ereignis));
  }

  // ---- Inkrement 2 ----

  async listeAnlaesse(organisationId: Id): Promise<Anlass[]> {
    return kopie(this.stand.anlaesse.filter((a) => a.organisationId === organisationId));
  }
  async holeAnlass(id: Id): Promise<Anlass | null> {
    return kopie(this.stand.anlaesse.find((a) => a.id === id) ?? null);
  }
  async listeMaengel(organisationId: Id): Promise<Mangel[]> {
    return kopie(this.stand.maengel.filter((m) => m.organisationId === organisationId));
  }
  async holeMangel(id: Id): Promise<Mangel | null> {
    return kopie(this.stand.maengel.find((m) => m.id === id) ?? null);
  }

  async speichereBereich({ bereich, neu, ereignis }: Parameters<Repository['speichereBereich']>[0]): Promise<void> {
    const vorhanden = this.stand.bereiche.find((b) => b.id === bereich.id);
    if (neu) {
      if (vorhanden) throw new Error('Bereich existiert bereits');
      const standortId = bereich.standortId || this.stand.standorte.find((s) => s.organisationId === bereich.organisationId)?.id;
      if (!standortId) throw new Error('Kein Standort');
      this.stand.bereiche.push(kopie({ ...bereich, standortId }));
    } else {
      if (!vorhanden) throw new Error('Bereich nicht gefunden');
      vorhanden.name = bereich.name;
      vorhanden.einsatzort = bereich.einsatzort;
    }
    this.stand.ereignisse.push(kopie(ereignis));
  }

  /** Demo: kein Versand. Unbekannte E-Mail → neuer Benutzer. */
  async ladeBenutzerEin({ email, name }: Parameters<Repository['ladeBenutzerEin']>[0]) {
    const vorhanden = this.stand.benutzer.find((b) => b.email.toLowerCase() === email.toLowerCase());
    if (vorhanden) return { benutzerId: vorhanden.id, neu: false };
    const id = randomUUID();
    this.stand.benutzer.push({ id, name, email: email.toLowerCase() });
    return { benutzerId: id, neu: true };
  }

  async speichereMitgliedschaft({ mitgliedschaft, benutzer, neu, ereignis }: Parameters<Repository['speichereMitgliedschaft']>[0]) {
    const doppelt = this.stand.mitgliedschaften.find(
      (m) => m.organisationId === mitgliedschaft.organisationId && m.benutzerId === mitgliedschaft.benutzerId && m.id !== mitgliedschaft.id,
    );
    if (doppelt) throw new Error('Mitgliedschaft existiert bereits');
    const i = this.stand.mitgliedschaften.findIndex((m) => m.id === mitgliedschaft.id);
    if (neu !== (i < 0)) throw new Error(neu ? 'Mitgliedschaft existiert bereits' : 'Mitgliedschaft nicht gefunden');
    if (i < 0) this.stand.mitgliedschaften.push(kopie(mitgliedschaft));
    else this.stand.mitgliedschaften[i] = kopie(mitgliedschaft);
    const b = this.stand.benutzer.find((x) => x.id === benutzer.id);
    if (b) b.name = benutzer.name;
    else this.stand.benutzer.push(kopie(benutzer));
    this.stand.ereignisse.push(kopie(ereignis));
  }

  private pruefart(id: Id) {
    const p = this.stand.pruefarten.find((x) => x.id === id);
    if (!p) throw new Error('Prüfart nicht gefunden');
    return p;
  }
  private geraet(id: Id) {
    const g = this.stand.geraete.find((x) => x.id === id);
    if (!g) throw new Error('Gerät nicht gefunden');
    return g;
  }

  async setzePruefer({ pruefartId, prueferId, ereignis }: Parameters<Repository['setzePruefer']>[0]) {
    this.pruefart(pruefartId).zugewiesenerPrueferId = prueferId;
    this.stand.ereignisse.push(kopie(ereignis));
  }
  async setzeGbuDokument({ pruefartId, gbuDokument, ereignis }: Parameters<Repository['setzeGbuDokument']>[0]) {
    this.pruefart(pruefartId).gbuDokument = kopie(gbuDokument);
    this.stand.ereignisse.push(kopie(ereignis));
  }
  async verschiebeGeraet({ geraetId, bereichId, ereignis }: Parameters<Repository['verschiebeGeraet']>[0]) {
    this.geraet(geraetId).bereichId = bereichId;
    this.stand.ereignisse.push(kopie(ereignis));
  }
  async setzeBetriebsstatus({ geraetId, betriebsstatus, ereignis }: Parameters<Repository['setzeBetriebsstatus']>[0]) {
    this.geraet(geraetId).betriebsstatus = betriebsstatus;
    this.stand.ereignisse.push(kopie(ereignis));
  }
  async erfasseAnlaesse({ anlaesse, ereignisse }: Parameters<Repository['erfasseAnlaesse']>[0]) {
    this.stand.anlaesse.push(...kopie(anlaesse));
    this.stand.ereignisse.push(...kopie(ereignisse));
  }
  async hebeAnlassAuf({ anlass, ereignis }: Parameters<Repository['hebeAnlassAuf']>[0]) {
    const a = this.stand.anlaesse.find((x) => x.id === anlass.id);
    if (!a) throw new Error('Anlass nicht gefunden');
    if (a.aufgehobenAm !== null) throw new Error('Anlass bereits aufgehoben');
    // Nur die Aufhebungsfelder ändern (Anlässe sind sonst unveränderlich).
    a.aufgehobenVon = anlass.aufgehobenVon;
    a.aufgehobenVonName = anlass.aufgehobenVonName;
    a.aufgehobenAm = anlass.aufgehobenAm;
    a.aufhebungsgrund = anlass.aufhebungsgrund;
    this.stand.ereignisse.push(kopie(ereignis));
  }
  async erfasseMangel({ mangel, ereignis }: Parameters<Repository['erfasseMangel']>[0]) {
    this.stand.maengel.push(kopie(mangel));
    // F-76: Rolle des Melders zum Meldezeitpunkt festhalten (wie Trigger mangel_erfasst_rolle).
    const rolle = this.stand.mitgliedschaften.find((m) => m.organisationId === mangel.organisationId && m.benutzerId === mangel.erfasstVon)?.rolle;
    if (rolle) this.stand.melderRollen = { ...this.stand.melderRollen, [mangel.id]: rolle };
    this.stand.ereignisse.push(kopie(ereignis));
  }
  async aktualisiereMangel({ mangel, ereignis }: Parameters<Repository['aktualisiereMangel']>[0]) {
    const i = this.stand.maengel.findIndex((x) => x.id === mangel.id);
    if (i < 0) throw new Error('Mangel nicht gefunden');
    const alt = this.stand.maengel[i];
    if (!mangelUebergangErlaubt(alt.status, mangel.status)) throw new Error(`Übergang ${alt.status} → ${mangel.status} nicht erlaubt`);
    // Beschreibung, Schwere und Bezug bleiben unverändert (F-14).
    this.stand.maengel[i] = kopie({
      ...mangel,
      geraetId: alt.geraetId,
      geraetPruefartId: alt.geraetPruefartId,
      nachweisId: alt.nachweisId,
      beschreibung: alt.beschreibung,
      schwere: alt.schwere,
      erfasstVon: alt.erfasstVon,
      erfasstVonName: alt.erfasstVonName,
      erfasstAm: alt.erfasstAm,
    });
    this.stand.ereignisse.push(kopie(ereignis));
  }

  // ---- Inkrement I3M ----

  async listeTokens(organisationId: Id): Promise<GeraetToken[]> {
    return kopie(this.stand.tokens.filter((t) => t.organisationId === organisationId));
  }
  /** Nur offene Übernahmen (wie Supabase-Filter bis is null); die Sichtbarkeit nach Rolle setzen die Dienste durch. */
  async listeOffeneUebernahmen(organisationId: Id, geraetId?: Id): Promise<Uebernahme[]> {
    return kopie(
      this.stand.uebernahmen.filter(
        (u) => u.bis === null && u.organisationId === organisationId && (geraetId === undefined || u.geraetId === geraetId),
      ),
    );
  }
  /** Wie RPC uebernahmen_verlauf ohne Rollenprüfung (Dienst prüft uebernahmen.lesen): ein Gerät, abgeschlossen, Person
   *  vorhanden, Ende innerhalb der letzten 90 Tage, ohne beendetVon, neueste zuerst. */
  async listeUebernahmeVerlauf(geraetId: Id, jetzt: Date): Promise<UebernahmeVerlaufEintrag[]> {
    return kopie(
      this.stand.uebernahmen
        .filter((u) => u.geraetId === geraetId && imUebernahmeVerlauf(u, jetzt))
        .sort((a, b) => (b.bis ?? '').localeCompare(a.bis ?? '') || a.id.localeCompare(b.id))
        .map((u) => ({ ...u, beendetVon: null })),
    );
  }

  async listeKurzRohdaten(organisationId: Id, auswahl: KurzAuswahl, fuerBenutzerId: Id): Promise<KurzRohdaten[]> {
    const geraete = this.stand.geraete.filter((g) => g.organisationId === organisationId);
    let treffer: Geraet[];
    if (auswahl.art === 'meine') {
      const uebernommen = new Set(
        this.stand.uebernahmen.filter((u) => u.bis === null && u.benutzerId === fuerBenutzerId).map((u) => u.geraetId),
      );
      // F-80: ausgemustert nicht in „Meine Geräte“ und nicht in der Suche (wie ma_kurzansichten)
      treffer = geraete.filter((g) => g.betriebsstatus !== 'ausgemustert' && (g.zugeordnetAn === fuerBenutzerId || uebernommen.has(g.id)));
    } else if (auswahl.art === 'suche') {
      const q = auswahl.suche.trim().toLocaleLowerCase('de');
      if (q.length < 2) return [];
      treffer = geraete
        .filter((g) => g.betriebsstatus !== 'ausgemustert')
        .filter((g) => [g.bezeichnung, g.inventarnummer, g.seriennummer, g.hersteller].some((f) => f?.toLocaleLowerCase('de').includes(q)))
        .sort((a, b) => a.bezeichnung.localeCompare(b.bezeichnung, 'de'))
        .slice(0, SUCHE_MAX);
    } else {
      const ids = new Set(auswahl.geraetIds);
      treffer = geraete.filter((g) => ids.has(g.id));
    }
    return treffer.map((g) => {
      const offen = this.stand.uebernahmen.find((u) => u.geraetId === g.id && u.bis === null) ?? null;
      const vonMir = offen !== null && offen.benutzerId === fuerBenutzerId;
      return {
        ...this.statusRohdaten(g),
        geraetId: g.id,
        bereichName: this.stand.bereiche.find((b) => b.id === g.bereichId)?.name ?? '',
        zugeordnetMir: g.zugeordnetAn === fuerBenutzerId,
        offeneUebernahme: offen ? { vonMir, seit: vonMir ? offen.von : null } : null,
      };
    });
  }

  /** Nur aktive Tokens. eigeneOrganisation nur, wenn fuer.organisationId die Geräte-Organisation ist und der Benutzer dort
   *  aktives Mitglied ist (wie geraet_oeffentlich). */
  async holeTokenRohdaten(token: string, fuer: { benutzerId: Id; organisationId: Id } | null): Promise<TokenRohdaten | null> {
    const t = this.stand.tokens.find((x) => x.token === token && x.aktiv);
    const g = t ? this.stand.geraete.find((x) => x.id === t.geraetId) : undefined;
    const org = g ? this.stand.organisationen.find((o) => o.id === g.organisationId) : undefined;
    if (!g || !org) return null;
    const mitglied =
      fuer !== null &&
      fuer.organisationId === g.organisationId &&
      this.stand.mitgliedschaften.some((m) => m.organisationId === g.organisationId && m.benutzerId === fuer.benutzerId && m.aktiv);
    return { ...this.statusRohdaten(g), organisationName: org.name, eigeneOrganisation: mitglied ? { geraetId: g.id } : null };
  }

  /**
   * Gemeinsamer Teil von Kurz- und Token-Rohdaten, wie app.geraet_status_json: nur öffentliche Felder (F-24), keine
   * internen IDs, kein Verlauf – je Prüfart nur der neueste Nachweis (mit Prüfername), nur offene Anlässe, offene Mängel
   * nur mit Schwere. Prüfarten nummeriert nach Bezeichnung, dann ID (wie row_number() in SQL).
   */
  private statusRohdaten(g: Geraet): StatusRohdaten {
    const pruefarten = this.stand.pruefarten
      .filter((p) => p.geraetId === g.id)
      .sort((a, b) => (a.bezeichnung < b.bezeichnung ? -1 : a.bezeichnung > b.bezeichnung ? 1 : a.id.localeCompare(b.id)));
    const nr = new Map(pruefarten.map((p, i) => [p.id, i + 1]));
    const alleNachweise = this.stand.nachweise.filter((n) => n.geraetId === g.id);
    const neueste = pruefarten
      .map((p) => alleNachweise.filter((n) => n.geraetPruefartId === p.id).sort(nachNeuestem)[0])
      .filter((n): n is Nachweis => n !== undefined)
      .sort(nachNeuestem);
    return kopie({
      geraet: {
        bezeichnung: g.bezeichnung,
        inventarnummer: g.inventarnummer,
        hersteller: g.hersteller,
        typ: g.typ,
        kategorie: g.kategorie,
        betriebsstatus: g.betriebsstatus,
      },
      pruefarten: pruefarten.map((p) => ({
        nr: nr.get(p.id)!,
        bezeichnung: p.bezeichnung,
        letztePruefung: p.letztePruefung,
        letztePruefungHerkunft: p.letztePruefungHerkunft,
        frist: p.frist ? { monate: p.frist.monate, quelle: p.frist.quelle, stufe: p.frist.stufe, fundstelle: p.frist.fundstelle } : null,
      })),
      nachweise: neueste.map((n) => ({
        pruefartNr: nr.get(n.geraetPruefartId)!,
        pruefdatum: n.pruefdatum,
        ergebnis: n.ergebnis,
        erfasstAm: n.erfasstAm,
        prueferName: n.prueferName,
      })),
      anlaesse: this.stand.anlaesse
        .filter((a) => a.geraetId === g.id && nr.has(a.geraetPruefartId) && anlassErledigtDurch(a, alleNachweise).offen)
        .map((a) => ({ pruefartNr: nr.get(a.geraetPruefartId)!, datum: a.datum, erfasstAm: a.erfasstAm, aufgehobenAm: a.aufgehobenAm })),
      offeneMaengel: this.stand.maengel.filter((m) => m.geraetId === g.id && m.status !== 'behoben').map((m) => ({ schwere: m.schwere })),
    });
  }

  async starteUebernahme({ uebernahme, vorherige }: Parameters<Repository['starteUebernahme']>[0]): Promise<void> {
    const offen = this.stand.uebernahmen.find((u) => u.geraetId === uebernahme.geraetId && u.bis === null);
    if (offen && (!vorherige || offen.id !== vorherige.id)) throw new Error('Gerät hat bereits eine offene Übernahme');
    if (offen && vorherige) {
      offen.bis = vorherige.bis;
      offen.endeArt = vorherige.endeArt;
      offen.beendetVon = vorherige.beendetVon;
    }
    this.stand.uebernahmen.push(kopie(uebernahme));
  }

  async beendeUebernahme({ uebernahme }: Parameters<Repository['beendeUebernahme']>[0]): Promise<void> {
    const u = this.stand.uebernahmen.find((x) => x.id === uebernahme.id);
    if (!u) throw new Error('Übernahme nicht gefunden');
    if (u.bis !== null) throw new Error('Übernahme bereits beendet');
    // Nur die Endefelder ändern (einmaliges Beenden).
    u.bis = uebernahme.bis;
    u.endeArt = uebernahme.endeArt;
    u.beendetVon = uebernahme.beendetVon;
  }

  async setzeZuordnung({ geraetId, benutzerId, ereignis }: Parameters<Repository['setzeZuordnung']>[0]): Promise<void> {
    const g = this.geraet(geraetId);
    if (benutzerId !== null && g.kategorie !== 'personenbezogen') throw new Error('Nur personenbezogene Geräte');
    g.zugeordnetAn = benutzerId;
    this.stand.ereignisse.push(kopie(ereignis));
  }

  async erneuereToken({ geraetId, neu, ereignis }: Parameters<Repository['erneuereToken']>[0]): Promise<string> {
    this.geraet(geraetId);
    for (const t of this.stand.tokens) {
      if (t.geraetId === geraetId && t.aktiv) {
        t.aktiv = false;
        t.deaktiviertAm = neu.erstelltAm;
      }
    }
    this.stand.tokens.push(kopie({ ...neu, geraetId, aktiv: true, deaktiviertAm: null }));
    this.stand.ereignisse.push(kopie(ereignis));
    return neu.token;
  }

  /** F-20 Austritt: Zuordnungen lösen, offene Übernahmen mit Ende-Art 'austritt'. Ohne Ereignis (Anlass ist mitglied_gespeichert). */
  async loeseNutzungen({ organisationId, benutzerId, jetzt }: Parameters<Repository['loeseNutzungen']>[0]): Promise<void> {
    for (const g of this.stand.geraete) {
      if (g.organisationId === organisationId && g.zugeordnetAn === benutzerId) g.zugeordnetAn = null;
    }
    for (const u of this.stand.uebernahmen) {
      if (u.organisationId === organisationId && u.benutzerId === benutzerId && u.bis === null) {
        u.bis = jetzt;
        u.endeArt = 'austritt';
        u.beendetVon = null;
      }
    }
  }

  async legeGeraetAn({ geraet, pruefarten, ereignis, token }: Parameters<Repository['legeGeraetAn']>[0]) {
    this.stand.geraete.push(kopie(geraet));
    this.stand.pruefarten.push(...kopie(pruefarten));
    this.stand.tokens.push(kopie(token));
    this.stand.ereignisse.push(kopie(ereignis));
  }

  // ------------------------------------------------------------ I3 (BE-25)
  async listeErinnerungEinstellungen(organisationId: Id): Promise<ErinnerungEinstellung[]> {
    return kopie(this.stand.erinnerungEinstellungen.filter((e) => e.organisationId === organisationId));
  }

  async speichereErinnerungEinstellung({ einstellung, ereignis }: Parameters<Repository['speichereErinnerungEinstellung']>[0]): Promise<void> {
    const bereich = this.stand.bereiche.find((b) => b.id === einstellung.bereichId);
    if (!bereich || bereich.organisationId !== einstellung.organisationId) throw new Error('Bereich gehört nicht zur Organisation');
    const liste = this.stand.erinnerungEinstellungen;
    const i = liste.findIndex((e) => e.bereichId === einstellung.bereichId);
    if (i >= 0) liste[i] = kopie(einstellung);
    else liste.push(kopie(einstellung));
    this.stand.ereignisse.push(kopie(ereignis));
  }

  async listeEigeneAbmeldungen(organisationId: Id, benutzerId: Id): Promise<AbbestellbareMailArt[]> {
    return this.stand.mailAbmeldungen
      .filter((a) => a.organisationId === organisationId && a.benutzerId === benutzerId && a.abgemeldet)
      .map((a) => a.art);
  }

  async setzeEigeneAbmeldung({ organisationId, benutzerId, art, abgemeldet, jetzt }: Parameters<Repository['setzeEigeneAbmeldung']>[0]): Promise<void> {
    setzeAbmeldung(this.stand, { organisationId, benutzerId, art, abgemeldet, jetzt });
  }

  /** Demo: gefiltert und seitenweise, aber NICHT maskiert – das tut der Dienst (F-41). */
  async listeMailProtokoll(organisationId: Id, filter: WirksamerProtokollFilter): Promise<ProtokollRohdaten> {
    return protokollRohdaten(this.stand, organisationId, filter);
  }

  // ---------- I4a (§13.6, BE-33) ----------

  /** Über alle Geräte der Organisation (auch fremde Bereiche), normalisiert. Die Demo kennt keine Sitzung:
   *  geraetId wird immer geliefert; der Dienst blendet sie außerhalb des Geltungsbereichs aus (wie import_dubletten). */
  async importDubletten(organisationId: Id, inventarnummern: string[], seriennummern: string[]): Promise<ImportBestand> {
    if (inventarnummern.length > IMPORT_MAX_ZEILEN || seriennummern.length > IMPORT_MAX_ZEILEN) {
      throw new Error('Höchstens 500 Werte je Liste');
    }
    const geraete = this.stand.geraete
      .filter((g) => g.organisationId === organisationId)
      .sort((a, b) => a.id.localeCompare(b.id));
    const treffer = (werte: string[], feld: 'inventarnummer' | 'seriennummer') => {
      const gesucht = new Set(werte.map(normalisiereNummer).filter((w) => w !== ''));
      const gefunden = new Map<string, Id>();
      for (const g of geraete) {
        const roh = g[feld];
        if (roh === null) continue;
        const n = normalisiereNummer(roh);
        if (gesucht.has(n) && !gefunden.has(n)) gefunden.set(n, g.id);
      }
      return [...gefunden.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([wert, geraetId]) => ({ wert, geraetId }));
    };
    return { inventarnummern: treffer(inventarnummern, 'inventarnummer'), seriennummern: treffer(seriennummern, 'seriennummer') };
  }

  /** Atomar wie RPC geraete_importieren: erst alles prüfen, dann schreiben. Erzeugt Tokens und Ereignisse
   *  (geraet_angelegt + importId je Gerät, ein geraete_importiert) wie die Supabase-Trigger. Setzt nie eine Frist. */
  async geraeteImportieren(imp: Omit<GeraetImport, 'erstelltVonName' | 'erstelltAm'>, anlagen: ImportGeraetAnlage[]): Promise<Id> {
    const org = imp.organisationId;
    if (anlagen.length < 1 || anlagen.length > IMPORT_MAX_ZEILEN) throw new Error('Import: 1 bis 500 Geräte je Import');
    if (anlagen.length > imp.zeilenGesamt) throw new Error('Import: mehr Geräte als Zeilen');
    if (this.stand.importe.some((i) => i.id === imp.id)) throw new Error('Import existiert bereits');
    if ((imp.quelle === 'datei') !== (imp.kiModell === null)) throw new Error('Import: Modell nur und immer bei KI-Quelle');
    const bereichIds = new Set(this.stand.bereiche.filter((b) => b.organisationId === org).map((b) => b.id));
    // Normalisiert wie normalisiereNummer und RPC app.import_dubletten_pruefen (Liste und ganzer Betrieb)
    const vergeben = new Set(
      this.stand.geraete.filter((g) => g.organisationId === org && g.inventarnummer !== null).map((g) => normalisiereNummer(g.inventarnummer!)),
    );
    for (const a of anlagen) {
      const fehler = (text: string) => new Error(`Zeile ${a.zeileNr}: ${text}`);
      if (!bereichIds.has(a.geraet.bereichId)) throw fehler('Bereich gehört nicht zur Organisation');
      if (a.pruefarten.length === 0) throw fehler('Mindestens eine Prüfart');
      const nummer = a.geraet.inventarnummer === null ? '' : normalisiereNummer(a.geraet.inventarnummer);
      if (nummer !== '') {
        if (vergeben.has(nummer)) throw fehler(`Inventarnummer ${a.geraet.inventarnummer} ist bereits vergeben`);
        vergeben.add(nummer);
      }
      for (const p of a.pruefarten) {
        // I4b: 'ki_vorschlag' nur bei Quelle 'ki_dokument' (wie RPC geraete_importieren)
        const erlaubt = p.letztePruefungHerkunft === 'import' || p.letztePruefungHerkunft === 'unbekannt' ||
          (p.letztePruefungHerkunft === 'ki_vorschlag' && imp.quelle === 'ki_dokument');
        if (!erlaubt) {
          throw fehler(`Herkunft ${p.letztePruefungHerkunft} ist beim Import nicht erlaubt`);
        }
        if ((p.letztePruefung === null) !== (p.letztePruefungHerkunft === 'unbekannt')) throw fehler('Datum und Herkunft passen nicht');
      }
    }

    const jetzt = new Date().toISOString();
    const name = this.stand.benutzer.find((b) => b.id === imp.erstelltVon)?.name ?? 'System';
    const eintrag: GeraetImport = { ...imp, angelegt: anlagen.length, erstelltVonName: name, erstelltAm: jetzt };
    const ereignis = (geraetId: Id | null, typ: Ereignis['typ'], daten: Record<string, unknown>): Ereignis => ({
      id: randomUUID(), organisationId: org, geraetId, typ, akteurId: imp.erstelltVon, akteurName: name, zeitpunkt: jetzt, daten,
    });
    const geraete: Geraet[] = [];
    const pruefarten: GeraetPruefart[] = [];
    const tokens: GeraetToken[] = [];
    const ereignisse: Ereignis[] = [
      ereignis(null, 'geraete_importiert', {
        importId: imp.id,
        quelle: imp.quelle,
        dateiname: imp.dateiname,
        zeilenGesamt: imp.zeilenGesamt,
        angelegt: anlagen.length,
        bereichIds: [...new Set(anlagen.map((a) => a.geraet.bereichId))],
        ...(imp.kiModell !== null ? { modell: imp.kiModell } : {}), // I4b (F-65)
      }),
    ];
    for (const a of anlagen) {
      const g: Geraet = {
        id: randomUUID(),
        organisationId: org,
        bereichId: a.geraet.bereichId,
        bezeichnung: a.geraet.bezeichnung,
        inventarnummer: a.geraet.inventarnummer,
        geraetegruppe: a.geraet.geraetegruppe,
        kategorie: a.geraet.kategorie,
        hersteller: a.geraet.hersteller,
        typ: a.geraet.typ,
        seriennummer: a.geraet.seriennummer,
        baujahr: a.geraet.baujahr,
        einsatzort: null, // F-52: Einsatzort wird nicht importiert
        betriebsstatus: 'in_betrieb',
        angelegtAm: jetzt,
        zugeordnetAn: null,
        importId: imp.id,
        ausgemustertAm: null,
        ausgemustertGrund: null,
      };
      geraete.push(g);
      for (const p of a.pruefarten) {
        pruefarten.push({
          id: randomUUID(),
          organisationId: org,
          geraetId: g.id,
          katalogSchluessel: p.katalogSchluessel,
          bezeichnung: p.bezeichnung,
          herstellerfristMonate: p.herstellerfristMonate,
          herstellerfristQuelle: p.herstellerfristMonate === null ? null : p.herstellerfristQuelle,
          frist: null, // F-55: nie eine Frist aus dem Import
          letztePruefung: p.letztePruefung,
          letztePruefungHerkunft: p.letztePruefung === null ? 'unbekannt' : p.letztePruefungHerkunft,
          zugewiesenerPrueferId: null,
          gbuDokument: null,
        });
      }
      tokens.push({ id: randomUUID(), organisationId: org, geraetId: g.id, token: neuerToken(), aktiv: true, erstelltAm: jetzt, deaktiviertAm: null });
      ereignisse.push(
        ereignis(g.id, 'geraet_angelegt', {
          bezeichnung: g.bezeichnung,
          bereichId: g.bereichId,
          pruefarten: a.pruefarten.map((p) => p.bezeichnung),
          importId: imp.id,
        }),
      );
    }
    this.stand.importe.push(eintrag);
    this.stand.geraete.push(...geraete);
    this.stand.pruefarten.push(...pruefarten);
    this.stand.tokens.push(...tokens);
    this.stand.ereignisse.push(...ereignisse);
    return imp.id;
  }

  async listeImporte(organisationId: Id, nurVon: Id | null): Promise<GeraetImport[]> {
    return kopie(
      this.stand.importe
        .filter((i) => i.organisationId === organisationId && (nurVon === null || i.erstelltVon === nurVon))
        .sort((a, b) => b.erstelltAm.localeCompare(a.erstelltAm) || b.id.localeCompare(a.id)),
    );
  }

  async holeImport(id: Id): Promise<GeraetImport | null> {
    return kopie(this.stand.importe.find((i) => i.id === id) ?? null);
  }

  async listeGeraeteVonImport(importId: Id): Promise<Geraet[]> {
    return kopie(this.stand.geraete.filter((g) => g.importId === importId));
  }

  // ---------- I4b (§15.6, BE-39) ----------

  async holeKiEinstellung(organisationId: Id): Promise<KiEinstellung> {
    const e = this.stand.kiEinstellungen.find((x) => x.organisationId === organisationId);
    return kopie(
      e ?? { organisationId, aktiv: false, zustimmungVersion: null, modell: null, geaendertVon: null, geaendertVonName: null, geaendertAm: null },
    );
  }

  /** Wie Tabelle ki_einstellung + Trigger: stempelt geaendert_* und schreibt ki_import_eingestellt.
   *  akteur: nur Demo (Supabase nimmt auth.uid() im Trigger). */
  async speichereKiEinstellung(
    organisationId: Id,
    aktiv: boolean,
    zustimmungVersion: number | null,
    modell: string | null,
    akteur?: { id: Id; name: string },
  ): Promise<KiEinstellung> {
    if (aktiv && zustimmungVersion === null) throw new Error('KI-Import: Einschalten nur mit Zustimmung');
    const jetzt = new Date().toISOString();
    const akteurId = akteur?.id ?? null;
    const name = akteur?.name ?? 'System';
    const neu: KiEinstellung = { organisationId, aktiv, zustimmungVersion, modell, geaendertVon: akteurId, geaendertVonName: akteurId ? name : null, geaendertAm: jetzt };
    this.stand.kiEinstellungen = [...this.stand.kiEinstellungen.filter((x) => x.organisationId !== organisationId), neu];
    this.stand.ereignisse.push({
      id: randomUUID(),
      organisationId,
      geraetId: null,
      typ: 'ki_import_eingestellt',
      akteurId: akteurId ?? 'system',
      akteurName: name,
      zeitpunkt: jetzt,
      daten: { aktiv, zustimmungVersion, modell },
    });
    return kopie(neu);
  }

  /** Wie RPC ki_aufruf_reservieren: nur mit aktiver Einstellung; ≥ KI_MAX_AUFRUFE_TAG nicht abgelehnte Aufrufe am Tag → null,
   *  im Kontingent 'mitarbeiter' schon ab KI_MAX_AUFRUFE_MA_TAG (abgelehnter Versuch wird ohne Personenbezug gezählt).
   *  Synchron, daher ohne Wettlauf. */
  async kiAufrufReservieren(organisationId: Id, quelle: KiQuelle, modell: string, heute: IsoDate, kontingent: KiKontingent): Promise<Id | null> {
    const einstellung = this.stand.kiEinstellungen.find((x) => x.organisationId === organisationId);
    if (!einstellung?.aktiv) return null;
    const zaehlend = this.stand.kiAufrufe.filter((a) => a.organisationId === organisationId && a.datum === heute && a.status !== 'abgelehnt');
    const anzahlMa = zaehlend.filter((a) => a.kontingent === 'mitarbeiter').length;
    const id = randomUUID();
    const voll = zaehlend.length >= KI_MAX_AUFRUFE_TAG || (kontingent === 'mitarbeiter' && anzahlMa >= KI_MAX_AUFRUFE_MA_TAG);
    const status = voll ? 'abgelehnt' : 'reserviert';
    this.stand.kiAufrufe.push({ id, organisationId, zeitpunkt: new Date().toISOString(), datum: heute, quelle, modell, status, kontingent, tokenEin: null, tokenAus: null });
    return status === 'abgelehnt' ? null : id;
  }

  async kiAufrufAbschliessen(id: Id, status: 'ok' | 'fehler', tokenEin: number | null, tokenAus: number | null): Promise<void> {
    const a = this.stand.kiAufrufe.find((x) => x.id === id && x.status === 'reserviert');
    if (!a) throw new Error('KI-Aufruf nicht gefunden oder schon abgeschlossen');
    a.status = status;
    a.tokenEin = tokenEin;
    a.tokenAus = tokenAus;
  }

  async kiImportAktiv(organisationId: Id): Promise<boolean> {
    return (await this.holeKiEinstellung(organisationId)).aktiv;
  }

  async kiAufrufeHeute(organisationId: Id, heute: IsoDate): Promise<number> {
    return this.stand.kiAufrufe.filter((a) => a.organisationId === organisationId && a.datum === heute && a.status !== 'abgelehnt').length;
  }

  /** F-61 (b): Namen aller Mitgliedschaften (auch inaktive) + Prüfernamen der Nachweise der Organisation. */
  async bekannteNamen(organisationId: Id): Promise<string[]> {
    const ids = new Set(this.stand.mitgliedschaften.filter((m) => m.organisationId === organisationId).map((m) => m.benutzerId));
    const namen = new Set<string>();
    for (const b of this.stand.benutzer) if (ids.has(b.id) && b.name.trim() !== '') namen.add(b.name.trim());
    for (const n of this.stand.nachweise) if (n.organisationId === organisationId && n.prueferName.trim() !== '') namen.add(n.prueferName.trim());
    return [...namen].sort((a, b) => a.localeCompare(b, 'de'));
  }

  // ---------- I4c (§17.7 Teil A, BE-45)

  /** Wie Supabase (RLS + Filter): Geräte der Organisation, bei Auswahl nur mit aktuellem Bereich in der Liste. */
  async holeExportRohdaten(organisationId: Id, bereichIds: readonly Id[] | null): Promise<ExportRohdaten> {
    const organisation = this.stand.organisationen.find((o) => o.id === organisationId);
    if (!organisation) throw new Error('Organisation nicht gefunden');
    const geraete = this.stand.geraete.filter(
      (g) => g.organisationId === organisationId && (bereichIds === null || bereichIds.includes(g.bereichId)),
    );
    const ids = new Set(geraete.map((g) => g.id));
    const maengel = this.stand.maengel.filter((m) => m.organisationId === organisationId && ids.has(m.geraetId));
    const namen: Record<Id, string> = {};
    for (const m of maengel) {
      if (m.verantwortlichId === null) continue;
      const b = this.stand.benutzer.find((x) => x.id === m.verantwortlichId);
      if (b) namen[b.id] = b.name;
    }
    return kopie({
      organisation,
      bereiche: this.stand.bereiche.filter((b) => b.organisationId === organisationId),
      geraete,
      pruefarten: this.stand.pruefarten.filter((p) => p.organisationId === organisationId && ids.has(p.geraetId)),
      nachweise: this.stand.nachweise.filter((n) => n.organisationId === organisationId && ids.has(n.geraetId)),
      anlaesse: this.stand.anlaesse.filter((a) => a.organisationId === organisationId && ids.has(a.geraetId)),
      maengel,
      ereignisse: this.stand.ereignisse.filter(
        (e) => e.organisationId === organisationId && e.geraetId !== null && ids.has(e.geraetId) && EXPORT_EREIGNIS_TYPEN.includes(e.typ),
      ),
      katalog: this.stand.katalog,
      namen,
      aufbewahrungJahre: this.stand.aufbewahrungen.find((x) => x.organisationId === organisationId)?.jahre ?? null, // I4e (F-82)
    });
  }

  /** Wie RPC export_protokollieren: genau ein Ereignis export_erstellt ohne Gerät. */
  async protokolliereExport(organisationId: Id, daten: ExportProtokollDaten, ereignis: Ereignis): Promise<void> {
    if (ereignis.organisationId !== organisationId || ereignis.typ !== 'export_erstellt' || ereignis.geraetId !== null) {
      throw new Error('Export-Ereignis ungültig');
    }
    this.stand.ereignisse.push(kopie({ ...ereignis, daten: { ...daten } }));
  }

  // ---------- I4e (§17.7 Teil C, BE-54/BE-55/BE-57)

  private nichtAusgemustert(geraetId: Id): Geraet {
    const g = this.geraet(geraetId);
    if (g.betriebsstatus === 'ausgemustert') throw new Error(AUSGEMUSTERT_FEHLER);
    return g;
  }

  /** Wie RPC geraet_ausmustern (eine „Transaktion“: erst prüfen, dann schreiben). Akteur aus dem ersten Ereignis. */
  async ausmustern({ geraetId, grund, jetzt, ereignisse }: Parameters<Repository['ausmustern']>[0]): Promise<void> {
    const g = this.nichtAusgemustert(geraetId);
    const begruendung = grund.trim();
    if (begruendung.length < 10 || begruendung.length > 500) throw new Error('Begründung 10 bis 500 Zeichen');
    const akteur = ereignisse[0]?.akteurId ?? null;
    g.betriebsstatus = 'ausgemustert';
    g.ausgemustertAm = jetzt;
    g.ausgemustertGrund = begruendung;
    g.zugeordnetAn = null;
    for (const u of this.stand.uebernahmen) {
      if (u.geraetId === geraetId && u.bis === null) {
        u.bis = jetzt;
        u.endeArt = 'beendet_verwaltung';
        u.beendetVon = akteur;
      }
    }
    this.stand.ereignisse.push(...kopie(ereignisse));
  }

  /** Wie RPC geraet_reaktivieren: nur aus 'ausgemustert', Ergebnis immer 'ausser_betrieb' (F-81). */
  async reaktivieren({ geraetId, grund, ereignis }: Parameters<Repository['reaktivieren']>[0]): Promise<void> {
    const g = this.geraet(geraetId);
    if (g.betriebsstatus !== 'ausgemustert') throw new Error('Das Gerät ist nicht ausgemustert.');
    if (grund.trim().length < 10) throw new Error('Begründung mindestens 10 Zeichen');
    g.betriebsstatus = 'ausser_betrieb';
    g.ausgemustertAm = null;
    g.ausgemustertGrund = null;
    this.stand.ereignisse.push(kopie(ereignis));
  }

  /** Wie RPC geraet_stammdaten_speichern: nur erlaubte Felder, Folgen nach F-83 nur mit Bestätigung, Dublette normalisiert. */
  async speichereStammdaten({ geraetId, werte, folgenBestaetigt, jetzt, ereignisse }: Parameters<Repository['speichereStammdaten']>[0]): Promise<void> {
    const g = this.nichtAusgemustert(geraetId);
    const neueKategorie = werte.kategorie as Geraet['kategorie'];
    const offen = this.stand.uebernahmen.find((u) => u.geraetId === geraetId && u.bis === null);
    const zuordnungLoesen = neueKategorie !== g.kategorie && g.kategorie === 'personenbezogen' && g.zugeordnetAn !== null;
    const uebernahmeBeenden = neueKategorie !== g.kategorie && g.kategorie === 'wechselnd' && offen !== undefined;
    if ((zuordnungLoesen || uebernahmeBeenden) && !folgenBestaetigt) throw new Error('Folgen nicht bestätigt');
    const nummer = typeof werte.inventarnummer === 'string' ? normalisiereNummer(werte.inventarnummer) : '';
    if (
      nummer !== '' &&
      this.stand.geraete.some(
        (x) => x.organisationId === g.organisationId && x.id !== g.id && x.inventarnummer !== null && normalisiereNummer(x.inventarnummer) === nummer,
      )
    ) {
      throw new Error('Inventarnummer bereits vergeben');
    }
    const text = (v: string | number | null) => (v === null ? null : String(v));
    g.bezeichnung = String(werte.bezeichnung);
    g.inventarnummer = text(werte.inventarnummer);
    g.hersteller = text(werte.hersteller);
    g.typ = text(werte.typ);
    g.seriennummer = text(werte.seriennummer);
    g.baujahr = werte.baujahr === null ? null : Number(werte.baujahr);
    g.einsatzort = (werte.einsatzort as Geraet['einsatzort']) ?? null;
    g.kategorie = neueKategorie;
    if (zuordnungLoesen || neueKategorie !== 'personenbezogen') g.zugeordnetAn = null;
    if (uebernahmeBeenden && offen) {
      offen.bis = jetzt;
      offen.endeArt = 'beendet_verwaltung';
      offen.beendetVon = ereignisse[0]?.akteurId ?? null;
    }
    this.stand.ereignisse.push(...kopie(ereignisse));
  }

  async holeAufbewahrung(organisationId: Id): Promise<AufbewahrungEinstellung> {
    const e = this.stand.aufbewahrungen.find((x) => x.organisationId === organisationId);
    return kopie(e ?? { organisationId, jahre: null, geaendertVon: null, geaendertVonName: null, geaendertAm: null });
  }

  /** Wie Tabelle aufbewahrung_einstellung + Trigger: stempelt geaendert_* aus dem Ereignis und speichert es. */
  async speichereAufbewahrung(organisationId: Id, jahre: number | null, ereignis: Ereignis): Promise<AufbewahrungEinstellung> {
    if (jahre !== null && (!Number.isInteger(jahre) || jahre < 1 || jahre > AUFBEWAHRUNG_MAX_JAHRE)) throw new Error('Jahre 1 bis 30');
    const neu: AufbewahrungEinstellung = {
      organisationId,
      jahre,
      geaendertVon: ereignis.akteurId,
      geaendertVonName: ereignis.akteurName,
      geaendertAm: ereignis.zeitpunkt,
    };
    this.stand.aufbewahrungen = [...this.stand.aufbewahrungen.filter((x) => x.organisationId !== organisationId), neu];
    this.stand.ereignisse.push(kopie(ereignis));
    return kopie(neu);
  }

  async listeDokumente(geraetId: Id): Promise<GeraetDokument[]> {
    return kopie(
      this.stand.dokumente
        .filter((d) => d.geraetId === geraetId)
        .sort((a, b) => b.hochgeladenAm.localeCompare(a.hochgeladenAm) || b.id.localeCompare(a.id)),
    );
  }

  /** Wie Tabelle geraet_dokument + Trigger: nicht ausgemustert, ≤ DOKUMENT_MAX_JE_GERAET, unveränderlich. */
  async speichereDokument(dokument: GeraetDokument, inhalt: Uint8Array, ereignis: Ereignis): Promise<void> {
    const g = this.nichtAusgemustert(dokument.geraetId);
    if (g.organisationId !== dokument.organisationId) throw new Error('Gerät gehört nicht zur Organisation');
    if (this.stand.dokumente.some((d) => d.id === dokument.id)) throw new Error('Dokument existiert bereits');
    if (this.stand.dokumente.filter((d) => d.geraetId === dokument.geraetId).length >= DOKUMENT_MAX_JE_GERAET) {
      throw new Error('Höchstens 10 Dokumente je Gerät');
    }
    this.stand.dokumente.push(kopie(dokument));
    this.stand.dokumentInhalte.set(dokument.id, new Uint8Array(inhalt));
    this.hochgeladeneDokumente.push(dokument.id);
    while (this.hochgeladeneDokumente.length > this.maxPdfs) {
      const aeltestes = this.hochgeladeneDokumente.shift();
      if (aeltestes !== undefined) this.stand.dokumentInhalte.delete(aeltestes);
    }
    this.stand.ereignisse.push(kopie(ereignis));
  }

  async holeDokumentInhalt(dokumentId: Id): Promise<{ dokument: GeraetDokument; inhalt: Uint8Array } | null> {
    const dokument = this.stand.dokumente.find((d) => d.id === dokumentId);
    const inhalt = this.stand.dokumentInhalte.get(dokumentId);
    return dokument && inhalt ? { dokument: kopie(dokument), inhalt: new Uint8Array(inhalt) } : null;
  }

  // ---------- I5 (§20.6, F-94–F-97) ----------
  /** Inkl. entfernte, nach hochgeladenAm. */
  async listeMangelFotos(mangelId: Id): Promise<MangelFoto[]> {
    return kopie(
      this.stand.mangelFotos
        .filter((f) => f.mangelId === mangelId)
        .sort((a, b) => a.hochgeladenAm.localeCompare(b.hochgeladenAm) || a.id.localeCompare(b.id)),
    );
  }

  /** Wie RPC mangel_foto_anlegen + Trigger: Mangel der Organisation, ≤ 3 nicht entfernte, Gerät aus dem Mangel, unveränderlich. */
  async speichereMangelFoto(foto: MangelFoto, inhalt: Uint8Array, ereignis: Ereignis): Promise<void> {
    const m = this.stand.maengel.find((x) => x.id === foto.mangelId);
    if (!m || m.organisationId !== foto.organisationId) throw new Error('Mangel nicht gefunden');
    if (this.stand.mangelFotos.some((f) => f.id === foto.id)) throw new Error('Foto existiert bereits');
    if (this.stand.mangelFotos.filter((f) => f.mangelId === m.id && f.entferntAm === null).length >= MANGEL_FOTO_MAX_JE_MANGEL) {
      throw new Error('Höchstens 3 Fotos je Mangel');
    }
    this.stand.mangelFotos.push(kopie({ ...foto, geraetId: m.geraetId, entferntAm: null, entferntVonName: null, entferntGrund: null, dateiGeloeschtAm: null }));
    this.stand.mangelFotoInhalte.set(foto.id, new Uint8Array(inhalt));
    this.hochgeladeneFotos.push(foto.id);
    while (this.hochgeladeneFotos.length > this.maxPdfs) {
      const aeltestes = this.hochgeladeneFotos.shift();
      if (aeltestes !== undefined) this.stand.mangelFotoInhalte.delete(aeltestes);
    }
    this.stand.ereignisse.push(kopie(ereignis));
  }

  async holeMangelFoto(fotoId: Id): Promise<MangelFoto | null> {
    const foto = this.stand.mangelFotos.find((f) => f.id === fotoId);
    return foto ? kopie(foto) : null;
  }

  async holeMangelFotoInhalt(fotoId: Id): Promise<{ foto: MangelFoto; inhalt: Uint8Array } | null> {
    const foto = this.stand.mangelFotos.find((f) => f.id === fotoId);
    const inhalt = this.stand.mangelFotoInhalte.get(fotoId);
    return foto && foto.entferntAm === null && inhalt ? { foto: kopie(foto), inhalt: new Uint8Array(inhalt) } : null;
  }

  /** Wie RPC mangel_foto_entfernen: einmalig; Inhalt wird gelöscht, die Zeile bleibt mit Grund. */
  async entferneMangelFoto({ fotoId, grund, jetzt, ereignis }: { fotoId: Id; grund: string; jetzt: Date; ereignis: Ereignis }): Promise<{ dateiGeloescht: boolean }> {
    const foto = this.stand.mangelFotos.find((f) => f.id === fotoId);
    if (!foto) throw new Error('Foto nicht gefunden');
    if (foto.entferntAm !== null) throw new Error('Das Foto wurde bereits entfernt.');
    const g = grund.trim();
    if (g.length < 10 || g.length > 500) throw new Error('Grund 10 bis 500 Zeichen');
    foto.entferntAm = jetzt.toISOString();
    foto.entferntVonName = ereignis.akteurName;
    foto.entferntGrund = g;
    this.stand.ereignisse.push(kopie(ereignis));
    return { dateiGeloescht: await this.loescheEntfernteMangelFotoDatei(fotoId, jetzt) };
  }

  /** Wie Supabase: Datei löschen, danach markieren. Die Datei liegt im Prozess, das Löschen gelingt immer. */
  async loescheEntfernteMangelFotoDatei(fotoId: Id, jetzt: Date): Promise<boolean> {
    const foto = this.stand.mangelFotos.find((f) => f.id === fotoId);
    if (!foto || foto.entferntAm === null) throw new Error('Das Foto ist nicht entfernt.');
    this.stand.mangelFotoInhalte.delete(fotoId);
    foto.dateiGeloeschtAm ??= jetzt.toISOString();
    return true;
  }

  // ---------- Geräte-Vorschlag ----------
  async listeGeraetVorschlaege(organisationId: Id): Promise<GeraetVorschlag[]> {
    return kopie(
      this.stand.geraetVorschlaege
        .filter((v) => v.organisationId === organisationId)
        .sort((a, b) => b.vorgeschlagenAm.localeCompare(a.vorgeschlagenAm) || a.id.localeCompare(b.id)),
    );
  }

  async holeGeraetVorschlag(id: Id): Promise<GeraetVorschlag | null> {
    const v = this.stand.geraetVorschlaege.find((x) => x.id === id);
    return v ? kopie(v) : null;
  }

  /** Wie RPC geraet_vorschlag_anlegen: Bereich der Organisation, Status offen, keine Entscheidungsfelder. */
  async speichereGeraetVorschlag(vorschlag: GeraetVorschlag, foto: Uint8Array | null): Promise<void> {
    const bereich = this.stand.bereiche.find((b) => b.id === vorschlag.bereichId);
    if (!bereich || bereich.organisationId !== vorschlag.organisationId) throw new Error('Bereich nicht gefunden');
    if (this.stand.geraetVorschlaege.some((v) => v.id === vorschlag.id)) throw new Error('Vorschlag existiert bereits');
    if ((vorschlag.foto === null) !== (foto === null)) throw new Error('Foto und Metadaten passen nicht zusammen');
    this.stand.geraetVorschlaege.push(
      kopie({ ...vorschlag, status: 'offen', geraetId: null, entschiedenVon: null, entschiedenVonName: null, entschiedenAm: null, ablehnGrund: null }),
    );
    if (foto) this.stand.geraetVorschlagFotos.set(vorschlag.id, new Uint8Array(foto));
  }

  /** Wie Zähl-Abfrage status = 'offen' (ohne Zeilen zu kopieren); optional nur in `bereichIds`. */
  async zaehleOffeneGeraetVorschlaege(organisationId: Id, bereichIds: Id[] | null): Promise<number> {
    return this.stand.geraetVorschlaege.filter(
      (v) => v.organisationId === organisationId && v.status === 'offen' && (bereichIds === null || bereichIds.includes(v.bereichId)),
    ).length;
  }

  /** Offenen Vorschlag finden (synchron, damit Prüfen und Setzen ohne await dazwischen atomar bleiben). */
  private offenerVorschlag(id: Id): GeraetVorschlag {
    const v = this.stand.geraetVorschlaege.find((x) => x.id === id);
    if (!v) throw new Error('Vorschlag nicht gefunden');
    if (v.status !== 'offen') throw new Error('Der Vorschlag wurde bereits entschieden.');
    return v;
  }

  /** Wie RPC geraet_vorschlag_annehmen: Prüfen, Gerät anlegen und Status setzen ohne await dazwischen (kein Doppel). */
  async nimmGeraetVorschlagAn(d: Parameters<Repository['nimmGeraetVorschlagAn']>[0]): Promise<void> {
    const v = this.offenerVorschlag(d.vorschlagId);
    const { geraet, pruefarten, ereignis, token } = d.anlage;
    if (geraet.organisationId !== v.organisationId) throw new Error('Gerät nicht gefunden');
    if (this.stand.geraete.some((g) => g.id === geraet.id)) throw new Error('Gerät existiert bereits');
    this.stand.geraete.push(kopie(geraet));
    this.stand.pruefarten.push(...kopie(pruefarten));
    this.stand.tokens.push(kopie(token));
    this.stand.ereignisse.push(kopie(ereignis));
    v.status = 'angenommen';
    v.geraetId = geraet.id;
    v.ablehnGrund = null;
    v.entschiedenVon = d.akteurId;
    v.entschiedenVonName = d.akteurName;
    v.entschiedenAm = d.jetzt.toISOString();
  }

  /** Wie RPC geraet_vorschlag_ablehnen: einmalig, Grund optional. */
  async lehneGeraetVorschlagAb(d: Parameters<Repository['lehneGeraetVorschlagAb']>[0]): Promise<void> {
    const v = this.offenerVorschlag(d.id);
    v.status = 'abgelehnt';
    v.geraetId = null;
    v.ablehnGrund = d.grund;
    v.entschiedenVon = d.akteurId;
    v.entschiedenVonName = d.akteurName;
    v.entschiedenAm = d.jetzt.toISOString();
  }

  async holeGeraetVorschlagFotoInhalt(id: Id): Promise<{ vorschlag: GeraetVorschlag; inhalt: Uint8Array } | null> {
    const v = this.stand.geraetVorschlaege.find((x) => x.id === id);
    const inhalt = this.stand.geraetVorschlagFotos.get(id);
    return v && inhalt ? { vorschlag: kopie(v), inhalt: new Uint8Array(inhalt) } : null;
  }

  /** Wie RPC nfc_beschrieben_protokollieren: nicht bei ausgemusterten Geräten. */
  async protokolliereNfcBeschrieben(ereignis: Ereignis): Promise<void> {
    if (ereignis.typ !== 'nfc_beschrieben' || ereignis.geraetId === null) throw new Error('Ungültiges Ereignis');
    this.nichtAusgemustert(ereignis.geraetId);
    this.stand.ereignisse.push(kopie(ereignis));
  }
}

// ---------------------------------------------------------------------------
// I3-Hilfen (auch vom Demo-System-Repository genutzt)
// ---------------------------------------------------------------------------

export function setzeAbmeldung(
  stand: DemoStand,
  d: { organisationId: Id; benutzerId: Id; art: AbbestellbareMailArt; abgemeldet: boolean; jetzt: string },
): void {
  const vorhanden = stand.mailAbmeldungen.find((a) => a.organisationId === d.organisationId && a.benutzerId === d.benutzerId && a.art === d.art);
  if (vorhanden) {
    vorhanden.abgemeldet = d.abgemeldet;
    vorhanden.geaendertAm = d.jetzt;
  } else {
    stand.mailAbmeldungen.push({ organisationId: d.organisationId, benutzerId: d.benutzerId, art: d.art, abgemeldet: d.abgemeldet, geaendertAm: d.jetzt });
  }
}

/** Wie RPC mail_protokoll, ohne Maskierung. Bereichsfilter nur über Frist-/Prüfer-Posten (MA-Hinweise verraten keinen Bereich). */
export function protokollRohdaten(stand: DemoStand, organisationId: Id, filter: WirksamerProtokollFilter): ProtokollRohdaten {
  const seite = Math.max(filter.seite ?? 1, 1);
  const auswahl = stand.mailVersand
    .filter(
      (v) =>
        v.organisationId === organisationId &&
        v.laufDatum >= filter.von &&
        v.laufDatum <= filter.bis &&
        (filter.status === undefined ||
          (filter.status === 'probleme' ? VERSAND_PROBLEME.includes(v.status) : v.status === filter.status)) &&
        (filter.art === undefined || v.art === filter.art) &&
        (filter.bereichId === undefined ||
          (v.art !== 'ma_hinweis' && stand.erinnerungPosten.some((p) => p.versandId === v.id && p.bereichId === filter.bereichId))),
    )
    .sort((a, b) => b.laufDatum.localeCompare(a.laufDatum) || b.erstelltAm.localeCompare(a.erstelltAm) || a.id.localeCompare(b.id));
  const seitenVersand = auswahl.slice((seite - 1) * PROTOKOLL_PRO_SEITE, seite * PROTOKOLL_PRO_SEITE);
  const ids = new Set(seitenVersand.map((v) => v.id));
  const person = (benutzerId: Id | null) => {
    if (benutzerId === null) return { empfaengerName: null, empfaengerRolle: null };
    const m = stand.mitgliedschaften.find((x) => x.organisationId === organisationId && x.benutzerId === benutzerId);
    const b = stand.benutzer.find((x) => x.id === benutzerId);
    return { empfaengerName: b?.name ?? null, empfaengerRolle: m?.rolle ?? null };
  };
  const letzter = [...stand.erinnerungLaeufe].sort((a, b) => b.gestartetAm.localeCompare(a.gestartetAm))[0];
  return kopie({
    versand: seitenVersand.map((v) => ({ ...v, ...person(v.empfaengerBenutzerId) })),
    posten: stand.erinnerungPosten
      .filter((p) => ids.has(p.versandId) && p.art !== 'ma_hinweis')
      .sort((a, b) => a.versandId.localeCompare(b.versandId) || a.schluessel.localeCompare(b.schluessel)),
    gesamt: auswahl.length,
    letzterLauf: letzter ? { laufDatum: letzter.laufDatum, status: letzter.status, beendetAm: letzter.beendetAm } : null,
  });
}

export function erzeugeDemoRepository(heute: string): DemoRepository {
  return new DemoRepository(erzeugeDemoStand(heute));
}

const SPEICHER = globalThis as typeof globalThis & { __readyloopDemoRepository?: DemoRepository };

/** Modul-Singleton auf globalThis: überlebt Hot Reload, nicht den Neustart des Servers. */
export function demoRepository(heute: string): DemoRepository {
  SPEICHER.__readyloopDemoRepository ??= erzeugeDemoRepository(heute);
  return SPEICHER.__readyloopDemoRepository;
}

/** Rohzugriff für das Demo-System-Repository (I3, ohne Sitzung). Nur serverseitig. */
export function demoStandVon(repo: DemoRepository): DemoStand {
  return (repo as unknown as { stand: DemoStand }).stand;
}
