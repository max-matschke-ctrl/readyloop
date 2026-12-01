import type { Metadata } from 'next';
import Link from 'next/link';
import { AppHeader } from '@/components/AppHeader';
import { ImportProtokollListe } from '@/components/ImportProtokollListe';
import { Leerzustand } from '@/components/Leerzustand';
import { Seitenkopf } from '@/components/Seitenkopf';
import { erfordereSitzung, listeImporte } from '@/server/data';

export const metadata: Metadata = { title: 'Frühere Importe' };

/** §8.25: ADM alle Importe der Organisation, VER nur eigene (Server). Ohne Recht → 404. */
export default async function ImportVerlaufSeite() {
  const sitzung = await erfordereSitzung('geraet.importieren');
  const importe = await listeImporte();

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv="geraete" />
      <main className="mx-auto max-w-[72rem] space-y-6 px-4 py-6 md:px-6 xl:px-8">
        <Seitenkopf
          pfad={[{ label: 'Geräte', href: '/geraete' }, { label: 'Importe' }]}
          titel="Frühere Importe"
          aktion={
            importe.length > 0 && (
              <Link href="/import" className="btn btn-sekundaer">
                Geräte importieren
              </Link>
            )
          }
        />
        {importe.length > 0 ? (
          <ImportProtokollListe importe={importe} />
        ) : (
          <Leerzustand
            art="leer"
            titel="Noch keine Importe."
            text="Importieren Sie Ihre Excel-Liste, statt jedes Gerät einzeln anzulegen."
            aktion={
              <Link href="/import" className="btn btn-primaer">
                Geräte importieren
              </Link>
            }
          />
        )}
      </main>
    </>
  );
}
