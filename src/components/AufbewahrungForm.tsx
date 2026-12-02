'use client';

import { useEffect, useRef, useState } from 'react';
import { AUFBEWAHRUNG_MAX_JAHRE } from '@/domain/types';
import { aufbewahrungSetzen } from '@/server/actions';
import { Meldung } from './Meldung';
import { AbsendenButton, FeldFehler, feldProps, useFormularAction } from './formular';

type Modus = 'unbegrenzt' | 'jahre';

const RADIO_ZEILE = 'flex min-h-10 cursor-pointer items-center gap-2 text-sm text-ink';
const RADIO = 'size-5 shrink-0 accent-steel';

/**
 * Aufbewahrungs-Nachfrist (F-82, DS4 §8.30): zwei Radios, Zahlenfeld 1–30 eingerückt unter „feste Zahl“.
 * Ohne JavaScript ist das Zahlenfeld immer sichtbar; mit JavaScript nur bei „Für eine feste Zahl von Jahren“
 * (dann bei „Unbegrenzt“ auch nicht gesendet). noValidate: Grenzen meldet der Server mit seinem Text. Erfolg oben
 * mit Fokus. Rechte prüft der Server.
 */
export function AufbewahrungForm({ jahre }: { jahre: number | null }) {
  const { state, formAction, pending, onSubmit } = useFormularAction(aufbewahrungSetzen);
  const [modus, setModus] = useState<Modus>(jahre === null ? 'unbegrenzt' : 'jahre');
  const [hydriert, setHydriert] = useState(false);
  useEffect(() => setHydriert(true), []);
  const meldungRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status !== 'idle') meldungRef.current?.focus();
  }, [state]);

  const jahreVerdeckt = hydriert && modus === 'unbegrenzt';

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="space-y-4">
      <div ref={meldungRef} tabIndex={-1} aria-live="polite" className="empty:hidden focus-visible:outline-offset-4">
        {state.status !== 'idle' && state.meldung && (
          <Meldung art={state.status === 'ok' ? 'erfolg' : 'fehler'} live={false}>
            {state.meldung}
          </Meldung>
        )}
      </div>
      <fieldset className="karte space-y-1 p-4">
        <legend className="float-left mb-2 w-full text-sm font-semibold text-ink">
          Nachweise ausgemusterter Geräte mindestens aufbewahren
        </legend>
        <label className={`${RADIO_ZEILE} clear-left`}>
          <input
            type="radio"
            name="modus"
            value="unbegrenzt"
            checked={modus === 'unbegrenzt'}
            onChange={() => setModus('unbegrenzt')}
            className={RADIO}
          />
          Unbegrenzt aufbewahren
        </label>
        <label className={RADIO_ZEILE}>
          <input type="radio" name="modus" value="jahre" checked={modus === 'jahre'} onChange={() => setModus('jahre')} className={RADIO} />
          Für eine feste Zahl von Jahren
        </label>
        <div hidden={jahreVerdeckt} className="pl-7 pt-1">
          <label htmlFor="aufbewahrung-jahre" className="label">
            Anzahl Jahre
          </label>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <input
              id="aufbewahrung-jahre"
              name="jahre"
              type="number"
              inputMode="numeric"
              min={1}
              max={AUFBEWAHRUNG_MAX_JAHRE}
              defaultValue={jahre ?? 10}
              disabled={jahreVerdeckt}
              {...feldProps(state, 'jahre', 'aufbewahrung-jahre-einheit')}
              className="feld w-36 font-mono"
            />
            <span id="aufbewahrung-jahre-einheit" className="text-sm text-steel">
              Jahre nach der Ausmusterung
            </span>
          </div>
          <FeldFehler state={state} feld="jahre" />
        </div>
      </fieldset>
      <p className="max-w-prose text-sm text-steel">
        Für Geräte im Bestand bleiben Nachweise, solange das Gerät geführt wird, mindestens bis zur nächsten Prüfung (§ 14 Abs. 7
        BetrSichV).
      </p>
      <AbsendenButton pending={pending}>Aufbewahrung speichern</AbsendenButton>
    </form>
  );
}
