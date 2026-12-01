import type { Metadata } from 'next';
import Link from 'next/link';
import { AppHeader } from '@/components/AppHeader';
import { ExportBericht } from '@/components/ExportBericht';
import { datum } from '@/components/format';
import { rueckwegZumExport, stichtagAusAdresse, type SuchParams } from '@/components/export-hilfen';
import { Meldung } from '@/components/Meldung';
import { Seitenkopf } from '@/components/Seitenkopf';
import { EXPORT_BERICHT_PDF_HINWEIS } from '@/domain/export';
import { erfordereSitzung, heute, holeExportBericht } from '@/server/data';
import { BerichtDrucken } from './BerichtDrucken';
import './bericht.css';

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<SuchParams> };

/**
 * Titel ohne Export-Aufruf (sonst zweites Protokoll, F-71): Betrieb aus der Sitzung, Stichtag aus der Adresse.
 * Der Browser druckt den Titel in die Kopfzeile (E-17).
 */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sitzung = await erfordereSitzung('export.erstellen');
  const sp = await searchParams;
  return {
    title: { absolute: `Prüfbericht ${sitzung.organisation.name} – Stichtag ${datum(stichtagAusAdresse(sp, heute()))}` },
    robots: { index: false, follow: false },
  };
}

/**
 * Prüfbericht als Druckseite (F-69, US-57, §8.29). Rechte, Geltungsbereich, Grenzen und Protokoll
 * (Format 'bericht') liegen im Dienst hinter holeExportBericht. Ohne App-Navigation (E-16); bei Fehlern
 * mit Kopfleiste, Meldung wörtlich und Rückweg mit denselben Parametern.
 */
export default async function BerichtSeite({ searchParams }: Props) {
  const sitzung = await erfordereSitzung('export.erstellen');
  const sp = await searchParams;
  const ergebnis = await holeExportBericht(sp);
  const zurueck = rueckwegZumExport(sp);

  if (!ergebnis.ok) {
    const feldfehler = Object.entries(ergebnis.feldfehler).filter(([, text]) => text);
    return (
      <>
        <AppHeader sitzung={sitzung} aktiv="export" />
        <main className="mx-auto max-w-6xl px-4 py-6 md:px-6 xl:px-8">
          <div className="max-w-[48rem] space-y-6">
            <Seitenkopf pfad={[{ label: 'Export', href: zurueck }, { label: 'Prüfbericht' }]} titel="Prüfbericht" />
            <Meldung
              art="fehler"
              text={
                feldfehler.length > 0 ? (
                  <ul className="mt-1 list-disc space-y-0.5 pl-5">
                    {feldfehler.map(([feld, text]) => (
                      <li key={feld}>{text}</li>
                    ))}
                  </ul>
                ) : undefined
              }
            >
              {ergebnis.meldung}
            </Meldung>
            <Link href={zurueck} className="btn btn-sekundaer">
              Zurück zum Export
            </Link>
          </div>
        </main>
      </>
    );
  }

  const stand = ergebnis.wert;
  return (
    <main>
      <div className="bildschirm-only sticky top-0 z-10 border-b border-steel-200 bg-white">
        <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 md:px-6 xl:px-8">
          <p className="min-h-10 flex-1 content-center font-display text-base font-semibold">
            Prüfbericht · Stichtag <span className="tabular-nums">{datum(stand.auswahl.stichtag)}</span>
          </p>
          <BerichtDrucken />
          <Link href={zurueck} className="btn btn-still">
            Zurück zum Export
          </Link>
        </div>
      </div>
      <div className="bildschirm-only mx-auto max-w-6xl px-4 pt-3 md:px-6 xl:px-8">
          <Meldung art="hinweis" className="max-w-prose">
            <span className="font-normal">
              {EXPORT_BERICHT_PDF_HINWEIS}. Im Druckdialog „Kopf- und Fußzeilen“ einschalten, dann stehen Titel und Seitenzahl
              auf jeder Seite.
            </span>
          </Meldung>
      </div>
      <div className="bericht-rahmen px-4">
        <ExportBericht stand={stand} />
      </div>
    </main>
  );
}
