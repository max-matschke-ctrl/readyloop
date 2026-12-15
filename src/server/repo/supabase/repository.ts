// Supabase-Repository (BE-13/BE-14). Gleiche Schnittstelle wie das Demo-Repository; läuft über den Benutzer-Client,
// damit RLS als zweite Verteidigungslinie greift (P-07). Ereignisse entstehen per Trigger: der Parameter `ereignis`
// wird ignoriert (Ausnahme: Zusatzdaten wie `eingeladen` gehen an die RPC).
import type { SupabaseClient } from '@supabase/supabase-js';
import { PROTOKOLL_PRO_SEITE, type AbbestellbareMailArt, type Geraet, type GeraetPruefart, type Id } from '@/domain/types';
import type { Repository } from '../types';
import {
  aufbewahrungStandard,
  DOKUMENT_BUCKET,
  dokumentPfad,
  MANGEL_FOTO_BUCKET,
  mangelFotoPfad,
  SPALTEN_I5,
  VORSCHLAG_SPALTEN,
  vonGeraetVorschlagRpc,
  vorschlagFotoPfad,
  zuGeraetVorschlag,
  type GeraetVorschlagZeile,
  vonMangelFotoRpc,
  zuMangelFoto,
  type MangelFotoZeile,
  SPALTEN_I4E,
  vonStammdaten,
  zuAufbewahrung,
  zuGeraetDokument,
  type AufbewahrungZeile,
  type GeraetDokumentZeile,
  EXPORT_EREIGNIS_TYPEN,
  RepositoryFehler,
  SPALTEN,
  vonExportProtokoll,
  zuExportNamen,
  SPALTEN_I3,
  SPALTEN_I4A,
  importFehlerText,
  kiEinstellungStandard,
  SPALTEN_I4B,
  zuBekannteNamen,
  zuKiAufrufId,
  zuKiEinstellung,
  type KiEinstellungZeile,
  vonImportAnlage,
  vonImportKopf,
  zuGeraetImport,
  zuImportBestand,
  type GeraetImportZeile,
  type ImportDublettenJson,
  vonErinnerungEinstellung,
  zuErinnerungEinstellung,
  zuProtokollRohdaten,
  type ErinnerungEinstellungZeile,
  type ProtokollJson,
  nachweisPfad,
  pgFehlerText,
  vonBereich,
  vonFrist,
  vonGbuDokument,
  vonGeraet,
  vonMangel,
  vonMitgliedschaft,
  vonNachweis,
  zuAnlass,
  zuBenutzer,
  zuBereich,
  zuEreignis,
  zuGeraet,
  zuKatalog,
  zuMangel,
  zuMitgliedschaft,
  zuNachweis,
  zuOrganisation,
  zuGeraetToken,
  zuKurzRohdaten,
  zuPruefart,
  zuTokenRohdaten,
  zuUebernahme,
  zuUebernahmeVerlauf,
  type AnlassZeile,
  type BereichZeile,
  type EreignisZeile,
  type GeraetTokenZeile,
  type GeraetZeile,
  type KatalogZeile,
  type KurzRohJson,
  type MangelZeile,
  type MitgliedschaftLeseZeile,
  type NachweisZeile,
  type OrganisationZeile,
  type PruefartZeile,
  type TokenRohJson,
  type UebernahmeZeile,
  type UebernahmeVerlaufZeile,
} from './mapping';

export const NACHWEIS_BUCKET = 'nachweise';
const SEITE = 1000; // PostgREST max-rows

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Abfrage = any;

interface PgFehler {
  code?: string;
  message?: string;
}

/** Parameter der RPC geraet_anlegen (auch geraet_vorschlag_annehmen): snake_case, Prüfarten ohne Frist. */
function geraetAnlegenArgumente(geraet: Geraet, pruefarten: GeraetPruefart[]) {
  const g = vonGeraet(geraet);
  return {
    p_geraet: {
      id: g.id,
      organisation_id: g.organisation_id,
      bereich_id: g.bereich_id,
      bezeichnung: g.bezeichnung,
      inventarnummer: g.inventarnummer,
      geraetegruppe: g.geraetegruppe,
      kategorie: g.kategorie,
      hersteller: g.hersteller,
      typ: g.typ,
      seriennummer: g.seriennummer,
      baujahr: g.baujahr,
      einsatzort: g.einsatzort,
    },
    p_pruefarten: pruefarten.map((p) => ({
      id: p.id,
      katalog_schluessel: p.katalogSchluessel,
      bezeichnung: p.bezeichnung,
      herstellerfrist_monate: p.herstellerfristMonate,
      herstellerfrist_quelle: p.herstellerfristQuelle,
      letzte_pruefung: p.letztePruefung,
      letzte_pruefung_herkunft: p.letztePruefungHerkunft,
    })),
  };
}

/** Supabase-Antwort prüfen; Fehler als RepositoryFehler mit deutscher Meldung. */
export function pruefe<T>(antwort: { data: T; error: PgFehler | null }, kontext: string): T {
  if (antwort.error) {
    console.error(`supabase ${kontext}`, antwort.error.code, antwort.error.message);
    throw new RepositoryFehler(pgFehlerText(antwort.error.code, antwort.error.message), antwort.error.code);
  }
  return antwort.data;
}

export interface SupabaseRepositoryOptionen {
  /** Einladung per Service-Role (Standard: src/server/supabase/admin.ts); für Tests ersetzbar. */
  einladen?: Repository['ladeBenutzerEin'];
  /** Ablage einer geprüften Dokument-PDF per Service-Role (Standard: legeDokumentDateiAb, Q-104); für Tests ersetzbar. */
  dokumentAblegen?: (pfad: string, inhalt: Uint8Array) => Promise<void>;
  /** I5: Ablage eines geprüften, bereinigten Mangel-Fotos per Service-Role (Standard: legeMangelFotoAb); für Tests ersetzbar. */
  fotoAblegen?: (pfad: string, inhalt: Uint8Array) => Promise<void>;
  /** I5: Datei eines entfernten Fotos per Service-Role löschen (Standard: loescheMangelFotoDatei); für Tests ersetzbar. */
  fotoLoeschen?: (pfad: string) => Promise<void>;
  /** I5: gelöschte Datei an der Zeile markieren (RPC mangel_foto_datei_geloescht per Service-Role); für Tests ersetzbar. */
  fotoDateiMarkieren?: (fotoId: string) => Promise<void>;
  /** Geräte-Vorschlag: Ablage des bereinigten Fotos per Service-Role (Standard: legeVorschlagFotoAb); für Tests ersetzbar. */
  vorschlagFotoAblegen?: (pfad: string, inhalt: Uint8Array) => Promise<void>;
  /** Geräte-Vorschlag: verwaiste Datei löschen (Standard: loescheVorschlagFotoDatei); für Tests ersetzbar. */
  vorschlagFotoLoeschen?: (pfad: string) => Promise<void>;
}

