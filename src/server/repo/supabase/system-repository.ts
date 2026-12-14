// Supabase-System-Repository (BE-28, F-43): ohne Benutzersitzung über den Service-Role-Client (supabase/system.ts).
// Regeln: jede Leseabfrage mit .eq('organisation_id', …) (Ausnahmen: Liste der Organisationen, globaler Katalog);
// Schreiben ausschließlich über die System-RPCs (nur service_role). Pseudonymisierung läuft per pg_cron (No-op hier).
import type { SupabaseClient } from '@supabase/supabase-js';
import { addTage, heuteBerlin, isoWocheMontag } from '@/domain/datum';
import { mangelSofortSchluessel, type LaufMitglied } from '@/domain/mangel-sofort';
import {
  MAIL_ART_FUER_ROLLE,
  VERSAND_ERFOLGREICH,
  type AbbestellbareMailArt,
  type Benutzer,
  type Ereignis,
  type Id,
  type Rolle,
  type IsoDate,
} from '@/domain/types';
import type { ErinnerungsSystemRepository, LaufDaten, MangelSofortDaten } from '../types';
import {
  DOKUMENT_BUCKET,
  MANGEL_FOTO_BUCKET,
  RepositoryFehler,
  pgFehlerText,
  SPALTEN,
  SPALTEN_I3,
  vonErinnerungPosten,
  vonMailVersand,
  vonMangelSofortReservierung,
  zuAnlass,
  zuBereich,
  zuErinnerungEinstellung,
  zuErinnerungLauf,
  zuErinnerungPosten,
  zuGeraet,
  zuKatalog,
  zuMangel,
  zuMangelSofortReservierung,
  zuMitgliedschaft,
  zuNachweis,
  zuOrganisation,
  zuPruefart,
  zuUebernahme,
  type AnlassZeile,
  type BereichZeile,
  type ErinnerungEinstellungZeile,
  type ErinnerungLaufZeile,
  type ErinnerungPostenZeile,
  type GeraetZeile,
  type KatalogZeile,
  type MangelZeile,
  type MitgliedschaftZeile,
  type NachweisZeile,
  type OrganisationZeile,
  type PruefartZeile,
  type UebernahmeZeile,
} from './mapping';
import { pruefe } from './repository';

const SEITE = 1000; // PostgREST max-rows

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Abfrage = any;

