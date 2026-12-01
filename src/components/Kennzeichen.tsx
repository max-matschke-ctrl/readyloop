import type { ReactNode } from 'react';

/** Kennzeichen (§6.31): eckig, steel-50, Rahmen steel-400, kein Status und kein Symbol. */
export function Kennzeichen({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-[22px] items-center whitespace-nowrap rounded-feld border border-steel-400 bg-steel-50 px-1.5 text-xs font-medium text-ink">
      {children}
    </span>
  );
}

/** KI_GRUPPE_SCHWELLE als Prozent; darunter gilt ein KI-Wert als unsicher (§6.36). */
const UNSICHER_UNTER = 80;

/** Ganzzahlig abgerundet wie konfidenzProzent der Domäne. */
export function prozent(konfidenz: number): number {
  return Math.floor(konfidenz * 100 + 1e-9);
}

/**
 * Kennzeichen „KI-Vorschlag ({k} %)“ (§6.36). Unter 80 % folgt „! unsicher – bitte prüfen“ (ochre-50).
 * Keine Balken, keine eigene KI-Farbe.
 */
export function KiKonfidenz({ konfidenz }: { konfidenz: number | null }) {
  if (konfidenz === null) return <Kennzeichen>KI-Vorschlag</Kennzeichen>;
  const k = prozent(konfidenz);
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Kennzeichen>KI-Vorschlag ({k} %)</Kennzeichen>
      {k < UNSICHER_UNTER && (
        <span className="inline-flex items-center gap-1 text-xs text-ink">
          <span
            aria-hidden="true"
            className="inline-flex size-[1.125rem] shrink-0 items-center justify-center rounded-full border border-ochre-600 bg-ochre-50 text-[0.6875rem] font-bold leading-none text-ochre-dunkel"
          >
            !
          </span>
          unsicher – bitte prüfen
        </span>
      )}
    </span>
  );
}