async function standardEinladen(daten: { email: string; name: string }) {
  const { ladeBenutzerEinPerServiceRole } = await import('../../supabase/admin');
  return ladeBenutzerEinPerServiceRole(daten);
}

async function standardDokumentAblegen(pfad: string, inhalt: Uint8Array) {
  const { legeDokumentDateiAb } = await import('./system-repository');
  return legeDokumentDateiAb(pfad, inhalt);
}

async function standardFotoAblegen(pfad: string, inhalt: Uint8Array) {
  const { legeMangelFotoAb } = await import('./system-repository');
  return legeMangelFotoAb(pfad, inhalt);
}

async function standardFotoLoeschen(pfad: string) {
  const { loescheMangelFotoDatei } = await import('./system-repository');
  return loescheMangelFotoDatei(pfad);
}

async function standardFotoDateiMarkieren(fotoId: string) {
  const { markiereMangelFotoDateiGeloescht } = await import('./system-repository');
  return markiereMangelFotoDateiGeloescht(fotoId);
}

async function standardVorschlagFotoAblegen(pfad: string, inhalt: Uint8Array) {
  const { legeVorschlagFotoAb } = await import('./system-repository');
  return legeVorschlagFotoAb(pfad, inhalt);
}

async function standardVorschlagFotoLoeschen(pfad: string) {
  const { loescheVorschlagFotoDatei } = await import('./system-repository');
  return loescheVorschlagFotoDatei(pfad);
}

