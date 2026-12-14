import type { Metadata } from 'next';
import Link from 'next/link';
import { AppHeader } from '@/components/AppHeader';
import { GeraetVorschlagStatus } from '@/components/GeraetVorschlagStatus';
import { Leerzustand } from '@/components/Leerzustand';
import { Seitenkopf } from '@/components/Seitenkopf';
import { zeitpunkt } from '@/components/format';
import type { Bereich, GeraetVorschlag } from '@/domain/types';
import { erfordereSitzung, listeBereiche, listeGeraetVorschlaege } from '@/server/data';

export const metadata: Metadata = { title: 'Geräte-Vorschläge' };
export const dynamic = 'force-dynamic';

function Zeilen({ liste, bereiche }: { liste: GeraetVorschlag[]; bereiche: Bereich[] }) {
  const bereichName = (id: string) => bereiche.find((b) => b.id === id)?.name ?? 'Unbekannter Bereich';
  return (
    <ul className="divide-y divide-steel-200 rounded-flaeche border border-steel-200 bg-white">
      {liste.map((v) => (
        <li key={v.id}>
          <Link
            href={`/geraete/vorschlaege/${v.id}`}
            className="flex min-h-14 flex-col gap-1 px-4 py-3 hover:bg-steel-50 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <span className="min-w-0">
              <span className="block font-medium text-ink [overflow-wrap:anywhere]">{v.bezeichnung}</span>
              <span className="block text-sm text-steel">
                {bereichName(v.bereichId)}, von {v.vorgeschlagenVonName}, {zeitpunkt(v.vorgeschlagenAm)}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              {v.foto && <span className="text-sm text-steel">mit Foto</span>}
              <GeraetVorschlagStatus status={v.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Büro: offene Vorschläge im eigenen Geltungsbereich, darunter die zuletzt entschiedenen. Ohne Recht: 404. */
export default async function GeraeteVorschlaegeSeite() {
  const sitzung = await erfordereSitzung('geraet.vorschlag.entscheiden');
  const [alle, bereiche] = await Promise.all([listeGeraetVorschlaege(), listeBereiche()]);
  const offen = alle.filter((v) => v.status === 'offen');
  const entschieden = alle.filter((v) => v.status !== 'offen').slice(0, 10);

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv="geraete" />
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 md:px-6 xl:px-8">
        <Seitenkopf
          pfad={[{ label: 'Geräte', href: '/geraete' }, { label: 'Vorschläge' }]}
          titel="Geräte-Vorschläge"
          kontext="Mitarbeiter schlagen Geräte vor. Nehmen Sie einen Vorschlag an, entsteht das Gerät. Prüffristen legen Sie danach fest."
        />
        <section aria-labelledby="offene-vorschlaege" className="space-y-3">
          <h2 id="offene-vorschlaege" className="text-xl font-semibold leading-7 text-ink">
            Offen ({offen.length})
          </h2>
          {offen.length === 0 ? (
            <Leerzustand art="erledigt" ebene="h3" titel="Keine offenen Vorschläge." text="Neue Vorschläge erscheinen hier und als Zahl an „Geräte“." />
          ) : (
            <Zeilen liste={offen} bereiche={bereiche} />
          )}
        </section>
        {entschieden.length > 0 && (
          <section aria-labelledby="entschiedene-vorschlaege" className="space-y-3">
            <h2 id="entschiedene-vorschlaege" className="text-xl font-semibold leading-7 text-ink">
              Zuletzt entschieden
            </h2>
            <Zeilen liste={entschieden} bereiche={bereiche} />
          </section>
        )}
      </main>
    </>
  );
}
