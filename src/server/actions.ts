'use server';
// Vertrag §3.6/§5.5 – Server Actions (BE-6, BE-11; Auth BE-12).
// 'use server': nur async-Funktionen exportieren (keine Konstanten/Typen).
// Jede Action prüft Sitzung und Recht (can) serverseitig selbst; die Dienste prüfen zusätzlich den Geltungsbereich.

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { can } from '@/domain/rechte';
import {
  abmeldenTokenSchema,
  aufbewahrungSchema,
  ausmusternSchema,
  dokumentHochladenSchema,
  reaktivierenSchema,
  stammdatenSchema,
  anlassAufhebenSchema,
  benachrichtigungSchema,
  anlassErfassenSchema,
  bereichSpeichernSchema,
  betriebsstatusSetzenSchema,
  bereichIdSchema,
  demoRolleSchema,
  erinnerungEinstellungSchema,
  erinnerungslaufSchema,
  etikettErneuernSchema,
  fristFreigebenSchema,
  gbuDokumentSetzenSchema,
  geraetAktionSchema,
  geraetAnlegenSchema,
  geraetVorschlagAblehnenSchema,
  geraetVorschlagAnnehmenSchema,
  geraetVorschlagenSchema,
  geraetVerschiebenSchema,
  geraetZuordnenSchema,
  importDateiSchema,
  importPruefenSchema,
  importUebernehmenSchema,
  kiDokumentSchema,
  kiEinstellungSchema,
  mangelBehebenSchema,
  mangelErfassenSchema,
  mangelKenntnisSchema,
  mangelMeldenSchema,
  mangelFotoDateiLoeschenSchema,
  mangelFotoEntfernenSchema,
  mangelFotoNachreichenSchema,
  nfcBeschriebenSchema,
  mitarbeiterEinladenSchema,
  mitgliedAendernSchema,
  mitgliedEinladenSchema,
  nachweisErfassenSchema,
  organisationWaehlenSchema,
  prueferZuweisenSchema,
} from '@/domain/schemas';
import {
  HOSTING_UPLOAD_GRENZE_BYTES,
  HOSTING_UPLOAD_HINWEIS,
  IMPORT_MAX_BYTES,
  KI_BILD_MAX_BYTES,
  KI_PDF_MAX_BYTES,
  MANGEL_FOTO_TEXTE,
  MANGEL_GEMELDET_MIT_MAIL,
  type Aktion,
  type ActionState,
  type ImportDateiState,
  type TypenschildState,
  type ImportVorschauState,
  type Sitzung,
} from '@/domain/types';
import * as auth from './auth';
import * as dienste from './dienste';
import * as erinnerungen from './dienste-erinnerungen';
import type { DienstErgebnis } from './dienste-basis';
import * as etiketten from './dienste-etiketten';
import * as dokumentDienste from './dienste-dokumente';
import * as importDienste from './dienste-import';
import * as lebenszyklus from './dienste-lebenszyklus';
import * as kiDienste from './dienste-ki';
import * as maengel from './dienste-maengel';
import * as mangelFotos from './dienste-mangel-fotos';
import * as geraetVorschlag from './dienste-geraet-vorschlag';
import type { HochgeladeneDatei } from './import/datei';
import * as mitarbeiter from './dienste-mitarbeiter';
import * as verwaltung from './dienste-verwaltung';
import { fuehreErinnerungslaufAus } from './erinnerungen/lauf';
import { sendeMangelSofort } from './erinnerungen/mangel-sofort';
import { holeSystemRepository, istTrockenlauf } from './erinnerungen/system';
import { holeKiAdapter } from './ki/index';
import { holeMailAdapter, mailModus } from './mail/index';
import { nachDerAntwort } from './nach-antwort';
import { sichererRuecksprung } from './pfade';
import { RepositoryFehler } from './repo/supabase/mapping';
import { beendeSitzung } from './sitzung-beenden';
import { DEMO_COOKIE, DEMO_COOKIE_OPTIONEN, ORG_COOKIE, ORG_COOKIE_OPTIONEN, heute, holeRepository, istDemoModus, leseSitzung } from './sitzung';

function felder(formData: FormData, namen: readonly string[], mehrfach: readonly string[] = []): Record<string, unknown> {
  return {
    ...Object.fromEntries(namen.map((n) => [n, formData.get(n)])),
    ...Object.fromEntries(mehrfach.map((n) => [n, formData.getAll(n).filter((v): v is string => typeof v === 'string' && v !== '')])),
  };
}

function validierungsfehler(fehler: z.ZodError): ActionState {
  const { fieldErrors, formErrors } = z.flattenError(fehler);
  return {
    status: 'fehler',
    meldung: formErrors[0] ?? 'Bitte die markierten Felder prüfen.',
    feldfehler: fieldErrors as Partial<Record<string, string[]>>,
  };
}

function dienstFehler(ergebnis: { fehler: string; feld?: string }): ActionState {
  return {
    status: 'fehler',
    meldung: ergebnis.fehler,
    ...(ergebnis.feld ? { feldfehler: { [ergebnis.feld]: [ergebnis.fehler] } } : {}),
  };
}

const KEIN_RECHT: ActionState = { status: 'fehler', meldung: 'Keine Berechtigung für diese Aktion.' };
const UNERWARTET: ActionState = { status: 'fehler', meldung: 'Unerwarteter Fehler. Bitte erneut versuchen.' };

/** Sitzung erzwingen (sonst Login) und Rolle prüfen. */
async function sitzungMitRecht(aktion: Aktion): Promise<Sitzung | null> {
  const sitzung = await leseSitzung();
  if (!sitzung) redirect('/login');
  return can(sitzung.rolle, aktion) ? sitzung : null;
}

/**
 * Gemeinsamer Ablauf: Recht → Zod → Dienst (mit Fehlerabfang). Liefert das Dienstergebnis oder einen ActionState.
 * Redirects stehen bewusst außerhalb, weil redirect() per Exception arbeitet.
 */
async function fuehreAus<S extends z.ZodType, T extends object>(
  aktion: Aktion,
  schema: S,
  roh: Record<string, unknown>,
  dienst: (sitzung: Sitzung, eingabe: z.infer<S>) => Promise<DienstErgebnis<T>>,
  name: string,
): Promise<{ ok: true; sitzung: Sitzung; ergebnis: { ok: true } & T } | { ok: false; state: ActionState }> {
  const sitzung = await sitzungMitRecht(aktion);
  if (!sitzung) return { ok: false, state: KEIN_RECHT };
  const geprueft = schema.safeParse(roh);
  if (!geprueft.success) return { ok: false, state: validierungsfehler(geprueft.error) };
  try {
    const ergebnis = await dienst(sitzung, geprueft.data);
    if (!ergebnis.ok) return { ok: false, state: dienstFehler(ergebnis) };
    return { ok: true, sitzung, ergebnis };
  } catch (e) {
    // Supabase: Postgres-/RLS-Fehler (23514, 42501, 23505 …) kommen als RepositoryFehler mit deutscher Meldung.
    if (e instanceof RepositoryFehler) return { ok: false, state: { status: 'fehler', meldung: e.meldung } };
    console.error(name, e);
    return { ok: false, state: UNERWARTET };
  }
}

const zeit = () => ({ heute: heute(), jetzt: new Date() });

/** I5: Dateifeld `fotos` (mehrfach) roh für das Schema; leere Felder filtert fotosFeld. */
const fotosRoh = (formData: FormData): unknown[] => formData.getAll('fotos');

/** I5: geprüfte File-Objekte → HochgeladeneDatei (Inhalt erst hier gelesen). */
async function zuDateien(fotos: readonly File[]): Promise<HochgeladeneDatei[]> {
  return Promise.all(fotos.map(async (f) => ({ name: f.name, groesse: f.size, inhalt: new Uint8Array(await f.arrayBuffer()) })));
}