export function supabaseSystemRepository(client: SupabaseClient): ErinnerungsSystemRepository {
  /** Alle Zeilen seitenweise (PostgREST kappt bei max-rows). */
  const alle = async <Z>(kontext: string, baue: () => Abfrage): Promise<Z[]> => {
    const zeilen: Z[] = [];
    for (let von = 0; ; von += SEITE) {
      const teil = (pruefe(await baue().range(von, von + SEITE - 1), kontext) ?? []) as Z[];
      zeilen.push(...teil);
      if (teil.length < SEITE) return zeilen;
    }
  };
  const vonOrg = <Z>(tabelle: string, spalten: string, org: Id, weiter: (q: Abfrage) => Abfrage = (q) => q) =>
    alle<Z>(`${tabelle} lesen (System)`, () => weiter(client.from(tabelle).select(spalten).eq('organisation_id', org)).order('id'));
  const rpc = async <T>(name: string, args: Record<string, unknown>): Promise<T> => pruefe(await client.rpc(name, args), name) as T;

  const aktiveRolle = async (org: Id, benutzerId: Id) => {
    const zeilen = (pruefe(
      await client.from('mitgliedschaft').select('rolle').eq('organisation_id', org).eq('benutzer_id', benutzerId).eq('aktiv', true),
      'mitgliedschaft lesen (System)',
    ) ?? []) as { rolle: MitgliedschaftZeile['rolle'] }[];
    return zeilen[0]?.rolle ?? null;
  };

  return {
    async listeOrganisationIds(heute: IsoDate) {
      const [zeilen, heutige] = await Promise.all([
        alle<{ organisation_id: Id }>('mitgliedschaft lesen (System)', () =>
          client.from('mitgliedschaft').select('organisation_id').eq('aktiv', true).order('organisation_id'),
        ),
        // organisationsübergreifend nur die IDs (Reihenfolge F-36), keine Fachdaten
        alle<{ organisation_id: Id }>('mail_versand lesen (System)', () =>
          client.from('mail_versand').select('id, organisation_id').eq('lauf_datum', heute).order('id'),
        ),
      ]);
      const ids = [...new Set(zeilen.map((z) => z.organisation_id))].sort();
      const mitVersand = new Set(heutige.map((z) => z.organisation_id));
      return [...ids.filter((id) => !mitVersand.has(id)), ...ids.filter((id) => mitVersand.has(id))];
    },

    async holeLaufDaten(org, heute: IsoDate): Promise<LaufDaten> {
      const orgZeilen = (pruefe(
        await client.from('organisation').select(SPALTEN.organisation).eq('id', org),
        'organisation lesen (System)',
      ) ?? []) as OrganisationZeile[];
      if (orgZeilen.length === 0) throw new RepositoryFehler('Organisation nicht gefunden.');
      const fristAb = addTage(heute, -730);
      const wocheAb = isoWocheMontag(heute);
      const [bereiche, einstellungen, mitglieder, verantwortung, katalog, geraete, pruefarten, nachweise, anlaesse, maengel, uebernahmen, ereignisse, abmeldungen, posten] =
        await Promise.all([
          vonOrg<BereichZeile>('bereich', SPALTEN.bereich, org),
          alle<ErinnerungEinstellungZeile>('erinnerung_einstellung lesen (System)', () =>
            client.from('erinnerung_einstellung').select(SPALTEN_I3.einstellung).eq('organisation_id', org).order('bereich_id'),
          ),
          vonOrg<MitgliedschaftZeile>('mitgliedschaft', `${SPALTEN.mitgliedschaft}, email`, org),
          vonOrg<{ mitgliedschaft_id: Id; bereich_id: Id }>('bereich_verantwortung', 'id, mitgliedschaft_id, bereich_id', org),
          alle<KatalogZeile>('katalog_eintrag lesen (System)', () => client.from('katalog_eintrag').select(SPALTEN.katalog).order('id')), // global
          vonOrg<GeraetZeile>('geraet', SPALTEN.geraet, org),
          vonOrg<PruefartZeile>('geraet_pruefart', SPALTEN.pruefart, org),
          vonOrg<NachweisZeile>('nachweis', SPALTEN.nachweis, org),
          vonOrg<AnlassZeile>('anlass', SPALTEN.anlass, org),
          vonOrg<MangelZeile>('mangel', SPALTEN.mangel, org),
          vonOrg<UebernahmeZeile>('uebernahme', SPALTEN.uebernahme, org, (q) => q.is('bis', null)),
          vonOrg<{ id: Id; geraet_id: Id | null; zeitpunkt: string }>('ereignis', 'id, geraet_id, zeitpunkt', org, (q) =>
            q.eq('typ', 'betriebsstatus_geaendert'),
          ),
          vonOrg<{ benutzer_id: Id; art: AbbestellbareMailArt }>('mail_abmeldung', 'id, benutzer_id, art', org, (q) => q.eq('abgemeldet', true)),
          vonOrg<ErinnerungPostenZeile & { mail_versand: { status: string } }>(
            'erinnerung_posten',
            `${SPALTEN_I3.posten}, mail_versand!inner(status)`,
            org,
            (q) => q.in('mail_versand.status', [...VERSAND_ERFOLGREICH]).not('empfaenger_benutzer_id', 'is', null),
          ),
        ]);
      const bereicheJe = new Map<Id, Id[]>();
      for (const v of verantwortung) bereicheJe.set(v.mitgliedschaft_id, [...(bereicheJe.get(v.mitgliedschaft_id) ?? []), v.bereich_id]);
      const benutzer: Benutzer[] = mitglieder.map((m) => ({ id: m.benutzer_id, name: m.anzeigename, email: m.email ?? '' }));
      return {
        organisation: zuOrganisation(orgZeilen[0]),
        bereiche: bereiche.map(zuBereich),
        einstellungen: einstellungen.map(zuErinnerungEinstellung),
        mitgliedschaften: mitglieder.map((m) => zuMitgliedschaft(m, bereicheJe.get(m.id) ?? [])),
        benutzer,
        katalog: katalog.map(zuKatalog),
        geraete: geraete.map(zuGeraet),
        pruefarten: pruefarten.map(zuPruefart),
        nachweise: nachweise.map(zuNachweis),
        anlaesse: anlaesse.map(zuAnlass),
        maengel: maengel.map(zuMangel),
        offeneUebernahmen: uebernahmen.map(zuUebernahme),
        betriebsstatusEreignisse: ereignisse.map((e): Pick<Ereignis, 'id' | 'geraetId' | 'zeitpunkt'> => ({
          id: e.id,
          geraetId: e.geraet_id,
          zeitpunkt: new Date(e.zeitpunkt).toISOString(),
        })),
        abmeldungen: abmeldungen.map((a) => ({ benutzerId: a.benutzer_id, art: a.art })),
        bisherigePosten: posten
          .map((z) => zuErinnerungPosten(z))
          .filter(
            (p) =>
              p.art === 'ma_hinweis' ||
              (p.art === 'frist' && p.bezugDatum !== null && p.bezugDatum >= fristAb) ||
              (p.art === 'pruefer_woche' && p.bezugDatum !== null && p.bezugDatum >= wocheAb),
          )
          .map((p) => ({
            art: p.art,
            stufe: p.stufe,
            geraetId: p.geraetId,
            geraetPruefartId: p.geraetPruefartId,
            bezugDatum: p.bezugDatum,
            empfaengerBenutzerId: p.empfaengerBenutzerId as Id,
            schluessel: p.schluessel,
          })),
      };
    },

    async starteLauf({ laufDatum, ausloeser, erzwingen }) {
      const r = await rpc<{ ergebnis: string; lauf?: ErinnerungLaufZeile }>('erinnerung_lauf_starten', {
        p_datum: laufDatum,
        p_ausloeser: ausloeser,
        p_erzwingen: erzwingen,
      });
      if (r?.ergebnis === 'gestartet' && r.lauf) return { ergebnis: 'gestartet' as const, lauf: zuErinnerungLauf(r.lauf) };
      if (r?.ergebnis === 'bereits_gelaufen') return { ergebnis: 'bereits_gelaufen' as const };
      return { ergebnis: 'laeuft' as const };
    },

    async beendeLauf({ laufId, status }) {
      await rpc('erinnerung_lauf_beenden', { p_lauf: laufId, p_status: status });
    },

    async reserviereVersand({ versand, posten }) {
      const v = vonMailVersand(versand);
      const r = await rpc<boolean>('erinnerung_versand_reservieren', {
        p_versand: { id: v.id, organisation_id: v.organisation_id, lauf_id: v.lauf_id, lauf_datum: v.lauf_datum, art: v.art, empfaenger_benutzer_id: v.empfaenger_benutzer_id },
        p_posten: posten.map((p) => {
          const z = vonErinnerungPosten(p);
          return {
            id: z.id,
            organisation_id: z.organisation_id,
            schluessel: z.schluessel,
            art: z.art,
            stufe: z.stufe,
            geraet_id: z.geraet_id,
            geraet_pruefart_id: z.geraet_pruefart_id,
            bereich_id: z.bereich_id,
            bezug_datum: z.bezug_datum,
            rolle: z.rolle,
            in_summe: z.in_summe,
          };
        }),
      });
      return r === true;
    },

    async setzeVersandStatus({ versandId, status, versuche, anbieterId, fehlerCode }) {
      await rpc('erinnerung_versand_status', {
        p_versand: versandId,
        p_status: status,
        p_versuche: versuche,
        p_anbieter_id: anbieterId,
        p_fehler_code: fehlerCode,
      });
    },

    async setzeStatusPerAnbieterId({ anbieterId, status }) {
      return (await rpc<boolean>('erinnerung_status_per_anbieter', { p_anbieter_id: anbieterId, p_status: status })) === true;
    },

    async holeAbmeldeKontext({ organisationId, benutzerId, art }) {
      const rolle = await aktiveRolle(organisationId, benutzerId);
      if (rolle === null || MAIL_ART_FUER_ROLLE[rolle] !== art) return null;
      const [org] = (pruefe(await client.from('organisation').select('name').eq('id', organisationId), 'organisation lesen (System)') ??
        []) as { name: string }[];
      if (!org) return null;
      const [abmeldung] = (pruefe(
        await client
          .from('mail_abmeldung')
          .select('abgemeldet')
          .eq('organisation_id', organisationId)
          .eq('benutzer_id', benutzerId)
          .eq('art', art),
        'mail_abmeldung lesen (System)',
      ) ?? []) as { abgemeldet: boolean }[];
      return { organisationName: org.name, abgemeldet: abmeldung?.abgemeldet ?? false };
    },

    async setzeAbmeldungSystem({ organisationId, benutzerId, art, abgemeldet }) {
      return (
        (await rpc<boolean>('mail_abmelden_system', { p_org: organisationId, p_benutzer: benutzerId, p_art: art, p_abgemeldet: abgemeldet })) === true
      );
    },

    /** No-op: pg_cron-Job readyloop_mail_pseudonymisieren (03:20 Europe/Berlin). */
    async pseudonymisiereMaHinweise() {},

    // ---------- I4d (§17.7 Teil B, F-75, F-77) – BE-51: jede Abfrage mit organisation_id; Schreiben nur per RPC

    async holeMangelSofortDaten(org: Id, mangelId: Id): Promise<MangelSofortDaten | null> {
      const [mangelZeile] = (pruefe(
        await client.from('mangel').select(`${SPALTEN.mangel}, erfasst_rolle`).eq('organisation_id', org).eq('id', mangelId),
        'mangel lesen (System)',
      ) ?? []) as (MangelZeile & { erfasst_rolle?: Rolle | null })[];
      if (!mangelZeile) return null;
      const mangel = zuMangel(mangelZeile);
      const [orgZeilen, geraete, mitglieder, verantwortung] = await Promise.all([
        client.from('organisation').select(SPALTEN.organisation).eq('id', org),
        client.from('geraet').select(SPALTEN.geraet).eq('organisation_id', org).eq('id', mangel.geraetId),
        vonOrg<MitgliedschaftZeile>('mitgliedschaft', `${SPALTEN.mitgliedschaft}, email`, org),
        vonOrg<{ mitgliedschaft_id: Id; bereich_id: Id }>('bereich_verantwortung', 'id, mitgliedschaft_id, bereich_id', org),
      ]);
      const organisation = ((pruefe(orgZeilen, 'organisation lesen (System)') ?? []) as OrganisationZeile[])[0];
      const geraetZeile = ((pruefe(geraete, 'geraet lesen (System)') ?? []) as GeraetZeile[])[0];
      if (!organisation || !geraetZeile) return null;
      const geraet = zuGeraet(geraetZeile);
      const [bereiche, einstellungen, pruefarten] = await Promise.all([
        client.from('bereich').select(SPALTEN.bereich).eq('organisation_id', org).eq('id', geraet.bereichId),
        client.from('erinnerung_einstellung').select(SPALTEN_I3.einstellung).eq('organisation_id', org).eq('bereich_id', geraet.bereichId),
        mangel.geraetPruefartId
          ? client.from('geraet_pruefart').select(SPALTEN.pruefart).eq('organisation_id', org).eq('id', mangel.geraetPruefartId)
          : Promise.resolve({ data: [], error: null }),
      ]);
      const bereichZeile = ((pruefe(bereiche, 'bereich lesen (System)') ?? []) as BereichZeile[])[0];
      if (!bereichZeile) return null;
      const einstellung = ((pruefe(einstellungen, 'erinnerung_einstellung lesen (System)') ?? []) as ErinnerungEinstellungZeile[])[0];
      const pruefart = ((pruefe(pruefarten, 'geraet_pruefart lesen (System)') ?? []) as PruefartZeile[])[0];

      // F-76: Rolle zum Meldezeitpunkt (mangel.erfasst_rolle), nicht die heutige Mitgliedschaft; fehlt sie → unbekannt.
      const melderRolle = mangelZeile.erfasst_rolle ?? null;
      const bereicheJe = new Map<Id, Id[]>();
      for (const v of verantwortung) bereicheJe.set(v.mitgliedschaft_id, [...(bereicheJe.get(v.mitgliedschaft_id) ?? []), v.bereich_id]);
      const aktive: LaufMitglied[] = mitglieder
        .filter((m) => m.aktiv && (m.email ?? '').trim() !== '')
        .map((m) => ({
          benutzerId: m.benutzer_id,
          name: m.anzeigename,
          email: m.email as string,
          rolle: m.rolle,
          bereichIds: m.rolle === 'verantwortlicher' ? (bereicheJe.get(m.id) ?? []) : [],
        }));
      // F-77: Schlüssel mit vorbereitetem oder erfolgreichem Versand (Supabase: vorschau zählt nicht, F-33).
      const schluessel = aktive.map((m) => mangelSofortSchluessel(mangel.id, m.benutzerId));
      const bisher =
        schluessel.length === 0
          ? []
          : await vonOrg<{ schluessel: string }>('erinnerung_posten', 'id, schluessel, mail_versand!inner(status)', org, (q) =>
              q.eq('art', 'mangel_sofort').in('schluessel', schluessel).in('mail_versand.status', ['vorbereitet', ...VERSAND_ERFOLGREICH]),
            );
      return {
        organisation: zuOrganisation(organisation),
        mangel: {
          id: mangel.id,
          geraetId: mangel.geraetId,
          geraetPruefartId: mangel.geraetPruefartId,
          schwere: mangel.schwere,
          status: mangel.status,
          erfasstVon: mangel.erfasstVon,
          erfasstAm: mangel.erfasstAm,
        },
        melderRolle,
        geraet: { id: geraet.id, bezeichnung: geraet.bezeichnung, inventarnummer: geraet.inventarnummer, bereichId: geraet.bereichId, betriebsstatus: geraet.betriebsstatus },
        bereich: zuBereich(bereichZeile),
        pruefartBezeichnung: pruefart ? zuPruefart(pruefart).bezeichnung : null,
        einstellung: einstellung ? zuErinnerungEinstellung(einstellung) : null,
        mitglieder: aktive,
        bisherigeErfolgreich: [...new Set(bisher.map((z) => z.schluessel))].sort(),
      };
    },

    async offeneGefaehrlicheMaengel(org: Id, seit: IsoDate): Promise<Id[]> {
      // Grobfilter in UTC (ein Tag Puffer), genau nach Meldedatum Europe/Berlin im Code.
      const maengel = await vonOrg<{ id: Id; geraet_id: Id; erfasst_am: string }>('mangel', 'id, geraet_id, erfasst_am', org, (q) =>
        q.eq('schwere', 'gefaehrlich').in('status', ['offen', 'in_bearbeitung']).gte('erfasst_am', `${addTage(seit, -1)}T00:00:00Z`),
      );
      const imZeitraum = maengel.filter((m) => heuteBerlin(new Date(m.erfasst_am)) >= seit);
      if (imZeitraum.length === 0) return [];
      const geraete = await vonOrg<{ id: Id; betriebsstatus: string }>('geraet', 'id, betriebsstatus', org, (q) =>
        q.in('id', [...new Set(imZeitraum.map((m) => m.geraet_id))]),
      );
      const aktiv = new Set(geraete.filter((g) => g.betriebsstatus !== 'ausgemustert').map((g) => g.id));
      return imZeitraum
        .filter((m) => aktiv.has(m.geraet_id))
        .sort((a, b) => new Date(a.erfasst_am).getTime() - new Date(b.erfasst_am).getTime() || (a.id < b.id ? -1 : 1))
        .map((m) => m.id);
    },

    async reserviereMangelSofort({ versand, posten }) {
      return zuMangelSofortReservierung(await rpc<unknown>('mangel_sofort_reservieren', vonMangelSofortReservierung(versand, posten)));
    },
  };
}

