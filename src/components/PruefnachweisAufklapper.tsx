import { PRUEF_ERGEBNIS_LABEL, type GeraeteKategorie, type OeffentlichePruefart } from '@/domain/types';
import { datum } from './format';

interface Props {
  pruefarten: OeffentlichePruefart[];
  kategorie: GeraeteKategorie;
  hersteller: string | null;
  typ: string | null;
}

const KEINE_PRUEFUNG = 'Keine Prüfung in Readyloop erfasst';

/**
 * Prüfnachweis eingeklappt (DS+ §6.35, F-47): <details> ohne open, ohne JavaScript bedienbar.
 * Je Prüfart Bezeichnung, letzte Prüfung mit Ergebnis (Text, ohne Marke und Farbe) und Prüfer.
 * Nicht hier: Frist, Quelle, Stufe, Fundstelle, Herkunft, Status, Plakette.
 */
export function PruefnachweisAufklapper({ pruefarten, kategorie, hersteller, typ }: Props) {
  const titel = kategorie === 'wechselnd' ? 'Nachweis der letzten Prüfung' : 'Prüfnachweis';
  const mitStammdaten = hersteller !== null || typ !== null;

  return (
    <details className="group karte overflow-hidden">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-base font-medium text-ink hover:bg-steel-50 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="text-steel transition-transform duration-[var(--dauer-mittel)] group-open:rotate-90">
          ▸
        </span>
        {titel}
      </summary>

      <div className="divide-y divide-steel-200 border-t border-steel-200 px-4">
        {pruefarten.length === 0 ? (
          <p className="py-4 text-base text-ink">{KEINE_PRUEFUNG}</p>
        ) : (
          pruefarten.map((p, i) => (
            <section key={`${p.bezeichnung}-${i}`} className="space-y-1 py-4">
              {/* Unter der h1 der QR-Seite: h2 im Stil h3 (17/600). */}
              <h2 className="font-sans text-[1.0625rem] font-semibold leading-6 tracking-normal text-ink [overflow-wrap:anywhere]">
                {p.bezeichnung}
              </h2>
              {p.letzterNachweis ? (
                <>
                  <p className="text-base text-ink">
                    Letzte Prüfung <span className="font-mono tabular-nums">{datum(p.letzterNachweis.pruefdatum)}</span>
                    {' · '}
                    {PRUEF_ERGEBNIS_LABEL[p.letzterNachweis.ergebnis]}
                  </p>
                  <p className="text-base text-ink">Prüfer: {p.letzterNachweis.prueferName}</p>
                </>
              ) : (
                <p className="text-base text-ink">{KEINE_PRUEFUNG}</p>
              )}
            </section>
          ))
        )}

        {mitStammdaten && (
          <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1 py-4">
            <dt className="text-sm text-steel">Hersteller</dt>
            <dd className="text-base text-ink [overflow-wrap:anywhere]">{hersteller ?? '–'}</dd>
            <dt className="text-sm text-steel">Typ</dt>
            <dd className="text-base text-ink [overflow-wrap:anywhere]">{typ ?? '–'}</dd>
          </dl>
        )}
      </div>
    </details>
  );
}