/** F-74/F-77: Sofortmeldung nach der Antwort; übergibt nur IDs, die Prüfung macht sendeMangelSofort (Service-Role). */
function sofortmeldungNachDerAntwort(sitzung: Sitzung, mangelId: string, z: { heute: string; jetzt: Date }): void {
  nachDerAntwort(async () =>
    sendeMangelSofort(await holeSystemRepository(), holeMailAdapter(), {
      organisationId: sitzung.organisation.id,
      mangelId,
      melderBenutzerId: sitzung.benutzer.id,
      jetzt: z.jetzt,
      heute: z.heute,
    }),
  );
}

// ---------------------------------------------------------------------------
// Sitzung und Anmeldung
// ---------------------------------------------------------------------------

/** Nur Demo-Modus. Setzt Cookie rl_demo_rolle; Erfolg: redirect(sichererRuecksprung(next, standard)) mit standard
 *  pruefer → '/pruefer', mitarbeiter → '/meine-geraete', sonst '/geraete' (F-20). */
export async function setzeDemoRolle(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  if (!istDemoModus()) return { status: 'fehler', meldung: 'Der Demo-Modus ist nicht aktiv.' };
  const geprueft = demoRolleSchema.safeParse(felder(formData, ['rolle', 'next']));
  if (!geprueft.success) return validierungsfehler(geprueft.error);
  const jar = await cookies();
  jar.set(DEMO_COOKIE, geprueft.data.rolle, DEMO_COOKIE_OPTIONEN);
  jar.delete({ name: ORG_COOKIE, path: '/' });
  const rolle = geprueft.data.rolle;
  const standard = rolle === 'pruefer' ? '/pruefer' : rolle === 'mitarbeiter' ? '/meine-geraete' : '/geraete';
  redirect(sichererRuecksprung(geprueft.data.next, standard));
}

/** Supabase signOut (Modus supabase), Cookies rl_org und rl_demo_rolle löschen; redirect('/login'). */
export async function abmelden(): Promise<void> {
  await beendeSitzung();
  redirect('/api/sitzung/beendet'); // I5 (F-91): Clear-Site-Data, dann /login
}

/** Nur Modus supabase. Fehler immer 'E-Mail oder Passwort ist falsch.'. Erfolg: redirect(sichererRuecksprung(next, '/')). */
export async function anmelden(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const ergebnis = await auth.anmelden(felder(formData, ['email', 'passwort', 'next']));
  if (ergebnis.status !== 'ok') return ergebnis;
  redirect(sichererRuecksprung(formData.get('next'), '/'));
}

/** Nur Modus supabase. Antwort immer gleich (keine Kontoaufzählung). */
export async function passwortVergessen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  return auth.passwortVergessen(felder(formData, ['email']));
}

/** Verlangt Auth-Sitzung (aus Einladungs- oder Reset-Link). Erfolg: redirect('/'). */
export async function passwortSetzen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const ergebnis = await auth.passwortSetzen(felder(formData, ['passwort', 'passwortWiederholung']));
  if (ergebnis.status !== 'ok') return ergebnis;
  redirect('/');
}

/**
 * Review I2 (Befund 7): Formular der Seite /auth/bestaetigen (Felder token_hash, type, next; hidden).
 * Ruft verifyOtp auf; Erfolg: redirect(next bereinigt, Standard '/passwort-neu'); Fehler: redirect('/login?fehler=link').
 */
export async function bestaetigeOtp(formData: FormData): Promise<void> {
  redirect(await auth.bestaetigeOtp(felder(formData, ['token_hash', 'type', 'next'])));
}

/** Nur eigene aktive Mitgliedschaft; setzt Cookie rl_org. Erfolg: redirect('/'). */
export async function waehleOrganisation(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const sitzung = await leseSitzung();
  if (!sitzung) redirect('/login');
  const geprueft = organisationWaehlenSchema.safeParse(felder(formData, ['organisationId']));
  if (!geprueft.success) return validierungsfehler(geprueft.error);
  if (!sitzung.organisationen.some((o) => o.id === geprueft.data.organisationId)) {
    return dienstFehler({ fehler: 'Organisation nicht verfügbar.', feld: 'organisationId' });
  }
  (await cookies()).set(ORG_COOKIE, geprueft.data.organisationId, ORG_COOKIE_OPTIONEN);
  revalidatePath('/', 'layout');
  redirect('/');
}

// ---------------------------------------------------------------------------
// Geräte, Fristen, Nachweise
// ---------------------------------------------------------------------------

/** Recht geraet.anlegen + Bereich im Geltungsbereich. Erfolg: redirect(`/geraete/${id}`). */
export async function geraetAnlegen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.anlegen',
    geraetAnlegenSchema,
    felder(formData, ['bezeichnung', 'inventarnummer', 'bereichId', 'geraetegruppe', 'kategorie', 'hersteller', 'typ', 'seriennummer', 'baujahr', 'einsatzort', 'pruefartenJson']),
    async (s, e) => dienste.geraetAnlegen(s, await holeRepository(s), e, zeit()),
    'geraetAnlegen',
  );
  if (!r.ok) return r.state;
  revalidatePath('/geraete');
  redirect(`/geraete/${r.ergebnis.id}`);
}

/** Recht frist.freigeben + Geltungsbereich; F-4, F-13. Rückgabe { status: 'ok', meldung: 'Frist freigegeben', id }. */
export async function fristFreigeben(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'frist.freigeben',
    fristFreigebenSchema,
    felder(formData, ['modus', 'geraetPruefartId', 'monate', 'fundstelle', 'begruendung', 'nachweisId']),
    async (s, e) => dienste.fristFreigeben(s, await holeRepository(s), e, new Date()),
    'fristFreigeben',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  revalidatePath('/geraete');
  revalidatePath('/pruefer');
  return { status: 'ok', meldung: 'Frist freigegeben', id: r.ergebnis.pruefartId };
}

/** Recht nachweis.erfassen + Geltungsbereich; F-7, F-12, F-13. Ergebnis ≠ ohne_maengel → Mängelformular. */
export async function nachweisErfassen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'nachweis.erfassen',
    nachweisErfassenSchema,
    felder(formData, ['geraetPruefartId', 'pruefdatum', 'ergebnis', 'pruefumfang', 'prueferName', 'unterschriftImPdf', 'pdf', 'fristEmpfehlungMonate']),
    async (s, e) => {
      const { pdf, ...rest } = e;
      return dienste.nachweisErfassen(
        s,
        await holeRepository(s),
        { ...rest, unterschriftImPdf: true, pdf: { name: pdf.name, inhalt: new Uint8Array(await pdf.arrayBuffer()) } },
        zeit(),
      );
    },
    'nachweisErfassen',
  );
  if (!r.ok) return r.state;
  const { sitzung, ergebnis } = r;
  const geraetId = ergebnis.geraetId;
  revalidatePath(`/geraete/${geraetId}`);
  revalidatePath('/geraete');
  revalidatePath('/pruefer');
  const ziel = sitzung.rolle === 'pruefer' ? '/pruefer' : `/geraete/${geraetId}`;
  if (formData.get('ergebnis') !== 'ohne_maengel' && can(sitzung.rolle, 'mangel.erfassen')) {
    const pruefartId = String(formData.get('geraetPruefartId'));
    redirect(
      `/maengel/neu?geraet=${geraetId}&pruefart=${encodeURIComponent(pruefartId)}&nachweis=${ergebnis.id}&zurueck=${encodeURIComponent(ziel)}`,
    );
  }
  redirect(ziel);
}

/** pruefer.zuweisen + Geltungsbereich; F-15. Warnung blockiert nicht. */
export async function prueferZuweisen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'pruefer.zuweisen',
    prueferZuweisenSchema,
    felder(formData, ['geraetPruefartId', 'prueferId']),
    async (s, e) => dienste.prueferZuweisen(s, await holeRepository(s), e, new Date()),
    'prueferZuweisen',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  revalidatePath('/pruefer');
  return { status: 'ok', meldung: r.ergebnis.entfernt ? 'Zuweisung entfernt' : 'Prüfer zugewiesen', id: r.ergebnis.pruefartId };
}

