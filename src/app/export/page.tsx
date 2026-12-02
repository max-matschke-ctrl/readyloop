import type { Metadata } from 'next';
import { AppHeader } from '@/components/AppHeader';
import { ExportFormular } from '@/components/ExportFormular';
import { vorbelegungAus, type SuchParams } from '@/components/export-hilfen';
import { Leerzustand } from '@/components/Leerzustand';
import { Seitenkopf } from '@/components/Seitenkopf';
import { erfordereSitzung, holeExportKontext } from '@/server/data';

export const metadata: Metadata = { title: 'Export' };
export const dynamic = 'force-dynamic';

/**
 * Export zum Stichtag (F-66, US-55, §8.28): Formular und drei Formate. Rechte (export.erstellen) und
 * Geltungsbereich prüfen Seite, Dienst und Routen serverseitig; die Navigation zeigt den Punkt nur passend an.
 * Kein <Link> auf den Bericht: ein Prefetch würde einen Export protokollieren (F-69).
 */
export default async function ExportSeite({ searchParams }: { searchParams: Promise<SuchParams> }) {
  const sitzung = await erfordereSitzung('export.erstellen');
  const [kontext, sp] = await Promise.all([holeExportKontext(), searchParams]);
  const { vorbelegung, feldfehler } = vorbelegungAus(sp, kontext);

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv="export" />
      <main className="mx-auto max-w-6xl px-4 py-6 md:px-6 xl:px-8">
        <div className="max-w-[48rem] space-y-6">
          <Seitenkopf pfad={[]} titel="Export" kontext="Prüfstand zum Stichtag für BG, Behörde oder Versicherer." />
          {kontext.bereiche.length === 0 ? (
            <Leerzustand
              art="leer"
              titel="Kein Bereich zugeordnet."
              text="Exportieren können Sie die Geräte Ihrer Bereiche. Bitten Sie den Admin, Ihnen einen Bereich zuzuordnen."
            />
          ) : (
            <ExportFormular kontext={kontext} vorbelegung={vorbelegung} feldfehler={feldfehler} />
          )}
        </div>
      </main>
    </>
  );
}
