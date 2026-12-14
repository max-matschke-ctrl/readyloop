import type { Bereich, GeraetVorschlag } from '@/domain/types';
import { GeraetVorschlagStatus } from './GeraetVorschlagStatus';
import { zeitpunkt } from './format';

interface Props {
  vorschlaege: GeraetVorschlag[];
  bereiche: Bereich[];
  /** Eigene Vorschläge enthalten nur Daten der Person selbst; Überschrift steuert die Seite. */
  titelId: string;
}

/** „Meine Vorschläge“ (Mitarbeiter): Bezeichnung, Bereich, Datum, Status; bei Ablehnung der Grund. Keine Fristen. */
export function EigeneVorschlaegeListe({ vorschlaege, bereiche, titelId }: Props) {
  if (vorschlaege.length === 0) {
    return <p className="text-base text-steel">Sie haben noch kein Gerät vorgeschlagen.</p>;
  }
  const bereichName = (id: string) => bereiche.find((b) => b.id === id)?.name ?? 'Unbekannter Bereich';
  return (
    <ul aria-labelledby={titelId} className="space-y-3">
      {vorschlaege.map((v) => (
        <li key={v.id} className="karte space-y-1 p-4">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <p className="min-w-0 text-base font-semibold text-ink [overflow-wrap:anywhere]">{v.bezeichnung}</p>
            <GeraetVorschlagStatus status={v.status} />
          </div>
          <p className="text-sm text-steel">
            {bereichName(v.bereichId)}, vorgeschlagen am {zeitpunkt(v.vorgeschlagenAm)}
          </p>
          {v.status === 'abgelehnt' && (
            <p className="text-sm text-ink [overflow-wrap:anywhere]">{v.ablehnGrund ? `Grund: ${v.ablehnGrund}` : 'Der Verantwortliche hat keinen Grund angegeben.'}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