/** frist.freigeben + Geltungsbereich; F-18. */
export async function gbuDokumentSetzen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'frist.freigeben',
    gbuDokumentSetzenSchema,
    felder(formData, ['geraetPruefartId', 'titel', 'url']),
    async (s, e) => dienste.gbuDokumentSetzen(s, await holeRepository(s), e, new Date()),
    'gbuDokumentSetzen',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  return { status: 'ok', meldung: 'GBU-Verweis gespeichert', id: r.ergebnis.pruefartId };
}

/** geraet.bearbeiten + Geltungsbereich; F-11. */
export async function betriebsstatusSetzen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.bearbeiten',
    betriebsstatusSetzenSchema,
    felder(formData, ['geraetId', 'betriebsstatus', 'begruendung']),
    async (s, e) => dienste.betriebsstatusSetzen(s, await holeRepository(s), e, new Date()),
    'betriebsstatusSetzen',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  revalidatePath('/geraete');
  return { status: 'ok', meldung: 'Betriebsstatus geändert', id: r.ergebnis.geraetId };
}

/** geraet.bearbeiten + darfVerschieben; F-16. Redirect auf das Gerät bzw. die Liste, wenn es nicht mehr sichtbar ist. */
export async function geraetVerschieben(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.bearbeiten',
    geraetVerschiebenSchema,
    felder(formData, ['geraetId', 'bereichId', 'begruendung']),
    async (s, e) => dienste.geraetVerschieben(s, await holeRepository(s), e, new Date()),
    'geraetVerschieben',
  );
  if (!r.ok) return r.state;
  revalidatePath('/geraete');
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  redirect(r.ergebnis.nochSichtbar ? `/geraete/${r.ergebnis.geraetId}` : '/geraete');
}

/** anlass.erfassen + Geltungsbereich; F-10. */
export async function anlassErfassen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'anlass.erfassen',
    anlassErfassenSchema,
    felder(formData, ['geraetId', 'art', 'datum', 'beschreibung'], ['geraetPruefartIds']),
    async (s, e) => dienste.anlassErfassen(s, await holeRepository(s), e, zeit()),
    'anlassErfassen',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  revalidatePath('/geraete');
  revalidatePath('/pruefer');
  return { status: 'ok', meldung: 'Anlass erfasst', id: r.ergebnis.geraetId };
}

/** anlass.erfassen + Geltungsbereich; nur offene Anlässe. */
export async function anlassAufheben(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'anlass.erfassen',
    anlassAufhebenSchema,
    felder(formData, ['anlassId', 'grund']),
    async (s, e) => dienste.anlassAufheben(s, await holeRepository(s), e, new Date()),
    'anlassAufheben',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  revalidatePath('/geraete');
  revalidatePath('/pruefer');
  return { status: 'ok', meldung: 'Anlass aufgehoben', id: r.ergebnis.anlassId };
}

// ---------------------------------------------------------------------------
// Mängel
// ---------------------------------------------------------------------------

/** mangel.erfassen + Geltungsbereich; F-14. Redirect auf zurueck (nur relative Pfade) bzw. Default.
 *  I3M: Rolle mitarbeiter → KEIN_RECHT (MA melden nur über mangelMelden, F-26). */
export async function mangelErfassen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const s = await leseSitzung();
  if (s?.rolle === 'mitarbeiter') return KEIN_RECHT;
  const z = zeit();
  let gefaehrlich = false;
  const r = await fuehreAus(
    'mangel.erfassen',
    mangelErfassenSchema,
    {
      ...felder(formData, ['geraetId', 'geraetPruefartId', 'nachweisId', 'beschreibung', 'schwere', 'termin', 'verantwortlichId', 'zurueck']),
      fotos: fotosRoh(formData),
    },
    async (s, e) => {
      gefaehrlich = e.schwere === 'gefaehrlich';
      const { fotos, ...rest } = e;
      return maengel.mangelErfassen(s, await holeRepository(s), { ...rest, dateien: await zuDateien(fotos) }, z);
    },
    'mangelErfassen',
  );
  if (!r.ok) return r.state;
  if (gefaehrlich) sofortmeldungNachDerAntwort(r.sitzung, r.ergebnis.id, z);
  revalidatePath('/maengel');
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  revalidatePath('/geraete');
  // I5 (F-94): Mangel gespeichert, Foto nicht → Meldung statt Weiterleitung, damit sie sichtbar bleibt.
  if (r.ergebnis.fotoFehler) return { status: 'ok', id: r.ergebnis.id, meldung: MANGEL_FOTO_TEXTE.nichtGespeichert };
  const standard = r.sitzung.rolle === 'pruefer' ? '/pruefer' : `/maengel/${r.ergebnis.id}`;
  redirect(sichererRuecksprung(formData.get('zurueck'), standard));
}

/** mangel.bearbeiten + Geltungsbereich; nur Status 'offen'. */
export async function mangelKenntnisNehmen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'mangel.bearbeiten',
    mangelKenntnisSchema,
    felder(formData, ['mangelId', 'verantwortlichId', 'termin']),
    async (s, e) => maengel.mangelKenntnisNehmen(s, await holeRepository(s), e, zeit()),
    'mangelKenntnisNehmen',
  );
  if (!r.ok) return r.state;
  revalidatePath('/maengel');
  revalidatePath(`/maengel/${r.ergebnis.id}`);
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  return { status: 'ok', meldung: 'Zur Kenntnis genommen', id: r.ergebnis.id };
}

/** mangel.bearbeiten + Geltungsbereich; Status 'offen' oder 'in_bearbeitung'. */
export async function mangelBeheben(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'mangel.bearbeiten',
    mangelBehebenSchema,
    felder(formData, ['mangelId', 'behobenAm', 'behobenDurch', 'behebung']),
    async (s, e) => maengel.mangelBeheben(s, await holeRepository(s), e, zeit()),
    'mangelBeheben',
  );
  if (!r.ok) return r.state;
  revalidatePath('/maengel');
  revalidatePath(`/maengel/${r.ergebnis.id}`);
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  revalidatePath('/geraete');
  return { status: 'ok', meldung: 'Mangel behoben', id: r.ergebnis.id };
}

// ---------------------------------------------------------------------------
// Verwaltung
// ---------------------------------------------------------------------------

/** bereich.verwalten. Neu oder ändern (Name, Einsatzort). */
export async function bereichSpeichern(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'bereich.verwalten',
    bereichSpeichernSchema,
    felder(formData, ['bereichId', 'name', 'einsatzort']),
    async (s, e) => verwaltung.bereichSpeichern(s, await holeRepository(s), e, new Date()),
    'bereichSpeichern',
  );
  if (!r.ok) return r.state;
  revalidatePath('/admin/bereiche');
  revalidatePath('/geraete');
  return { status: 'ok', meldung: 'Bereich gespeichert', id: r.ergebnis.id };
}

/** mitglied.verwalten. F-17. Doppelte Mitgliedschaft → feldfehler.email. */
export async function mitgliedEinladen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'mitglied.verwalten',
    mitgliedEinladenSchema,
    felder(formData, ['email', 'name', 'rolle'], ['bereichIds', 'prueferTypen']),
    async (s, e) => verwaltung.mitgliedEinladen(s, await holeRepository(s), e, new Date()),
    'mitgliedEinladen',
  );
  if (!r.ok) return r.state;
  revalidatePath('/admin/mitglieder');
  return { status: 'ok', meldung: r.ergebnis.meldung, id: r.ergebnis.id };
}

