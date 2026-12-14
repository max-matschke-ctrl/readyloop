import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppHeader } from '@/components/AppHeader';
import { GeraetAnlegenForm } from '@/components/GeraetAnlegenForm';
import { GeraetVorschlagAblehnenForm } from '@/components/GeraetVorschlagAblehnenForm';
import { GeraetVorschlagStatus } from '@/components/GeraetVorschlagStatus';
import { Meldung } from '@/components/Meldung';
import { Seitenkopf } from '@/components/Seitenkopf';
import { zeitpunkt } from '@/components/format';
import { erfordereSitzung, heute, holeGeraetVorschlag, listeBereiche, listeGeraetegruppen } from '@/server/data';

export const metadata: Metadata = { title: 'Geräte-Vorschlag' };
export const dynamic = 'force-dynamic';

function Zeile({ name, children, mono }: { name: string; children: React.ReactNode; mono?: boolean }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-x-3 py-1.5 sm:grid-cols-[10rem_1fr]">
      <dt className="text-sm text-steel">{name}</dt>
      <dd className={`min-w-0 text-base text-ink [overflow-wrap:anywhere] ${mono ? 'font-mono' : ''}`}>{children}</dd>
    </div>
  );
}

/** Vorschlag prüfen: Angaben und Foto, darunter Annehmen (Formular wie „Gerät anlegen“, vorbelegt) und Ablehnen. */
export default async function GeraetVorschlagSeite({ params }: { params: Promise<{ id: string }> }) {
  const sitzung = await erfordereSitzung('geraet.vorschlag.entscheiden');
  const { id } = await params;
  const treffer = await holeGeraetVorschlag(id);
  if (!treffer) notFound();
  const { vorschlag: v, darfEntscheiden } = treffer;
  const [bereiche, gruppen] = await Promise.all([listeBereiche(), darfEntscheiden ? listeGeraetegruppen() : Promise.resolve([])]);
  const bereichName = bereiche.find((b) => b.id === v.bereichId)?.name ?? 'Unbekannter Bereich';
  const fotoHref = `/api/geraet-vorschlaege/${v.id}/foto`;

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv="geraete" />
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 md:px-6 xl:px-8">
        <Seitenkopf
          pfad={[{ label: 'Geräte', href: '/geraete' }, { label: 'Vorschläge', href: '/geraete/vorschlaege' }, { label: v.bezeichnung }]}
          titel={v.bezeichnung}
          kontext={`Vorgeschlagen von ${v.vorgeschlagenVonName}, ${zeitpunkt(v.vorgeschlagenAm)}`}
        />

        <section aria-labelledby="vorschlag-angaben" className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
          <div className="space-y-3">
            <h2 id="vorschlag-angaben" className="flex flex-wrap items-center gap-3 text-xl font-semibold leading-7 text-ink">
              Angaben <GeraetVorschlagStatus status={v.status} />
            </h2>
            <dl className="divide-y divide-steel-100 border-y border-steel-200">
              <Zeile name="Bereich">{bereichName}</Zeile>
              <Zeile name="Hersteller">{v.hersteller ?? '–'}</Zeile>
              <Zeile name="Typ">{v.typ ?? '–'}</Zeile>
              <Zeile name="Seriennummer" mono>
                {v.seriennummer ?? '–'}
              </Zeile>
              <Zeile name="Inventarnummer" mono>
                {v.inventarnummer ?? '–'}
              </Zeile>
            </dl>
            {v.status === 'angenommen' && v.geraetId && (
              <p className="text-base text-ink">
                Angenommen von {v.entschiedenVonName}
                {v.entschiedenAm ? `, ${zeitpunkt(v.entschiedenAm)}` : ''}.{' '}
                <Link href={`/geraete/${v.geraetId}`} className="link">
                  Gerät öffnen
                </Link>
              </p>
            )}
            {v.status === 'abgelehnt' && (
              <p className="text-base text-ink [overflow-wrap:anywhere]">
                Abgelehnt von {v.entschiedenVonName}
                {v.entschiedenAm ? `, ${zeitpunkt(v.entschiedenAm)}` : ''}. {v.ablehnGrund ? `Grund: ${v.ablehnGrund}` : 'Kein Grund angegeben.'}
              </p>
            )}
          </div>
          <div>
            {v.foto ? (
              <figure className="space-y-2">
                <a href={fotoHref} target="_blank" rel="noopener" className="block rounded-flaeche focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-steel">
                  {/* eslint-disable-next-line @next/next/no-img-element -- private, nicht cachebare Route, kein Bild-Optimierer */}
                  <img
                    src={fotoHref}
                    alt="Foto vom Typenschild"
                    width={v.foto.breite}
                    height={v.foto.hoehe}
                    className="h-auto max-h-80 w-full rounded-flaeche border border-steel-200 bg-steel-50 object-contain"
                  />
                </a>
                <figcaption className="text-sm text-steel">
                  <a href={fotoHref} target="_blank" rel="noopener" className="link">
                    Foto in voller Größe öffnen
                  </a>
                </figcaption>
              </figure>
            ) : (
              <p className="text-base text-steel">Kein Foto vom Typenschild.</p>
            )}
          </div>
        </section>

        {darfEntscheiden ? (
          <>
            <section aria-labelledby="vorschlag-annehmen" className="space-y-4">
              <h2 id="vorschlag-annehmen" className="text-xl font-semibold leading-7 text-ink">
                Annehmen und Gerät anlegen
              </h2>
              <p className="max-w-[40rem] text-base text-ink">
                Prüfen Sie die vorbelegten Angaben, ergänzen Sie Kategorie und Prüfarten und legen Sie das Gerät an.
              </p>
              <GeraetAnlegenForm bereiche={bereiche} gruppen={gruppen} heute={heute()} vorschlag={v} />
            </section>
            <section aria-labelledby="vorschlag-ablehnen" className="max-w-[40rem] space-y-4 border-t border-steel-200 pt-6">
              <h2 id="vorschlag-ablehnen" className="text-xl font-semibold leading-7 text-ink">
                Ablehnen
              </h2>
              <GeraetVorschlagAblehnenForm vorschlagId={v.id} />
            </section>
          </>
        ) : (
          v.status === 'offen' && <Meldung art="hinweis">Sie dürfen diesen Vorschlag ansehen, aber nicht entscheiden.</Meldung>
        )}
      </main>
    </>
  );
}