/** Standard: Service-Role-Client aus supabase/system.ts (einzige Importstelle). */
export async function standardSystemRepository(): Promise<ErinnerungsSystemRepository> {
  const { erzeugeSystemClient } = await import('../../supabase/system');
  return supabaseSystemRepository(erzeugeSystemClient());
}

/**
 * Q-104 (F-84): Ablage einer serverseitig geprüften Betriebsanleitung (PDF-Signatur, Größe, SHA-256 in
 * dienste-dokumente.ts) im privaten Bucket `dokumente`. authenticated hat dort kein INSERT; die Zeile legt danach die
 * RPC geraet_dokument_anlegen mit dem Benutzer-Client an (Rollenprüfung, Datei muss mit dieser Größe vorliegen).
 * Pfad nur in der Form {organisation_id}/{geraet_id}/{dokument_id}.pdf, nie überschreibend.
 */
export async function legeDokumentDateiAb(pfad: string, inhalt: Uint8Array): Promise<void> {
  const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  if (!new RegExp(`^${uuid}/${uuid}/${uuid}\\.pdf$`).test(pfad)) throw new RepositoryFehler('Ungültiger Dokumentpfad.');
  const { erzeugeSystemClient } = await import('../../supabase/system');
  const hoch = await erzeugeSystemClient()
    .storage.from(DOKUMENT_BUCKET)
    .upload(pfad, inhalt, { contentType: 'application/pdf', upsert: false });
  if (hoch.error) {
    console.error('supabase dokument-upload', hoch.error.message);
    throw new RepositoryFehler('Die Datei konnte nicht gespeichert werden.');
  }
}