/** mitglied.verwalten. F-17 (letzter Admin, eigene Mitgliedschaft). */
export async function mitgliedAendern(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'mitglied.verwalten',
    mitgliedAendernSchema,
    felder(formData, ['mitgliedschaftId', 'name', 'rolle', 'aktiv'], ['bereichIds', 'prueferTypen']),
    async (s, e) => verwaltung.mitgliedAendern(s, await holeRepository(s), e, new Date()),
    'mitgliedAendern',
  );
  if (!r.ok) return r.state;
  revalidatePath('/admin/mitglieder');
  revalidatePath(`/admin/mitglieder/${r.ergebnis.id}`);
  return { status: 'ok', meldung: 'Gespeichert', id: r.ergebnis.id };
}

// ---------------------------------------------------------------------------
// Inkrement I3M (§7.6)
// ---------------------------------------------------------------------------

/** F-24/F-23: Seiten, die Übernahme, Rückgabe oder Mängel anzeigen. */
function revalidiereNutzung(geraetId: string) {
  revalidatePath('/meine-geraete');
  revalidatePath('/meine-geraete/suchen');
  revalidatePath('/g/[token]', 'page');
  revalidatePath(`/geraete/${geraetId}`);
  revalidatePath('/geraete');
}

/** geraet.uebernehmen; F-23. Erfolg: { status: 'ok', id: geraetId, meldung: 'Gerät übernommen.' |
 *  'Gerät übernommen. Die vorherige Übernahme wurde beendet.' }. */
export async function geraetUebernehmen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.uebernehmen',
    geraetAktionSchema,
    felder(formData, ['geraetId']),
    async (s, e) => mitarbeiter.geraetUebernehmen(s, await holeRepository(s), e, zeit()),
    'geraetUebernehmen',
  );
  if (!r.ok) return r.state;
  revalidiereNutzung(r.ergebnis.geraetId);
  return {
    status: 'ok',
    id: r.ergebnis.geraetId,
    meldung: r.ergebnis.vorherigeBeendet ? 'Gerät übernommen. Die vorherige Übernahme wurde beendet.' : 'Gerät übernommen.',
  };
}

/** geraet.uebernehmen; nur eigene offene Übernahme. Erfolg: { status: 'ok', id: geraetId, meldung: 'Gerät zurückgegeben.' }. */
export async function geraetZurueckgeben(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.uebernehmen',
    geraetAktionSchema,
    felder(formData, ['geraetId']),
    async (s, e) => mitarbeiter.geraetZurueckgeben(s, await holeRepository(s), e, zeit()),
    'geraetZurueckgeben',
  );
  if (!r.ok) return r.state;
  revalidiereNutzung(r.ergebnis.geraetId);
  return { status: 'ok', id: r.ergebnis.geraetId, meldung: 'Gerät zurückgegeben.' };
}

/** mangel.erfassen + Rolle mitarbeiter; F-26. Erfolg: { status: 'ok', id: mangelId, meldung: MANGEL_GEMELDET }. */
export async function mangelMelden(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const z = zeit();
  let gefaehrlich = false;
  const r = await fuehreAus(
    'mangel.erfassen',
    mangelMeldenSchema,
    { ...felder(formData, ['geraetId', 'schwere', 'beschreibung']), fotos: fotosRoh(formData) },
    async (s, e) => {
      gefaehrlich = e.schwere === 'gefaehrlich';
      const { fotos, ...rest } = e;
      return mitarbeiter.mangelMelden(s, await holeRepository(s), { ...rest, dateien: await zuDateien(fotos) }, z);
    },
    'mangelMelden',
  );
  if (!r.ok) return r.state;
  revalidiereNutzung(r.ergebnis.geraetId);
  revalidatePath('/maengel');
  if (gefaehrlich) sofortmeldungNachDerAntwort(r.sitzung, r.ergebnis.id, z);
  // F-78: Hinweis auf die Mail nur, wenn überhaupt Mails versendet werden
  const meldung = r.ergebnis.fotoFehler
    ? MANGEL_FOTO_TEXTE.nichtGespeichert // I5 (F-94): Mangel ist gespeichert, das Foto nicht
    : gefaehrlich && mailModus() !== 'aus'
      ? MANGEL_GEMELDET_MIT_MAIL
      : 'Mangel gemeldet. Er steht beim Verantwortlichen in der Mängelliste.';
  return { status: 'ok', id: r.ergebnis.id, meldung };
}

/** geraet.zuordnen + Geltungsbereich; F-22. Erfolg: meldung 'Zuordnung gespeichert' | 'Zuordnung gelöst'. */
export async function geraetZuordnen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.zuordnen',
    geraetZuordnenSchema,
    felder(formData, ['geraetId', 'benutzerId']),
    async (s, e) => mitarbeiter.geraetZuordnen(s, await holeRepository(s), e, new Date()),
    'geraetZuordnen',
  );
  if (!r.ok) return r.state;
  revalidiereNutzung(r.ergebnis.geraetId);
  return { status: 'ok', id: r.ergebnis.geraetId, meldung: r.ergebnis.geloest ? 'Zuordnung gelöst' : 'Zuordnung gespeichert' };
}

/** geraet.zuordnen + Geltungsbereich; F-23 (c). Erfolg: meldung 'Übernahme beendet'. */
export async function uebernahmeBeenden(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.zuordnen',
    geraetAktionSchema,
    felder(formData, ['geraetId']),
    async (s, e) => mitarbeiter.uebernahmeBeenden(s, await holeRepository(s), e, zeit()),
    'uebernahmeBeenden',
  );
  if (!r.ok) return r.state;
  revalidiereNutzung(r.ergebnis.geraetId);
  return { status: 'ok', id: r.ergebnis.geraetId, meldung: 'Übernahme beendet' };
}

/** etikett.verwalten + Geltungsbereich; F-24. */
export async function etikettErneuern(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'etikett.verwalten',
    etikettErneuernSchema,
    felder(formData, ['geraetId', 'bestaetigung']),
    async (s, e) => etiketten.etikettErneuern(s, await holeRepository(s), e, new Date()),
    'etikettErneuern',
  );
  if (!r.ok) return r.state;
  revalidiereNutzung(r.ergebnis.geraetId);
  revalidatePath('/etiketten');
  return {
    status: 'ok',
    id: r.ergebnis.geraetId,
    meldung: 'Aufkleber erneuert. Der alte Aufkleber ist ungültig; bitte neues Etikett drucken.',
  };
}

/** mitarbeiter.einladen; F-20 (Rolle fest 'mitarbeiter', keine Bereiche). Doppelte Mitgliedschaft → feldfehler.email. */
export async function mitarbeiterEinladen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'mitarbeiter.einladen',
    mitarbeiterEinladenSchema,
    felder(formData, ['email', 'name']), // eine mitgeschickte 'rolle' wird ignoriert (US-27)
    async (s, e) => verwaltung.mitarbeiterEinladen(s, await holeRepository(s), e, new Date()),
    'mitarbeiterEinladen',
  );
  if (!r.ok) return r.state;
  revalidatePath('/mitarbeiter');
  revalidatePath('/admin/mitglieder');
  return { status: 'ok', meldung: r.ergebnis.meldung, id: r.ergebnis.id };
}

// ---------------------------------------------------------------------------
// Inkrement I3 – Erinnerungen (§9.8)
// ---------------------------------------------------------------------------

const UNGUELTIGER_LINK: ActionState = { status: 'fehler', meldung: 'Dieser Link ist nicht gültig.' };

function revalidiereErinnerungen(bereichId: string) {
  revalidatePath('/admin/erinnerungen');
  revalidatePath(`/admin/erinnerungen/${bereichId}`);
}

async function mitAbfang(name: string, f: () => Promise<ActionState>): Promise<ActionState> {
  try {
    return await f();
  } catch (e) {
    if (e instanceof RepositoryFehler) return { status: 'fehler', meldung: e.meldung };
    console.error(name, e);
    return UNERWARTET;
  }
}

