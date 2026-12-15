'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Bereich } from '@/domain/types';
import { geraetVorschlagen } from '@/server/actions';
import {
  AbsendenButton,
  ActionMeldung,
  Fehleruebersicht,
  FeldGruppe,
  useGeprueftesFormular,
} from './formular';
import { FotoAuswahl, fotoStandId } from './FotoAuswahl';
import { Meldung } from './Meldung';
import { TypenschildAuslesen } from './TypenschildAuslesen';

interface Props {
  bereiche: Bereich[];
  /** Sicherer Rücksprung (Startseite der Rolle). */
  zurueck: string;
  zurueckLabel: string;
}

const FOTO_ID = 'vorschlag-fotos';
const FELD = 'feld min-h-12';

/**
 * Gerät vorschlagen (Mitarbeiter, Handy zuerst): einspaltig, Ziele 48 px, Hauptaktion 56 px.
 * Ohne JavaScript ein normales Formular mit Dateifeld. Nach dem Speichern ersetzt die Erfolgsmeldung das Formular
 * (Fokus darauf), „Weiteres Gerät vorschlagen“ setzt es zurück. Es werden nirgends Fristen gezeigt.
 */
export function GeraetVorschlagenForm({ bereiche, zurueck, zurueckLabel }: Props) {
  const [runde, setRunde] = useState(0);
  return <Formular key={runde} bereiche={bereiche} zurueck={zurueck} zurueckLabel={zurueckLabel} nochmal={() => setRunde((n) => n + 1)} />;
}

function Formular({ bereiche, zurueck, zurueckLabel, nochmal }: Props & { nochmal: () => void }) {
  const { state, formAction, pending, onSubmit, noValidate } = useGeprueftesFormular(geraetVorschlagen);
  const [fotoSperre, setFotoSperre] = useState(false);
  const [foto, setFoto] = useState<File | null>(null);
  const erfolgRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const erfolg = state.status === 'ok';

  useEffect(() => {
    if (!erfolg) return;
    erfolgRef.current?.focus();
    // Die Liste „Meine Vorschläge“ auf der Seite neu laden.
    router.refresh();
  }, [erfolg, router]);

  if (erfolg) {
    return (
      <div ref={erfolgRef} tabIndex={-1} className="space-y-4 focus-visible:outline-offset-4">
        <Meldung art="erfolg" className="text-base!">
          {state.meldung}
        </Meldung>
        <div className="aktionen-halle">
          <button type="button" onClick={nochmal} className="btn btn-primaer btn-haupt">
            Weiteres Gerät vorschlagen
          </button>
          <Link href={zurueck} className="btn btn-sekundaer btn-halle">
            {zurueckLabel}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate={noValidate} className="space-y-6">
      <Fehleruebersicht
        state={state}
        felder={{
          bereichId: { id: 'vorschlag-bereich', label: 'Bereich' },
          bezeichnung: { id: 'vorschlag-bezeichnung', label: 'Bezeichnung' },
          hersteller: { id: 'vorschlag-hersteller', label: 'Hersteller' },
          typ: { id: 'vorschlag-typ', label: 'Typ' },
          seriennummer: { id: 'vorschlag-seriennummer', label: 'Seriennummer' },
          inventarnummer: { id: 'vorschlag-inventarnummer', label: 'Inventarnummer' },
          fotos: { id: FOTO_ID, label: 'Foto' },
        }}
      />

      <FeldGruppe id="vorschlag-bereich" feld="bereichId" label={<span className="text-base">Bereich</span>} state={state} hilfe="Wo steht oder arbeitet das Gerät?">
        {(p) => (
          <select {...p} name="bereichId" required defaultValue={bereiche.length === 1 ? bereiche[0]!.id : ''} className={FELD}>
            <option value="" disabled>
              Bitte wählen
            </option>
            {bereiche.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </FeldGruppe>

      <FeldGruppe
        id="vorschlag-bezeichnung"
        feld="bezeichnung"
        label={<span className="text-base">Bezeichnung</span>}
        hilfe="So nennen Sie das Gerät, z. B. „Akkuschrauber Bosch“."
        state={state}
      >
        {(p) => <input {...p} name="bezeichnung" required minLength={2} maxLength={120} autoComplete="off" className={FELD} />}
      </FeldGruppe>

      <FeldGruppe id="vorschlag-hersteller" feld="hersteller" label={<span className="text-base">Hersteller</span>} optional state={state}>
        {(p) => <input {...p} name="hersteller" maxLength={120} autoComplete="off" className={FELD} />}
      </FeldGruppe>
      <FeldGruppe id="vorschlag-typ" feld="typ" label={<span className="text-base">Typ</span>} optional state={state}>
        {(p) => <input {...p} name="typ" maxLength={120} autoComplete="off" className={FELD} />}
      </FeldGruppe>
      <FeldGruppe id="vorschlag-seriennummer" feld="seriennummer" label={<span className="text-base">Seriennummer</span>} optional state={state}>
        {(p) => <input {...p} name="seriennummer" maxLength={120} autoComplete="off" autoCapitalize="characters" className={`${FELD} font-mono`} />}
      </FeldGruppe>
      <FeldGruppe id="vorschlag-inventarnummer" feld="inventarnummer" label={<span className="text-base">Inventarnummer</span>} optional state={state}>
        {(p) => <input {...p} name="inventarnummer" maxLength={60} autoComplete="off" className={`${FELD} font-mono`} />}
      </FeldGruppe>

      <FotoAuswahl
        id={FOTO_ID}
        max={1}
        kamera
        groesse="halle"
        label="Foto vom Typenschild (optional)"
        knopfText="Typenschild fotografieren"
        hinweis="Nur das Typenschild fotografieren, keine Personen oder Gesichter."
        grenzen="Die Kamera öffnet sich direkt. Wenn nicht, wählen Sie das Foto aus der Galerie. Höchstens 4 MB."
        state={state}
        onSperre={setFotoSperre}
        onFotos={(d) => setFoto(d[0] ?? null)}
      />

      {/* Ohne JavaScript gibt es keine Vorbereitung des Fotos; dann bleibt das Formular wie bisher (von Hand ausfüllen). */}
      <TypenschildAuslesen
        foto={foto}
        ziele={{
          bezeichnung: { id: 'vorschlag-bezeichnung', label: 'Bezeichnung' },
          hersteller: { id: 'vorschlag-hersteller', label: 'Hersteller' },
          typ: { id: 'vorschlag-typ', label: 'Typ' },
          seriennummer: { id: 'vorschlag-seriennummer', label: 'Seriennummer' },
        }}
      />

      <Meldung art="hinweis" live={false} className="text-base!">
        Der Verantwortliche prüft den Vorschlag und legt das Gerät an.
      </Meldung>

      <ActionMeldung state={state} className="text-base!" />

      <div aria-hidden="true" className="h-20 sm:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center gap-3 border-t border-steel-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-pop sm:static sm:z-auto sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
        <AbsendenButton
          pending={pending}
          disabled={fotoSperre}
          beschreibung={fotoSperre ? fotoStandId(FOTO_ID) : undefined}
          className="btn-haupt flex-1 sm:min-w-48 sm:flex-none"
        >
          Gerät vorschlagen
        </AbsendenButton>
        <Link href={zurueck} className="btn btn-still min-h-12 text-base">
          Abbrechen
        </Link>
      </div>
    </form>
  );
}
