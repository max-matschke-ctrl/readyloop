// Vertrag §17.5 – Sofortmeldung bei gefährlichem Mangel (F-74–F-78). Rein und deterministisch, ohne Framework-Abhängigkeit.
// Empfängerplan (BE-48) nach F-75 wie F-31/F-33. Konstanten in ./types (MANGEL_SOFORT_*).
import { HINWEIS_OHNE_VERANTWORTLICHEN, standardEinstellung, type PlanMitglied } from './erinnerungen';
import type { Bereich, ErinnerungEinstellung, Geraet, Id, Mangel, Organisation, PostenRolle, Rolle } from './types';

/** Mitglied für den Empfängerplan; gleicher Typ wie im Erinnerungslauf (I3). */
export type LaufMitglied = PlanMitglied;

export interface MangelSofortEingabe {
  organisation: Organisation;
  mangel: Pick<Mangel, 'id' | 'geraetId' | 'geraetPruefartId' | 'schwere' | 'status' | 'erfasstVon' | 'erfasstAm'>;
  melderRolle: Rolle | null; // Rolle des Erfassers zum Meldezeitpunkt (Name wird nie übergeben); null = unbekannt
  geraet: Pick<Geraet, 'id' | 'bezeichnung' | 'inventarnummer' | 'bereichId' | 'betriebsstatus'>;
  bereich: Bereich;
  pruefartBezeichnung: string | null;
  einstellung: ErinnerungEinstellung | null; // null = Standard
  mitglieder: LaufMitglied[]; // aktive, mit E-Mail
  bisherigeErfolgreich: readonly string[]; // Posten-Schlüssel mit erfolgreichem oder vorbereitetem Versand
}

export interface MangelSofortMail {
  empfaenger: { benutzerId: Id; email: string; rolle: Rolle };
  rolle: PostenRolle;
  hinweis: 'Bereich ohne Verantwortlichen' | null;
  schluessel: string; // mangel:{mangelId}:{empfaengerId}
}

/** F-77: Posten-Schlüssel der Sofortmeldung. */
export function mangelSofortSchluessel(mangelId: Id, empfaengerId: Id): string {
  return `mangel:${mangelId}:${empfaengerId}`;
}

const vergleich = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Ausgewählte aktive Personen; leer bzw. keine mehr aktiv → alle aktiven der Rolle (wie F-33). */
function waehle(alle: LaufMitglied[], auswahl: Id[] | null): LaufMitglied[] {
  if (auswahl === null) return alle;
  const gewaehlt = alle.filter((m) => auswahl.includes(m.benutzerId));
  return gewaehlt.length > 0 ? gewaehlt : alle;
}

/** F-75: je Empfänger eine Mail; [] bei Schwere ≠ gefaehrlich, behoben, ausgemustert oder ohne Empfänger. Deterministisch. */
export function planeMangelSofort(e: MangelSofortEingabe): MangelSofortMail[] {
  if (e.mangel.schwere !== 'gefaehrlich') return [];
  if (e.mangel.status === 'behoben') return [];
  if (e.geraet.betriebsstatus === 'ausgemustert') return [];
  if (e.mangel.geraetId !== e.geraet.id || e.geraet.bereichId !== e.bereich.id) return [];

  const einstellung = e.einstellung ?? standardEinstellung(e.organisation.id, e.bereich.id);
  const mitglieder = e.mitglieder.filter((m) => m.email.trim() !== '').sort((a, b) => vergleich(a.benutzerId, b.benutzerId));
  const ver = mitglieder.filter((m) => m.rolle === 'verantwortlicher' && m.bereichIds.includes(e.bereich.id));
  const sifa = waehle(
    mitglieder.filter((m) => m.rolle === 'sifa'),
    einstellung.sifaEmpfaengerIds,
  );
  const admin = waehle(
    mitglieder.filter((m) => m.rolle === 'admin'),
    einstellung.adminEmpfaengerIds,
  );

  let zustaendig: LaufMitglied[];
  let kopie: LaufMitglied[];
  let hinweis: MangelSofortMail['hinweis'] = null;
  if (ver.length > 0) {
    zustaendig = ver;
    kopie = einstellung.sifaInKopie ? sifa : [];
  } else {
    zustaendig = sifa.length > 0 ? sifa : admin;
    kopie = [];
    hinweis = HINWEIS_OHNE_VERANTWORTLICHEN;
  }

  const rollen = new Map<Id, { m: LaufMitglied; rolle: PostenRolle }>();
  for (const m of kopie) rollen.set(m.benutzerId, { m, rolle: 'kopie' });
  for (const m of zustaendig) rollen.set(m.benutzerId, { m, rolle: 'zustaendig' });
  rollen.delete(e.mangel.erfasstVon); // Q-94: keine Mail an die meldende Person

  const bisher = new Set(e.bisherigeErfolgreich);
  return [...rollen.values()]
    .map(({ m, rolle }) => ({
      empfaenger: { benutzerId: m.benutzerId, email: m.email, rolle: m.rolle },
      rolle,
      hinweis,
      schluessel: mangelSofortSchluessel(e.mangel.id, m.benutzerId),
    }))
    .filter((mail) => !bisher.has(mail.schluessel))
    .sort((a, b) => vergleich(a.empfaenger.benutzerId, b.empfaenger.benutzerId));
}