/** erinnerung.einstellen. Felder: bereichId, staffel (mehrfach, leere ignoriert), eskalationVerantwortlicher, eskalationSifa,
 *  eskalationAdmin, sifaInKopie (checkbox), sifaAuswahl, sifaEmpfaenger (mehrfach), adminAuswahl, adminEmpfaenger (mehrfach).
 *  Auswahl nur aktive Mitglieder der Rolle (sonst feldfehler); 'alle' speichert null. */
export async function erinnerungEinstellungSpeichern(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const sitzung = await sitzungMitRecht('erinnerung.einstellen');
  if (!sitzung) return KEIN_RECHT;
  const geprueft = erinnerungEinstellungSchema.safeParse(
    felder(
      formData,
      ['bereichId', 'eskalationVerantwortlicher', 'eskalationSifa', 'eskalationAdmin', 'sifaInKopie', 'sifaAuswahl', 'adminAuswahl'],
      ['staffel', 'sifaEmpfaenger', 'adminEmpfaenger'],
    ),
  );
  if (!geprueft.success) return validierungsfehler(geprueft.error);
  const e = geprueft.data;
  const ergebnis = await mitAbfang('erinnerungEinstellungSpeichern', async () =>
    erinnerungen.speichereErinnerungEinstellung(sitzung, await holeRepository(sitzung), e, e.bereichId, new Date()),
  );
  if (ergebnis.status === 'ok') revalidiereErinnerungen(e.bereichId);
  return ergebnis;
}

/** erinnerung.einstellen. Feld bereichId. Speichert standardEinstellung (Ereignis). */
export async function erinnerungEinstellungZuruecksetzen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const sitzung = await sitzungMitRecht('erinnerung.einstellen');
  if (!sitzung) return KEIN_RECHT;
  const geprueft = bereichIdSchema.safeParse(felder(formData, ['bereichId']));
  if (!geprueft.success) return validierungsfehler(geprueft.error);
  const { bereichId } = geprueft.data;
  const ergebnis = await mitAbfang('erinnerungEinstellungZuruecksetzen', async () =>
    erinnerungen.speichereErinnerungEinstellung(sitzung, await holeRepository(sitzung), 'standard', bereichId, new Date()),
  );
  if (ergebnis.status === 'ok') revalidiereErinnerungen(bereichId);
  return ergebnis;
}

/** benachrichtigung.eigene + darfAbbestellen(rolle, art). Felder art, abgemeldet ('ja' | 'nein'). */
export async function benachrichtigungSetzen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const sitzung = await sitzungMitRecht('benachrichtigung.eigene');
  if (!sitzung) return KEIN_RECHT;
  const geprueft = benachrichtigungSchema.safeParse(felder(formData, ['art', 'abgemeldet']));
  if (!geprueft.success) return { status: 'fehler', meldung: 'Diese Mail kann nicht abbestellt werden.' };
  const { art, abgemeldet } = geprueft.data;
  const ergebnis = await mitAbfang('benachrichtigungSetzen', async () =>
    erinnerungen.setzeBenachrichtigung(sitzung, await holeRepository(sitzung), art, abgemeldet, new Date()),
  );
  if (ergebnis.status === 'ok') revalidatePath('/einstellungen/benachrichtigungen');
  return ergebnis;
}

/** Ohne Sitzung. Felder t, aktion ('abmelden' | 'anmelden'). Ungültig → 'Dieser Link ist nicht gültig.'. */
export async function mailAbmeldenPerToken(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const geprueft = abmeldenTokenSchema.safeParse(felder(formData, ['t', 'aktion']));
  if (!geprueft.success) return UNGUELTIGER_LINK;
  const { t, aktion } = geprueft.data;
  return mitAbfang('mailAbmeldenPerToken', async () =>
    erinnerungen.abmeldenPerToken(await holeSystemRepository(), t, aktion === 'abmelden', new Date()),
  );
}

/** mail.vorschau + mailModus() === 'vorschau'. Feld heute (nur Demo-Modus berücksichtigt, sonst heute()).
 *  Lauf mit ausloeser 'manuell', erzwingen = true, strikt nur für die Organisation der Sitzung.
 *  Supabase-Modus: Trockenlauf (F-33) – keine Versand-/Postendatensätze, die Mails stehen nur in der Vorschau. */
export async function erinnerungslaufStarten(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const sitzung = await sitzungMitRecht('mail.vorschau');
  if (!sitzung) return KEIN_RECHT;
  if (mailModus() !== 'vorschau') return { status: 'fehler', meldung: 'Nur im Vorschau-Modus verfügbar.' };
  const geprueft = erinnerungslaufSchema.safeParse(felder(formData, ['heute']));
  if (!geprueft.success) return validierungsfehler(geprueft.error);
  const adapter = holeMailAdapter();
  const trocken = istTrockenlauf(adapter);
  const ergebnis = await mitAbfang('erinnerungslaufStarten', async (): Promise<ActionState> => {
    const lauf = await fuehreErinnerungslaufAus(await holeSystemRepository(), adapter, {
      heute: istDemoModus() && geprueft.data.heute ? geprueft.data.heute : heute(),
      jetzt: new Date(),
      ausloeser: 'manuell',
      erzwingen: true,
      organisationIds: [sitzung.organisation.id],
      trockenlauf: trocken,
    });
    if (lauf.status === 'laeuft_bereits') return { status: 'fehler', meldung: 'Ein Erinnerungslauf läuft gerade. Bitte gleich erneut versuchen.' };
    if (lauf.status === 'nicht_konfiguriert') return { status: 'fehler', meldung: 'Der Mailversand ist nicht eingerichtet.' };
    if (lauf.status !== 'fertig' && lauf.status !== 'teilweise') return { status: 'fehler', meldung: 'Der Erinnerungslauf ist fehlgeschlagen.' };
    const rest = lauf.status === 'teilweise' ? ' Zeitlimit erreicht – bitte erneut ausführen für die übrigen Mails.' : '';
    if (trocken) {
      return {
        status: 'ok',
        meldung: (lauf.mails > 0 ? `Vorschau erstellt: ${lauf.mails} Mails (nicht versendet, nicht protokolliert).` : 'Keine Mails fällig.') + rest,
      };
    }
    return {
      status: 'ok',
      meldung: (lauf.mails > 0 ? `Lauf ausgeführt: ${lauf.mails} Mails in der Vorschau.` : 'Keine neuen Mails (bereits erinnert).') + rest,
    };
  });
  if (ergebnis.status === 'ok') {
    revalidatePath('/admin/mails');
    revalidatePath('/erinnerungen/protokoll');
  }
  return ergebnis;
}

// ---------------------------------------------------------------------------
// Import (I4a, §13.8, BE-33)
// ---------------------------------------------------------------------------

const DATEI_FEHLT = 'Bitte eine .xlsx- oder .csv-Datei auswählen.';
const DATEI_ZU_GROSS = `Die Datei ist größer als ${IMPORT_MAX_BYTES / 1024 / 1024} MB. Bitte aufteilen.`;

/** Gemeinsamer Fehlerabfang der Import-Actions (Originaldatei und Inhalte werden nie geloggt, F-50). */
async function importSicher<T extends ActionState>(name: string, f: () => Promise<T>): Promise<T | ActionState> {
  try {
    return await f();
  } catch (e) {
    if (e instanceof RepositoryFehler) return { status: 'fehler', meldung: e.meldung };
    console.error(name, e instanceof Error ? e.name : 'Fehler');
    return UNERWARTET;
  }
}

/** Strukturfehler im versteckten Feld entwurfJson als Hauptmeldung (das Feld sieht niemand). */
function importValidierungsfehler(fehler: z.ZodError): ActionState {
  const state = validierungsfehler(fehler);
  const entwurf = state.feldfehler?.entwurfJson?.[0];
  return entwurf ? { ...state, meldung: entwurf } : state;
}

