'use client';

import { geraetReaktivieren } from '@/server/actions';
import { useAkteAktion } from './AkteMeldung';
import { AbsendenButton, ActionMeldung, FeldGruppe } from './formular';

/**
 * Ausmusterung zurücknehmen (F-81, DS4 §8.5a), nur ADM. Keine Checkbox, weil umkehrbar. Ergebnis ist immer
 * „Außer Betrieb“; Zuordnung und Übernahme kommen nicht zurück. Rechte prüft der Server.
 */
export function ReaktivierenForm({ geraetId }: { geraetId: string }) {
  const { state, formAction, pending, onSubmit } = useAkteAktion(geraetReaktivieren);
  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="space-y-4">
      <input type="hidden" name="geraetId" value={geraetId} />
      <p className="text-sm text-ink">
        Das Gerät wird wieder geführt, zunächst als „Außer Betrieb“. Zuordnung und Übernahme werden nicht
        wiederhergestellt.
      </p>
      <FeldGruppe
        id={`reaktivieren-begruendung-${geraetId}`}
        feld="begruendung"
        label="Begründung"
        state={state}
        hilfe="Mindestens 10 Zeichen."
      >
        {(p) => <textarea {...p} name="begruendung" rows={3} required minLength={10} maxLength={500} className="feld" />}
      </FeldGruppe>
      <ActionMeldung state={state} />
      <AbsendenButton pending={pending}>Ausmusterung zurücknehmen</AbsendenButton>
    </form>
  );
}
