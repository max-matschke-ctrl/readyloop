'use client';

import { useId, useState } from 'react';
import { FileText, Upload } from 'lucide-react';
import { DOKUMENT_ZU_GROSS } from '@/domain/schemas';
import { DOKUMENT_HERSTELLERFRIST_HINWEIS, DOKUMENT_MAX_BYTES, DOKUMENT_MAX_JE_GERAET, HOSTING_UPLOAD_GRENZE_BYTES, HOSTING_UPLOAD_HINWEIS } from '@/domain/types';
import { dokumentHochladen } from '@/server/actions';
import { useAkteAktion } from './AkteMeldung';
import { groesseText } from './dokument-hilfen';
import { AbsendenButton, ActionMeldung, FeldFehler, FeldGruppe, fehlerId } from './formular';

const MB = DOKUMENT_MAX_BYTES / (1024 * 1024);

interface Props {
  geraetId: string;
  /** true auf einem Hosting mit 4,5-MB-Grenze je Anfrage (Q-104): größere Dateien schon im Browser ablehnen. */
  hostingGrenze: boolean;
}

/**
 * Betriebsanleitung hochladen (F-84, DS4 §6.44): Ablagefläche wie „Nachweis erfassen“ (§6.10), Titel optional.
 * multipart; ohne JavaScript bedienbar. Der Server prüft Typ (Magic Bytes), Größe, Anzahl und Recht erneut.
 */
export function DokumentHochladenForm({ geraetId, hostingGrenze }: Props) {
  const uid = useId();
  const f = (n: string) => `${uid}-${n}`;
  const [datei, setDatei] = useState<{ name: string; groesse: number } | null>(null);
  const [hinweis, setHinweis] = useState<string | null>(null);
  const { state, formAction, pending, onSubmit } = useAkteAktion(dokumentHochladen, {
    zusatz: (
      <>
        {DOKUMENT_HERSTELLERFRIST_HINWEIS}{' '}
        <a href="#pruefarten" className="link">
          Zu den Prüfarten
        </a>
      </>
    ),
    onErfolg: () => {
      setDatei(null);
      setHinweis(null);
    },
  });

  // setCustomValidity hält eine ungültige Datei im Browser zurück (gleiche Texte wie der Server, der unabhängig
  // davon Magic Bytes, Größe und Anzahl prüft).
  const dateiPruefen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const d = el.files?.[0];
    setDatei(d ? { name: d.name, groesse: d.size } : null);
    const text = !d
      ? null
      : d.type !== 'application/pdf' && !d.name.toLowerCase().endsWith('.pdf')
        ? 'Die Datei ist kein PDF.'
        : d.size > DOKUMENT_MAX_BYTES
          ? DOKUMENT_ZU_GROSS
          : hostingGrenze && d.size > HOSTING_UPLOAD_GRENZE_BYTES
            ? HOSTING_UPLOAD_HINWEIS
            : null;
    el.setCustomValidity(text ?? '');
    setHinweis(text);
  };

  const dateiFehler = Boolean(hinweis || state.feldfehler?.datei?.length);
  const beschreibung = [f('datei-hilfe'), f('datei-wahl'), hinweis ? f('datei-hinweis') : null, state.feldfehler?.datei?.length ? fehlerId('datei') : null]
    .filter(Boolean)
    .join(' ');

  return (
    <form action={formAction} onSubmit={onSubmit} encType="multipart/form-data" className="space-y-4">
      <input type="hidden" name="geraetId" value={geraetId} />
      <div>
        <label htmlFor={f('datei')} className="label">
          PDF-Datei
        </label>
        <p id={f('datei-hilfe')} className="-mt-0.5 mb-1.5 text-xs text-steel">
          PDF, höchstens {MB} MB. Bis zu {DOKUMENT_MAX_JE_GERAET} Dokumente je Gerät. Eine neue Fassung laden Sie als weiteres
          Dokument hoch.
        </p>
        <div
          className={`relative flex min-h-20 items-center gap-3 rounded-flaeche border-2 border-dashed px-4 py-3 hover:bg-steel-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-steel ${
            dateiFehler ? 'border-brick bg-brick-50' : 'border-steel-400 bg-white'
          }`}
        >
          <input
            id={f('datei')}
            name="datei"
            type="file"
            accept="application/pdf,.pdf"
            required
            onChange={dateiPruefen}
            aria-invalid={dateiFehler || undefined}
            aria-describedby={beschreibung}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
          {datei ? (
            <>
              <FileText aria-hidden="true" size={24} strokeWidth={1.75} className="shrink-0 text-steel" />
              <span id={f('datei-wahl')} className="min-w-0 flex-1">
                <span className="block truncate font-mono text-sm text-ink">{datei.name}</span>
                <span className="block text-sm text-steel">
                  {groesseText(datei.groesse)} ·{' '}
                  <span className="text-ink underline decoration-steel-400 underline-offset-2">Andere Datei wählen</span>
                </span>
              </span>
            </>
          ) : (
            <>
              <Upload aria-hidden="true" size={24} strokeWidth={1.75} className="shrink-0 text-steel" />
              <span id={f('datei-wahl')} className="min-w-0">
                <span className="block font-semibold text-ink">PDF auswählen</span>
                <span className="block text-sm text-steel">oder hierher ziehen</span>
              </span>
            </>
          )}
        </div>
        {hinweis && (
          <p id={f('datei-hinweis')} className="mt-1 flex items-start gap-1.5 text-sm font-medium text-brick">
            <span aria-hidden="true">✕</span>
            <span>{hinweis}</span>
          </p>
        )}
        <FeldFehler state={state} feld="datei" />
      </div>
      <FeldGruppe id={f('titel')} feld="titel" label="Titel" optional state={state} hilfe="Leer = Dateiname ohne Endung.">
        {(p) => <input {...p} name="titel" type="text" maxLength={200} className="feld" />}
      </FeldGruppe>
      <ActionMeldung state={state} />
      <AbsendenButton pending={pending}>Betriebsanleitung hochladen</AbsendenButton>
    </form>
  );
}
