'use client';

import { useId, useState, type FormEvent } from 'react';
import { AbsendenButton } from './formular';
import { anlegenText } from './import-hilfen';

interface Props {
  /** JSON.stringify(entwurf) – wird als entwurfJson mitgeschickt. */
  entwurfJson: string;
  auswahl: readonly number[];
  gesamt: number;
  pending: boolean;
  /** Ruft importUebernehmen mit dem Formular auf. */
  onAbsenden: (fd: FormData) => void;
}

/**
 * Bestätigungsleiste (§6.31): sticky am unteren Rand, benannter Button „{n} Geräte anlegen“.
 * Bei 0 bleibt der Button aktiv und zeigt den Feldfehler. Keine Rückfrage per Dialog.
 */
export function ImportBestaetigung({ entwurfJson, auswahl, gesamt, pending, onAbsenden }: Props) {
  const id = useId();
  const [leerFehler, setLeerFehler] = useState(false);
  const fehlerId = `${id}-zeilen-fehler`;

  const absenden = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (auswahl.length === 0) {
      setLeerFehler(true);
      return;
    }
    setLeerFehler(false);
    onAbsenden(new FormData(e.currentTarget));
  };

  const zeigeFehler = leerFehler && auswahl.length === 0;

  return (
    <form
      onSubmit={absenden}
      aria-label="Import bestätigen"
      className="sticky bottom-0 z-20 -mx-4 border-t border-steel-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-pop md:-mx-6 md:px-6 xl:-mx-8 xl:px-8"
    >
      <input type="hidden" name="entwurfJson" value={entwurfJson} />
      {auswahl.map((nr) => (
        <input key={nr} type="hidden" name="zeilen" value={nr} />
      ))}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 text-sm">
          <p className="font-medium text-ink" aria-live="polite">
            {auswahl.length} von {gesamt} Zeilen ausgewählt.
          </p>
          <p className="text-steel">Fristen werden danach wie bei „Gerät anlegen“ vorgeschlagen und müssen freigegeben werden.</p>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-1 sm:items-end">
          {zeigeFehler && (
            <p id={fehlerId} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-brick">
              <span aria-hidden="true">✕</span>
              <span>Bitte mindestens eine Zeile auswählen.</span>
            </p>
          )}
          <AbsendenButton pending={pending} className="min-h-12 sm:min-h-10">
            {anlegenText(auswahl.length)}
          </AbsendenButton>
        </div>
      </div>
    </form>
  );
}
