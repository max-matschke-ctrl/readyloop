'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Download, Printer } from 'lucide-react';
import { EXPORT_STICHTAG_UNGUELTIG, EXPORT_STICHTAG_ZUKUNFT, EXPORT_STICHTAG_ZU_ALT } from '@/domain/export';
import type { ActionState, ExportKontext } from '@/domain/types';
import {
  BERICHT_URL,
  EXCEL_URL,
  EXPORT_FEHLGESCHLAGEN,
  dateinameAusDisposition,
  exportQuery,
  feldfehlerAusAntwort,
  zahlText,
  type ExportVorbelegung,
  type Feldfehler,
} from './export-hilfen';
import { Fehleruebersicht, FeldFehler, fehlerId } from './formular';
import { ExportZip } from './ExportZip';
import { Meldung } from './Meldung';
import { PlaketteGlyph } from './PlaketteGlyph';

interface Props {
  kontext: ExportKontext;
  vorbelegung: ExportVorbelegung;
  /** Feldfehler aus ungültigen searchParams (z. B. Stichtag morgen per URL). */
  feldfehler?: Feldfehler;
}

const ZEITRAUM_FEHLER = 'Bitte ein Startdatum vor dem Stichtag angeben.';

const FELD_LABEL: Record<string, { id: string; label: string }> = {
  stichtag: { id: 'export-stichtag', label: 'Stichtag' },
  bereich: { id: 'export-bereiche', label: 'Bereiche' },
  von: { id: 'export-von', label: 'Alle Nachweise ab' },
  nachweise: { id: 'export-nachweise-letzte', label: 'Nachweise im ZIP' },
};

function pruefeEingaben(form: HTMLFormElement, kontext: ExportKontext): Feldfehler {
  const fehler: Feldfehler = {};
  const stichtag = form.elements.namedItem('stichtag');
  if (stichtag instanceof HTMLInputElement) {
    const v = stichtag.value;
    if (!v || stichtag.validity.badInput) fehler.stichtag = [EXPORT_STICHTAG_UNGUELTIG];
    else if (v > kontext.heute) fehler.stichtag = [EXPORT_STICHTAG_ZUKUNFT];
    else if (v < kontext.minStichtag) fehler.stichtag = [EXPORT_STICHTAG_ZU_ALT];
  }
  const zeitraum = form.querySelector<HTMLInputElement>('input[name="nachweise"][value="zeitraum"]');
  const von = form.elements.namedItem('von');
  if (zeitraum?.checked && von instanceof HTMLInputElement) {
    const st = stichtag instanceof HTMLInputElement ? stichtag.value : '';
    if (!von.value || (st && von.value > st)) fehler.von = [ZEITRAUM_FEHLER];
  }
  return fehler;
}

type ExcelZustand =
  | { art: 'bereit' }
  | { art: 'laedt' }
  | { art: 'fertig'; dateiname: string }
  | { art: 'fehler'; meldung: string };

const auswahl =
  'size-5 shrink-0 accent-steel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-steel';

/**
 * Export-Formular (§6.40, FE-32): ein GET-Formular mit den Feldern aus exportAuswahlSchema.
 * Ohne JavaScript: „Excel herunterladen“ sendet an /api/export/xlsx, „Bericht öffnen“ an /export/bericht im neuen Tab.
 * Mit JavaScript lädt Excel per fetch (Busy-Zustand, Dateiname, Feldfehler aus 400 statt JSON-Seite).
 * Rechte, Geltungsbereich und Grenzen prüft der Server; die Prüfung hier ist nur Komfort.
 */
