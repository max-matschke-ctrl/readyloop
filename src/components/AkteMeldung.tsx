'use client';

import {
  createContext,
  useActionState,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from 'react';
import { INITIAL_ACTION_STATE, type ActionState } from '@/domain/types';
import { Meldung } from './Meldung';
import { mitVerbindung } from './formular';

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

type Melden = (meldung: string, zusatz?: ReactNode) => void;
const AkteMeldungKontext = createContext<Melden | null>(null);

/**
 * Erfolg oben in der Geräteakte für Aktionen, deren Formular danach verschwindet (Ausmustern, Rücknahme;
 * DS4 §6.42, §8.5a). Der Text kommt wörtlich aus der Action. Fokus auf die Meldung (§6.18).
 * Ohne JavaScript zeigt der neue Aktenkopf den Zustand; die Meldung entfällt dann.
 */
export function AkteMeldungsBereich({ children, className = 'mb-4' }: { children: ReactNode; className?: string }) {
  const [meldung, setMeldung] = useState<{ text: string; zusatz?: ReactNode; n: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const melden = useCallback<Melden>((text, zusatz) => setMeldung((alt) => ({ text, zusatz, n: (alt?.n ?? 0) + 1 })), []);

  useEffect(() => {
    if (meldung) ref.current?.focus();
  }, [meldung]);

  return (
    <AkteMeldungKontext.Provider value={melden}>
      <div ref={ref} tabIndex={-1} role="status" className={`empty:hidden focus-visible:outline-offset-4 ${className}`}>
        {meldung && (
          <Meldung art="erfolg" live={false} text={meldung.zusatz}>
            {meldung.text}
          </Meldung>
        )}
      </div>
      {children}
    </AkteMeldungKontext.Provider>
  );
}

/** Meldet einen Erfolg an den Bereich oben; null außerhalb von AkteMeldungsBereich. */
export function useAkteMelden(): Melden | null {
  return useContext(AkteMeldungKontext);
}

/**
 * Formular in der Akte, das nach Erfolg verschwindet: Mit JavaScript direkter Aufruf der Action; Erfolg geht an
 * den Meldungsbereich oben, Fehler bleiben am Formular. Ohne JavaScript `formAction` (useActionState) als Fallback.
 */
export function useAkteAktion(action: Action, opt: { zusatz?: ReactNode; onErfolg?: () => void } = {}) {
  const [fallback, formAction] = useActionState(action, INITIAL_ACTION_STATE);
  const [jsState, setJsState] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();
  const melden = useAkteMelden();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      // I5 (F-93): ohne Verbindung Meldung am Ort statt Fehlerseite.
      const ergebnis = await mitVerbindung(action)(INITIAL_ACTION_STATE, fd);
      startTransition(() => {
        if (ergebnis.status === 'ok' && ergebnis.meldung && melden) {
          melden(ergebnis.meldung, opt.zusatz);
          setJsState(null);
          form.reset();
          opt.onErfolg?.();
        } else setJsState(ergebnis);
      });
    });
  };

  return { state: jsState ?? fallback, formAction, pending, onSubmit };
}
