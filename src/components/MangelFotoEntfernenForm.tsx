'use client';

import { useEffect, useRef, useState } from 'react';
import type { MangelFotoAnsicht } from '@/domain/types';
import { mangelFotoEntfernen } from '@/server/actions';
import { AbsendenButton, ActionMeldung, FeldFehler, Fehleruebersicht, feldProps, useFormularAction } from './formular';
import { tagVon } from './format';
import { Unteraufklapper } from './Unteraufklapper';

interface Props {
  /** Nicht entfernte Fotos. Leer: nur noch die Meldung der letzten Aktion. */
  fotos: MangelFotoAnsicht[];
}

function Miniatur({ foto }: { foto: MangelFotoAnsicht }) {
  if (!foto.url) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- geschützte Route mit Sitzung, kein Bild-Optimierer
    <img
      src={foto.url}
      alt=""
      width={48}
      height={48}
      loading="lazy"
      decoding="async"
      className="size-12 shrink-0 rounded-feld border border-steel-200 bg-steel-50 object-cover"
    />
  );
}

function FotoText({ foto }: { foto: MangelFotoAnsicht }) {
  return (
    <span>
      Foto {foto.nr} · <span className="font-mono">{tagVon(foto.hochgeladenAm)}</span>
    </span>
  );
}

/**
 * Foto entfernen (F-95, DS5 §6.53, E-26): nur ADM (Server prüft mangel.foto_entfernen). Eine Disclosure unter der
 * Galerie, Auswahl ohne Vorauswahl ab 2 Fotos, Grund 10–500, Pflicht-Checkbox statt Dialog. noValidate: Die Texte
 * kommen wörtlich aus dem Schema des Servers.
 */
export function MangelFotoEntfernenForm({ fotos }: Props) {
  const { state, formAction, pending, onSubmit } = useFormularAction(mangelFotoEntfernen);
  const [runde, setRunde] = useState(0);
  const letzterState = useRef(state);

  // Nach dem Entfernen Auswahl, Grund und Checkbox leeren; die Meldung bleibt stehen. Auch bei 'fehler' mit id:
  // Foto entfernt, nur die Datei liegt noch im Speicher (Hinweis mit erneutem Versuch steht in der Galerie).
  const entfernt = state.status === 'ok' || (state.status === 'fehler' && state.id !== undefined);
  useEffect(() => {
    if (state !== letzterState.current && entfernt) setRunde((r) => r + 1);
    letzterState.current = state;
  }, [state, entfernt]);

  const erfolg = entfernt ? <ActionMeldung state={state} /> : null;
  if (fotos.length === 0) return erfolg;

  const einzel = fotos.length === 1 ? fotos[0] : undefined;
  const fotoFehler = feldProps(state, 'fotoId');
  const grundFehler = feldProps(state, 'grund', 'foto-entfernen-grund-hilfe');
  const bestaetigtFehler = feldProps(state, 'bestaetigt');

  return (
    <div className="space-y-3">
      {erfolg}
      <Unteraufklapper titel="Foto entfernen">
        <form key={runde} action={formAction} onSubmit={onSubmit} noValidate className="space-y-4">
          <Fehleruebersicht
            state={state}
            felder={{
              fotoId: { id: einzel ? undefined : `foto-entfernen-${fotos[0]?.id}`, label: 'Foto' },
              grund: { id: 'foto-entfernen-grund', label: 'Grund' },
              bestaetigt: { id: 'foto-entfernen-bestaetigt', label: 'Bestätigung' },
            }}
          />
          {einzel ? (
            <p className="flex items-center gap-3 text-sm text-ink">
              <input type="hidden" name="fotoId" value={einzel.id} />
              <Miniatur foto={einzel} />
              <FotoText foto={einzel} />
            </p>
          ) : (
            <fieldset aria-describedby={fotoFehler['aria-describedby']}>
              <legend className="label">Welches Foto?</legend>
              <div className="grid gap-2">
                {fotos.map((f) => (
                  <label
                    key={f.id}
                    className="flex min-h-14 cursor-pointer items-center gap-3 rounded-flaeche border border-steel-400 bg-white px-3 py-1 text-sm hover:bg-steel-50 has-[:checked]:border-steel has-[:checked]:bg-steel-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-steel"
                  >
                    <input id={`foto-entfernen-${f.id}`} type="radio" name="fotoId" value={f.id} required className="size-5 shrink-0 accent-steel focus-visible:outline-none" />
                    <Miniatur foto={f} />
                    <FotoText foto={f} />
                  </label>
                ))}
              </div>
              <FeldFehler state={state} feld="fotoId" />
            </fieldset>
          )}

          <p className="text-sm text-ink">Die Datei wird gelöscht. Vermerk und Grund bleiben im Mangel sichtbar.</p>

          <div>
            <label htmlFor="foto-entfernen-grund" className="label">
              Grund
            </label>
            <p id="foto-entfernen-grund-hilfe" className="-mt-0.5 mb-1.5 text-xs text-steel">
              Mindestens 10 Zeichen, z. B. „Person erkennbar“.
            </p>
            <textarea
              id="foto-entfernen-grund"
              name="grund"
              rows={3}
              required
              minLength={10}
              maxLength={500}
              {...grundFehler}
              className="feld"
            />
            <FeldFehler state={state} feld="grund" />
          </div>

          <div>
            <label htmlFor="foto-entfernen-bestaetigt" className="flex min-h-10 cursor-pointer items-start gap-2 text-sm text-ink">
              <input
                id="foto-entfernen-bestaetigt"
                type="checkbox"
                name="bestaetigt"
                required
                {...bestaetigtFehler}
                className="mt-0.5 size-5 shrink-0 accent-steel"
              />
              <span>Die Datei wird endgültig gelöscht.</span>
            </label>
            <FeldFehler state={state} feld="bestaetigt" />
          </div>

          {!entfernt && <ActionMeldung state={state} />}
          <AbsendenButton pending={pending} art="gefaehrlich">
            Foto entfernen
          </AbsendenButton>
        </form>
      </Unteraufklapper>
    </div>
  );
}
