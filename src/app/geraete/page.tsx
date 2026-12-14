import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AppHeader } from '@/components/AppHeader';
import { FilterChips, type FilterChip } from '@/components/FilterChips';
import { GeraeteFilter } from '@/components/GeraeteFilter';
import { GeraeteTabelle } from '@/components/GeraeteTabelle';
import { Jahresring } from '@/components/Jahresring';
import { Leerzustand } from '@/components/Leerzustand';
import { Seitenkopf } from '@/components/Seitenkopf';
import { StatusZaehler } from '@/components/StatusZaehler';
import { STATUS_KURZ } from '@/components/status';
import { can } from '@/domain/rechte';
import { FRIST_STATUS, type FristStatus, type GeraeteFilter as Filter } from '@/domain/types';
import { erfordereSitzung, heute, listeBereiche, listeGeraete, zaehleOffeneGeraetVorschlaege } from '@/server/data';

export const metadata: Metadata = { title: 'Geräte' };

type SuchParams = Promise<Record<string, string | string[] | undefined>>;

function einzeln(wert: string | string[] | undefined): string | undefined {
  const v = Array.isArray(wert) ? wert[0] : wert;
  return v && v.trim() !== '' ? v.trim() : undefined;
}

function alsStatus(wert: string | undefined): FristStatus | undefined {
  return FRIST_STATUS.find((s) => s === wert);
}

function geraeteHref(p: { bereich?: string; status?: FristStatus; q?: string; ausgemustert?: boolean }): string {
  const sp = new URLSearchParams();
  if (p.bereich) sp.set('bereich', p.bereich);
  if (p.status) sp.set('status', p.status);
  if (p.q) sp.set('q', p.q);
  if (p.ausgemustert) sp.set('ausgemustert', '1');
  const s = sp.toString();
  return s ? `/geraete?${s}` : '/geraete';
}