const UUID_MUSTER = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const FOTO_PFAD = new RegExp(`^${UUID_MUSTER}/${UUID_MUSTER}/${UUID_MUSTER}/${UUID_MUSTER}\\.(jpg|png|webp)$`);
const FOTO_MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/**
 * I5 (F-94, wie Q-104): Ablage eines serverseitig geprüften und bereinigten Mangel-Fotos im privaten Bucket
 * `mangel_fotos` per Service-Role. authenticated hat dort kein INSERT (sonst ließe sich die Metadaten-Entfernung
 * umgehen); die Zeile legt danach die RPC mangel_foto_anlegen mit dem Benutzer-Client an. Nie überschreibend.
 */
export async function legeMangelFotoAb(pfad: string, inhalt: Uint8Array): Promise<void> {
  const treffer = FOTO_PFAD.exec(pfad);
  if (!treffer) throw new RepositoryFehler('Ungültiger Fotopfad.');
  const { erzeugeSystemClient } = await import('../../supabase/system');
  const hoch = await erzeugeSystemClient()
    .storage.from(MANGEL_FOTO_BUCKET)
    .upload(pfad, inhalt, { contentType: FOTO_MIME[treffer[1]], upsert: false });
  if (hoch.error) {
    console.error('supabase mangel-foto-upload', hoch.error.message);
    throw new RepositoryFehler('Das Foto konnte nicht gespeichert werden.');
  }
}

