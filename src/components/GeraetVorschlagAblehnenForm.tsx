'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { geraetVorschlagAblehnen } from '@/server/actions';
import { AbsendenButton, ActionMeldung, FeldGruppe, useGeprueftesFormular } from './formular';

/** Vorschlag ablehnen: Grund optional (bis 500 Zeichen). Danach lädt die Seite neu und zeigt den Stand „Abgelehnt“. */
export function GeraetVorschlagAblehnenForm({ vorschlagId }: { vorschlagId: string }) {
  const { state, formAction, pending, onSubmit, noValidate } = useGeprueftesFormular(geraetVorschlagAblehnen);
  const router = useRouter();
  const ok = state.status === 'ok';
  useEffect(() => {
    if (ok) router.refresh();
  }, [ok, router]);

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate={noValidate} className="space-y-4">
      <input type="hidden" name="vorschlagId" value={vorschlagId} />
      <FeldGruppe
        id={`ablehnen-grund-${vorschlagId}`}
        feld="grund"
        label="Grund"
        optional
        hilfe="Der Mitarbeiter sieht den Grund in seiner Liste."
        state={state}
      >
        {(p) => <textarea {...p} name="grund" rows={3} maxLength={500} className="feld min-h-24 py-2" />}
      </FeldGruppe>
      <ActionMeldung state={state} />
      <AbsendenButton pending={pending || ok} art="sekundaer" className="min-h-12 w-full text-base sm:w-auto">
        Vorschlag ablehnen
      </AbsendenButton>
    </form>
  );
}