export function supabaseRepository(
  client: SupabaseClient,
  organisationId: Id | null,
  optionen: SupabaseRepositoryOptionen = {},
): Repository {
  const einladen = optionen.einladen ?? standardEinladen;
  const dokumentAblegen = optionen.dokumentAblegen ?? standardDokumentAblegen;
  const fotoAblegen = optionen.fotoAblegen ?? standardFotoAblegen;
  const fotoLoeschen = optionen.fotoLoeschen ?? standardFotoLoeschen;
  const fotoDateiMarkieren = optionen.fotoDateiMarkieren ?? standardFotoDateiMarkieren;
  const vorschlagFotoAblegen = optionen.vorschlagFotoAblegen ?? standardVorschlagFotoAblegen;
  const vorschlagFotoLoeschen = optionen.vorschlagFotoLoeschen ?? standardVorschlagFotoLoeschen;

  /** Datei löschen (ein Wiederholversuch), danach markieren. false, wenn Löschen oder Markieren scheitert (geloggt). */
  const fotoDateiEntsorgen = async (fotoId: string, pfad: string): Promise<boolean> => {
    for (let versuch = 1; versuch <= 2; versuch++) {
      try {
        await fotoLoeschen(pfad);
        await fotoDateiMarkieren(fotoId);
        return true;
      } catch (e) {
        console.error('supabase mangel-foto: Datei nicht gelöscht', pfad, `Versuch ${versuch}`, e instanceof Error ? e.message : '');
      }
    }
    return false;
  };
  const liste = async <Z>(tabelle: string, spalten: string, filter: [string, unknown][] = []): Promise<Z[]> => {
    let q = client.from(tabelle).select(spalten);
    for (const [s, w] of filter) q = q.eq(s, w);
    return (pruefe(await q, `${tabelle} lesen`) ?? []) as Z[];
  };
  const eine = async <Z>(tabelle: string, spalten: string, id: Id): Promise<Z | null> =>
    (pruefe(await client.from(tabelle).select(spalten).eq('id', id).maybeSingle(), `${tabelle} lesen`) ?? null) as Z | null;
  const bereichIdsVon = async (mitgliedschaftIds: Id[]): Promise<Map<Id, Id[]>> => {
    const map = new Map<Id, Id[]>();
    if (mitgliedschaftIds.length === 0) return map;
    const zeilen = (pruefe(
      await client.from('bereich_verantwortung').select('mitgliedschaft_id, bereich_id').in('mitgliedschaft_id', mitgliedschaftIds),
      'bereich_verantwortung lesen',
    ) ?? []) as { mitgliedschaft_id: Id; bereich_id: Id }[];
    for (const z of zeilen) map.set(z.mitgliedschaft_id, [...(map.get(z.mitgliedschaft_id) ?? []), z.bereich_id]);
    return map;
  };
  const mitBereichen = async (zeilen: MitgliedschaftLeseZeile[]) => {
    const bereiche = await bereichIdsVon(zeilen.map((z) => z.id));
    return zeilen.map((z) => zuMitgliedschaft(z, bereiche.get(z.id) ?? []));
  };
  /** E-Mail je Benutzer: RPC liefert nur für Admins der Organisation Zeilen, sonst leer (Befund I2-5). */
  const emailsVon = async (org: Id): Promise<Map<Id, string>> => {
    const zeilen = (pruefe(await client.rpc('mitglied_emails', { p_organisation: org }), 'mitglied_emails') ?? []) as {
      benutzer_id: Id;
      email: string;
    }[];
    return new Map(zeilen.map((z) => [z.benutzer_id, z.email]));
  };
  /** Alle Zeilen seitenweise (PostgREST kappt bei max-rows). */
  const alleSeiten = async <Z>(kontext: string, baue: () => Abfrage): Promise<Z[]> => {
    const zeilen: Z[] = [];
    for (let von = 0; ; von += SEITE) {
      const teil = (pruefe(await baue().range(von, von + SEITE - 1), kontext) ?? []) as Z[];
      zeilen.push(...teil);
      if (teil.length < SEITE) return zeilen;
    }
  };
  /** UPDATE einer Zeile; 0 betroffene Zeilen = nicht sichtbar oder keine Berechtigung (RLS). */
  const aendere = async (tabelle: string, id: Id, werte: Record<string, unknown>) => {
    const antwort = await client.from(tabelle).update(werte, { count: 'exact' }).eq('id', id);
    pruefe(antwort, `${tabelle} ändern`);
    if (antwort.count === 0) throw new RepositoryFehler(pgFehlerText('42501'), '42501');
  };

  return {
    // ------------------------------------------------------------------ Lesen
    async holeOrganisation(id) {
      const z = await eine<OrganisationZeile>('organisation', SPALTEN.organisation, id);
      return z ? zuOrganisation(z) : null;
    },
    /** Benutzer im Kontext der aktuellen Organisation (Name = anzeigename). */
    async holeBenutzer(id) {
      const filter: [string, unknown][] = [['benutzer_id', id]];
      if (organisationId) filter.push(['organisation_id', organisationId]);
      const [z] = await liste<MitgliedschaftLeseZeile>('mitgliedschaft', SPALTEN.mitgliedschaft, filter);
      if (!z) return null;
      const emails = organisationId ? await emailsVon(organisationId) : new Map<Id, string>();
      return zuBenutzer(z, emails.get(z.benutzer_id) ?? '');
    },
    async listeBenutzer(org) {
      const [zeilen, emails] = await Promise.all([
        liste<MitgliedschaftLeseZeile>('mitgliedschaft', SPALTEN.mitgliedschaft, [['organisation_id', org]]),
        emailsVon(org),
      ]);
      return zeilen.map((z) => zuBenutzer(z, emails.get(z.benutzer_id) ?? ''));
    },
    async listeMitgliedschaften(org) {
      return mitBereichen(await liste<MitgliedschaftLeseZeile>('mitgliedschaft', SPALTEN.mitgliedschaft, [['organisation_id', org]]));
    },
    async mitgliedschaftenVonBenutzer(benutzerId) {
      return mitBereichen(await liste<MitgliedschaftLeseZeile>('mitgliedschaft', SPALTEN.mitgliedschaft, [['benutzer_id', benutzerId]]));
    },
    async listeBereiche(org) {
      return (await liste<BereichZeile>('bereich', SPALTEN.bereich, [['organisation_id', org]])).map(zuBereich);
    },
    async listeKatalog() {
      return (await liste<KatalogZeile>('katalog_eintrag', SPALTEN.katalog)).map(zuKatalog);
    },
    async listeGeraete(org) {
      return (await liste<GeraetZeile>('geraet', SPALTEN.geraet, [['organisation_id', org]])).map(zuGeraet);
    },
    async holeGeraet(id) {
      const z = await eine<GeraetZeile>('geraet', SPALTEN.geraet, id);
      return z ? zuGeraet(z) : null;
    },
    async listePruefarten(org) {
      return (await liste<PruefartZeile>('geraet_pruefart', SPALTEN.pruefart, [['organisation_id', org]])).map(zuPruefart);
    },
    async holePruefart(id) {
      const z = await eine<PruefartZeile>('geraet_pruefart', SPALTEN.pruefart, id);
      return z ? zuPruefart(z) : null;
    },
    async listeNachweise(org) {
      return (await liste<NachweisZeile>('nachweis', SPALTEN.nachweis, [['organisation_id', org]])).map(zuNachweis);
    },
    async holeNachweis(id) {
      const z = await eine<NachweisZeile>('nachweis', SPALTEN.nachweis, id);
      return z ? zuNachweis(z) : null;
    },
    /** Download über den Benutzer-Client: Storage-RLS prüft die Sicht über die Nachweis-Zeile. */
    async holeNachweisPdf(id) {
      const z = await eine<Pick<NachweisZeile, 'pdf_pfad'>>('nachweis', 'pdf_pfad', id);
      if (!z) return null;
      const { data, error } = await client.storage.from(NACHWEIS_BUCKET).download(z.pdf_pfad);
      if (error || !data) {
        console.error('supabase nachweis-pdf', error?.message);
        return null;
      }
      return new Uint8Array(await data.arrayBuffer());
    },
    async listeEreignisse(org, geraetId) {
      let q = client.from('ereignis').select(SPALTEN.ereignis).eq('organisation_id', org);
      if (geraetId !== undefined) q = q.eq('geraet_id', geraetId);
      const zeilen = (pruefe(await q.order('zeitpunkt', { ascending: false }), 'ereignis lesen') ?? []) as EreignisZeile[];
      return zeilen.map(zuEreignis);
    },
    async listeAnlaesse(org) {
      return (await liste<AnlassZeile>('anlass', SPALTEN.anlass, [['organisation_id', org]])).map(zuAnlass);
    },
    async holeAnlass(id) {
      const z = await eine<AnlassZeile>('anlass', SPALTEN.anlass, id);
      return z ? zuAnlass(z) : null;
    },
    async listeMaengel(org) {
      return (await liste<MangelZeile>('mangel', SPALTEN.mangel, [['organisation_id', org]])).map(zuMangel);
    },
    async holeMangel(id) {
      const z = await eine<MangelZeile>('mangel', SPALTEN.mangel, id);
      return z ? zuMangel(z) : null;
    },

    // ------------------------------------------------------------ Schreiben I1
    /** RPC geraet_anlegen: Gerät + Prüfarten ohne Frist in einer Transaktion; Ereignis und Token (F-24) per Trigger. */
    async legeGeraetAn({ geraet, pruefarten }) {
      pruefe(await client.rpc('geraet_anlegen', geraetAnlegenArgumente(geraet, pruefarten)), 'geraet_anlegen');
    },
    /** RPC frist_setzen: Trigger stempeln Freigabe (auth.uid, now) und schreiben frist_freigegeben mit nachweisId/richtung. */
    async setzeFrist({ pruefartId, frist, nachweisId }) {
      pruefe(await client.rpc('frist_setzen', { p_pruefart: pruefartId, p_frist: vonFrist(frist), p_nachweis: nachweisId }), 'frist_setzen');
    },
    /**
     * Erst PDF hochladen (upsert: false), dann Nachweis-Zeile mit derselben ID. Scheitert das Einfügen, bleibt die Datei
     * verwaist (kein Löschrecht für Clients) und wird geloggt. letzte_pruefung schreibt der Trigger fort (F-7).
     */
    async erfasseNachweis({ nachweis, pdf }) {
      const pfad = nachweisPfad(nachweis);
      const hoch = await client.storage.from(NACHWEIS_BUCKET).upload(pfad, pdf, { contentType: 'application/pdf', upsert: false });
      if (hoch.error) {
        console.error('supabase nachweis-upload', hoch.error.message);
        throw new RepositoryFehler('Das PDF konnte nicht gespeichert werden.');
      }
      const { erfasst_am: _erfasstAm, ...zeile } = vonNachweis(nachweis); // erfasst_am setzt der Trigger
      void _erfasstAm;
      const antwort = await client.from('nachweis').insert(zeile);
      if (antwort.error) {
        console.error('supabase nachweis: Datei verwaist', pfad, antwort.error.code, antwort.error.message);
        throw new RepositoryFehler(pgFehlerText(antwort.error.code, antwort.error.message), antwort.error.code);
      }
    },

    // ------------------------------------------------------------ Schreiben I2 (BE-14)
    async speichereBereich({ bereich, neu }) {
      if (neu) {
        let standortId = bereich.standortId;
        if (!standortId) {
          const [s] = await liste<{ id: Id }>('standort', 'id', [['organisation_id', bereich.organisationId]]);
          if (!s) throw new RepositoryFehler('Für die Organisation ist kein Standort angelegt.');
          standortId = s.id;
        }
        pruefe(await client.from('bereich').insert(vonBereich({ ...bereich, standortId })), 'bereich anlegen');
      } else {
        await aendere('bereich', bereich.id, { name: bereich.name, einsatzort: bereich.einsatzort });
      }
    },
    async ladeBenutzerEin(daten) {
      return einladen(daten);
    },
    /** RPC mitglied_speichern: Mitgliedschaft + Bereichsmenge atomar; Ereignis mitglied_gespeichert per Trigger. */
    async speichereMitgliedschaft({ mitgliedschaft, benutzer, ereignis }) {
      pruefe(
        await client.rpc('mitglied_speichern', {
          p_mitgliedschaft: { ...vonMitgliedschaft(mitgliedschaft, benutzer), eingeladen: ereignis.daten.eingeladen === true },
          p_bereich_ids: mitgliedschaft.bereichIds,
        }),
        'mitglied_speichern',
      );
    },
    async setzePruefer({ pruefartId, prueferId }) {
      await aendere('geraet_pruefart', pruefartId, { zugewiesener_pruefer_id: prueferId });
    },
    async setzeGbuDokument({ pruefartId, gbuDokument }) {
      await aendere('geraet_pruefart', pruefartId, vonGbuDokument(gbuDokument));
    },
    async verschiebeGeraet({ geraetId, bereichId, begruendung }) {
      pruefe(await client.rpc('geraet_verschieben', { p_geraet: geraetId, p_bereich: bereichId, p_begruendung: begruendung }), 'geraet_verschieben');
    },
    async setzeBetriebsstatus({ geraetId, betriebsstatus, begruendung }) {
      pruefe(
        await client.rpc('betriebsstatus_setzen', { p_geraet: geraetId, p_status: betriebsstatus, p_begruendung: begruendung }),
        'betriebsstatus_setzen',
      );
    },
    /** Ein INSERT mit n Zeilen (eine Transaktion); Erfasser stempelt der Trigger. */
    async erfasseAnlaesse({ anlaesse }) {
      if (anlaesse.length === 0) return;
      const zeilen = anlaesse.map((a) => ({
        id: a.id,
        organisation_id: a.organisationId,
        geraet_id: a.geraetId,
        geraet_pruefart_id: a.geraetPruefartId,
        art: a.art,
        datum: a.datum,
        beschreibung: a.beschreibung,
        erfasst_von: a.erfasstVon,
      }));
      pruefe(await client.from('anlass').insert(zeilen), 'anlass erfassen');
    },
    /** Nur die Begründung; aufgehoben_von/_name/_am stempelt der Trigger (einmalig). */
    async hebeAnlassAuf({ anlass }) {
      await aendere('anlass', anlass.id, { aufhebungsgrund: anlass.aufhebungsgrund });
    },
    /** Ohne .select() nach dem Insert: Mitarbeiter haben keine SELECT-Policy auf mangel (F-26). */
    async erfasseMangel({ mangel }) {
      const z = vonMangel(mangel);
      pruefe(
        await client.from('mangel').insert({
          id: z.id,
          organisation_id: z.organisation_id,
          geraet_id: z.geraet_id,
          geraet_pruefart_id: z.geraet_pruefart_id,
          nachweis_id: z.nachweis_id,
          beschreibung: z.beschreibung,
          schwere: z.schwere,
          termin: z.termin,
          verantwortlich_id: z.verantwortlich_id,
          erfasst_von: z.erfasst_von,
        }),
        'mangel erfassen',
      );
    },
    /** Nur Übergänge F-14; Kenntnis- und Behebungs-Stempel setzt der Trigger. */
    async aktualisiereMangel({ mangel }) {
      if (mangel.status === 'in_bearbeitung') {
        await aendere('mangel', mangel.id, { status: 'in_bearbeitung', verantwortlich_id: mangel.verantwortlichId, termin: mangel.termin });
      } else if (mangel.status === 'behoben') {
        await aendere('mangel', mangel.id, {
          status: 'behoben',
          behoben_am: mangel.behobenAm,
          behoben_durch: mangel.behobenDurch,
          behebung: mangel.behebung,
        });
      } else {
        throw new RepositoryFehler('Statusübergang nicht erlaubt.', '23514');
      }
    },

    // ------------------------------------------------------------ I3M (BE-20)
    async listeTokens(org) {
      return (await liste<GeraetTokenZeile>('geraet_token', SPALTEN.token, [['organisation_id', org]])).map(zuGeraetToken);
    },
    /** Nur offene Zeilen (Filter bis is null); RLS (F-27): MA eigene; admin/sifa alle; VER Bereich; Prüfer keine. */
    async listeOffeneUebernahmen(org, geraetId) {
      let q = client.from('uebernahme').select(SPALTEN.uebernahme).eq('organisation_id', org);
      if (geraetId !== undefined) q = q.eq('geraet_id', geraetId);
      const zeilen = (pruefe(await q.is('bis', null), 'uebernahme lesen') ?? []) as unknown as UebernahmeZeile[];
      return zeilen.map(zuUebernahme);
    },
    /** RPC uebernahmen_verlauf (security definer): ein Gerät, nur admin, ≤ 90 Tage; jetzt rechnet die DB selbst. */
    async listeUebernahmeVerlauf(geraetId) {
      const daten = pruefe(await client.rpc('uebernahmen_verlauf', { p_geraet: geraetId }), 'uebernahmen_verlauf');
      return ((daten ?? []) as UebernahmeVerlaufZeile[]).map(zuUebernahmeVerlauf);
    },
    /** RPC ma_kurzansichten (security definer, nur öffentliche Felder); der Benutzer ergibt sich aus der Sitzung. */
    async listeKurzRohdaten(org, auswahl) {
      const daten = pruefe(
        await client.rpc('ma_kurzansichten', {
          p_org: org,
          p_art: auswahl.art,
          p_suche: auswahl.art === 'suche' ? auswahl.suche : null,
          p_ids: auswahl.art === 'ids' ? auswahl.geraetIds : null,
        }),
        'ma_kurzansichten',
      );
      return ((daten ?? []) as KurzRohJson[]).map(zuKurzRohdaten);
    },
    /** RPC geraet_oeffentlich – auch ohne Sitzung (anon). null bei falschem Format, unbekanntem oder inaktivem Token.
     *  Der Benutzer ergibt sich aus dem JWT; geraet_id nur, wenn p_organisation die Geräte-Organisation und er dort Mitglied ist. */
    async holeTokenRohdaten(token, fuer) {
      const daten = pruefe(
        await client.rpc('geraet_oeffentlich', { p_token: token, p_organisation: fuer?.organisationId ?? null }),
        'geraet_oeffentlich',
      );
      return daten ? zuTokenRohdaten(daten as TokenRohJson) : null;
    },
    /** RPC uebernahme_starten: beendet eine fremde offene Übernahme selbst ('uebergabe'); `vorherige` wird ignoriert. */
    async starteUebernahme({ uebernahme }) {
      pruefe(await client.rpc('uebernahme_starten', { p_geraet: uebernahme.geraetId }), 'uebernahme_starten');
    },
    /** RPC uebernahme_beenden: Ende-Art aus der Rolle (MA eigene → rueckgabe, admin/VER → beendet_verwaltung). */
    async beendeUebernahme({ uebernahme }) {
      pruefe(await client.rpc('uebernahme_beenden', { p_geraet: uebernahme.geraetId }), 'uebernahme_beenden');
    },
    /** Spalten-Grant zugeordnet_an; Trigger prüft Rolle/Ziel und schreibt zuordnung_geaendert ohne Person. */
    async setzeZuordnung({ geraetId, benutzerId }) {
      await aendere('geraet', geraetId, { zugeordnet_an: benutzerId });
    },
    /** RPC etikett_erneuern (invoker, RLS): Token entsteht in der DB; Rückgabe = neuer Token. */
    async erneuereToken({ geraetId }) {
      const token = pruefe(await client.rpc('etikett_erneuern', { p_geraet: geraetId }), 'etikett_erneuern');
      if (typeof token !== 'string') throw new RepositoryFehler('Der Aufkleber konnte nicht erneuert werden.');
      return token;
    },
    /** No-op: Trigger app.mitarbeiter_austritt in derselben Transaktion wie mitglied_speichern. */
    async loeseNutzungen() {},

    // ------------------------------------------------------------ I3 (BE-28)
    /** RLS: ADM/SIF alle Bereiche, VER eigene Bereiche. */
    async listeErinnerungEinstellungen(org) {
      return (await liste<ErinnerungEinstellungZeile>('erinnerung_einstellung', SPALTEN_I3.einstellung, [['organisation_id', org]])).map(
        zuErinnerungEinstellung,
      );
    },
    /** Upsert je Bereich (nur ADM, RLS). geaendert_* und das Ereignis setzen die Trigger; `ereignis` wird ignoriert. */
    async speichereErinnerungEinstellung({ einstellung }) {
      const { geaendert_von: _v, geaendert_von_name: _n, geaendert_am: _a, ...werte } = vonErinnerungEinstellung(einstellung);
      void _v;
      void _n;
      void _a;
      pruefe(await client.from('erinnerung_einstellung').upsert(werte, { onConflict: 'bereich_id' }), 'erinnerung_einstellung speichern');
    },
    /** RLS: nur eigene Zeilen. */
    async listeEigeneAbmeldungen(org, benutzerId) {
      const zeilen = (pruefe(
        await client.from('mail_abmeldung').select('art').eq('organisation_id', org).eq('benutzer_id', benutzerId).eq('abgemeldet', true),
        'mail_abmeldung lesen',
      ) ?? []) as { art: AbbestellbareMailArt }[];
      return zeilen.map((z) => z.art);
    },
    /** Upsert (organisation_id, benutzer_id, art); RLS prüft Person und passende Rolle; geaendert_am setzt der Trigger. */
    async setzeEigeneAbmeldung({ organisationId, benutzerId, art, abgemeldet }) {
      pruefe(
        await client
          .from('mail_abmeldung')
          .upsert({ organisation_id: organisationId, benutzer_id: benutzerId, art, abgemeldet }, { onConflict: 'organisation_id,benutzer_id,art' }),
        'mail_abmeldung speichern',
      );
    },
    /** RPC mail_protokoll (security definer, nur ADM/SIF, maskiert MA-Hinweise). 42501 → RepositoryFehler. */
    async listeMailProtokoll(org, filter) {
      const seite = Math.max(filter.seite ?? 1, 1);
      const daten = pruefe(
        await client.rpc('mail_protokoll', {
          p_org: org,
          p_von: filter.von,
          p_bis: filter.bis,
          p_status: filter.status ?? null,
          p_art: filter.art ?? null,
          p_bereich: filter.bereichId ?? null,
          p_limit: PROTOKOLL_PRO_SEITE,
          p_offset: (seite - 1) * PROTOKOLL_PRO_SEITE,
        }),
        'mail_protokoll',
      );
      return zuProtokollRohdaten((daten ?? { gesamt: 0, versand: [], posten: [], letzter_lauf: null }) as ProtokollJson);
    },

    // ---------- I4a (§13.6, BE-35) ----------
    /** RPC import_dubletten (security definer): existiert über alle Geräte, geraet_id nur im Sichtbereich; 42501 sonst. */
    async importDubletten(org, inventarnummern, seriennummern) {
      const daten = pruefe(
        await client.rpc('import_dubletten', { p_org: org, p_inventarnummern: inventarnummern, p_seriennummern: seriennummern }),
        'import_dubletten',
      );
      return zuImportBestand((daten ?? null) as ImportDublettenJson | null);
    },
    /** RPC geraete_importieren (security invoker): atomar; Tokens und Ereignisse per Trigger; nie frist_*.
     *  Fehler nennen die Zeilennummer der Datei. */
    async geraeteImportieren(imp, anlagen) {
      const antwort = await client.rpc('geraete_importieren', { p_import: vonImportKopf(imp), p_geraete: anlagen.map(vonImportAnlage) });
      if (antwort.error) {
        console.error('supabase geraete_importieren', antwort.error.code);
        throw new RepositoryFehler(importFehlerText(antwort.error.code, antwort.error.message), antwort.error.code);
      }
      return typeof antwort.data === 'string' && antwort.data !== '' ? antwort.data : imp.id;
    },
    /** RLS: ADM alle der Organisation, VER nur eigene; zusätzlich Filter Organisation (und Person). Neueste zuerst. */
    async listeImporte(org, nurVon) {
      let q = client.from('geraet_import').select(SPALTEN_I4A.geraetImport).eq('organisation_id', org);
      if (nurVon !== null) q = q.eq('erstellt_von', nurVon);
      const zeilen = (pruefe(await q.order('erstellt_am', { ascending: false }), 'geraet_import lesen') ?? []) as GeraetImportZeile[];
      return zeilen.map(zuGeraetImport).sort((a, b) => b.erstelltAm.localeCompare(a.erstelltAm) || b.id.localeCompare(a.id));
    },
    async holeImport(id) {
      const z = await eine<GeraetImportZeile>('geraet_import', SPALTEN_I4A.geraetImport, id);
      return z ? zuGeraetImport(z) : null;
    },
    async listeGeraeteVonImport(importId) {
      const filter: [string, unknown][] = [['import_id', importId]];
      if (organisationId) filter.push(['organisation_id', organisationId]);
      return (await liste<GeraetZeile>('geraet', SPALTEN.geraet, filter)).map(zuGeraet);
    },

    // ---------- I4b (§15.6, BE-41) ----------
    /** RLS: ADM und VER lesen; fehlt die Zeile → aus (F-58). */
    async holeKiEinstellung(org) {
      const z = (pruefe(
        await client.from('ki_einstellung').select(SPALTEN_I4B.kiEinstellung).eq('organisation_id', org).maybeSingle(),
        'ki_einstellung lesen',
      ) ?? null) as KiEinstellungZeile | null;
      return z ? zuKiEinstellung(z) : kiEinstellungStandard(org);
    },
    /** Upsert (RLS: nur ADM); geaendert_* stempelt und ki_import_eingestellt schreibt der Trigger (akteur wird ignoriert). */
    async speichereKiEinstellung(org, aktiv, zustimmungVersion, modell) {
      const z = (pruefe(
        await client
          .from('ki_einstellung')
          .upsert({ organisation_id: org, aktiv, zustimmung_version: zustimmungVersion, modell }, { onConflict: 'organisation_id' })
          .select(SPALTEN_I4B.kiEinstellung)
          .maybeSingle(),
        'ki_einstellung speichern',
      ) ?? null) as KiEinstellungZeile | null;
      return z ? zuKiEinstellung(z) : { ...kiEinstellungStandard(org), aktiv, zustimmungVersion, modell };
    },
    /** RPC ki_aufruf_reservieren: atomar; null = Tageslimit erreicht (heute bestimmt die Datenbank, app.heute()). */
    async kiAufrufReservieren(org, quelle, modell) {
      return zuKiAufrufId(pruefe(await client.rpc('ki_aufruf_reservieren', { p_org: org, p_quelle: quelle, p_modell: modell }), 'ki_aufruf_reservieren'));
    },
    async kiAufrufAbschliessen(id, status, tokenEin, tokenAus) {
      pruefe(
        await client.rpc('ki_aufruf_abschliessen', { p_id: id, p_status: status, p_token_ein: tokenEin, p_token_aus: tokenAus }),
        'ki_aufruf_abschliessen',
      );
    },
    /** RPC ki_import_aktiv: nur ja/nein, für ADM, VER und MA. */
    async kiImportAktiv(org) {
      return pruefe(await client.rpc('ki_import_aktiv', { p_org: org }), 'ki_import_aktiv') === true;
    },
    async kiAufrufeHeute(org) {
      const n = pruefe(await client.rpc('ki_aufrufe_heute', { p_org: org }), 'ki_aufrufe_heute');
      return typeof n === 'number' ? n : Number(n ?? 0) || 0;
    },
    /** RPC ki_bekannte_namen (nur ADM/VER); die Namen verlassen den Server nie (F-61). */
    async bekannteNamen(org) {
      return zuBekannteNamen(pruefe(await client.rpc('ki_bekannte_namen', { p_org: org }), 'ki_bekannte_namen'));
    },

    // ---------- I4c (§17.7 Teil A, BE-47)
    /** Seitenweise (keine 1 000-Zeilen-Kappung); RLS filtert, zusätzlich Organisation und – bei Auswahl – aktueller Bereich.
     *  Abhängige Tabellen je Organisation gelesen und auf die Geräte der Auswahl gefiltert (keine langen IN-Listen). */
    async holeExportRohdaten(org, bereichIds) {
      const organisation = await eine<OrganisationZeile>('organisation', SPALTEN.organisation, org);
      if (!organisation) throw new RepositoryFehler(pgFehlerText('42501'), '42501');
      const [bereiche, katalog, [aufbewahrung = { nachweis_aufbewahrung_jahre: null }]] = await Promise.all([
        liste<BereichZeile>('bereich', SPALTEN.bereich, [['organisation_id', org]]),
        liste<KatalogZeile>('katalog_eintrag', SPALTEN.katalog),
        liste<Pick<AufbewahrungZeile, 'nachweis_aufbewahrung_jahre'>>('aufbewahrung_einstellung', 'nachweis_aufbewahrung_jahre', [['organisation_id', org]]),
      ]);
      const geraete =
        bereichIds !== null && bereichIds.length === 0
          ? []
          : await alleSeiten<GeraetZeile>('geraet lesen (Export)', () => {
              const q = client.from('geraet').select(SPALTEN.geraet).eq('organisation_id', org);
              return (bereichIds === null ? q : q.in('bereich_id', [...bereichIds])).order('id');
            });
      const ids = new Set(geraete.map((g) => g.id));
      const jeOrg = <Z extends { geraet_id: string | null }>(tabelle: string, spalten: string, weiter: (q: Abfrage) => Abfrage = (q) => q) =>
        ids.size === 0
          ? Promise.resolve([] as Z[])
          : alleSeiten<Z>(`${tabelle} lesen (Export)`, () => weiter(client.from(tabelle).select(spalten).eq('organisation_id', org)).order('id')).then(
              (zeilen) => zeilen.filter((z) => z.geraet_id !== null && ids.has(z.geraet_id)),
            );
      const [pruefarten, nachweise, anlaesse, maengel, ereignisse, mitglieder] = await Promise.all([
        jeOrg<PruefartZeile>('geraet_pruefart', SPALTEN.pruefart),
        jeOrg<NachweisZeile>('nachweis', SPALTEN.nachweis),
        jeOrg<AnlassZeile>('anlass', SPALTEN.anlass),
        jeOrg<MangelZeile>('mangel', SPALTEN.mangel),
        jeOrg<EreignisZeile>('ereignis', SPALTEN.ereignis, (q) => q.in('typ', [...EXPORT_EREIGNIS_TYPEN])),
        liste<MitgliedschaftLeseZeile>('mitgliedschaft', SPALTEN.mitgliedschaft, [['organisation_id', org]]),
      ]);
      return {
        organisation: zuOrganisation(organisation),
        bereiche: bereiche.map(zuBereich),
        geraete: geraete.map(zuGeraet),
        pruefarten: pruefarten.map(zuPruefart),
        nachweise: nachweise.map(zuNachweis),
        anlaesse: anlaesse.map(zuAnlass),
        maengel: maengel.map(zuMangel),
        ereignisse: ereignisse.map(zuEreignis),
        katalog: katalog.map(zuKatalog),
        namen: zuExportNamen(mitglieder, maengel),
        aufbewahrungJahre: aufbewahrung.nachweis_aufbewahrung_jahre ?? null,
      };
    },
    /** RPC export_protokollieren (security definer, BE-46); 42501 → RepositoryFehler mit Code (Dienst: Rechtefehler). */
    async protokolliereExport(org, daten) {
      pruefe(await client.rpc('export_protokollieren', { p_org: org, p_daten: vonExportProtokoll(daten) }), 'export_protokollieren');
    },

    // ---------- I4e (§17.7 Teil C, BE-59)
    /** RPC geraet_ausmustern: Übernahme beenden, Zuordnung lösen, Status/Zeitpunkt/Grund in einer Transaktion; Ereignisse
     *  per Trigger (Zeitpunkt now() der Datenbank, `jetzt` und `ereignisse` werden ignoriert). */
    async ausmustern({ geraetId, grund }) {
      pruefe(await client.rpc('geraet_ausmustern', { p_geraet: geraetId, p_grund: grund }), 'geraet_ausmustern');
    },
    /** RPC geraet_reaktivieren (nur ADM): Ergebnis außer Betrieb. */
    async reaktivieren({ geraetId, grund }) {
      pruefe(await client.rpc('geraet_reaktivieren', { p_geraet: geraetId, p_grund: grund }), 'geraet_reaktivieren');
    },
    /** RPC geraet_stammdaten_speichern: Folgen (Zuordnung/Übernahme) und Dublette prüft die Datenbank erneut (22023/23505). */
    async speichereStammdaten({ geraetId, werte, folgenBestaetigt }) {
      pruefe(
        await client.rpc('geraet_stammdaten_speichern', { p_geraet: geraetId, p_daten: vonStammdaten(werte), p_folgen_bestaetigt: folgenBestaetigt }),
        'geraet_stammdaten_speichern',
      );
    },
    /** RLS: alle Rollen außer MA lesen; fehlt die Zeile → unbegrenzt (F-82). */
    async holeAufbewahrung(org) {
      const z = (pruefe(
        await client.from('aufbewahrung_einstellung').select(SPALTEN_I4E.aufbewahrung).eq('organisation_id', org).maybeSingle(),
        'aufbewahrung_einstellung lesen',
      ) ?? null) as AufbewahrungZeile | null;
      return z ? zuAufbewahrung(z) : aufbewahrungStandard(org);
    },
    /** Upsert (RLS: nur ADM); Stempel und aufbewahrung_eingestellt per Trigger. */
    async speichereAufbewahrung(org, jahre) {
      const z = (pruefe(
        await client
          .from('aufbewahrung_einstellung')
          .upsert({ organisation_id: org, nachweis_aufbewahrung_jahre: jahre }, { onConflict: 'organisation_id' })
          .select(SPALTEN_I4E.aufbewahrung)
          .maybeSingle(),
        'aufbewahrung_einstellung speichern',
      ) ?? null) as AufbewahrungZeile | null;
      return z ? zuAufbewahrung(z) : { ...aufbewahrungStandard(org), jahre };
    },
    /** RLS über app.sieht_geraet; neueste zuerst. */
    async listeDokumente(geraetId) {
      const zeilen = (pruefe(
        await client.from('geraet_dokument').select(SPALTEN_I4E.dokument).eq('geraet_id', geraetId).order('hochgeladen_am', { ascending: false }),
        'geraet_dokument lesen',
      ) ?? []) as GeraetDokumentZeile[];
      return zeilen.map(zuGeraetDokument);
    },
    /**
     * Q-104: kein direkter Upload. Die Datei ist im Dienst geprüft (%PDF-, Größe, SHA-256) und wird per Service-Role
     * abgelegt (upsert: false); danach legt die RPC geraet_dokument_anlegen die Zeile an (Rolle ADM/VER-Bereich, Datei
     * mit dieser Größe muss vorliegen). Scheitert die RPC, bleibt die Datei verwaist (unschädlich: nur über die Zeile
     * lesbar) und wird geloggt (G-5b).
     */
    async speichereDokument(dokument, inhalt) {
      const pfad = dokumentPfad(dokument);
      await dokumentAblegen(pfad, inhalt);
      const antwort = await client.rpc('geraet_dokument_anlegen', {
        p_id: dokument.id,
        p_geraet: dokument.geraetId,
        p_titel: dokument.titel,
        p_dateiname: dokument.dateiname,
        p_groesse: dokument.groesse,
        p_sha256: dokument.sha256,
      });
      if (antwort.error) {
        console.error('supabase dokument: Datei verwaist', pfad, antwort.error.code, antwort.error.message);
        throw new RepositoryFehler(pgFehlerText(antwort.error.code, antwort.error.message), antwort.error.code);
      }
    },
    /** Download über den Benutzer-Client: Storage-RLS prüft die Sicht über die Dokument-Zeile. */
    async holeDokumentInhalt(id) {
      const z = await eine<GeraetDokumentZeile>('geraet_dokument', SPALTEN_I4E.dokument, id);
      if (!z) return null;
      const { data, error } = await client.storage.from(DOKUMENT_BUCKET).download(z.pfad);
      if (error || !data) {
        console.error('supabase dokument-pdf', error?.message);
        return null;
      }
      return { dokument: zuGeraetDokument(z), inhalt: new Uint8Array(await data.arrayBuffer()) };
    },

    // ---------- I5 (§20.6, BE-66) ----------
    /** RLS app.sieht_mangel; inkl. entfernte, nach hochgeladen_am. */
    async listeMangelFotos(mangelId) {
      const zeilen = (pruefe(
        await client.from('mangel_foto').select(SPALTEN_I5.foto).eq('mangel_id', mangelId).order('hochgeladen_am', { ascending: true }),
        'mangel_foto lesen',
      ) ?? []) as MangelFotoZeile[];
      return zeilen.map(zuMangelFoto);
    },
    /**
     * F-94: Datei (geprüft, bereinigt) per Service-Role ablegen, danach RPC mangel_foto_anlegen (Recht, ≤ 3, Datei mit
     * Größe vorhanden; Ereignis per Trigger). Scheitert die RPC, wird die Datei ohne Zeile wieder gelöscht; gelingt
     * auch das nicht, bleibt sie verwaist – unsichtbar, da Storage-SELECT die Zeile verlangt (G-5c) – und wird
     * geloggt (Pfad, ohne Inhalt).
     */
    async speichereMangelFoto(foto, inhalt) {
      const pfad = mangelFotoPfad(foto);
      await fotoAblegen(pfad, inhalt);
      const antwort = await client.rpc('mangel_foto_anlegen', { p_foto: vonMangelFotoRpc(foto) });
      if (antwort.error) {
        try {
          await fotoLoeschen(pfad);
        } catch (e) {
          console.error('supabase mangel-foto: Datei verwaist', pfad, antwort.error.code, e instanceof Error ? e.message : '');
        }
        throw new RepositoryFehler(pgFehlerText(antwort.error.code, antwort.error.message), antwort.error.code);
      }
    },
    /** Nur die Zeile per RLS (auch entfernte), ohne Download. */
    async holeMangelFoto(fotoId) {
      const z = await eine<MangelFotoZeile>('mangel_foto', SPALTEN_I5.foto, fotoId);
      return z ? zuMangelFoto(z) : null;
    },
    /** Zeile per RLS, Datei über den Benutzer-Client (Storage-RLS: nicht entfernt, Sicht des Mangels). */
    async holeMangelFotoInhalt(fotoId) {
      const z = await eine<MangelFotoZeile>('mangel_foto', SPALTEN_I5.foto, fotoId);
      if (!z || z.entfernt_am) return null;
      const { data, error } = await client.storage.from(MANGEL_FOTO_BUCKET).download(z.pfad);
      if (error || !data) {
        console.error('supabase mangel-foto lesen', error?.message);
        return null;
      }
      return { foto: zuMangelFoto(z), inhalt: new Uint8Array(await data.arrayBuffer()) };
    },
    /**
     * F-95: RPC mangel_foto_entfernen (nur ADM), danach Datei per Service-Role löschen (ein Wiederholversuch) und
     * markieren. dateiGeloescht = false: Zeile bleibt entfernt, die Mangelakte zeigt dem ADM den erneuten Versuch.
     */
    async entferneMangelFoto({ fotoId, grund }) {
      const z = await eine<MangelFotoZeile>('mangel_foto', SPALTEN_I5.foto, fotoId);
      pruefe(await client.rpc('mangel_foto_entfernen', { p_foto: fotoId, p_grund: grund }), 'mangel_foto_entfernen');
      if (!z) return { dateiGeloescht: false };
      return { dateiGeloescht: await fotoDateiEntsorgen(z.id, z.pfad) };
    },
    /** F-95: erneuter Versuch für ein entferntes Foto (Zeile per RLS); bereits markiert → true ohne Storage-Aufruf. */
    async loescheEntfernteMangelFotoDatei(fotoId) {
      const z = await eine<MangelFotoZeile>('mangel_foto', SPALTEN_I5.foto, fotoId);
      if (!z || !z.entfernt_am) throw new RepositoryFehler('Das Foto ist nicht entfernt.');
      if (z.datei_geloescht_am) return true;
      return fotoDateiEntsorgen(z.id, z.pfad);
    },
    // ------------------------------------------------------------ Geräte-Vorschlag
    /** RLS: MA/VER eigene bzw. eigene Bereiche, ADM alle. */
    async listeGeraetVorschlaege(org) {
      const z = await liste<GeraetVorschlagZeile>('geraet_vorschlag', VORSCHLAG_SPALTEN, [['organisation_id', org]]);
      return z.map(zuGeraetVorschlag).sort((a, b) => b.vorgeschlagenAm.localeCompare(a.vorgeschlagenAm) || a.id.localeCompare(b.id));
    },
    async holeGeraetVorschlag(id) {
      const z = await eine<GeraetVorschlagZeile>('geraet_vorschlag', VORSCHLAG_SPALTEN, id);
      return z ? zuGeraetVorschlag(z) : null;
    },
    /** Datei (geprüft, bereinigt) per Service-Role ablegen, danach RPC geraet_vorschlag_anlegen; bei Fehler Datei entfernen. */
    async speichereGeraetVorschlag(vorschlag, inhalt) {
      const pfad = vorschlag.foto && inhalt ? vorschlagFotoPfad({ ...vorschlag, foto: vorschlag.foto }) : null;
      if (pfad && inhalt) await vorschlagFotoAblegen(pfad, inhalt);
      const antwort = await client.rpc('geraet_vorschlag_anlegen', { p_vorschlag: vonGeraetVorschlagRpc(vorschlag) });
      if (antwort.error) {
        if (pfad) {
          try {
            await vorschlagFotoLoeschen(pfad);
          } catch (e) {
            console.error('supabase vorschlag-foto: Datei verwaist', pfad, antwort.error.code, e instanceof Error ? e.message : '');
          }
        }
        throw new RepositoryFehler(pgFehlerText(antwort.error.code, antwort.error.message), antwort.error.code);
      }
    },
    /** Nur Anzahl (head + count), RLS begrenzt auf sichtbare Vorschläge; VER zusätzlich auf eigene Bereiche. */
    async zaehleOffeneGeraetVorschlaege(org, bereichIds) {
      if (bereichIds !== null && bereichIds.length === 0) return 0;
      let q = client.from('geraet_vorschlag').select('id', { count: 'exact', head: true }).eq('organisation_id', org).eq('status', 'offen');
      if (bereichIds !== null) q = q.in('bereich_id', bereichIds);
      const antwort = await q;
      if (antwort.error) throw new RepositoryFehler(pgFehlerText(antwort.error.code, antwort.error.message), antwort.error.code);
      return antwort.count ?? 0;
    },
    /** RPC geraet_vorschlag_annehmen: Sperre, Rechte, Einmaligkeit, Gerät (geraet_anlegen) und Status in einer Transaktion. */
    async nimmGeraetVorschlagAn({ vorschlagId, anlage }) {
      const { p_geraet, p_pruefarten } = geraetAnlegenArgumente(anlage.geraet, anlage.pruefarten);
      pruefe(
        await client.rpc('geraet_vorschlag_annehmen', { p_id: vorschlagId, p_geraet, p_pruefarten }),
        'geraet_vorschlag_annehmen',
      );
    },
    /** RPC geraet_vorschlag_ablehnen: Rechte, Einmaligkeit und Stempel (Entscheider, Zeit) in der Datenbank. */
    async lehneGeraetVorschlagAb({ id, grund }) {
      pruefe(await client.rpc('geraet_vorschlag_ablehnen', { p_id: id, p_grund: grund }), 'geraet_vorschlag_ablehnen');
    },
    /** Zeile per RLS, Datei über den Benutzer-Client (Storage-RLS: Sicht des Vorschlags). */
    async holeGeraetVorschlagFotoInhalt(id) {
      const z = await eine<GeraetVorschlagZeile>('geraet_vorschlag', VORSCHLAG_SPALTEN, id);
      if (!z || !z.foto_pfad) return null;
      const { data, error } = await client.storage.from('geraet_vorschlag_fotos').download(z.foto_pfad);
      if (error || !data) {
        console.error('supabase vorschlag-foto lesen', error?.message);
        return null;
      }
      return { vorschlag: zuGeraetVorschlag(z), inhalt: new Uint8Array(await data.arrayBuffer()) };
    },
    /** F-96: nur geraetId und schreibgeschuetzt gehen an die RPC (ohne URL, ohne Token). */
    async protokolliereNfcBeschrieben(ereignis) {
      if (!ereignis.geraetId) throw new RepositoryFehler('Gerät fehlt.');
      pruefe(
        await client.rpc('nfc_beschrieben_protokollieren', {
          p_geraet: ereignis.geraetId,
          p_schreibgeschuetzt: ereignis.daten.schreibgeschuetzt === true,
        }),
        'nfc_beschrieben_protokollieren',
      );
    },
  };
}
