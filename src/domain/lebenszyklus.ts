// Vertrag §17.6 (I4e) – Gerätelebenszyklus: Folgen, Stammdaten-Änderungen, Nachfrist, Sperre (F-79–F-83).
// Rein und deterministisch, ohne Framework-Abhängigkeit.
import { addMonate, heuteBerlin } from './datum';
import {
  AUSGEMUSTERT_FEHLER,
  STAMMDATEN_FELDER,
  type Geraet,
  type GeraeteKategorie,
  type IsoDate,
  type IsoDateTime,
  type LebenszyklusFolgen,
  type StammdatenAenderung,
  type StammdatenFeld,
} from './types';

/**
 * F-79/F-83: Folgen von Ausmustern bzw. Kategoriewechsel (ohne Namen).
 * - Ausmustern: Zuordnung lösen (wenn zugeordnet), offene Übernahme beenden; offene Mängel/Anlässe bleiben (Zähler).
 * - Kategoriewechsel: weg von 'personenbezogen' mit Zuordnung → lösen; weg von 'wechselnd' mit offener Übernahme →
 *   beenden; nach 'wechselnd' keine Folge. Mängel und Anlässe sind keine Folge eines Kategoriewechsels (Zähler 0).
 */
export function lebenszyklusFolgen(
  geraet: Pick<Geraet, 'kategorie' | 'zugeordnetAn'>,
  offeneUebernahme: boolean,
  ziel: { art: 'ausmustern' } | { art: 'kategorie'; neu: GeraeteKategorie },
  zaehler: { offeneMaengel: number; offeneAnlaesse: number },
): LebenszyklusFolgen {
  if (ziel.art === 'ausmustern') {
    return {
      zuordnungLoesen: geraet.zugeordnetAn !== null,
      uebernahmeBeenden: offeneUebernahme,
      offeneMaengel: Math.max(0, zaehler.offeneMaengel),
      offeneAnlaesse: Math.max(0, zaehler.offeneAnlaesse),
    };
  }
  const wechsel = ziel.neu !== geraet.kategorie;
  return {
    zuordnungLoesen: wechsel && geraet.kategorie === 'personenbezogen' && geraet.zugeordnetAn !== null,
    uebernahmeBeenden: wechsel && geraet.kategorie === 'wechselnd' && offeneUebernahme,
    offeneMaengel: 0,
    offeneAnlaesse: 0,
  };
}

/** true, wenn die Folgen eine Bestätigung verlangen (Zuordnung lösen oder Übernahme beenden). */
export function folgenBrauchenBestaetigung(f: Pick<LebenszyklusFolgen, 'zuordnungLoesen' | 'uebernahmeBeenden'>): boolean {
  return f.zuordnungLoesen || f.uebernahmeBeenden;
}

export const BAUJAHR_MIN = 1900;

function normalisiert(feld: StammdatenFeld, wert: string | number | null | undefined): string | number | null {
  if (wert === undefined || wert === null) return null;
  if (feld === 'baujahr') {
    if (typeof wert === 'number') return wert;
    const t = wert.trim();
    if (t === '') return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : Number.NaN;
  }
  const t = String(wert).trim();
  return t === '' ? null : t;
}

/**
 * F-83: nur geänderte Felder in der Reihenfolge STAMMDATEN_FELDER. Texte getrimmt, leerer String = null
 * (Inventarnummer „L-003 “ = „L-003“). Baujahr außerhalb 1900 … aktuelles Jahr → Error.
 */
export function stammdatenAenderungen(
  alt: Pick<Geraet, StammdatenFeld>,
  neu: Record<StammdatenFeld, string | number | null>,
  aktuellesJahr: number = new Date().getFullYear(),
): StammdatenAenderung[] {
  const aenderungen: StammdatenAenderung[] = [];
  for (const feld of STAMMDATEN_FELDER) {
    const a = normalisiert(feld, alt[feld]);
    const n = normalisiert(feld, neu[feld]);
    if (feld === 'baujahr' && n !== null) {
      if (typeof n !== 'number' || !Number.isInteger(n) || n < BAUJAHR_MIN || n > aktuellesJahr) {
        throw new Error(`Baujahr ${BAUJAHR_MIN} bis ${aktuellesJahr}`);
      }
    }
    if (a !== n) aenderungen.push({ feld, alt: a, neu: n });
  }
  return aenderungen;
}

/** F-82: Kalendertag der Ausmusterung (Europe/Berlin) + jahre (Monatsende-Klemme: 29.02. + 1 Jahr = 28.02.);
 *  null = 'unbegrenzt'. */
export function aufbewahrungBis(ausgemustertAm: IsoDateTime, jahre: number | null): IsoDate | 'unbegrenzt' {
  if (jahre === null) return 'unbegrenzt';
  const tag = /^\d{4}-\d{2}-\d{2}$/.test(ausgemustertAm) ? ausgemustertAm : heuteBerlin(new Date(ausgemustertAm));
  return addMonate(tag, 12 * jahre);
}

/** F-82: abgelaufen, wenn das Datum vor heute liegt; 'unbegrenzt' läuft nie ab. */
export function nachfristAbgelaufen(bis: IsoDate | 'unbegrenzt', heute: IsoDate): boolean {
  return bis !== 'unbegrenzt' && bis < heute;
}

/** F-80: AUSGEMUSTERT_FEHLER oder null. */
export function ausgemustertSperre(geraet: Pick<Geraet, 'betriebsstatus'>): string | null {
  return geraet.betriebsstatus === 'ausgemustert' ? AUSGEMUSTERT_FEHLER : null;
}
