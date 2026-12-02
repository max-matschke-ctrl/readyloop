'use client';

import { useEffect, useRef, useState } from 'react';
import { mangelFotoNachreichen } from '@/server/actions';
import { MANGEL_FOTO_MAX_JE_MANGEL } from '@/domain/types';
import { FotoAuswahl, fotoStandId } from './FotoAuswahl';
import { AbsendenButton, ActionMeldung, useFormularAction } from './formular';
import { Unteraufklapper } from './Unteraufklapper';

interface Props {
  mangelId: string;
  /** Freie Plätze (3 − nicht entfernte Fotos). 0: nur noch die Erfolgsmeldung zeigen. */
  frei: number;
}

/**
 * Foto nachreichen (F-94, DS5 §6.52): Fotoauswahl Büro mit max = frei, Pflichtfeld. Ohne JavaScript mit nativem Feld.
 * Nach dem Erfolg zeigt die Seite die neue Galerie (revalidatePath); die Auswahl wird geleert.
 */
export function MangelFotoNachreichenForm({ mangelId, frei }: Props) {
  const { state, formAction, pending, onSubmit } = useFormularAction(mangelFotoNachreichen);
  const [sperre, setSperre] = useState(false);
  const [runde, setRunde] = useState(0);
  const letzterState = useRef(state);

  // Nach jedem Erfolg eine frische Auswahl (gibt die Vorschau-URLs frei).
  useEffect(() => {
    if (state !== letzterState.current && state.status === 'ok') setRunde((r) => r + 1);
    letzterState.current = state;
  }, [state]);

  // Nach dem dritten Foto entfällt die Disclosure; die Erfolgsmeldung bleibt in der Aktionsspalte stehen.
  if (frei <= 0) return state.status === 'ok' ? <ActionMeldung state={state} /> : null;

  const id = `nachreichen-fotos-${mangelId}`;
  return (
    <Unteraufklapper titel="Foto nachreichen" zusammenfassung={`Noch ${frei} von ${MANGEL_FOTO_MAX_JE_MANGEL} möglich`} offen={state.status !== 'idle' || undefined}>
      <form action={formAction} onSubmit={onSubmit} className="space-y-4">
        <input type="hidden" name="mangelId" value={mangelId} />
        <ActionMeldung state={state} />
        <FotoAuswahl key={runde} id={id} groesse="buero" max={frei} label="Fotos" pflicht state={state} onSperre={setSperre} />
        <AbsendenButton pending={pending} disabled={sperre} beschreibung={sperre ? fotoStandId(id) : undefined}>
          Fotos hochladen
        </AbsendenButton>
      </form>
    </Unteraufklapper>
  );
}
