import type { Metadata } from 'next';
import Link from 'next/link';
import { AppHeader } from '@/components/AppHeader';
import { ImportAssistent } from '@/components/ImportAssistent';
import { Leerzustand } from '@/components/Leerzustand';
import { Seitenkopf } from '@/components/Seitenkopf';
import { erfordereSitzung, holeImportKontext } from '@/server/data';
import { KI_MELDUNG } from '@/server/dienste-ki';

export const metadata: Metadata = { title: 'Geräte importieren' };

/** I4b: KI-Aufrufe brechen nach KI_ZEITLIMIT_MS (45 s) ab; 60 s lassen Puffer für Lesen, Prüfen und Signieren. */
export const maxDuration = 60;

/** Server-Texte, die im Assistenten als Warnung erscheinen: Es gibt einen Weg ohne KI (§6.39). */
const KI_WARN_TEXTE = [KI_MELDUNG.limit, KI_MELDUNG.nichtVerfuegbar, KI_MELDUNG.pdfOhneText, KI_MELDUNG.keineGeraete, KI_MELDUNG.nichtEingeschaltet];

/** §8.24: Import-Assistent. Ohne Recht geraet.importieren → 404 (erfordereSitzung). */
export default async function ImportSeite() {
  const sitzung = await erfordereSitzung('geraet.importieren');
  const kontext = await holeImportKontext();

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv="geraete" />
      <main className="mx-auto max-w-[72rem] space-y-6 px-4 py-6 md:px-6 xl:px-8">
        <Seitenkopf
          pfad={[{ label: 'Geräte', href: '/geraete' }, { label: 'Importieren' }]}
          titel="Geräte importieren"
          kontext="Legen Sie viele Geräte auf einmal an. Nichts wird ohne Ihre Bestätigung gespeichert."
          aktion={
            <Link href="/import/verlauf" className="btn btn-still">
              Frühere Importe
            </Link>
          }
        />
        {kontext.eingerichtet ? (
          <ImportAssistent kontext={kontext} kiWarnTexte={kontext.ki?.verfuegbar ? KI_WARN_TEXTE : []} />
        ) : (
          <Leerzustand
            art="fehler"
            titel="Import ist nicht eingerichtet."
            text="Die Administration muss den Import zuerst einrichten. Einzelne Geräte können Sie weiter anlegen."
            aktion={
              <Link href="/geraete/neu" className="btn btn-sekundaer">
                Gerät anlegen
              </Link>
            }
          />
        )}
      </main>
    </>
  );
}
