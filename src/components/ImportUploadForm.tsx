'use client';

import { startTransition, useActionState, useId, useRef, type FormEvent } from 'react';
import { FileSpreadsheet, Upload } from 'lucide-react';
import {
  IMPORT_MAX_KOPFZEILE,
  INITIAL_ACTION_STATE,
  type ImportDateiState,
  type ImportTabelle,
  type ImportZuordnung,
} from '@/domain/types';
import { importBeispielLaden, importDateiLesen } from '@/server/actions';
import { Meldung } from './Meldung';
import { AbsendenButton, FeldFehler, fehlerId } from './formular';
import { groesseText, kuerze, spaltenBuchstabe } from './import-hilfen';

interface Props {
  /** Zuletzt gelesene Tabelle (null = noch keine). */
  tabelle: ImportTabelle | null;
  beispielVerfuegbar: boolean;
  /** Erfolgreiches Lesen: neue Tabelle und Spaltenvorschlag (F-51). */
  onGelesen: (tabelle: ImportTabelle, vorschlag: ImportZuordnung, herkunft: 'datei' | 'beispiel') => void;
  /** „Andere Datei wählen“: Tabelle verwerfen. */
  onVerwerfen: () => void;
  onWeiter: () => void;
  /** Herkunft der aktuellen Tabelle; bei der Beispieldatei liest „Neu lesen“ wieder das Beispiel. */
  herkunft: 'datei' | 'beispiel' | null;
}

const MINI_ZEILEN = 3;