/** Felder: datei (File, ≤ IMPORT_MAX_BYTES, .xlsx/.csv), blatt?, kopfzeile?. Erfolg: { status: 'ok', tabelle, zuordnung }.
 *  Ohne Signatur-Schlüssel: { status: 'fehler', meldung: 'Import ist nicht eingerichtet.' }. */
export async function importDateiLesen(prev: ImportDateiState, formData: FormData): Promise<ImportDateiState> {
  void prev;
  const sitzung = await sitzungMitRecht('geraet.importieren');
  if (!sitzung) return KEIN_RECHT;
  const optionen = importDateiSchema.safeParse(felder(formData, ['blatt', 'kopfzeile']));
  if (!optionen.success) return validierungsfehler(optionen.error);
  const datei = formData.get('datei');
  if (!(datei instanceof File) || datei.size === 0) return { status: 'fehler', meldung: DATEI_FEHLT, feldfehler: { datei: [DATEI_FEHLT] } };
  if (datei.size > IMPORT_MAX_BYTES) return { status: 'fehler', meldung: DATEI_ZU_GROSS, feldfehler: { datei: [DATEI_ZU_GROSS] } };
  return importSicher('importDateiLesen', async () =>
    importDienste.liesImportDatei(
      sitzung,
      { name: datei.name, groesse: datei.size, inhalt: new Uint8Array(await datei.arrayBuffer()) },
      { blatt: optionen.data.blatt, kopfzeile: optionen.data.kopfzeile },
    ),
  );
}

/** Nur Demo-Modus (sonst fehler). Liest BEISPIEL_CSV wie eine hochgeladene Datei. */
export async function importBeispielLaden(prev: ImportDateiState, formData: FormData): Promise<ImportDateiState> {
  void prev;
  const sitzung = await sitzungMitRecht('geraet.importieren');
  if (!sitzung) return KEIN_RECHT;
  if (!istDemoModus()) return { status: 'fehler', meldung: 'Die Beispieldatei gibt es nur im Demo-Modus.' };
  const optionen = importDateiSchema.safeParse(felder(formData, ['blatt', 'kopfzeile']));
  if (!optionen.success) return validierungsfehler(optionen.error);
  return importSicher('importBeispielLaden', () =>
    importDienste.liesBeispielDatei(sitzung, true, { blatt: optionen.data.blatt, kopfzeile: optionen.data.kopfzeile }),
  );
}

/** Feld entwurfJson. Signatur ungültig → { status: 'fehler', meldung: 'Die Importdaten wurden verändert. Bitte Datei neu hochladen.' }.
 *  Erfolg: { status: 'ok', vorschau }. */
export async function importPruefen(prev: ImportVorschauState, formData: FormData): Promise<ImportVorschauState> {
  void prev;
  const sitzung = await sitzungMitRecht('geraet.importieren');
  if (!sitzung) return KEIN_RECHT;
  const geprueft = importPruefenSchema.safeParse(felder(formData, ['entwurfJson']));
  if (!geprueft.success) return importValidierungsfehler(geprueft.error);
  return importSicher('importPruefen', async () =>
    importDienste.pruefeImportEntwurf(sitzung, await holeRepository(sitzung), geprueft.data.entwurfJson, heute()),
  );
}

/** Felder entwurfJson, zeilen (mehrfach). Prüft neu; Fehler → { status: 'fehler', meldung, vorschau } ohne Speichern.
 *  Erfolg: revalidatePath('/geraete', '/import/verlauf'), redirect(`/import/${id}`). */
export async function importUebernehmen(prev: ImportVorschauState, formData: FormData): Promise<ImportVorschauState> {
  void prev;
  const sitzung = await sitzungMitRecht('geraet.importieren');
  if (!sitzung) return KEIN_RECHT;
  const geprueft = importUebernehmenSchema.safeParse(felder(formData, ['entwurfJson'], ['zeilen']));
  if (!geprueft.success) return importValidierungsfehler(geprueft.error);
  const ergebnis = await importSicher('importUebernehmen', async () =>
    importDienste.uebernimmImport(sitzung, await holeRepository(sitzung), geprueft.data.entwurfJson, geprueft.data.zeilen, heute()),
  );
  if (ergebnis.status !== 'ok' || !('importId' in ergebnis) || !ergebnis.importId) return ergebnis;
  revalidatePath('/geraete');
  revalidatePath('/import/verlauf');
  redirect(`/import/${ergebnis.importId}`);
}

// ---------------------------------------------------------------------------
// KI-Import (I4b, §15.8, BE-39) – KI nur serverseitig hinter dem Adapter; Ein- und Ausgaben werden nie geloggt.
// ---------------------------------------------------------------------------

/** ki.einstellen; kiModus() !== null. Felder aktiv ('ja' | 'nein'), zustimmung (checkbox, Pflicht bei 'ja').
 *  Erfolg: revalidatePath('/admin/ki', '/import'), { status: 'ok', meldung: 'KI-Import eingeschaltet' | 'KI-Import ausgeschaltet' }. */
export async function kiImportEinstellen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const sitzung = await sitzungMitRecht('ki.einstellen');
  if (!sitzung) return KEIN_RECHT;
  const geprueft = kiEinstellungSchema.safeParse(felder(formData, ['aktiv', 'zustimmung']));
  if (!geprueft.success) return validierungsfehler(geprueft.error);
  const ergebnis = await importSicher('kiImportEinstellen', async () =>
    kiDienste.setzeKiEinstellung(sitzung, await holeRepository(sitzung), geprueft.data.aktiv === 'ja', geprueft.data.zustimmung),
  );
  if (ergebnis.status === 'ok') {
    revalidatePath('/admin/ki');
    revalidatePath('/import');
  }
  return ergebnis;
}

const KI_NICHT_EINGERICHTET: ActionState = { status: 'fehler', meldung: 'KI-Import ist nicht eingerichtet.' };

/** geraet.importieren + KI verfügbar. Feld entwurfJson. Erfolg: { status: 'ok', tabelle (quelle 'ki_tabelle', neu signiert),
 *  zuordnung, zuordnungKonfidenz }. Limit → { status: 'fehler', meldung: 'Das Tageslimit für KI-Vorschläge ist erreicht. …' }. */
export async function kiSpaltenVorschlagen(prev: ImportDateiState, formData: FormData): Promise<ImportDateiState> {
  void prev;
  const sitzung = await sitzungMitRecht('geraet.importieren');
  if (!sitzung) return KEIN_RECHT;
  const adapter = holeKiAdapter();
  if (!adapter) return KI_NICHT_EINGERICHTET;
  const geprueft = importPruefenSchema.safeParse(felder(formData, ['entwurfJson']));
  if (!geprueft.success) return importValidierungsfehler(geprueft.error);
  return importSicher('kiSpaltenVorschlagen', async () =>
    kiDienste.kiSpaltenVorschlagen(sitzung, await holeRepository(sitzung), adapter, geprueft.data.entwurfJson, heute()),
  );
}

const KI_DATEI_FEHLT = 'Bitte ein PDF oder ein Foto (JPEG, PNG, WebP) wählen.';
const KI_DATEI_ZU_GROSS = 'Die Datei ist zu groß (PDF höchstens 10 MB, Foto höchstens 5 MB).';

/** geraet.importieren + KI verfügbar. Felder datei (PDF ≤ KI_PDF_MAX_BYTES oder Bild ≤ KI_BILD_MAX_BYTES), keineNamenBestaetigt
 *  (Pflicht bei Bild). Erfolg: { status: 'ok', tabelle (quelle 'ki_dokument'), zuordnung (1:1) }. */
