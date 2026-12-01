'use client';

import { useEffect, useRef } from 'react';
import { KI_ZUSTIMMUNG_TEXT, KI_ZUSTIMMUNG_VERSION, type KiStatus } from '@/domain/types';
import { kiImportEinstellen } from '@/server/actions';
import { Meldung } from './Meldung';
import { AbsendenButton, ActionMeldung, FeldFehler, fehlerId, useFormularAction } from './formular';
import { tagVon } from './format';

/** Zustimmungstext setzen (§8.27): Absätze an Leerzeilen, Zeilen mit „- “ als Liste. Kein Scrollkasten. */
function Zustimmungstext({ betrieb, modell }: { betrieb: string; modell: string }) {
  const text = KI_ZUSTIMMUNG_TEXT.replaceAll('{betrieb}', betrieb).replaceAll('{modell}', modell);
  const bloecke = text.split(/\n\s*\n/);
  return (
    <div className="max-w-prose space-y-3 text-base leading-relaxed text-ink">
      {bloecke.map((block, i) => {
        const zeilen = block.split('\n');
        const liste = zeilen.filter((z) => z.startsWith('- '));
        const kopf = zeilen.filter((z) => !z.startsWith('- '));
        return (
          <div key={i} className="space-y-1">
            {kopf.length > 0 && <p>{kopf.join(' ')}</p>}
            {liste.length > 0 && (
              <ul className="list-disc space-y-0.5 pl-5 marker:text-steel">
                {liste.map((z) => (
                  <li key={z}>{z.slice(2)}</li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface Props {
  status: KiStatus;
  betrieb: string;
  /** Text bei erreichtem Tageslimit (KI_MELDUNG.limit, vom Server). */
  limitText: string;
}

/**
 * `/admin/ki` (§8.27, FE-29): Status als dl, Demo-Hinweis, Zustimmungstext, Ein/Aus als Formular-Button.
 * Ohne JavaScript bedienbar (Server Action als form action). Der Server prüft Recht und Zustimmung.
 */
export function KiEinstellungForm({ status, betrieb, limitText }: Props) {
  const { state, formAction, pending, onSubmit } = useFormularAction(kiImportEinstellen);
  const { einstellung } = status;
  const aktiv = einstellung.aktiv;
  const meldungRef = useRef<HTMLDivElement>(null);
  const zustimmungFehler = Boolean(state.feldfehler?.zustimmung?.length);

  useEffect(() => {
    if (state.status === 'ok') meldungRef.current?.focus();
  }, [state]);

  const limitErreicht = status.aufrufeHeute >= status.maxAufrufe;
  const seit =
    aktiv && einstellung.geaendertAm
      ? ` seit ${tagVon(einstellung.geaendertAm)}${einstellung.geaendertVonName ? ` von ${einstellung.geaendertVonName}` : ''}`
      : '';

  return (
    <div className="space-y-5">
      {/* Erfolg über der dl (§8.27); Feldfehler stehen an der Checkbox. */}
      <div ref={meldungRef} tabIndex={-1} className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-steel">
        {!zustimmungFehler && <ActionMeldung state={state} />}
      </div>

      <dl className="grid grid-cols-[minmax(0,9rem)_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-steel">KI-Import</dt>
        <dd className="font-semibold text-ink">
          {aktiv ? 'Eingeschaltet' : 'Ausgeschaltet'}
          {seit && <span className="font-normal">{seit}</span>}
        </dd>
        <dt className="text-steel">Anbieter</dt>
        <dd>Anthropic</dd>
        <dt className="text-steel">Modell</dt>
        <dd className="font-mono [overflow-wrap:anywhere]">{status.modell}</dd>
        <dt className="text-steel">Heute genutzt</dt>
        <dd className="tabular-nums">
          {status.aufrufeHeute} von {status.maxAufrufe} KI-Vorschlägen
        </dd>
      </dl>

      {status.modus === 'fake' && <Meldung art="hinweis">Demo-Modus: Die KI ist simuliert. Es werden keine Daten gesendet.</Meldung>}
      {limitErreicht && <Meldung art="warnung">{limitText}</Meldung>}

      {aktiv ? (
        <details className="karte group p-0">
          <summary className="flex min-h-11 cursor-pointer list-none items-center px-4 text-sm font-medium text-ink underline decoration-steel-400 underline-offset-2 hover:decoration-steel [&::-webkit-details-marker]:hidden">
            Zustimmungstext (Fassung {einstellung.zustimmungVersion ?? KI_ZUSTIMMUNG_VERSION})
          </summary>
          <div className="border-t border-steel-200 px-4 py-4">
            <Zustimmungstext betrieb={betrieb} modell={einstellung.modell ?? status.modell} />
          </div>
        </details>
      ) : (
        <section aria-labelledby="ki-text-titel" className="rounded-flaeche border border-steel-200 bg-white px-4 py-4 sm:px-6">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 id="ki-text-titel" className="font-display text-[1.0625rem] font-semibold leading-6 text-ink">
              Was der KI-Import tut
            </h3>
            <span className="text-xs text-steel">Fassung {KI_ZUSTIMMUNG_VERSION}</span>
          </div>
          <Zustimmungstext betrieb={betrieb} modell={status.modell} />
        </section>
      )}

      <form action={formAction} onSubmit={onSubmit} className="space-y-4">
        <input type="hidden" name="aktiv" value={aktiv ? 'nein' : 'ja'} />
        {!aktiv && (
          <div>
            <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2 text-sm text-ink">
              <input
                type="checkbox"
                name="zustimmung"
                aria-invalid={zustimmungFehler || undefined}
                aria-describedby={zustimmungFehler ? fehlerId('zustimmung') : undefined}
                className="mt-0.5 size-5 shrink-0 accent-steel"
              />
              <span>Ich habe das gelesen und schalte den KI-Import für {betrieb} ein.</span>
            </label>
            <FeldFehler state={state} feld="zustimmung" />
          </div>
        )}
        <AbsendenButton pending={pending} art={aktiv ? 'sekundaer' : 'primaer'}>
          {aktiv ? 'KI-Import ausschalten' : 'KI-Import einschalten'}
        </AbsendenButton>
      </form>
    </div>
  );
}
