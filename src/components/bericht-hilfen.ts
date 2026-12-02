// Reine Hilfen für den Prüfbericht (FE-33). Keine Abhängigkeit zu React. Frist-Text nur über fristText (F-38).
import { heuteBerlin } from '@/domain/datum';
import type { IsoDate, IsoDateTime, StichtagGeraet, StichtagPruefart } from '@/domain/types';
import { fristText } from '@/server/mail/vorlagen';

export interface BereichGruppe {
  id: string;
  name: string;
  geraete: StichtagGeraet[];
}

/** Gruppen in der Reihenfolge von stand.geraete (Bereich, Inventarnummer, Bezeichnung). */
export function nachBereich(geraete: readonly StichtagGeraet[]): BereichGruppe[] {
  const gruppen = new Map<string, BereichGruppe>();
  for (const g of geraete) {
    const gruppe = gruppen.get(g.bereichId) ?? { id: g.bereichId, name: g.bereichName, geraete: [] };
    gruppe.geraete.push(g);
    gruppen.set(g.bereichId, gruppe);
  }
  return [...gruppen.values()];
}

function monateText(n: number): string {
  return n === 1 ? '1 Monat' : `${n} Monate`;
}

/**
 * Inhalt der Frist-Zelle: Hauptzeile nur aus fristText („{n} Monate · {Quelle} · Stufe {X} · {Fundstelle}“ bzw.
 * „Frist über GBU festlegen“), Nebenzeile Herstellerangabe. Ohne freigegebene Frist trägt die Herstellerangabe
 * „nicht freigegeben · Stufe C“, damit keine Monatszahl ohne Stufe im Feld steht (Abnahme FE-33).
 */
export function berichtFrist(p: StichtagPruefart | null): { haupt: string; ohneFrist: boolean; hersteller: string | null } {
  const frist = p?.frist ?? null;
  const h = p?.herstellerfrist ?? null;
  const hersteller = h
    ? `Herstellerangabe ${monateText(h.monate)}${frist ? '' : ', nicht freigegeben · Stufe C'} · ${h.quelle}`
    : null;
  return { haupt: fristText(frist), ohneFrist: frist === null, hersteller };
}

/** Kalendertag (Europe/Berlin) eines Zeitpunkts. */
export function tagBerlin(zeitpunkt: IsoDateTime): IsoDate {
  return heuteBerlin(new Date(zeitpunkt));
}

/** „erfasst am …“ nur, wenn der Nachweis nach dem Stichtag erfasst wurde (F-67 Nr. 3). */
export function nachStichtagErfasst(erfasstAm: IsoDateTime, stichtag: IsoDate): boolean {
  return tagBerlin(erfasstAm) > stichtag;
}
