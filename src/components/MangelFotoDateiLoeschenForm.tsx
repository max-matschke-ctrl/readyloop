'use client';

import { mangelFotoDateiLoeschen } from '@/server/actions';
import { MANGEL_FOTO_TEXTE } from '@/domain/types';
import { AbsendenButton, ActionMeldung, useFormularAction } from './formular';
import { Meldung } from './Meldung';

/**
 * F-95 (nur ADM): Das Foto ist entfernt, die Datei liegt aber noch im Speicher (Löschen gescheitert). Hinweis als
 * Warnung mit „Erneut versuchen“; der Server prüft mangel.foto_entfernen. Nach Erfolg verschwindet der Hinweis
 * beim nächsten Laden, bis dahin steht „Datei gelöscht.“ an seiner Stelle.
 */
export function MangelFotoDateiLoeschenForm({ fotoId, nr }: { fotoId: string; nr: number }) {
  const { state, formAction, pending, onSubmit } = useFormularAction(mangelFotoDateiLoeschen);
  if (state.status === 'ok') return <ActionMeldung state={state} />;
  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-2">
      <input type="hidden" name="fotoId" value={fotoId} />
      <Meldung art="warnung" live={false} text={`Foto ${nr}: Vermerk und Grund sind gespeichert.`}>
        {MANGEL_FOTO_TEXTE.dateiNichtGeloescht}
      </Meldung>
      {state.status === 'fehler' && state.meldung !== MANGEL_FOTO_TEXTE.dateiNichtGeloescht && <ActionMeldung state={state} />}
      <AbsendenButton pending={pending} art="sekundaer">
        Erneut versuchen
      </AbsendenButton>
    </form>
  );
}