export function ExportFormular({ kontext, vorbelegung, feldfehler: startFehler = {} }: Props) {
  const [fehler, setFehler] = useState<Feldfehler>(startFehler);
  const [excel, setExcel] = useState<ExcelZustand>({ art: 'bereit' });
  const [hydriert, setHydriert] = useState(false);
  const [zipAktiv, setZipAktiv] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const meldungRef = useRef<HTMLDivElement>(null);
  const hilfeStichtag = useId();
  useEffect(() => setHydriert(true), []);

  useEffect(() => {
    if (excel.art === 'fertig' || excel.art === 'fehler') meldungRef.current?.focus();
  }, [excel]);

  const bereiche = [...kontext.bereiche].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const gewaehlt = new Set(vorbelegung.bereichIds);
  const state: ActionState = { status: Object.keys(fehler).length > 0 ? 'fehler' : 'idle', feldfehler: fehler };
  const hat = (feld: string) => Boolean(fehler[feld]?.length);
  const beschrieben = (feld: string, ...ids: string[]) =>
    [...ids, hat(feld) ? fehlerId(feld) : undefined].filter(Boolean).join(' ') || undefined;

  const ladeExcel = async (form: HTMLFormElement) => {
    setExcel({ art: 'laedt' });
    try {
      const antwort = await fetch(`${EXCEL_URL}?${exportQuery(new FormData(form).entries())}`, {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (antwort.ok) {
        const blob = await antwort.blob();
        const dateiname = dateinameAusDisposition(antwort.headers.get('Content-Disposition')) ?? 'readyloop-pruefstand.xlsx';
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = dateiname;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setExcel({ art: 'fertig', dateiname });
        return;
      }
      const json: unknown = await antwort.json().catch(() => null);
      if (antwort.status === 400) {
        const ff = feldfehlerAusAntwort(json);
        if (Object.keys(ff).length > 0) {
          setFehler(ff);
          setExcel({ art: 'bereit' });
          if (Object.keys(ff).length === 1) {
            const ziel = FELD_LABEL[Object.keys(ff)[0]!]?.id;
            if (ziel) document.getElementById(ziel)?.focus();
          }
          return;
        }
      }
      const meldung = (json as { meldung?: unknown } | null)?.meldung;
      setExcel({ art: 'fehler', meldung: typeof meldung === 'string' && meldung ? meldung : EXPORT_FEHLGESCHLAGEN });
    } catch {
      setExcel({ art: 'fehler', meldung: EXPORT_FEHLGESCHLAGEN });
    }
  };

  /** Formular prüfen (wie beim Absenden) und Abfrage für das ZIP-Manifest liefern; null bei Feldfehlern. */
  const zipAuswahl = (): string | null => {
    const form = formRef.current;
    if (!form) return null;
    const neu = pruefeEingaben(form, kontext);
    setFehler(neu);
    if (Object.keys(neu).length > 0) {
      if (Object.keys(neu).length === 1) document.getElementById(FELD_LABEL[Object.keys(neu)[0]!]!.id)?.focus();
      return null;
    }
    return exportQuery(new FormData(form).entries());
  };

  const zipFeldfehler = (ff: Feldfehler) => {
    setFehler(ff);
    if (Object.keys(ff).length === 1) {
      const ziel = FELD_LABEL[Object.keys(ff)[0]!]?.id;
      if (ziel) document.getElementById(ziel)?.focus();
    }
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const neu = pruefeEingaben(form, kontext);
    if (Object.keys(neu).length > 0) {
      e.preventDefault();
      setFehler(neu);
      if (Object.keys(neu).length === 1) document.getElementById(FELD_LABEL[Object.keys(neu)[0]!]!.id)?.focus();
      return;
    }
    setFehler({});
    // Bericht: normales Absenden in einen neuen Tab (E-16). Excel (auch Enter im Feld): per fetch.
    if (submitter?.dataset.format === 'bericht') return;
    e.preventDefault();
    if (excel.art === 'laedt' || zipAktiv) return;
    void ladeExcel(form);
  };

  const laedt = excel.art === 'laedt';

  return (
    <form ref={formRef} method="get" action={EXCEL_URL} onSubmit={onSubmit} noValidate={hydriert} className="space-y-6">
      <Fehleruebersicht state={state} felder={FELD_LABEL} />

      <fieldset disabled={zipAktiv} className="karte space-y-2 p-4">
        <legend className="float-left mb-1 w-full font-semibold">Stichtag</legend>
        <p id={hilfeStichtag} className="clear-left text-xs text-steel">
          Stand am Ende dieses Tages. Bis zu 10 Jahre zurück.
        </p>
        <label htmlFor="export-stichtag" className="sr-only">
          Stichtag
        </label>
        <input
          id="export-stichtag"
          type="date"
          name="stichtag"
          required
          min={kontext.minStichtag}
          max={kontext.heute}
          defaultValue={vorbelegung.stichtag}
          aria-invalid={hat('stichtag') || undefined}
          aria-describedby={beschrieben('stichtag', hilfeStichtag)}
          className="feld max-w-48 font-mono tabular-nums"
        />
        <FeldFehler state={state} feld="stichtag" />
        <p className="flex items-start gap-2 pt-1 text-sm text-steel">
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-steel font-display text-[0.625rem] font-bold leading-none"
          >
            i
          </span>
          <span>
            Liegt der Stichtag in der Vergangenheit, rekonstruiert Readyloop den Stand aus den erfassten Daten. Die Grenzen
            stehen im Export.
          </span>
        </p>
      </fieldset>

      <fieldset
        id="export-bereiche"
        tabIndex={-1}
        disabled={zipAktiv}
        className="karte space-y-2 p-4"
        aria-invalid={hat('bereich') || undefined}
        aria-describedby={hat('bereich') ? fehlerId('bereich') : undefined}
      >
        <legend className="float-left mb-1 w-full font-semibold">{bereiche.length === 1 ? 'Bereich' : 'Bereiche'}</legend>
        {bereiche.length === 1 ? (
          // VER mit einem Bereich: kein bereich-Feld (leer = alle im Geltungsbereich, §6.40).
          <p className="clear-left text-sm text-ink">Bereich: {bereiche[0]!.name}</p>
        ) : (
          <>
            <p className="clear-left text-xs text-steel">Ohne Auswahl: alle Bereiche, für die Sie zuständig sind.</p>
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {bereiche.map((b) => (
                <li key={b.id}>
                  <label className="flex min-h-10 cursor-pointer items-center gap-3">
                    <input type="checkbox" name="bereich" value={b.id} defaultChecked={gewaehlt.has(b.id)} className={auswahl} />
                    <span className="[overflow-wrap:anywhere]">{b.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
        <FeldFehler state={state} feld="bereich" />
        <div className="border-t border-steel-200 pt-2">
          <label className="flex min-h-10 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              name="ausgemustert"
              value="1"
              defaultChecked={vorbelegung.mitAusgemusterten}
              aria-describedby="export-ausgemustert-hilfe"
              className={auswahl}
            />
            Ausgemusterte Geräte einschließen
          </label>
          <p id="export-ausgemustert-hilfe" className="ml-8 text-xs text-steel">
            Mit Datum der Ausmusterung und Aufbewahrungsfrist.
          </p>
        </div>
      </fieldset>

      <fieldset disabled={zipAktiv} className="group/nachweise karte space-y-2 p-4">
        <legend className="float-left mb-1 w-full font-semibold">Nachweise im ZIP</legend>
        <p className="clear-left text-xs text-steel">
          Gilt nur für das ZIP. Excel und Bericht nennen je Prüfart den letzten Nachweis.
        </p>
        <div>
          <label className="flex min-h-10 cursor-pointer items-center gap-3">
            <input
              id="export-nachweise-letzte"
              type="radio"
              name="nachweise"
              value="letzte"
              defaultChecked={vorbelegung.nachweise === 'letzte'}
              className={auswahl}
            />
            Letzte Nachweise je Prüfart
          </label>
          <label className="flex min-h-10 cursor-pointer items-center gap-3">
            <input
              type="radio"
              name="nachweise"
              value="zeitraum"
              defaultChecked={vorbelegung.nachweise === 'zeitraum'}
              className={auswahl}
            />
            Alle Nachweise ab
          </label>
          {/* Ohne JavaScript immer sichtbar; mit :has() ausgeblendet, solange „Letzte“ gewählt ist (§6.25). */}
          <div className="ml-8 group-has-[input[value=letzte]:checked]/nachweise:hidden">
            <label htmlFor="export-von" className="sr-only">
              Alle Nachweise ab
            </label>
            <input
              id="export-von"
              type="date"
              name="von"
              min={kontext.minStichtag}
              max={kontext.heute}
              defaultValue={vorbelegung.von ?? undefined}
              aria-invalid={hat('von') || undefined}
              aria-describedby={beschrieben('von')}
              className="feld max-w-48 font-mono tabular-nums"
            />
            <FeldFehler state={state} feld="von" />
          </div>
        </div>
      </fieldset>

      <section aria-labelledby="export-formate" className="space-y-3">
        <h2 id="export-formate" className="text-xl font-semibold leading-7">
          Exportieren
        </h2>
        <ul className="karte divide-y divide-steel-200">
          <li className="space-y-2 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                formAction={EXCEL_URL}
                data-format="xlsx"
                disabled={laedt || zipAktiv}
                aria-busy={laedt || undefined}
                className="btn btn-primaer"
              >
                {laedt ? (
                  <PlaketteGlyph groesse={20} ton="weiss" className="animate-spin [animation-duration:1.2s]" />
                ) : (
                  <Download aria-hidden="true" size={16} strokeWidth={1.75} />
                )}
                Excel herunterladen
              </button>
              <span role="status" className="text-sm text-steel">
                {laedt ? 'Excel wird erstellt …' : ''}
              </span>
            </div>
            <p className="text-sm text-steel">
              Vier Blätter: Info, Prüfungen, Offene Mängel, Nachweise.{' '}
              <span className="tabular-nums">Bis {zahlText(kontext.grenzen.xlsxZeilen)} Prüfungen.</span>
            </p>
            <div ref={meldungRef} tabIndex={-1} aria-live="polite" className="focus-visible:outline-2">
              {excel.art === 'fertig' && (
                <Meldung art="erfolg" live={false}>
                  Excel heruntergeladen: <span className="font-mono font-normal [overflow-wrap:anywhere]">{excel.dateiname}</span>
                </Meldung>
              )}
              {excel.art === 'fehler' && (
                <Meldung art="fehler" live={false}>
                  {excel.meldung}
                </Meldung>
              )}
            </div>
          </li>
          <li className="space-y-2 p-4">
            <button
              type="submit"
              formAction={BERICHT_URL}
              formTarget="_blank"
              data-format="bericht"
              disabled={zipAktiv}
              className="btn btn-sekundaer"
            >
              <Printer aria-hidden="true" size={16} strokeWidth={1.75} />
              Bericht öffnen (neuer Tab)
            </button>
            <p className="text-sm text-steel">
              Druckfertiger Prüfbericht für die Besichtigung. Als PDF über „Drucken → Als PDF speichern“.{' '}
              <span className="tabular-nums">Bis {zahlText(kontext.grenzen.berichtZeilen)} Prüfungen.</span>
            </p>
          </li>
          <li className="space-y-2 p-4">
            {/* FE-34: ohne JavaScript rendert ExportZip nur die Zeile „(benötigt JavaScript)“, mit JavaScript den Knopf (§6.40). */}
            <ExportZip
              auswahl={zipAuswahl}
              onAktiv={setZipAktiv}
              onFeldfehler={zipFeldfehler}
              maxBytes={kontext.grenzen.zipBytes}
              erklaerung={
                <p className="text-sm text-steel">
                  Excel und Nachweis-PDFs in einer Datei, mit Prüfsummen. Entsteht in Ihrem Browser.{' '}
                  <span className="tabular-nums">
                    Bis {zahlText(kontext.grenzen.zipDateien)} PDFs und{' '}
                    {zahlText(Math.round(kontext.grenzen.zipBytes / (1024 * 1024)))} MB.
                  </span>
                </p>
              }
            />
          </li>
        </ul>
      </section>

      <Meldung art="hinweis" text="Jeder Export wird mit Stichtag und Bereichen im Verlauf protokolliert.">
        Fristen erscheinen immer mit Quelle und Stufe.
      </Meldung>
    </form>
  );
}
