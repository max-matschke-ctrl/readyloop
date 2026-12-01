// Vertrag §17.4 – Stand zum Stichtag (F-67). Rein und deterministisch, ohne Framework-Abhängigkeit, ohne Date.now().
// BE-42: Typen und Signaturen; Umsetzung in BE-43.
import type {
  Anlass,
  Bereich,
  Ereignis,
  Geraet,
  GeraetPruefart,
  Id,
  IsoDate,
  IsoDateTime,
  KatalogEintrag,
  Mangel,
  Nachweis,
  StichtagGeraet,
} from './types';

export interface StichtagEingabe {
  geraet: Geraet;
  pruefarten: GeraetPruefart[];
  nachweise: Nachweis[]; // des Geräts
  anlaesse: Anlass[];
  maengel: Mangel[];
  /** des Geräts: frist_freigegeben, betriebsstatus_geaendert, geraet_verschoben (stammdaten_geaendert ignoriert) */
  ereignisse: Ereignis[];
  bereiche: Bereich[];
  katalog: KatalogEintrag[];
  gruppen: { schluessel: string; label: string }[];
  namen: Record<Id, string>; // Benutzer-ID → Name (nur für Verantwortliche von Mängeln)
  aufbewahrungJahre: number | null;
}

const NICHT_IMPLEMENTIERT = 'nicht implementiert (BE-43)';

/** F-67: Stand am Ende von `stichtag` (Europe/Berlin); null, wenn das Gerät am Stichtag nicht existierte. */
export function standZumStichtag(e: StichtagEingabe, stichtag: IsoDate): StichtagGeraet | null {
  void e;
  void stichtag;
  throw new Error(NICHT_IMPLEMENTIERT);
}

/** F-67: heute − 10 Jahre ≤ s ≤ heute und gültiges Datum. */
export function stichtagGueltig(s: string, heute: IsoDate): { ok: true } | { ok: false; fehler: string } {
  void s;
  void heute;
  throw new Error(NICHT_IMPLEMENTIERT);
}

/** Ende des Kalendertags in Europe/Berlin als UTC-Zeitpunkt (für Vergleiche mit IsoDateTime). */
export function endeDesTages(s: IsoDate): IsoDateTime {
  void s;
  throw new Error(NICHT_IMPLEMENTIERT);
}