/** I5 (F-95): Datei eines entfernten Fotos löschen (Service-Role; authenticated hat keine DELETE-Policy). */
export async function loescheMangelFotoDatei(pfad: string): Promise<void> {
  if (!FOTO_PFAD.test(pfad)) throw new RepositoryFehler('Ungültiger Fotopfad.');
  const { erzeugeSystemClient } = await import('../../supabase/system');
  const { error } = await erzeugeSystemClient().storage.from(MANGEL_FOTO_BUCKET).remove([pfad]);
  if (error) throw new RepositoryFehler('Die Fotodatei konnte nicht gelöscht werden.');
}

/** I5 (F-95): nach dem Löschen der Datei die Zeile markieren (RPC mangel_foto_datei_geloescht, nur service_role). */
export async function markiereMangelFotoDateiGeloescht(fotoId: string): Promise<void> {
  const { erzeugeSystemClient } = await import('../../supabase/system');
  const { error } = await erzeugeSystemClient().rpc('mangel_foto_datei_geloescht', { p_foto: fotoId });
  if (error) throw new RepositoryFehler(pgFehlerText(error.code, error.message), error.code);
}

const VORSCHLAG_FOTO_PFAD = new RegExp(`^${UUID_MUSTER}/${UUID_MUSTER}\\.(jpg|png|webp)$`);
export const VORSCHLAG_FOTO_BUCKET = 'geraet_vorschlag_fotos';

