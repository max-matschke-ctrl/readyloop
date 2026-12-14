import type { Metadata } from 'next';
import { AppHeader } from '@/components/AppHeader';
import { EigeneVorschlaegeListe } from '@/components/EigeneVorschlaegeListe';
import { GeraetVorschlagenForm } from '@/components/GeraetVorschlagenForm';
import { Leerzustand } from '@/components/Leerzustand';
import { Seitenkopf } from '@/components/Seitenkopf';
import { can } from '@/domain/rechte';
import { erfordereSitzung, listeBereicheFuerVorschlag, listeGeraetVorschlaege } from '@/server/data';

export const metadata: Metadata = { title: 'Gerät vorschlagen' };
export const dynamic = 'force-dynamic';

/**
 * Gerät vorschlagen (Mitarbeiter, Verantwortlicher, Admin). Handy zuerst: schmale Spalte, ein Foto optional.
 * Die Liste zeigt nur die eigenen Vorschläge (der Server filtert). Fristen erscheinen hier nirgends.
 */
export default async function GeraetVorschlagenSeite() {
  const sitzung = await erfordereSitzung('geraet.vorschlagen');
  const [bereiche, eigene] = await Promise.all([listeBereicheFuerVorschlag(), listeGeraetVorschlaege()]);
  const imBuero = can(sitzung.rolle, 'geraet.lesen') && sitzung.rolle !== 'pruefer';
  const zurueck = imBuero ? '/geraete' : '/meine-geraete';
  const zurueckLabel = imBuero ? 'Zu den Geräten' : 'Zu Meine Geräte';
  const meine = eigene.filter((v) => v.vorgeschlagenVon === sitzung.benutzer.id);

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv={imBuero ? 'geraete' : 'meine_geraete'} />
      <main className="mx-auto max-w-[40rem] space-y-8 px-4 py-6 md:px-6">
        <Seitenkopf
          pfad={[{ label: imBuero ? 'Geräte' : 'Meine Geräte', href: zurueck }, { label: 'Gerät vorschlagen' }]}
          titel="Gerät vorschlagen"
          kontext="Fehlt ein Gerät in Readyloop? Schlagen Sie es vor. Der Verantwortliche legt es danach an."
        />
        {bereiche.length === 0 ? (
          <Leerzustand art="fehler" titel="Kein Bereich verfügbar." text="Geräte gehören immer zu einem Bereich. Bitten Sie den Admin, einen Bereich anzulegen." />
        ) : (
          <GeraetVorschlagenForm bereiche={bereiche} zurueck={zurueck} zurueckLabel={zurueckLabel} />
        )}
        <section aria-labelledby="eigene-vorschlaege" className="space-y-3">
          <h2 id="eigene-vorschlaege" className="text-xl font-semibold leading-7 text-ink">
            Meine Vorschläge ({meine.length})
          </h2>
          <EigeneVorschlaegeListe vorschlaege={meine} bereiche={bereiche} titelId="eigene-vorschlaege" />
        </section>
      </main>
    </>
  );
}
