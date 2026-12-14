// Vertrag §3.5/§5.4/§13.7/§17.8 – Datenzugriffsschicht (BE-6, BE-11, BE-30, BE-42).
// Nur aus Server Components, Server Actions und Route Handlern importieren.
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { istTokenFormat } from '@/domain/nutzung';
import { can } from '@/domain/rechte';
import type {
  AbmeldeSeite,
  Aktion,
  Anmeldestatus,
  AufbewahrungEinstellung,
  Bereich,
  BereichAnsicht,
  Betriebsmodus,
  EigeneBenachrichtigungen,
  ErinnerungEinstellungAnsicht,
  EtikettenErgebnis,
  EtikettenFilter,
  ExportErgebnis,
  ExportKontext,
  ExportStand,
  GeraetKurzansicht,
  GeraetDetail,
  GeraetVorschlag,
  GeraetImport,
  GeraeteFilter,
  GeraetegruppeOption,
  GeraetListenEintrag,
  Id,
  ImportKontext,
  ImportProtokoll,
  IsoDate,
  KiStatus,
  MailModus,
  MailVorschauSeite,
  MangelAnsicht,
  MangelFilter,
  MangelFormularKontext,
  MangelFotoMime,
  MeinGeraet,
  MitgliedAnsicht,
  OrganisationOption,
  PersonOption,
  PrueferAufgabe,
  PrueferOption,
  ProtokollFilter,
  ProtokollSeite,
  Sitzung,
  TokenSeite,
} from '@/domain/types';
import * as dienste from './dienste';
import * as erinnerungen from './dienste-erinnerungen';
import { holeSystemRepository } from './erinnerungen/system';
import { mailModus as mailModusIntern } from './mail/index';
import * as etiketten from './dienste-etiketten';
import * as dokumentDienste from './dienste-dokumente';
import * as exportDienste from './dienste-export';
import * as lebenszyklus from './dienste-lebenszyklus';
import * as importDienste from './dienste-import';
import * as kiDienste from './dienste-ki';
import * as geraetVorschlagDienste from './dienste-geraet-vorschlag';
import * as maengel from './dienste-maengel';
import * as mangelFotoDienste from './dienste-mangel-fotos';
import * as mitarbeiter from './dienste-mitarbeiter';
import * as verwaltung from './dienste-verwaltung';
import {
  betriebsmodus as betriebsmodusIntern,
  heute as heuteIntern,
  holeRepository,
  leseSitzung,
} from './sitzung';

/** F-8: 'supabase' bei URL + Anon-Key; 'demo' wenn beide fehlen und (NODE_ENV ≠ 'production' oder READYLOOP_DEMO === '1'); sonst 'unkonfiguriert'. */
export function betriebsmodus(): Betriebsmodus {
  return betriebsmodusIntern();
}

/** betriebsmodus() === 'demo'. */
export function istDemoModus(): boolean {
  return betriebsmodusIntern() === 'demo';
}

/** Heutiges Datum in Europe/Berlin. */
export function heute(): IsoDate {
  return heuteIntern();
}

export async function holeSitzung(): Promise<Sitzung | null> {
  return leseSitzung();
}

/** Ohne Sitzung: redirect('/login'). Mit aktion und ohne Recht (can): notFound(). */
export async function erfordereSitzung(aktion?: Aktion): Promise<Sitzung> {
  const sitzung = await leseSitzung();
  if (!sitzung) redirect('/login');
  if (aktion && !can(sitzung.rolle, aktion)) notFound();
  return sitzung;
}

async function mitRepo() {
  const sitzung = await erfordereSitzung();
  return { sitzung, repo: await holeRepository(sitzung) };
}

/** Für '/' und Login. */
export async function holeAnmeldestatus(): Promise<Anmeldestatus> {
  const modus = betriebsmodusIntern();
  if (modus === 'unkonfiguriert') return 'unkonfiguriert';
  if (await leseSitzung()) return 'angemeldet';
  if (modus === 'supabase' && (await hatAuthSitzung())) return 'ohne_mitgliedschaft';
  return 'abgemeldet';
}

