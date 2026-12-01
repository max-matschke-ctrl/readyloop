import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppHeader } from '@/components/AppHeader';
import { IMPORT_QUELLE_TEXT, ImportGeraeteListe, importTitel } from '@/components/ImportProtokollListe';
import { Meldung } from '@/components/Meldung';
import { Seitenkopf } from '@/components/Seitenkopf';
import { zeitpunkt } from '@/components/format';
import { groesseText } from '@/components/import-hilfen';
import { can } from '@/domain/rechte';
import { erfordereSitzung, holeImportProtokoll } from '@/server/data';

export const metadata: Metadata = { title: 'Import-Protokoll' };

function Zeile({ titel, children, mono = false }: { titel: string; children: React.ReactNode; mono?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr] gap-x-3 py-1.5">
      <dt className="text-sm text-steel">{titel}</dt>
      <dd className={`min-w-0 [overflow-wrap:anywhere] ${mono ? 'font-mono' : ''}`}>{children}</dd>
    </div>
  );
}

/** §8.25: Protokoll eines Imports. Nicht vorhanden oder !darfImportSehen → 404 (Server liefert null). */
export default async function ImportProtokollSeite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sitzung = await erfordereSitzung();
  const protokoll = await holeImportProtokoll(id);
  if (!protokoll) notFound();
  const imp = protokoll.import;
  const darfVerlauf = can(sitzung.rolle, 'geraet.importieren');

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv="geraete" />
      <main className="mx-auto max-w-[72rem] space-y-6 px-4 py-6 md:px-6 xl:px-8">
        <Seitenkopf
          pfad={[
            { label: 'Geräte', href: '/geraete' },
            darfVerlauf ? { label: 'Importe', href: '/import/verlauf' } : { label: 'Importe' },
            { label: imp.dateiname },
          ]}
          titel={importTitel(imp)}
          kontext={`${imp.angelegt} ${imp.angelegt === 1 ? 'Gerät' : 'Geräte'} angelegt`}
        />

        <dl className="karte max-w-3xl divide-y divide-steel-100 px-4 py-2 text-sm">
          <Zeile titel="Datei" mono>
            {imp.dateiname}
          </Zeile>
          <Zeile titel="Typ und Größe">
            {imp.dateiTyp === 'xlsx' ? 'Excel (.xlsx)' : 'CSV (.csv)'}, {groesseText(imp.dateiGroesse)}
          </Zeile>
          <Zeile titel="Quelle">{IMPORT_QUELLE_TEXT[imp.quelle]}</Zeile>
          <Zeile titel="SHA-256">
            <span className="font-mono text-xs break-all">{imp.dateiSha256}</span>
          </Zeile>
          <Zeile titel="Von">{imp.erstelltVonName}</Zeile>
          <Zeile titel="Zeitpunkt" mono>
            <time dateTime={imp.erstelltAm}>{zeitpunkt(imp.erstelltAm)}</time>
          </Zeile>
          <Zeile titel="Zeilen gesamt">
            <span className="tabular-nums">{imp.zeilenGesamt}</span>
          </Zeile>
          <Zeile titel="Angelegt">
            <span className="tabular-nums">{imp.angelegt}</span>
          </Zeile>
        </dl>

        <Meldung
          art="hinweis"
          className="max-w-3xl"
          text={
            <p className="flex flex-wrap gap-x-4 gap-y-1">
              <Link href="/geraete?status=gbu" className="link">
                Geräte ohne Frist anzeigen
              </Link>
              <Link href="/etiketten" className="link">
                Etiketten drucken
              </Link>
            </p>
          }
        >
          Als Nächstes: Fristen freigeben.
        </Meldung>

        <section aria-labelledby="import-geraete" className="space-y-3">
          <h2 id="import-geraete" className="text-xl font-semibold leading-7 tracking-[-0.01em]">
            Angelegte Geräte
          </h2>
          <ImportGeraeteListe geraete={protokoll.geraete} />
        </section>
      </main>
    </>
  );
}
