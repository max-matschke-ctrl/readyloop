'use client';

import { startTransition, useActionState } from 'react';
import { INITIAL_ACTION_STATE, type ImportDateiState, type ImportTabelle, type ImportZielfeld, type ImportZuordnung } from '@/domain/types';
import { kiSpaltenVorschlagen } from '@/server/actions';
import { Meldung } from './Meldung';
import { PlaketteGlyph } from './PlaketteGlyph';

export interface KiSpaltenErgebnis {
  tabelle: ImportTabelle;
  zuordnung: ImportZuordnung;
  konfidenz: Partial<Record<ImportZielfeld, number>>;
  meldung: string | undefined;
}

interface Props {
  /** Aktueller Entwurf (Tabelle signiert, Zuordnung, Vorgaben). */
  entwurfJson: string;
  /** Server-Texte, die als Warnung erscheinen (Weg ohne KI bleibt, §6.39). */
  warnTexte: readonly string[];
  onVorschlag: (ergebnis: KiSpaltenErgebnis) => void;
  onVersucht: () => void;
}

/**
 * KI-Spaltenvorschlag (§6.38, FE-31) über der Zuordnungstabelle. Kein eigenes form-Element, weil Schritt 2
 * selbst ein Formular ist; die Action bekommt das FormData direkt. Recht, Limit und Namensentfernung prüft der Server.
 */
export function KiSpaltenVorschlag({ entwurfJson, warnTexte, onVorschlag, onVersucht }: Props) {
  const [state, action, pending] = useActionState(async (prev: ImportDateiState, fd: FormData): Promise<ImportDateiState> => {
    const r = await kiSpaltenVorschlagen(prev, fd);
    onVersucht();
    if (r.status === 'ok' && r.tabelle) {
      onVorschlag({ tabelle: r.tabelle, zuordnung: r.zuordnung ?? {}, konfidenz: r.zuordnungKonfidenz ?? {}, meldung: r.meldung });
    }
    return r;
  }, INITIAL_ACTION_STATE);

  const starten = () => {
    const fd = new FormData();
    fd.set('entwurfJson', entwurfJson);
    startTransition(() => action(fd));
  };

  const meldungArt = state.meldung && warnTexte.includes(state.meldung) ? 'warnung' : 'fehler';

  return (
    <div className="max-w-3xl space-y-3">
      {state.status === 'fehler' && state.meldung && <Meldung art={meldungArt}>{state.meldung}</Meldung>}
      <Meldung
        art="hinweis"
        text={
          <>
            <p>Übertragen werden nur Spaltenköpfe und bis zu 5 Zeilen, ohne Namen.</p>
            {/* type="button": Schritt 2 ist selbst ein Formular, Enter in einem Feld soll nicht die KI starten. */}
            <button
              type="button"
              onClick={starten}
              disabled={pending}
              aria-busy={pending || undefined}
              className="btn btn-sekundaer mt-2"
            >
              {pending && <PlaketteGlyph groesse={20} ton="steel" className="animate-spin [animation-duration:1.2s]" />}
              Spalten mit KI zuordnen
            </button>
          </>
        }
      >
        Spalten unklar? Readyloop kann die Zuordnung mit KI vorschlagen.
      </Meldung>
      <div role="status">
        {pending && (
          <p className="rounded-flaeche border border-steel-200 bg-white px-3 py-2.5 text-sm text-ink">
            <span className="font-semibold">KI ordnet die Spalten zu …</span> Das kann bis zu einer Minute dauern.
          </p>
        )}
      </div>
    </div>
  );
}