/** true, wenn ein Supabase-Auth-Benutzer angemeldet ist (auch ohne Mitgliedschaft) – für /passwort-neu. Demo: false. */
export async function hatAuthSitzung(): Promise<boolean> {
  if (betriebsmodusIntern() !== 'supabase') return false;
  const { holeAuthBenutzer } = await import('./supabase/sitzung');
  return (await holeAuthBenutzer()) !== null;
}

/** Aktive Mitgliedschaften des angemeldeten Benutzers, alphabetisch (= sitzung.organisationen). */
export async function listeMeineOrganisationen(): Promise<OrganisationOption[]> {
  return (await erfordereSitzung()).organisationen;
}

/** Bereiche im Geltungsbereich der Sitzung, alphabetisch. */
export async function listeBereiche(): Promise<Bereich[]> {
  const { sitzung, repo } = await mitRepo();
  return dienste.listeBereiche(sitzung, repo);
}

/** Sortierung: Gesamtstatus nach Schwere, dann naechsteFaelligkeit aufsteigend (null zuletzt), dann Bezeichnung.
 *  I4e (F-80): ausgemusterte Geräte nur mit filter.ausgemustert. */
export async function listeGeraete(filter?: GeraeteFilter): Promise<GeraetListenEintrag[]> {
  const { sitzung, repo } = await mitRepo();
  return dienste.listeGeraete(sitzung, repo, heute(), filter);
}

/** null, wenn nicht vorhanden oder außerhalb des Geltungsbereichs. Prüfer sehen nur zugewiesene Prüfarten.
 *  I3M: liefert nutzung (F-22, F-27; null für Prüfer). I4e: dokumente, ausmusterung, folgen, darfAusmustern,
 *  darfReaktivieren, darfDokumentHochladen. */
export async function holeGeraetDetail(geraetId: Id): Promise<GeraetDetail | null> {
  const { sitzung, repo } = await mitRepo();
  return dienste.holeGeraetDetail(sitzung, repo, heute(), geraetId);
}

/** Aus dem Katalog (freigegeben und Entwurf), alphabetisch nach Label. */
export async function listeGeraetegruppen(): Promise<GeraetegruppeOption[]> {
  const sitzung = await erfordereSitzung('katalog.lesen');
  return dienste.listeGeraetegruppen(await holeRepository(sitzung));
}

/** Nur Rolle pruefer: zugewiesene Prüfarten der aktuellen Organisation. */
export async function listePrueferAufgaben(): Promise<PrueferAufgabe[]> {
  const { sitzung, repo } = await mitRepo();
  return dienste.listePrueferAufgaben(sitzung, repo, heute());
}

/** Kontext für das Nachweisformular; null ohne Recht nachweis.erfassen auf diese Prüfart. */
export async function holeNachweisKontext(geraetPruefartId: Id): Promise<PrueferAufgabe | null> {
  const { sitzung, repo } = await mitRepo();
  return dienste.holeNachweisKontext(sitzung, repo, heute(), geraetPruefartId);
}

/** Nur für src/app/api/nachweise/[id]/route.ts. null ohne Sitzung oder außerhalb des Geltungsbereichs. */
export async function holeNachweisPdf(nachweisId: Id): Promise<{ dateiname: string; inhalt: Uint8Array } | null> {
  const sitzung = await leseSitzung();
  if (!sitzung) return null;
  return dienste.holeNachweisPdf(sitzung, await holeRepository(sitzung), nachweisId);
}

// --- Mängel ---

/** mangel.lesen + Geltungsbereich (Prüfer: Mängel zugewiesener Prüfarten). Sortierung: Schwere, termin aufsteigend, erfasstAm. */
export async function listeMaengel(filter?: MangelFilter): Promise<MangelAnsicht[]> {
  const { sitzung, repo } = await mitRepo();
  return maengel.listeMaengel(sitzung, repo, heute(), filter);
}