export async function kiDokumentLesen(prev: ImportDateiState, formData: FormData): Promise<ImportDateiState> {
  void prev;
  const sitzung = await sitzungMitRecht('geraet.importieren');
  if (!sitzung) return KEIN_RECHT;
  const adapter = holeKiAdapter();
  if (!adapter) return KI_NICHT_EINGERICHTET;
  const optionen = kiDokumentSchema.safeParse(felder(formData, ['keineNamenBestaetigt']));
  if (!optionen.success) return validierungsfehler(optionen.error);
  const datei = formData.get('datei');
  if (!(datei instanceof File) || datei.size === 0) return { status: 'fehler', meldung: KI_DATEI_FEHLT, feldfehler: { datei: [KI_DATEI_FEHLT] } };
  // Grobe Grenze vor dem Lesen; die genaue Grenze je Typ prüft der Dienst nach den Magic Bytes.
  if (datei.size > Math.max(KI_PDF_MAX_BYTES, KI_BILD_MAX_BYTES)) {
    return { status: 'fehler', meldung: KI_DATEI_ZU_GROSS, feldfehler: { datei: [KI_DATEI_ZU_GROSS] } };
  }
  return importSicher('kiDokumentLesen', async () =>
    kiDienste.kiDokumentLesen(
      sitzung,
      await holeRepository(sitzung),
      adapter,
      { name: datei.name, groesse: datei.size, inhalt: new Uint8Array(await datei.arrayBuffer()) },
      optionen.data.keineNamenBestaetigt,
      heute(),
    ),
  );
}

/** geraet.vorschlagen ODER geraet.anlegen. Felder datei (Foto ≤ KI_BILD_MAX_BYTES), keineNamenBestaetigt (Pflicht).
 *  Erfolg: { status: 'ok', felder } mit genau einem Gerät, nichts gespeichert, keine Frist. KI aus/nicht eingerichtet:
 *  { status: 'fehler', kiAus: true, meldung: „Automatisches Ausfüllen ist nicht eingeschaltet. …“ }. */
export async function typenschildLesen(prev: TypenschildState, formData: FormData): Promise<TypenschildState> {
  void prev;
  const sitzung = await leseSitzung();
  if (!sitzung) redirect('/login');
  if (!can(sitzung.rolle, 'geraet.vorschlagen') && !can(sitzung.rolle, 'geraet.anlegen')) return KEIN_RECHT;
  const optionen = kiDokumentSchema.safeParse(felder(formData, ['keineNamenBestaetigt']));
  if (!optionen.success) return validierungsfehler(optionen.error);
  const datei = formData.get('datei');
  if (!(datei instanceof File) || datei.size === 0) return { status: 'fehler', meldung: KI_DATEI_FEHLT, feldfehler: { datei: [KI_DATEI_FEHLT] } };
  if (datei.size > KI_BILD_MAX_BYTES) return { status: 'fehler', meldung: KI_DATEI_ZU_GROSS, feldfehler: { datei: [KI_DATEI_ZU_GROSS] } };
  return importSicher('typenschildLesen', async () =>
    kiDienste.typenschildLesen(
      sitzung,
      await holeRepository(sitzung),
      holeKiAdapter(),
      { inhalt: new Uint8Array(await datei.arrayBuffer()) },
      optionen.data.keineNamenBestaetigt,
      heute(),
    ),
  ) as Promise<TypenschildState>;
}

// ---------------------------------------------------------------------------
// Gerätelebenszyklus (I4e, §17.9 Teil C)
// ---------------------------------------------------------------------------

/** Seiten, auf denen ein Gerät erscheint (Liste, Akte, Prüfer, Etiketten, MA-Ansichten, QR). */
function revalidiereGeraet(geraetId: string) {
  revalidatePath('/geraete');
  revalidatePath(`/geraete/${geraetId}`);
  revalidatePath('/pruefer');
  revalidatePath('/etiketten');
  revalidatePath('/meine-geraete');
  revalidatePath('/meine-geraete/suchen');
  revalidatePath('/g/[token]', 'page');
}

/** geraet.bearbeiten + Geltungsbereich; F-79. Felder geraetId, begruendung, bestaetigt. */
export async function geraetAusmustern(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.bearbeiten',
    ausmusternSchema,
    felder(formData, ['geraetId', 'begruendung', 'bestaetigt']),
    async (s, e) => lebenszyklus.geraetAusmustern(s, await holeRepository(s), e, new Date()),
    'geraetAusmustern',
  );
  if (!r.ok) return r.state;
  revalidiereGeraet(r.ergebnis.geraetId);
  return { status: 'ok', meldung: 'Gerät ausgemustert', id: r.ergebnis.geraetId };
}

/** geraet.reaktivieren (nur ADM); F-81. Felder geraetId, begruendung. Ergebnis immer „außer Betrieb“. */
export async function geraetReaktivieren(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.reaktivieren',
    reaktivierenSchema,
    felder(formData, ['geraetId', 'begruendung']),
    async (s, e) => lebenszyklus.geraetReaktivieren(s, await holeRepository(s), e, new Date()),
    'geraetReaktivieren',
  );
  if (!r.ok) return r.state;
  revalidiereGeraet(r.ergebnis.geraetId);
  return { status: 'ok', meldung: 'Ausmusterung zurückgenommen – Gerät ist außer Betrieb', id: r.ergebnis.geraetId };
}

/** geraet.bearbeiten + Geltungsbereich, nicht ausgemustert; F-83. Felder nach stammdatenSchema.
 *  Erfolg: redirect(`/geraete/${id}?gespeichert=1` + ggf. '&etikett=1'). */
export async function stammdatenSpeichern(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.bearbeiten',
    stammdatenSchema,
    felder(formData, ['geraetId', 'bezeichnung', 'inventarnummer', 'hersteller', 'typ', 'seriennummer', 'baujahr', 'einsatzort', 'kategorie', 'folgenBestaetigt']),
    async (s, e) => lebenszyklus.stammdatenSpeichern(s, await holeRepository(s), e, new Date()),
    'stammdatenSpeichern',
  );
  if (!r.ok) return r.state;
  revalidiereGeraet(r.ergebnis.geraetId);
  redirect(`/geraete/${r.ergebnis.geraetId}?gespeichert=1${r.ergebnis.etikettHinweis ? '&etikett=1' : ''}`);
}

/** aufbewahrung.einstellen (nur ADM); F-82. Felder modus ('unbegrenzt' | 'jahre'), jahre (1–30). */
export async function aufbewahrungSetzen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'aufbewahrung.einstellen',
    aufbewahrungSchema,
    felder(formData, ['modus', 'jahre']),
    async (s, e) =>
      lebenszyklus.aufbewahrungSetzen(s, await holeRepository(s), e.modus === 'unbegrenzt' ? null : (e.jahre ?? null), new Date()),
    'aufbewahrungSetzen',
  );
  if (!r.ok) return r.state;
  revalidatePath('/admin/aufbewahrung');
  revalidatePath('/geraete', 'layout');
  revalidatePath('/export');
  const jahre = r.ergebnis.jahre;
  return {
    status: 'ok',
    meldung: jahre === null ? 'Gespeichert: Nachweise werden unbegrenzt aufbewahrt.' : `Gespeichert: Nachfrist ${jahre} ${jahre === 1 ? 'Jahr' : 'Jahre'}.`,
  };
}

/** geraet.bearbeiten + Geltungsbereich, nicht ausgemustert; F-84. Felder geraetId, titel, datei (PDF ≤ 10 MB).
 *  Erfolg: { status: 'ok', id: dokumentId, meldung: 'Betriebsanleitung gespeichert' }. Q-104: auf Vercel Grenze 4,5 MB
 *  je Anfrage – größere Dateien erreichen die Action dort nicht; Hinweis HOSTING_UPLOAD_HINWEIS. */
