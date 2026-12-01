// Vertrag §17.5 – Sofortmeldung bei gefährlichem Mangel (F-74–F-78). Rein und deterministisch, ohne Framework-Abhängigkeit.
// BE-42: Typen und Signaturen; Empfängerplan folgt in BE-48. Konstanten in ./types (MANGEL_SOFORT_*).
import type { PlanMitglied } from './erinnerungen';
import type { Bereich, ErinnerungEinstellung, Geraet, Id, Mangel, Organisation, PostenRolle, Rolle } from './types';

/** Mitglied für den Empfängerplan; gleicher Typ wie im Erinnerungslauf (I3). */
export type LaufMitglied = PlanMitglied;

export interface MangelSofortEingabe {
  organisation: Organisation;
  mangel: Pick<Mangel, 'id' | 'geraetId' | 'geraetPruefartId' | 'schwere' | 'status' | 'erfasstVon' | 'erfasstAm'>;
  melderRolle: Rolle; // Rolle der Mitgliedschaft des Erfassers (Name wird nie übergeben)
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

/** F-75: je Empfänger eine Mail; [] bei Schwere ≠ gefaehrlich, behoben, ausgemustert oder ohne Empfänger. Deterministisch. */
export function planeMangelSofort(e: MangelSofortEingabe): MangelSofortMail[] {
  void e;
  throw new Error('nicht implementiert (BE-48)');
}