/** null ohne Recht oder außerhalb des Geltungsbereichs. */
export async function holeMangel(mangelId: Id): Promise<MangelAnsicht | null> {
  const { sitzung, repo } = await mitRepo();
  return maengel.holeMangel(sitzung, repo, heute(), mangelId);
}

/** mangel.erfassen + Gerät im Geltungsbereich; nachweisId muss zum Gerät gehören (setzt vorbelegtePruefartId). Sonst null. */
export async function holeMangelFormular(
  geraetId: Id,
  vorbelegung?: { geraetPruefartId?: Id; nachweisId?: Id },
): Promise<MangelFormularKontext | null> {
  const { sitzung, repo } = await mitRepo();
  return maengel.holeMangelFormular(sitzung, repo, heute(), geraetId, vorbelegung);
}

/** mangel.bearbeiten: aktive Mitglieder mit Rolle admin, sifa, verantwortlicher; alphabetisch. */
export async function listeMangelVerantwortliche(): Promise<PersonOption[]> {
  const { sitzung, repo } = await mitRepo();
  return maengel.listeMangelVerantwortliche(sitzung, repo);
}

// --- Prüfer ---

/** pruefer.zuweisen: aktive Mitglieder mit Rolle pruefer, alphabetisch. Sonst []. */
export async function listePrueferOptionen(): Promise<PrueferOption[]> {
  const { sitzung, repo } = await mitRepo();
  return dienste.listePrueferOptionen(sitzung, repo);
}

// --- Verwaltung ---

/** bereich.verwalten, sonst notFound(). Alphabetisch. */
export async function listeBereicheVerwaltung(): Promise<BereichAnsicht[]> {
  const sitzung = await erfordereSitzung('bereich.verwalten');
  return verwaltung.listeBereicheVerwaltung(sitzung, await holeRepository(sitzung));
}

/** mitglied.verwalten, sonst notFound(). Aktive zuerst, dann alphabetisch. */
export async function listeMitglieder(): Promise<MitgliedAnsicht[]> {
  const sitzung = await erfordereSitzung('mitglied.verwalten');
  return verwaltung.listeMitglieder(sitzung, await holeRepository(sitzung));
}

/** mitglied.verwalten (sonst notFound()); null, wenn nicht in der Organisation. */
export async function holeMitglied(mitgliedschaftId: Id): Promise<MitgliedAnsicht | null> {
  const sitzung = await erfordereSitzung('mitglied.verwalten');
  return verwaltung.holeMitglied(sitzung, await holeRepository(sitzung), mitgliedschaftId);
}

// --- Inkrement I3M (§7.5) ---

/** F-24. Ohne Sitzung aufrufbar, nie Redirect. null bei falschem Format (ohne Datenzugriff), unbekanntem oder
 *  deaktiviertem Token. kurz nur für Rolle mitarbeiter derselben Organisation; akteUrl bei geraet.lesen + Geltungsbereich. */
export async function holeTokenSeite(token: string): Promise<TokenSeite | null> {
  if (!istTokenFormat(token)) return null;
  const sitzung = await leseSitzung(); // bewusst nicht erfordereSitzung: kein Redirect auf /login
  if (betriebsmodusIntern() === 'unkonfiguriert') return null;
  const repo = await holeRepository(sitzung);
  return mitarbeiter.holeTokenSeite(sitzung, repo, { heute: heute(), jetzt: new Date() }, token);
}

/** meine_geraete.lesen (sonst notFound()). Sortierung: nutzung (nicht_verwenden, unklar, verwendbar),
 *  dann naechsteFaelligkeit aufsteigend (null zuerst), dann Bezeichnung. */
export async function listeMeineGeraete(): Promise<MeinGeraet[]> {
  const sitzung = await erfordereSitzung('meine_geraete.lesen');
  return mitarbeiter.listeMeineGeraete(sitzung, await holeRepository(sitzung), heute());
}

