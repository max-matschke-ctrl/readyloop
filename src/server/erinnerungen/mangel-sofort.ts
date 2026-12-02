// Sofortmeldung bei gefährlichem Mangel (BE-49, F-74–F-77). Läuft ohne Sitzung über das System-Repository (Service-Role),
// weil MA keine Mitglieder/Adressen lesen dürfen (F-77, Erweiterung F-43). Der Auslöser übergibt nur IDs; geprüft wird hier.
// Ablauf je Empfänger: Reservierung (Sperre je Schlüssel, Stundenlimit) → rendern → senden (bis MANGEL_SOFORT_VERSUCHE) → Status.
// Trockenlauf (Supabase + Vorschau, F-33): nur rendern und an den Vorschau-Adapter, keine Datensätze.
import { randomUUID } from 'node:crypto';
import { heuteBerlin } from '@/domain/datum';
import { planeMangelSofort, type MangelSofortMail } from '@/domain/mangel-sofort';
import {
  MANGEL_SOFORT_STUFE,
  MANGEL_SOFORT_VERSUCHE,
  type ErinnerungPosten,
  type Id,
  type IsoDate,
  type MailFehlerCode,
  type MailVersand,
  type VersandStatus,
} from '@/domain/types';
import { mailSiteUrl } from '../mail/index';
import type { MailAdapter, MailSendeErgebnis } from '../mail/types';
import { renderMangelSofort } from '../mail/vorlagen';
import type { ErinnerungsSystemRepository, MangelSofortDaten } from '../repo/types';
import { istTrockenlauf } from './system';

/** F-77: Wartezeit vor dem 2. Versuch. */
export const MANGEL_SOFORT_WARTEZEIT_MS = 1_000;

export interface MangelSofortOptionen {
  organisationId: Id;
  mangelId: Id;
  /** Sofortversand: Benutzer der Sitzung, muss der Erfasser sein. Nachholung im Lauf: weglassen. */
  melderBenutzerId?: Id;
  jetzt: Date;
  heute: IsoDate;
  /** Default: istTrockenlauf(adapter) – Supabase-Modus mit Vorschau. */
  trockenlauf?: boolean;
  warte?: (ms: number) => Promise<void>;
}

export interface MangelSofortErgebnis {
  mails: number; // erfolgreich (inkl. vorschau)
  fehler: number;
  uebersprungen: number; // 'bereits' reserviert/gesendet
  limit: boolean; // Stundenlimit erreicht → Nachholung im nächsten Lauf
}

const leer = (): MangelSofortErgebnis => ({ mails: 0, fehler: 0, uebersprungen: 0, limit: false });
const standardWarte = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** F-77: nur Mängel der Organisation, gefährlich, offen, Gerät nicht ausgemustert; Sofortversand nur für den Erfasser. */
export function darfSofortMelden(daten: MangelSofortDaten, opt: Pick<MangelSofortOptionen, 'organisationId' | 'mangelId' | 'melderBenutzerId'>): boolean {
  if (daten.organisation.id !== opt.organisationId || daten.mangel.id !== opt.mangelId) return false;
  if (daten.mangel.schwere !== 'gefaehrlich' || daten.mangel.status === 'behoben') return false;
  if (daten.geraet.betriebsstatus === 'ausgemustert') return false;
  if (opt.melderBenutzerId !== undefined && daten.mangel.erfasstVon !== opt.melderBenutzerId) return false;
  return true;
}

function versandAus(mail: MangelSofortMail, daten: MangelSofortDaten, meldedatum: IsoDate, jetzt: string): { versand: MailVersand; posten: ErinnerungPosten[] } {
  const id = randomUUID();
  const organisationId = daten.organisation.id;
  return {
    versand: {
      id,
      organisationId,
      laufId: null,
      laufDatum: meldedatum,
      art: 'mangel_sofort',
      empfaengerBenutzerId: mail.empfaenger.benutzerId,
      status: 'vorbereitet',
      versuche: 0,
      anbieterId: null,
      fehlerCode: null,
      postenAnzahl: 1,
      erstelltAm: jetzt,
      versendetAm: null,
      statusAm: jetzt,
    },
    posten: [
      {
        id: randomUUID(),
        organisationId,
        versandId: id,
        schluessel: mail.schluessel,
        art: 'mangel_sofort',
        stufe: MANGEL_SOFORT_STUFE,
        geraetId: daten.geraet.id,
        geraetPruefartId: daten.mangel.geraetPruefartId,
        bereichId: daten.bereich.id,
        bezugDatum: meldedatum,
        rolle: mail.rolle,
        empfaengerBenutzerId: mail.empfaenger.benutzerId,
        inSumme: false,
        erstelltAm: jetzt,
      },
    ],
  };
}