export async function dokumentHochladen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.bearbeiten',
    dokumentHochladenSchema,
    felder(formData, ['geraetId', 'titel', 'datei']),
    async (s, e) => {
      if (process.env.VERCEL === '1' && e.datei.size > HOSTING_UPLOAD_GRENZE_BYTES) {
        return { ok: false as const, fehler: HOSTING_UPLOAD_HINWEIS, feld: 'datei' };
      }
      return dokumentDienste.dokumentHochladen(
        s,
        await holeRepository(s),
        {
          geraetId: e.geraetId,
          titel: e.titel ?? null,
          datei: { name: e.datei.name, groesse: e.datei.size, inhalt: new Uint8Array(await e.datei.arrayBuffer()) },
        },
        new Date(),
      );
    },
    'dokumentHochladen',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  return { status: 'ok', meldung: 'Betriebsanleitung gespeichert', id: r.ergebnis.id };
}

// ---------------------------------------------------------------------------
// Inkrement 5 (§20.8)
// ---------------------------------------------------------------------------

/** mangel.bearbeiten + Geltungsbereich, nicht behoben; F-94. Felder mangelId, fotos. Meldung '{n} Foto(s) hinzugefügt'. */
export async function mangelFotoNachreichen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'mangel.bearbeiten',
    mangelFotoNachreichenSchema,
    { ...felder(formData, ['mangelId']), fotos: fotosRoh(formData) },
    async (s, e) => mangelFotos.mangelFotoNachreichen(s, await holeRepository(s), { mangelId: e.mangelId, dateien: await zuDateien(e.fotos) }, new Date()),
    'mangelFotoNachreichen',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/maengel/${r.ergebnis.mangelId}`);
  const n = r.ergebnis.anzahl;
  return { status: 'ok', id: r.ergebnis.mangelId, meldung: n === 1 ? '1 Foto hinzugefügt' : `${n} Fotos hinzugefügt` };
}

/**
 * mangel.foto_entfernen; F-95. Felder fotoId, grund, bestaetigt. Meldung 'Foto entfernt'. Bleibt die Datei liegen
 * (Löschen im Speicher gescheitert): status 'fehler' mit id (Zeile ist entfernt) und MANGEL_FOTO_TEXTE.dateiNichtGeloescht;
 * die Mangelakte bietet dann den erneuten Versuch (mangelFotoDateiLoeschen).
 */
export async function mangelFotoEntfernen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'mangel.foto_entfernen',
    mangelFotoEntfernenSchema,
    felder(formData, ['fotoId', 'grund', 'bestaetigt']),
    async (s, e) => mangelFotos.mangelFotoEntfernen(s, await holeRepository(s), { fotoId: e.fotoId, grund: e.grund }, new Date()),
    'mangelFotoEntfernen',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/maengel/${r.ergebnis.mangelId}`);
  if (!r.ergebnis.dateiGeloescht) {
    return { status: 'fehler', id: r.ergebnis.mangelId, meldung: `Foto entfernt. ${MANGEL_FOTO_TEXTE.dateiNichtGeloescht}` };
  }
  return { status: 'ok', id: r.ergebnis.mangelId, meldung: 'Foto entfernt' };
}

/** mangel.foto_entfernen; F-95. Feld fotoId (entferntes Foto). Erneuter Versuch, die Datei zu löschen. */
export async function mangelFotoDateiLoeschen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'mangel.foto_entfernen',
    mangelFotoDateiLoeschenSchema,
    felder(formData, ['fotoId']),
    async (s, e) => mangelFotos.mangelFotoDateiLoeschen(s, await holeRepository(s), e, new Date()),
    'mangelFotoDateiLoeschen',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/maengel/${r.ergebnis.mangelId}`);
  return r.ergebnis.dateiGeloescht
    ? { status: 'ok', id: r.ergebnis.mangelId, meldung: MANGEL_FOTO_TEXTE.dateiGeloescht }
    : { status: 'fehler', id: r.ergebnis.mangelId, meldung: MANGEL_FOTO_TEXTE.dateiNichtGeloescht };
}

/** etikett.verwalten + Geltungsbereich, nicht ausgemustert; F-88. Felder geraetId, schreibgeschuetzt ('0'|'1'). */
export async function nfcBeschrieben(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'etikett.verwalten',
    nfcBeschriebenSchema,
    felder(formData, ['geraetId', 'schreibgeschuetzt']),
    async (s, e) => etiketten.nfcBeschrieben(s, await holeRepository(s), e, new Date()),
    'nfcBeschrieben',
  );
  if (!r.ok) return r.state;
  revalidatePath(`/geraete/${r.ergebnis.geraetId}`);
  return {
    status: 'ok',
    id: r.ergebnis.geraetId,
    meldung: r.ergebnis.schreibgeschuetzt ? 'NFC-Aufkleber beschrieben und schreibgeschützt.' : 'NFC-Aufkleber beschrieben.',
  };
}

// ---------------------------------------------------------------------------
// Geräte-Vorschlag durch Mitarbeiter
// ---------------------------------------------------------------------------

const GERAET_VORGESCHLAGEN = 'Danke, der Vorschlag ist gespeichert. Der Verantwortliche prüft ihn.';

/**
 * geraet.vorschlagen (MA, VER, ADM). Felder bereichId, bezeichnung, hersteller, typ, seriennummer, inventarnummer,
 * fotos (höchstens 1 Typenschild-Foto, optional). Erfolg: { status: 'ok', id: vorschlagId, meldung: GERAET_VORGESCHLAGEN }.
 */
export async function geraetVorschlagen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.vorschlagen',
    geraetVorschlagenSchema,
    { ...felder(formData, ['bereichId', 'bezeichnung', 'hersteller', 'typ', 'seriennummer', 'inventarnummer']), fotos: fotosRoh(formData) },
    async (s, e) => {
      const { fotos, ...rest } = e;
      return geraetVorschlag.geraetVorschlagen(s, await holeRepository(s), { ...rest, dateien: await zuDateien(fotos) }, new Date());
    },
    'geraetVorschlagen',
  );
  if (!r.ok) return r.state;
  revalidatePath('/geraete/vorschlaege');
  return { status: 'ok', id: r.ergebnis.id, meldung: GERAET_VORGESCHLAGEN };
}

/**
 * geraet.vorschlag.entscheiden + Bereich im Geltungsbereich. Felder wie geraetAnlegen plus vorschlagId (Formular mit den
 * Werten des Vorschlags vorbelegen; Prüfarten ohne Frist, Fristen nur aus freigegebenen Katalogeinträgen).
 * Erfolg: { status: 'ok', id: geraetId, meldung: 'Vorschlag angenommen, Gerät angelegt' } – das Frontend leitet auf /geraete/{id}.
 */
export async function geraetVorschlagAnnehmen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.vorschlag.entscheiden',
    geraetVorschlagAnnehmenSchema,
    felder(formData, ['vorschlagId', 'bezeichnung', 'inventarnummer', 'bereichId', 'geraetegruppe', 'kategorie', 'hersteller', 'typ', 'seriennummer', 'baujahr', 'einsatzort', 'pruefartenJson']),
    async (s, e) => geraetVorschlag.geraetVorschlagAnnehmen(s, await holeRepository(s), e, zeit()),
    'geraetVorschlagAnnehmen',
  );
  if (!r.ok) return r.state;
  revalidatePath('/geraete');
  revalidatePath('/geraete/vorschlaege');
  return { status: 'ok', id: r.ergebnis.id, meldung: 'Vorschlag angenommen, Gerät angelegt' };
}

/** geraet.vorschlag.entscheiden. Felder vorschlagId, grund (optional, ≤ 500). Erfolg: meldung 'Vorschlag abgelehnt'. */
export async function geraetVorschlagAblehnen(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const r = await fuehreAus(
    'geraet.vorschlag.entscheiden',
    geraetVorschlagAblehnenSchema,
    felder(formData, ['vorschlagId', 'grund']),
    async (s, e) => geraetVorschlag.geraetVorschlagAblehnen(s, await holeRepository(s), e, new Date()),
    'geraetVorschlagAblehnen',
  );
  if (!r.ok) return r.state;
  revalidatePath('/geraete/vorschlaege');
  return { status: 'ok', id: r.ergebnis.vorschlagId, meldung: 'Vorschlag abgelehnt' };
}