/** geraet.suchen (sonst notFound()). suche < 2 Zeichen → []. Höchstens 50 Treffer, nach Bezeichnung. */
export async function sucheGeraete(suche: string): Promise<GeraetKurzansicht[]> {
  const sitzung = await erfordereSitzung('geraet.suchen');
  const q = typeof suche === 'string' ? suche.trim() : '';
  if (q.length < 2) return [];
  return mitarbeiter.sucheGeraete(sitzung, await holeRepository(sitzung), heute(), q.slice(0, 80));
}

/** Kontext für /mangel-melden/[geraetId]: nur Rolle mitarbeiter, Gerät der eigenen Organisation; sonst null. */
export async function holeMangelMeldung(geraetId: Id): Promise<GeraetKurzansicht | null> {
  const { sitzung, repo } = await mitRepo();
  return mitarbeiter.holeMangelMeldung(sitzung, repo, heute(), geraetId);
}

/** geraet.zuordnen: aktive Mitglieder mit Rolle mitarbeiter, alphabetisch. Sonst []. */
export async function listeMitarbeiterOptionen(): Promise<PersonOption[]> {
  const { sitzung, repo } = await mitRepo();
  return mitarbeiter.listeMitarbeiterOptionen(sitzung, repo);
}

/** mitarbeiter.einladen (sonst notFound()): Mitglieder mit Rolle mitarbeiter, aktive zuerst, dann alphabetisch. */
export async function listeMitarbeiter(): Promise<MitgliedAnsicht[]> {
  const sitzung = await erfordereSitzung('mitarbeiter.einladen');
  return verwaltung.listeMitarbeiter(sitzung, await holeRepository(sitzung));
}

/** etikett.verwalten (sonst notFound()). F-25: nur Geräte im Geltungsbereich, höchstens ETIKETTEN_MAX;
 *  ohne kategorie alle Kategorien. Sortierung Bereich, Inventarnummer, Bezeichnung. gesamt/gekappt zeigen die Kappung. */
export async function holeEtiketten(filter: EtikettenFilter): Promise<EtikettenErgebnis> {
  const sitzung = await erfordereSitzung('etikett.verwalten');
  return etiketten.holeEtiketten(sitzung, await holeRepository(sitzung), { heute: heute(), jetzt: new Date() }, filter);
}

// ---------- I3 Erinnerungen (§9.7) ----------

/** F-37. */
export function mailModus(): MailModus {
  return mailModusIntern();
}

async function mitRepoRecht(aktion: Aktion) {
  const sitzung = await erfordereSitzung(aktion);
  return { sitzung, repo: await holeRepository(sitzung) };
}

/** erinnerung.einstellen (sonst notFound()). Je Bereich der Organisation, alphabetisch. */
export async function listeErinnerungEinstellungen(): Promise<ErinnerungEinstellungAnsicht[]> {
  const { sitzung, repo } = await mitRepoRecht('erinnerung.einstellen');
  return erinnerungen.listeErinnerungEinstellungen(sitzung, repo);
}

/** erinnerung.einstellen (sonst notFound()); null, wenn der Bereich nicht zur Organisation gehört. */
export async function holeErinnerungEinstellung(bereichId: Id): Promise<ErinnerungEinstellungAnsicht | null> {
  const { sitzung, repo } = await mitRepoRecht('erinnerung.einstellen');
  return erinnerungen.holeErinnerungEinstellung(sitzung, repo, bereichId);
}

/** benachrichtigung.eigene. */
export async function holeEigeneBenachrichtigungen(): Promise<EigeneBenachrichtigungen> {
  const { sitzung, repo } = await mitRepoRecht('benachrichtigung.eigene');
  return erinnerungen.holeEigeneBenachrichtigungen(sitzung, repo, mailModusIntern());
}

