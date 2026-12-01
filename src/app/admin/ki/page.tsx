import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppHeader } from '@/components/AppHeader';
import { KiEinstellungForm } from '@/components/KiEinstellungForm';
import { Seitenkopf } from '@/components/Seitenkopf';
import { VerwaltungNav } from '@/components/VerwaltungNav';
import { erfordereSitzung, holeKiStatus } from '@/server/data';
import { KI_MELDUNG } from '@/server/dienste-ki';

export const metadata: Metadata = { title: 'KI-Import' };

/** §8.27 (FE-29): nur ki.einstellen und kiModus() !== null, sonst 404. Ein- und Ausschalten prüft der Server. */
export default async function KiSeite() {
  const sitzung = await erfordereSitzung('ki.einstellen');
  const status = await holeKiStatus();
  if (!status) notFound();

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv="verwaltung" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-6 xl:px-8">
        <div className="space-y-4">
          <Seitenkopf pfad={[]} titel="Verwaltung" />
          <VerwaltungNav aktiv="ki" zeigeKi />
        </div>
        <section aria-labelledby="ki-titel" className="max-w-[48rem] space-y-4">
          <h2 id="ki-titel" className="text-xl font-semibold leading-7">
            KI-Import
          </h2>
          <KiEinstellungForm status={status} betrieb={sitzung.organisation.name} limitText={KI_MELDUNG.limit} />
        </section>
      </main>
    </>
  );
}