/**
 * Geräte-Vorschlag: Ablage des geprüften, bereinigten Typenschild-Fotos im privaten Bucket `geraet_vorschlag_fotos`
 * per Service-Role (Pfad {organisation}/{vorschlag}.{endung}). authenticated hat dort kein INSERT. Nie überschreibend.
 */
export async function legeVorschlagFotoAb(pfad: string, inhalt: Uint8Array): Promise<void> {
  const treffer = VORSCHLAG_FOTO_PFAD.exec(pfad);
  if (!treffer) throw new RepositoryFehler('Ungültiger Fotopfad.');
  const { erzeugeSystemClient } = await import('../../supabase/system');
  const hoch = await erzeugeSystemClient()
    .storage.from(VORSCHLAG_FOTO_BUCKET)
    .upload(pfad, inhalt, { contentType: FOTO_MIME[treffer[1]], upsert: false });
  if (hoch.error) {
    console.error('supabase vorschlag-foto-upload', hoch.error.message);
    throw new RepositoryFehler('Das Foto konnte nicht gespeichert werden.');
  }
}

/** Aufräumen einer verwaisten Datei, wenn die RPC geraet_vorschlag_anlegen scheitert (Service-Role). */
export async function loescheVorschlagFotoDatei(pfad: string): Promise<void> {
  if (!VORSCHLAG_FOTO_PFAD.test(pfad)) throw new RepositoryFehler('Ungültiger Fotopfad.');
  const { erzeugeSystemClient } = await import('../../supabase/system');
  const { error } = await erzeugeSystemClient().storage.from(VORSCHLAG_FOTO_BUCKET).remove([pfad]);
  if (error) throw new RepositoryFehler('Die Fotodatei konnte nicht gelöscht werden.');
}