/** erinnerung.protokoll (sonst notFound()). Defaults: von = heute − 30, bis = heute, seite = 1. Maskierung F-41. */
export async function listeMailProtokoll(filter: ProtokollFilter): Promise<ProtokollSeite> {
  const { sitzung, repo } = await mitRepoRecht('erinnerung.protokoll');
  return erinnerungen.listeMailProtokoll(sitzung, repo, heuteIntern(), filter, mailModusIntern());
}

/** mail.vorschau und mailModus() === 'vorschau' (sonst notFound()). Nur Mails der aktuellen Organisation. */
export async function holeMailVorschau(): Promise<MailVorschauSeite> {
  const sitzung = await erfordereSitzung('mail.vorschau');
  if (mailModusIntern() !== 'vorschau') notFound();
  return erinnerungen.mailVorschauSeite(sitzung, heuteIntern(), betriebsmodusIntern() === 'demo');
}

/** Ohne Sitzung, nie Redirect. null bei ungültigem Token oder wenn die Person kein aktives Mitglied mit passender Rolle ist. */
export async function holeAbmeldeSeite(token: string): Promise<AbmeldeSeite | null> {
  if (typeof token !== 'string' || token.length < 20 || token.length > 500) return null;
  try {
    return await erinnerungen.holeAbmeldeSeite(await holeSystemRepository(), token);
  } catch (e) {
    console.error('holeAbmeldeSeite', e instanceof Error ? e.message : 'Fehler');
    return null;
  }
}

// ---------- Import (I4a, §13.7, BE-33) ----------

/** geraet.importieren (sonst notFound()). */
export async function holeImportKontext(): Promise<ImportKontext> {
  const sitzung = await erfordereSitzung('geraet.importieren');
  return importDienste.holeImportKontext(sitzung, await holeRepository(sitzung), betriebsmodusIntern() === 'demo', heuteIntern());
}

/** geraet.importieren (sonst notFound()). ADM alle der Organisation, VER nur eigene; neueste zuerst. */
export async function listeImporte(): Promise<GeraetImport[]> {
  const sitzung = await erfordereSitzung('geraet.importieren');
  return importDienste.listeImporte(sitzung, await holeRepository(sitzung));
}

/** null, wenn nicht vorhanden oder !darfImportSehen. Geräte nur, soweit im Geltungsbereich. */
export async function holeImportProtokoll(id: Id): Promise<ImportProtokoll | null> {
  const sitzung = await erfordereSitzung();
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return importDienste.holeImportProtokoll(sitzung, await holeRepository(sitzung), id);
}

// ---------- KI-Import (I4b, §15.7, BE-39) ----------

/** null, wenn kiModus() === null. Sonst Status der Organisation (ADM und VER; andere Rollen null). Ohne Sitzung: redirect('/login'). */
export async function holeKiStatus(): Promise<KiStatus | null> {
  const sitzung = await erfordereSitzung();
  return kiDienste.holeKiStatus(sitzung, await holeRepository(sitzung), heuteIntern());
}

// ---------- Export zum Stichtag (I4c, §17.8, BE-45) ----------

/** export.erstellen; sonst notFound(). */
export async function holeExportKontext(): Promise<ExportKontext> {
  const sitzung = await erfordereSitzung('export.erstellen');
  return exportDienste.holeExportKontext(sitzung, await holeRepository(sitzung), heute());
}

/** export.erstellen + Auswahl aus searchParams; protokolliert Format 'bericht' (F-71). */
export async function holeExportBericht(
  searchParams: Record<string, string | string[] | undefined>,
): Promise<ExportErgebnis<ExportStand>> {
  const sitzung = await erfordereSitzung('export.erstellen');
  const repo = await holeRepository(sitzung);
  const jetzt = new Date();
  const tag = heute();
  const auswahl = await exportDienste.pruefeExportAuswahl(sitzung, repo, searchParams, tag);
  if (!auswahl.ok) return auswahl;
  const r = await exportDienste.erstelleExportStand(sitzung, repo, auswahl.wert, 'bericht', { heute: tag, jetzt });
  if (!r.ok) return r;
  const p = await exportDienste.protokolliereExport(sitzung, repo, r.wert.stand, 'bericht', 0, jetzt);
  if (!p.ok) return p;
  return { ok: true, wert: r.wert.stand };
}

