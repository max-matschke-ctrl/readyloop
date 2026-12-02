import { ChevronDown, FileText } from 'lucide-react';
import { DOKUMENT_MAX_JE_GERAET, type GeraetDokument } from '@/domain/types';
import { AkteMeldungsBereich } from './AkteMeldung';
import { DokumentHochladenForm } from './DokumentHochladenForm';
import { Leerzustand } from './Leerzustand';
import { groesseText } from './dokument-hilfen';
import { tagVon } from './format';

interface Props {
  geraetId: string;
  dokumente: GeraetDokument[];
  /** detail.darfDokumentHochladen (geraet.bearbeiten + Geltungsbereich, nicht ausgemustert). */
  darfHochladen: boolean;
  hostingGrenze: boolean;
  titelKlasse: string;
  abschnittKlasse: string;
}

/**
 * Betriebsanleitung in der Akte (F-84, DS4 §6.44): Tabelle wie NachweisListe, neueste zuerst; darunter der Upload
 * als Disclosure (nur mit Recht). Kein Löschen, kein „ersetzt“, keine Vorschau. Die Route prüft das Leserecht.
 */
export function DokumenteAbschnitt({ geraetId, dokumente, darfHochladen, hostingGrenze, titelKlasse, abschnittKlasse }: Props) {
  const grenzeErreicht = dokumente.length >= DOKUMENT_MAX_JE_GERAET;
  return (
    <section id="betriebsanleitung" aria-labelledby="betriebsanleitung-titel" className={abschnittKlasse}>
      <h2 id="betriebsanleitung-titel" className={titelKlasse}>
        Betriebsanleitung
      </h2>
      <p className="max-w-prose text-sm text-steel">
        Prüffristen aus der Anleitung wirken nur, wenn sie an der Prüfart als Herstellerfrist eingetragen und freigegeben
        sind.
      </p>
      <AkteMeldungsBereich className="mb-3">
        <div className="space-y-3">
          {dokumente.length === 0 ? (
            <Leerzustand
              art="leer"
              ebene="h3"
              titel="Noch keine Betriebsanleitung."
              text={
                darfHochladen
                  ? 'Laden Sie die Anleitung des Herstellers als PDF hoch.'
                  : 'Die Anleitung lädt der Verantwortliche des Bereichs hoch.'
              }
            />
          ) : (
            <DokumentTabelle dokumente={dokumente} />
          )}
          {darfHochladen &&
            (grenzeErreicht ? (
              <p className="text-sm text-steel">Höchstens {DOKUMENT_MAX_JE_GERAET} Dokumente je Gerät. Die Grenze ist erreicht.</p>
            ) : (
              <details className="karte group">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                  Betriebsanleitung hochladen
                  <ChevronDown aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0 group-open:rotate-180" />
                </summary>
                <div className="px-4 pb-4 pt-1">
                  <DokumentHochladenForm geraetId={geraetId} hostingGrenze={hostingGrenze} />
                </div>
              </details>
            ))}
        </div>
      </AkteMeldungsBereich>
    </section>
  );
}

function DokumentTabelle({ dokumente }: { dokumente: GeraetDokument[] }) {
  return (
    <div className="karte relative">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <caption className="sr-only">Betriebsanleitungen, neueste zuerst</caption>
        <thead className="text-left">
          <tr className="[&>th]:h-12 [&>th]:border-b [&>th]:border-steel-200 [&>th]:bg-steel-50 [&>th]:px-3 [&>th]:font-medium [&>th]:text-ink">
            <th scope="col">Titel</th>
            <th scope="col" className="hidden text-right sm:table-cell">
              Größe
            </th>
            <th scope="col" className="hidden sm:table-cell">
              Hochgeladen
            </th>
            <th scope="col">
              <span className="sr-only">Dokument</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {dokumente.map((d) => (
            <tr key={d.id} className="align-top [&:not(:last-child)>td]:border-b [&>td]:border-steel-200 [&>td]:px-3 [&>td]:py-3">
              <td className="min-w-0 [overflow-wrap:anywhere]">
                <span className="font-medium text-ink">{d.titel}</span>
                <span className="block font-mono text-xs text-steel">{d.dateiname}</span>
                {/* Unter 640 px: Größe und Hochgeladen als feine Zeile unter dem Titel. */}
                <span className="block text-xs text-steel sm:hidden">
                  <span className="tabular-nums">{groesseText(d.groesse)}</span> ·{' '}
                  <span className="font-mono tabular-nums">{tagVon(d.hochgeladenAm)}</span> · {d.hochgeladenVonName}
                </span>
              </td>
              <td className="hidden whitespace-nowrap text-right tabular-nums sm:table-cell">{groesseText(d.groesse)}</td>
              <td className="hidden sm:table-cell">
                <span className="block font-mono tabular-nums">{tagVon(d.hochgeladenAm)}</span>
                <span className="block text-xs text-steel">{d.hochgeladenVonName}</span>
              </td>
              <td className="text-right sm:text-left">
                <a
                  href={`/api/dokumente/${d.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FileText aria-hidden="true" size={16} strokeWidth={1.75} />
                  PDF öffnen<span className="sr-only">: {d.dateiname} (öffnet in neuem Fenster)</span>
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