export default async function GeraeteSeite({ searchParams }: { searchParams: SuchParams }) {
  const sitzung = await erfordereSitzung('geraet.lesen');
  if (sitzung.rolle === 'pruefer') redirect('/pruefer');

  const sp = await searchParams;
  const bereich = einzeln(sp.bereich);
  const status = alsStatus(einzeln(sp.status));
  const q = einzeln(sp.q);
  // I4e (F-80, DS4 §8.4a): Ausgemusterte nur mit ?ausgemustert=1, zusätzlich zu den geführten Geräten.
  const ausgemustert = einzeln(sp.ausgemustert) === '1';

  const basis: Filter = { bereichId: bereich, suche: q, ...(ausgemustert ? { ausgemustert: true } : {}) };
  const basisGefiltert = Boolean(bereich || q);
  const [bereiche, alle, ohneStatusGefiltert, geraete] = await Promise.all([
    listeBereiche(),
    listeGeraete(ausgemustert ? { ausgemustert: true } : undefined),
    basisGefiltert ? listeGeraete(basis) : Promise.resolve(null),
    status ? listeGeraete({ ...basis, status }) : Promise.resolve(null),
  ]);
  const ohneStatus = ohneStatusGefiltert ?? alle;
  const liste = geraete ?? ohneStatus;

  // Zählerleiste und Jahresring zählen ohne Ausgemusterte (F-80), auch wenn die Liste sie zeigt.
  const gefuehrt = (g: (typeof alle)[number]) => g.geraet.betriebsstatus !== 'ausgemustert';
  const ohneStatusGefuehrt = ohneStatus.filter(gefuehrt);
  const zaehler = Object.fromEntries(FRIST_STATUS.map((s) => [s, 0])) as Record<FristStatus, number>;
  for (const g of ohneStatusGefuehrt) zaehler[g.gesamtStatus] += 1;

  const darfEntscheiden = can(sitzung.rolle, 'geraet.vorschlag.entscheiden');
  const offeneVorschlaege = darfEntscheiden ? await zaehleOffeneGeraetVorschlaege() : 0;
  const darfAnlegen = can(sitzung.rolle, 'geraet.anlegen');
  const darfImportieren = can(sitzung.rolle, 'geraet.importieren');
  const filterAktiv = Boolean(bereich || status || q || ausgemustert);

  const chips: FilterChip[] = [];
  if (status) chips.push({ name: 'Status', wert: STATUS_KURZ[status], entfernenHref: geraeteHref({ bereich, q, ausgemustert }) });
  if (bereich) {
    const name = bereiche.find((b) => b.id === bereich)?.name ?? 'unbekannt';
    chips.push({ name: 'Bereich', wert: name, entfernenHref: geraeteHref({ status, q, ausgemustert }) });
  }
  if (q) chips.push({ name: 'Suche', wert: q, entfernenHref: geraeteHref({ bereich, status, ausgemustert }) });
  if (ausgemustert) {
    chips.push({ name: 'Ausgemusterte', wert: 'ja', anzeige: 'Mit ausgemusterten', entfernenHref: geraeteHref({ bereich, status, q }) });
  }

  const gesamt = alle.length;

  return (
    <>
      <AppHeader sitzung={sitzung} aktiv="geraete" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-6 xl:px-8">
        <Seitenkopf
          pfad={[]}
          titel="Geräte"
          aktion={
            (darfImportieren || darfAnlegen || darfEntscheiden) && (
              <>
                {darfEntscheiden && (
                  <Link href="/geraete/vorschlaege" className="btn btn-sekundaer">
                    Vorschläge
                    {offeneVorschlaege > 0 && (
                      <span className="rounded-full bg-steel px-1.5 text-xs font-semibold text-white">
                        {offeneVorschlaege}
                        <span className="sr-only"> offen</span>
                      </span>
                    )}
                  </Link>
                )}
                {darfImportieren && (
                  <Link href="/import" className="btn btn-sekundaer">
                    Importieren
                  </Link>
                )}
                {darfAnlegen && (
                  <Link href="/geraete/neu" className="btn btn-primaer">
                    Gerät anlegen
                  </Link>
                )}
              </>
            )
          }
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="min-w-0 flex-1">
            <StatusZaehler zaehler={zaehler} gesamt={ohneStatusGefuehrt.length} aktiv={status} params={{ bereich, q, ausgemustert }} />
          </div>
          {gesamt > 0 && (
            <section aria-label="Prüffälligkeiten im Jahresverlauf" className="shrink-0">
              {/* Fälligkeiten aller Prüfarten, nicht nur die nächste je Gerät (Review-Befund). */}
              <Jahresring faelligkeiten={alle.filter(gefuehrt).flatMap((g) => g.pruefarten.map((p) => p.faelligAm))} heute={heute()} />
            </section>
          )}
        </div>

        <div className="space-y-3">
          <GeraeteFilter
            key={`${bereich}|${status}|${q}|${ausgemustert}`}
            bereiche={bereiche}
            bereich={bereich}
            status={status}
            q={q}
            ausgemustert={ausgemustert}
          />
          <FilterChips chips={chips} zuruecksetzenHref="/geraete" />
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="text-sm text-steel" aria-live="polite">
              {liste.length} von {gesamt} {gesamt === 1 ? 'Gerät' : 'Geräten'}
            </p>
            {!ausgemustert && (
              <Link href={geraeteHref({ bereich, status, q, ausgemustert: true })} className="link text-sm">
                Ausgemusterte anzeigen
              </Link>
            )}
          </div>
        </div>

        {liste.length > 0 ? (
          <GeraeteTabelle eintraege={liste} />
        ) : gesamt === 0 || !filterAktiv ? (
          <Leerzustand
            art="leer"
            titel="Noch keine Geräte erfasst."
            text={
              darfAnlegen
                ? 'Legen Sie das erste Arbeitsmittel an. Fristen schlägt Readyloop aus dem Prüfkatalog vor.'
                : 'Geräte legt der Verantwortliche des Bereichs an.'
            }
            aktion={
              darfAnlegen && (
                <Link href="/geraete/neu" className="btn btn-primaer">
                  Gerät anlegen
                </Link>
              )
            }
          />
        ) : (
          <Leerzustand
            art="filter"
            titel="Keine Geräte für diese Filter."
            text="Entfernen Sie einzelne Filter oder ändern Sie die Suche."
            aktion={
              <Link href="/geraete" className="btn btn-sekundaer">
                Filter zurücksetzen
              </Link>
            }
          />
        )}
      </main>
    </>
  );
}
