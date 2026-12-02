import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppHeader } from '@/components/AppHeader';
import { Meldung } from '@/components/Meldung';
import { Seitenkopf } from '@/components/Seitenkopf';
import { StammdatenForm } from '@/components/StammdatenForm';
import { erfordereSitzung, heute, holeGeraetDetail } from '@/server/data';

export const metadata: Metadata = { title: 'Stammdaten bearbeiten' };

/**
 * FE-37 (F-83, DS4 §6.43): geraet.bearbeiten + Geltungsbereich, nicht ausgemustert; sonst 404.
 * darfAusmustern ist genau diese Bedingung (BE-54). Speichern prüft der Server erneut.
 */
export default async function StammdatenSeite({ params }: { params: Promise<{ id: string }> }) {
  const sitzung = await erfordereSitzung('geraet.bearbeiten');
  const { id } = await params;
  const detail = await holeGeraetDetail(id);
  if (!detail || !detail.darfAusmustern || detail.geraet.betriebsstatus === 'ausgemustert') notFound();
  const { geraet, bereich } = detail;

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv="geraete" />
      <main className="mx-auto max-w-[40rem] space-y-6 px-4 py-6 md:px-6">
        <Seitenkopf
          pfad={[
            { label: 'Geräte', href: '/geraete' },
            { label: geraet.bezeichnung, href: `/geraete/${geraet.id}` },
            { label: 'Stammdaten bearbeiten' },
          ]}
          titel="Stammdaten bearbeiten"
          kontext={
            <>
              {geraet.bezeichnung}
              {geraet.inventarnummer && (
                <>
                  {' · '}
                  <span className="font-mono">{geraet.inventarnummer}</span>
                </>
              )}
              {' · '}
              {bereich.name}
            </>
          }
        />
        <Meldung art="hinweis" text="Bereich (über „Verschieben“ in der Akte), Betriebsstatus, Gerätegruppe und Prüfarten.">
          Nicht hier änderbar:
        </Meldung>
        <StammdatenForm
          geraet={geraet}
          bereichEinsatzort={bereich.einsatzort}
          offeneUebernahme={detail.nutzung?.uebernahme != null || detail.folgen.uebernahmeBeenden}
          aktuellesJahr={Number(heute().slice(0, 4))}
        />
      </main>
    </>
  );
}
