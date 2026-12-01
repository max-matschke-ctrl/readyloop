import { kompaktAussagen } from '@/domain/kompakt';
import type { GeraetKurzansicht, MeinGeraet } from '@/domain/types';
import { KompaktAussagen, KompaktNutzung, kompaktPlakette } from './KompaktAussagen';
import { MaAktionen } from './MaAktionen';
import { Pruefplakette } from './Pruefplakette';
import { zeitpunkt } from './format';

interface Props {
  geraet: GeraetKurzansicht | MeinGeraet;
  /** meine: Abschnitte auf /meine-geraete (h3). treffer: Suchergebnis (h2, zusätzlich Bereich). */
  variante: 'meine' | 'treffer';
  /** Rücksprung für „Mangel melden“. */
  zurueck: string;
}

function istMeinGeraet(g: GeraetKurzansicht | MeinGeraet): g is MeinGeraet {
  return 'bezug' in g;
}

/** Zustandszeile (§6.6): nie mit Namen anderer Personen (F-27). */
function zustandText(g: GeraetKurzansicht | MeinGeraet): string | null {
  if (istMeinGeraet(g)) {
    if (g.bezug === 'zugeordnet') return 'Ihnen zugeordnet';
    return g.uebernommenSeit ? `Von Ihnen übernommen seit ${zeitpunkt(g.uebernommenSeit)} Uhr` : 'Von Ihnen übernommen';
  }
  if (g.zugeordnetMir) return 'Ihnen zugeordnet';
  switch (g.uebernahme) {
    case 'von_mir':
      return 'Von Ihnen übernommen';
    case 'von_anderen':
      return 'Wird von einer anderen Person genutzt';
    case 'frei':
      return 'Frei';
    default:
      return null;
  }
}

export function geraetAnker(geraetId: string): string {
  return `geraet-${geraetId}`;
}

/**
 * Gerätekarte Mitarbeiter (DS+ §6.19, I3K): Band „Nicht verwenden“ über die ganze Karte (nur dann),
 * Plakette 56 mit der Prüfaussage (E-11), Kennung, Halter-Zeile, drei Aussagen (F-46), Aktionen.
 * Keine Fristwerte, Quelle, Stufe oder Prüfartliste (F-44). Ab lg Zeilenkarte (Grid 56px 1fr 16rem).
 */
export function MeinGeraetKarte({ geraet: g, variante, zurueck }: Props) {
  const Titel = variante === 'treffer' ? 'h2' : 'h3';
  const aussagen = kompaktAussagen(g);
  const nichtVerwenden = aussagen.nutzung === 'nicht_verwenden';
  const plakette = kompaktPlakette(aussagen, g.naechsteFaelligkeit);
  const zustand = zustandText(g);
  const mitBereich = variante === 'treffer';

  return (
    <li id={geraetAnker(g.geraetId)} className="karte scroll-mt-20 overflow-hidden">
      {nichtVerwenden && <KompaktNutzung aussagen={aussagen} groesse="karte" />}

      <div className="grid grid-cols-[56px_1fr] gap-x-3 gap-y-4 p-4 lg:grid-cols-[56px_1fr_16rem] lg:gap-x-6">
        <Pruefplakette status={plakette.status} faelligAm={plakette.faelligAm} groesse={56} />

        <div className="min-w-0">
          <div className="space-y-1">
            <Titel className="font-sans text-[1.0625rem] font-semibold leading-6 tracking-normal text-ink [overflow-wrap:anywhere]">
              {g.bezeichnung}
            </Titel>
            {(g.inventarnummer || mitBereich) && (
              <p className="text-base text-ink">
                {g.inventarnummer && <span className="font-mono tabular-nums">{g.inventarnummer}</span>}
                {mitBereich && (
                  <>
                    {g.inventarnummer && <span aria-hidden="true"> · </span>}
                    <span className="sr-only">Bereich </span>
                    {g.bereichName}
                  </>
                )}
              </p>
            )}
            {zustand && <p className="text-sm text-ink">{zustand}</p>}
          </div>
          <div className="mt-2">
            <KompaktAussagen aussagen={aussagen} groesse="karte" ohneNutzungsband={nichtVerwenden} />
          </div>
        </div>

        <div className="col-span-2 lg:col-span-1 lg:[&_.aktionen-halle]:flex-col lg:[&_.btn]:w-full">
          <MaAktionen key={g.geraetId} kurz={g} zurueck={zurueck} />
        </div>
      </div>
    </li>
  );
}