async function sendeMitWiederholung(
  senden: () => Promise<MailSendeErgebnis>,
  warte: (ms: number) => Promise<void>,
): Promise<{ ergebnis: MailSendeErgebnis; versuche: number }> {
  let versuche = 0;
  for (;;) {
    versuche += 1;
    let e: MailSendeErgebnis;
    try {
      e = await senden();
    } catch {
      e = { ok: false, fehlerCode: 'netzwerk', wiederholbar: true };
    }
    if (e.ok || !e.wiederholbar || versuche >= MANGEL_SOFORT_VERSUCHE) return { ergebnis: e, versuche };
    await warte(MANGEL_SOFORT_WARTEZEIT_MS);
  }
}

/** F-77. Wirft nicht wegen einzelner Empfänger; Lesefehler des Repositorys gehen an den Aufrufer. */
export async function sendeMangelSofort(
  repo: ErinnerungsSystemRepository,
  adapter: MailAdapter | null,
  opt: MangelSofortOptionen,
): Promise<MangelSofortErgebnis> {
  const ergebnis = leer();
  if (adapter === null) return ergebnis; // Modus 'aus'
  const site = mailSiteUrl();
  if (site === null) {
    console.warn('[mangel-sofort] NEXT_PUBLIC_SITE_URL fehlt im Produktionsmodus → kein Versand');
    return ergebnis;
  }
  const daten = await repo.holeMangelSofortDaten(opt.organisationId, opt.mangelId, opt.heute);
  if (daten === null || !darfSofortMelden(daten, opt)) return ergebnis;

  const trocken = opt.trockenlauf ?? istTrockenlauf(adapter);
  const warte = opt.warte ?? standardWarte;
  const jetzt = opt.jetzt.toISOString();
  const meldedatum = heuteBerlin(new Date(daten.mangel.erfasstAm));
  const plan = planeMangelSofort(daten);

  for (const mail of plan) {
    const { versand, posten } = versandAus(mail, daten, meldedatum, jetzt);
    if (!trocken) {
      const r = await repo.reserviereMangelSofort({ versand, posten });
      if (r === 'bereits') {
        ergebnis.uebersprungen += 1;
        continue;
      }
      if (r === 'limit') {
        ergebnis.limit = true; // Q-97: der nächste Lauf holt nach
        break;
      }
    }

    let status: VersandStatus;
    let versuche = 0;
    let anbieterId: string | null = null;
    let fehlerCode: MailFehlerCode | null = null;
    try {
      const inhalt = renderMangelSofort(mail, {
        organisationName: daten.organisation.name,
        geraet: { id: daten.geraet.id, bezeichnung: daten.geraet.bezeichnung, inventarnummer: daten.geraet.inventarnummer },
        bereichName: daten.bereich.name,
        pruefartBezeichnung: daten.pruefartBezeichnung,
        mangelId: daten.mangel.id,
        gemeldetAm: daten.mangel.erfasstAm,
        melderRolle: daten.melderRolle,
        siteUrl: site,
        versandId: versand.id,
      });
      const gesendet = await sendeMitWiederholung(
        () => adapter.senden(inhalt, { organisationId: daten.organisation.id, organisationName: daten.organisation.name, art: 'mangel_sofort', laufDatum: meldedatum }),
        warte,
      );
      versuche = gesendet.versuche;
      if (gesendet.ergebnis.ok) {
        status = adapter.modus === 'vorschau' ? 'vorschau' : 'versendet';
        anbieterId = gesendet.ergebnis.anbieterId;
      } else {
        status = 'fehler';
        fehlerCode = gesendet.ergebnis.fehlerCode;
      }
    } catch {
      status = 'fehler';
      fehlerCode = 'konfiguration';
      console.warn('[mangel-sofort] Mail konnte nicht erstellt werden → konfiguration');
    }
    if (!trocken) await repo.setzeVersandStatus({ versandId: versand.id, status, versuche, anbieterId, fehlerCode, jetzt });
    if (status === 'fehler') ergebnis.fehler += 1;
    else ergebnis.mails += 1;
  }
  return ergebnis;
}