/** Mini-Tabelle (§6.28): Kopfzeile und erste 3 Zeilen, eigener Scrollcontainer, Werte Mono klein. */
function MiniTabelle({ tabelle }: { tabelle: ImportTabelle }) {
  const zeilen = tabelle.zeilen.slice(0, MINI_ZEILEN);
  return (
    <div className="overflow-x-auto rounded-feld border border-steel-200" tabIndex={0} role="region" aria-label="Erste Zeilen der Datei">
      <table className="border-separate border-spacing-0 text-xs">
        <caption className="sr-only">Kopfzeile {tabelle.kopfzeile} und die ersten {zeilen.length} Datenzeilen</caption>
        <thead>
          <tr>
            {tabelle.spalten.map((kopf, i) => (
              <th
                key={i}
                scope="col"
                className="max-w-[16rem] truncate border-b border-steel-200 bg-steel-50 px-2 py-1.5 text-left font-medium text-ink"
                title={kopf}
              >
                <span className="mr-1 font-normal text-steel">{spaltenBuchstabe(i)}</span>
                {kopf}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {zeilen.map((z) => (
            <tr key={z.nr}>
              {z.zellen.map((wert, i) => (
                <td key={i} className="max-w-[16rem] truncate border-b border-steel-100 px-2 py-1 font-mono text-ink" title={wert}>
                  {wert === '' ? <span className="text-steel-400">–</span> : kuerze(wert, 60)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Schritt 1 (§6.28): Datei wählen und lesen, danach Dateikarte mit Blatt, Kopfzeile, „Neu lesen“ und Mini-Tabelle.
 * Die Datei bleibt im Formular, damit „Neu lesen“ ohne erneute Wahl funktioniert. Demo: Beispieldatei.
 */
export function ImportUploadForm({ tabelle, beispielVerfuegbar, onGelesen, onVerwerfen, onWeiter, herkunft }: Props) {
  const id = useId();
  const f = (s: string) => `${id}-${s}`;
  const dateiRef = useRef<HTMLInputElement>(null);

  const [state, formAction, pending] = useActionState(async (prev: ImportDateiState, fd: FormData): Promise<ImportDateiState> => {
    const beispiel = fd.get('_quelle') === 'beispiel';
    fd.delete('_quelle');
    const r = beispiel ? await importBeispielLaden(prev, fd) : await importDateiLesen(prev, fd);
    if (r.status === 'ok' && r.tabelle) onGelesen(r.tabelle, r.zuordnung ?? {}, beispiel ? 'beispiel' : 'datei');
    return r;
  }, INITIAL_ACTION_STATE);

  // Wie useFormularAction: kein Zurücksetzen des Formulars (die gewählte Datei bleibt erhalten).
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const fd = new FormData(e.currentTarget, submitter);
    // „Neu lesen“ bei der Beispieldatei liest wieder das Beispiel.
    if (submitter?.getAttribute('value') === 'neu' && herkunft === 'beispiel') fd.set('_quelle', 'beispiel');
    startTransition(() => formAction(fd));
  };

  const dateiFehler = Boolean(state.feldfehler?.datei?.length);
  const zeigeMeldung = state.status === 'fehler' && state.meldung && !dateiFehler;

  const andereDatei = () => {
    onVerwerfen();
    // Nach dem Umschalten ist das Feld wieder sichtbar.
    requestAnimationFrame(() => dateiRef.current?.focus());
  };

  return (
    <form action={formAction} onSubmit={onSubmit} encType="multipart/form-data" className="max-w-3xl space-y-4" noValidate>
      {zeigeMeldung && (
        <Meldung art="fehler">{state.meldung}</Meldung>
      )}

      {/* Ablagefläche (§6.10/§6.28). Bleibt nach dem Lesen im Formular, nur ausgeblendet. */}
      <div className={tabelle ? 'hidden' : 'space-y-3'}>
        <div>
          <label htmlFor={f('datei')} className="label">
            Datei
          </label>
          <p id={f('datei-hilfe')} className="-mt-0.5 mb-1.5 text-xs text-steel">
            .xlsx oder .csv, höchstens 5 MB und 500 Zeilen. Die Datei wird nicht gespeichert.
          </p>
          <div
            className={`relative flex min-h-24 items-center gap-3 rounded-flaeche border-2 border-dashed bg-white px-4 focus-within:border-steel focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-steel ${
              dateiFehler ? 'border-brick' : 'border-steel-400'
            }`}
          >
            <input
              ref={dateiRef}
              id={f('datei')}
              name="datei"
              type="file"
              accept=".xlsx,.csv"
              aria-invalid={dateiFehler || undefined}
              aria-describedby={[f('datei-hilfe'), dateiFehler ? fehlerId('datei') : null].filter(Boolean).join(' ')}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <Upload aria-hidden="true" size={24} strokeWidth={1.75} className="shrink-0 text-steel" />
            <span className="min-w-0">
              <span className="block font-semibold text-ink">Excel- oder CSV-Datei auswählen</span>
              <span className="block text-sm text-steel">oder hierher ziehen</span>
            </span>
          </div>
          {!tabelle && <FeldFehler state={state} feld="datei" />}
        </div>
        <AbsendenButton pending={pending}>Datei lesen</AbsendenButton>

        {beispielVerfuegbar && (
          <Meldung
            art="hinweis"
            text={
              <button type="submit" name="_quelle" value="beispiel" className="btn btn-sekundaer mt-2" disabled={pending}>
                Beispieldatei verwenden
              </button>
            }
          >
            Demo-Modus: Probieren Sie den Import mit einer eingebauten Beispieldatei.
          </Meldung>
        )}
      </div>

      {tabelle && (
        <section aria-labelledby={f('karte')} className="karte space-y-4 p-4">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            <div className="flex min-w-0 items-start gap-2">
              <FileSpreadsheet aria-hidden="true" size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-steel" />
              <div className="min-w-0">
                <h3 id={f('karte')} className="font-mono text-base text-ink [overflow-wrap:anywhere]">
                  {tabelle.dateiname}
                </h3>
                <p className="text-sm text-steel">
                  {tabelle.zeilen.length} {tabelle.zeilen.length === 1 ? 'Zeile' : 'Zeilen'} · {tabelle.spalten.length}{' '}
                  {tabelle.spalten.length === 1 ? 'Spalte' : 'Spalten'}
                  {tabelle.blatt && ` · Blatt „${tabelle.blatt}“`}
                  <span className="sr-only"> · {groesseText(tabelle.dateiGroesse)}</span>
                </p>
              </div>
            </div>
            <button type="button" className="btn btn-still" onClick={andereDatei}>
              Andere Datei wählen
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            {tabelle.blaetter.length > 1 && (
              <div>
                <label htmlFor={f('blatt')} className="label">
                  Blatt
                </label>
                <select id={f('blatt')} name="blatt" defaultValue={tabelle.blatt ?? undefined} className="feld w-56 max-w-full">
                  {tabelle.blaetter.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label htmlFor={f('kopfzeile')} className="label">
                Kopfzeile
              </label>
              <input
                id={f('kopfzeile')}
                name="kopfzeile"
                type="number"
                inputMode="numeric"
                min={1}
                max={IMPORT_MAX_KOPFZEILE}
                defaultValue={tabelle.kopfzeile}
                aria-invalid={state.feldfehler?.kopfzeile?.length ? true : undefined}
                aria-describedby={state.feldfehler?.kopfzeile?.length ? fehlerId('kopfzeile') : undefined}
                className="feld w-36"
              />
            </div>
            <AbsendenButton pending={pending} art="sekundaer" name="_aktion" value="neu">
              Neu lesen
            </AbsendenButton>
          </div>
          <FeldFehler state={state} feld="kopfzeile" />
          <FeldFehler state={state} feld="blatt" />
          {/* Fehler beim Neu-Lesen (Ablagefläche ist ausgeblendet). */}
          <FeldFehler state={state} feld="datei" />

          <MiniTabelle tabelle={tabelle} />

          <div className="flex justify-end">
            <button type="button" className="btn btn-primaer" onClick={onWeiter} disabled={pending}>
              Weiter zur Zuordnung
            </button>
          </div>
        </section>
      )}
    </form>
  );
}