// ---------- Gerätelebenszyklus (I4e, §17.8 Teil C, BE-55, BE-57) ----------

/** aufbewahrung.einstellen; sonst notFound(). Fehlt die Einstellung → jahre null (unbegrenzt). */
export async function holeAufbewahrung(): Promise<AufbewahrungEinstellung> {
  const sitzung = await erfordereSitzung('aufbewahrung.einstellen');
  return lebenszyklus.holeAufbewahrung(sitzung, await holeRepository(sitzung));
}

/** Nur für src/app/api/dokumente/[id]/route.ts. geraet.lesen + Geltungsbereich; sonst null (auch ohne Sitzung). */
export async function holeDokumentPdf(id: Id): Promise<{ dateiname: string; inhalt: Uint8Array; sha256: string } | null> {
  const sitzung = await leseSitzung();
  if (!sitzung) return null;
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return dokumentDienste.holeDokumentPdf(sitzung, await holeRepository(sitzung), id);
}

// --- I5 (§20.7) ---

/** Nur für src/app/api/maengel/fotos/[id]/route.ts. mangel.lesen + Sichtbarkeit des Mangels, nicht entfernt,
 *  Signatur/SHA-256 passend; sonst null (auch ohne Sitzung). */
export async function holeMangelFoto(id: Id): Promise<{ mime: MangelFotoMime; dateiname: string; inhalt: Uint8Array } | null> {
  const sitzung = await leseSitzung();
  if (!sitzung) return null;
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return mangelFotoDienste.holeMangelFoto(sitzung, await holeRepository(sitzung), id);
}

// --- Geräte-Vorschlag ---

/** geraet.vorschlagen: alle Bereiche der Organisation als Auswahl. Sonst []. */
export async function listeBereicheFuerVorschlag(): Promise<Bereich[]> {
  const { sitzung, repo } = await mitRepo();
  return geraetVorschlagDienste.listeBereicheFuerVorschlag(sitzung, repo);
}

/** Eigene Vorschläge (MA) bzw. alle im Geltungsbereich (VER/ADM), neueste zuerst; optional nach Status. */
export async function listeGeraetVorschlaege(filter?: { status?: GeraetVorschlag['status'] }): Promise<GeraetVorschlag[]> {
  const { sitzung, repo } = await mitRepo();
  return geraetVorschlagDienste.listeGeraetVorschlaege(sitzung, repo, filter);
}

/** Ein sichtbarer Vorschlag + darfEntscheiden (Recht, Bereich, offen); sonst null. */
export async function holeGeraetVorschlag(id: Id): Promise<{ vorschlag: GeraetVorschlag; darfEntscheiden: boolean } | null> {
  const { sitzung, repo } = await mitRepo();
  return geraetVorschlagDienste.holeGeraetVorschlag(sitzung, repo, id);
}

/**
 * Zähler offener, entscheidbarer Vorschläge (VER/ADM); sonst 0. Nur Zähl-Abfrage (status = 'offen'), je Request einmal
 * (React cache: AppHeader und /geraete teilen das Ergebnis).
 */
export const zaehleOffeneGeraetVorschlaege = cache(async (): Promise<number> => {
  const { sitzung, repo } = await mitRepo();
  return geraetVorschlagDienste.zaehleOffeneGeraetVorschlaege(sitzung, repo);
});

/** Nur für src/app/api/geraet-vorschlaege/[id]/foto/route.ts. Sichtbarkeit wie der Vorschlag; sonst null. */
export async function holeGeraetVorschlagFoto(id: Id): Promise<{ mime: string; dateiname: string; inhalt: Uint8Array } | null> {
  const sitzung = await leseSitzung();
  if (!sitzung) return null;
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return geraetVorschlagDienste.holeGeraetVorschlagFoto(sitzung, await holeRepository(sitzung), id);
}
