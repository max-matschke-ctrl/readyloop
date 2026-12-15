'use client';

import { Camera } from 'lucide-react';
import { startTransition, useActionState, useId, useState, type ChangeEvent } from 'react';
import { INITIAL_ACTION_STATE, KI_FOTO_BESTAETIGUNG, type TypenschildFelder, type TypenschildState } from '@/domain/types';
import { typenschildLesen } from '@/server/actions';
import { verkleinereFoto } from './bild-verkleinern';
import { FeldFehler, fehlerId } from './formular';
import { Meldung } from './Meldung';

export type TypenschildZiele = Partial<Record<keyof TypenschildFelder, { id: string; label: string }>>;

interface Props {
  /** Feld-ids im umgebenden Formular (uncontrolled Eingaben); nur leere Felder werden gefüllt. */
  ziele: TypenschildZiele;
  /** Foto aus der vorhandenen FotoAuswahl (bereits verkleinert). Ohne diese Prop zeigt die Komponente eine eigene Aufnahme. */
  foto?: File | null;
  /** Eigener Knopftext für die Aufnahme (ohne `foto`). */
  knopfText?: string;
}

/**
 * „Felder aus Foto ausfüllen“: schickt das Typenschild-Foto zur Auslesung (Server, KI nur dort) und belegt LEERE
 * Felder vor. Nichts wird gespeichert, keine Frist. Ohne KI erscheint der Hinweis „von Hand ausfüllen“; das Formular
 * funktioniert wie bisher. Kein eigenes <form> (steht im Formular der Seite), die Felder sind nicht Teil des Absendens.
 */
