// F-93 (I5): Server Actions mit JavaScript nur mit Verbindung aufrufen. Ohne JSX, damit es ohne Browser testbar ist.
import { OFFLINE_TEXTE, type ActionState } from '@/domain/types';

export type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

/** State mit Kennzeichen „keine Verbindung“ (F-93); FE-42 setzt damit in MangelMeldenForm den Gefahrensatz. */
export type FormularState = ActionState & { offline?: true };

/** F-93: Absenden ohne Verbindung. Ohne Feldfehler; Eingaben bleiben im Formular. */
export const KEINE_VERBINDUNG_STATE: FormularState = {
  status: 'fehler',
  meldung: OFFLINE_TEXTE.keineVerbindung,
  offline: true,
};

/**
 * F-93: Netzfehler während des Sendens (TypeError). Anders als bei KEINE_VERBINDUNG_STATE kann die Anfrage den
 * Server erreicht haben – deshalb nicht „Nichts wurde gespeichert“, sondern „bitte prüfen“.
 */
export const VERBINDUNG_UNTERBROCHEN_STATE: FormularState = {
  status: 'fehler',
  meldung: OFFLINE_TEXTE.verbindungUnterbrochen,
  offline: true,
};

export function istOffline(state: ActionState | null | undefined): boolean {
  return Boolean(
    state &&
      ((state as FormularState).offline ||
        state.meldung === OFFLINE_TEXTE.keineVerbindung ||
        state.meldung === OFFLINE_TEXTE.verbindungUnterbrochen),
  );
}

/**
 * Hüllt eine Server Action für Aufrufe mit JavaScript (F-93): `navigator.onLine === false` → nicht senden,
 * Netzfehler beim Senden (abgewiesenes fetch, TypeError) → VERBINDUNG_UNTERBROCHEN_STATE statt Fehlerseite
 * (der Server kann die Anfrage schon verarbeitet haben). Andere Fehler,
 * auch Weiterleitungen (redirect), werden unverändert weitergereicht.
 */
export function mitVerbindung(action: Action): Action {
  return async (prev, formData) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return KEINE_VERBINDUNG_STATE;
    try {
      return await action(prev, formData);
    } catch (fehler) {
      if (fehler instanceof TypeError) return VERBINDUNG_UNTERBROCHEN_STATE;
      throw fehler;
    }
  };
}

