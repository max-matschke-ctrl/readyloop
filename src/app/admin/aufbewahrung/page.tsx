import type { Metadata } from 'next';
import { AppHeader } from '@/components/AppHeader';
import { AufbewahrungForm } from '@/components/AufbewahrungForm';
import { Meldung } from '@/components/Meldung';
import { Seitenkopf } from '@/components/Seitenkopf';
import { VerwaltungNav } from '@/components/VerwaltungNav';
import { tagVon } from '@/components/format';
import { AUFBEWAHRUNG_HINWEIS } from '@/domain/types';
import { erfordereSitzung, holeAufbewahrung, holeKiStatus } from '@/server/data';

export const metadata: Metadata = { title: 'Aufbewahrung' };

/** FE-39 (F-82, DS4 §8.30): nur aufbewahrung.einstellen (ADM), sonst 404. Speichern prüft der Server. */
export default async function AufbewahrungSeite() {
  const sitzung = await erfordereSitzung('aufbewahrung.einstellen');
  const [einstellung, kiStatus] = await Promise.all([holeAufbewahrung(), holeKiStatus()]);

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv="verwaltung" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-6 xl:px-8">
        <div className="space-y-4">
          <Seitenkopf pfad={[]} titel="Verwaltung" />
          <VerwaltungNav aktiv="aufbewahrung" zeigeKi={kiStatus !== null} />
        </div>
        <section aria-labelledby="aufbewahrung-titel" className="max-w-[48rem] space-y-4">
          <div className="space-y-1">
            <h2 id="aufbewahrung-titel" className="text-xl font-semibold leading-7">
              Aufbewahrung von Nachweisen
            </h2>
            <p className="text-sm text-steel">
              {einstellung.geaendertAm ? (
                <>
                  Eingestellt am <span className="font-mono tabular-nums">{tagVon(einstellung.geaendertAm)}</span>
                  {einstellung.geaendertVonName && <> von {einstellung.geaendertVonName}</>}
                </>
              ) : (
                'Standard'
              )}
            </p>
          </div>
          <Meldung art="hinweis" className="max-w-prose">
            <span className="font-normal">{AUFBEWAHRUNG_HINWEIS}</span>
          </Meldung>
          <AufbewahrungForm jahre={einstellung.jahre} />
        </section>
      </main>
    </>
  );
}