export function TypenschildAuslesen({ ziele, foto: fotoExtern, knopfText = 'Typenschild fotografieren' }: Props) {
  const uid = useId();
  const eigen = fotoExtern === undefined;
  const [eigenesFoto, setEigenesFoto] = useState<File | null>(null);
  const [vorbereitet, setVorbereitet] = useState(false);
  const [fotoFehler, setFotoFehler] = useState<string | null>(null);
  const [bestaetigt, setBestaetigt] = useState(false);
  const [belegt, setBelegt] = useState<{ gefuellt: string[]; behalten: string[] } | null>(null);
  const foto = eigen ? eigenesFoto : fotoExtern;
  // Die Bestätigung gilt nur für genau dieses Foto: bei jedem Fotowechsel (eigene Aufnahme oder Foto von außen) neu setzen.
  const [bestaetigtFuer, setBestaetigtFuer] = useState<File | null | undefined>(foto);
  if (bestaetigtFuer !== foto) {
    setBestaetigtFuer(foto);
    setBestaetigt(false);
  }

  const [state, formAction, pending] = useActionState(async (prev: TypenschildState, fd: FormData): Promise<TypenschildState> => {
    const r = await typenschildLesen(prev, fd);
    setBelegt(r.status === 'ok' && r.felder ? fuelle(r.felder, ziele) : null);
    return r;
  }, INITIAL_ACTION_STATE as TypenschildState);

  const gewaehlt = async (e: ChangeEvent<HTMLInputElement>) => {
    const datei = e.target.files?.[0];
    setEigenesFoto(null);
    setBestaetigt(false);
    setFotoFehler(null);
    setBelegt(null);
    if (!datei) return;
    setVorbereitet(true);
    const r = await verkleinereFoto(datei);
    setVorbereitet(false);
    if (r.ok) setEigenesFoto(new File([r.datei], 'typenschild.jpg', { type: 'image/jpeg' }));
    else setFotoFehler(r.fehler);
  };

  const lesen = () => {
    if (!foto) return;
    const fd = new FormData();
    fd.set('datei', foto);
    if (bestaetigt) fd.set('keineNamenBestaetigt', 'on');
    startTransition(() => formAction(fd));
  };

  const haekchenFehler = Boolean(state.feldfehler?.keineNamenBestaetigt?.length);
  const hatFeldfehler = Boolean(state.feldfehler?.datei?.length) || haekchenFehler;
  const zeigeKiAus = state.status === 'fehler' && state.kiAus;
  const zeigeFehler = state.status === 'fehler' && !state.kiAus && state.meldung && !hatFeldfehler;

  return (
    <section aria-labelledby={`${uid}-titel`} className="space-y-3 rounded-flaeche border border-steel-200 bg-steel-50 p-4">
      <h3 id={`${uid}-titel`} className="text-base font-semibold text-ink">
        Felder aus dem Typenschild ausfüllen
      </h3>

      {eigen && (
        <div>
          <label htmlFor={`${uid}-datei`} className="btn btn-sekundaer min-h-12 w-full cursor-pointer text-base sm:w-auto has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-steel">
            <Camera aria-hidden="true" size={20} strokeWidth={1.75} />
            {eigenesFoto ? 'Anderes Foto aufnehmen' : knopfText}
            <input id={`${uid}-datei`} type="file" accept="image/*" capture="environment" onChange={gewaehlt} disabled={pending} className="sr-only" />
          </label>
          <p className="mt-1 text-sm text-steel">Nur das Typenschild fotografieren, keine Personen oder Namen.</p>
          <p className="mt-1 text-sm text-steel" aria-live="polite">
            {vorbereitet ? 'Foto wird vorbereitet …' : eigenesFoto ? 'Foto bereit.' : ''}
          </p>
          {fotoFehler && (
            <p role="alert" className="mt-1 flex items-start gap-1.5 text-sm font-medium text-brick">
              <span aria-hidden="true">✕</span>
              <span>{fotoFehler}</span>
            </p>
          )}
        </div>
      )}

      <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={bestaetigt}
          onChange={(e) => setBestaetigt(e.target.checked)}
          aria-invalid={haekchenFehler || undefined}
          aria-describedby={haekchenFehler ? fehlerId('keineNamenBestaetigt') : undefined}
          className="mt-0.5 size-5 shrink-0 accent-steel"
        />
        <span>{KI_FOTO_BESTAETIGUNG}</span>
      </label>
      <FeldFehler state={state} feld="keineNamenBestaetigt" />
      <FeldFehler state={state} feld="datei" />

      <button type="button" onClick={lesen} disabled={!foto || pending || vorbereitet} className="btn btn-primaer min-h-12 w-full text-base sm:w-auto">
        {pending ? 'Foto wird gelesen …' : 'Felder aus Foto ausfüllen'}
      </button>
      {!foto && !vorbereitet && <p className="text-xs text-steel">{eigen ? 'Zuerst das Typenschild fotografieren.' : 'Zuerst unten das Typenschild fotografieren.'}</p>}

      <div role="status">
        {zeigeKiAus && <Meldung art="warnung" live={false}>{state.meldung}</Meldung>}
        {zeigeFehler && <Meldung art="fehler" live={false}>{state.meldung}</Meldung>}
        {state.status === 'ok' && belegt && (
          <Meldung
            art="erfolg"
            live={false}
            text={
              belegt.behalten.length > 0
                ? `Schon ausgefüllt und nicht geändert: ${belegt.behalten.join(', ')}.`
                : 'Nichts ist gespeichert, bis Sie das Formular absenden.'
            }
          >
            {belegt.gefuellt.length > 0
              ? `Aus Foto, bitte prüfen: ${belegt.gefuellt.join(', ')}.`
              : 'Auf dem Foto wurde nichts Neues gefunden.'}
          </Meldung>
        )}
      </div>
    </section>
  );
}

/** Belegt nur leere Felder; gibt zurück, was gefüllt wurde und was schon einen Wert hatte. */
function fuelle(felder: TypenschildFelder, ziele: TypenschildZiele): { gefuellt: string[]; behalten: string[] } {
  const gefuellt: string[] = [];
  const behalten: string[] = [];
  for (const key of Object.keys(ziele) as (keyof TypenschildFelder)[]) {
    const ziel = ziele[key];
    const wert = felder[key];
    if (!ziel || wert === null || wert === undefined) continue;
    const el = document.getElementById(ziel.id);
    if (!(el instanceof HTMLInputElement)) continue;
    if (el.value.trim() === '') {
      el.value = String(wert);
      gefuellt.push(ziel.label);
    } else if (el.value.trim() !== String(wert)) {
      behalten.push(ziel.label);
    }
  }
  return { gefuellt, behalten };
}
