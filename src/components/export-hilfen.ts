// Reine Hilfen für Export-Seite und Bericht-Rückweg (FE-32, FE-33). Keine Abhängigkeit zu React oder zum Server.
import { istIsoDate } from '@/domain/datum';
import { stichtagGueltig } from '@/domain/stichtag';
import type { ExportKontext, Id, IsoDate } from '@/domain/types';

/** Startwerte des Formulars (§6.40 „Vorbelegung“), aus gültigen searchParams. */
export interface ExportVorbelegung {
  stichtag: IsoDate;
  bereichIds: Id[];
  mitAusgemusterten: boolean;
  nachweise: 'letzte' | 'zeitraum';
  von: IsoDate | null;
}

export type Feldfehler = Record<string, string[]>;
export type SuchParams = Record<string, string | string[] | undefined>;

export const EXCEL_URL = '/api/export/xlsx';
export const BERICHT_URL = '/export/bericht';
export const EXPORT_FEHLGESCHLAGEN = 'Der Export ist fehlgeschlagen. Bitte erneut versuchen.';

/** Felder des Export-Formulars (exportAuswahlSchema); `zip` gehört nur zur Excel-Route. */
export const EXPORT_FELDER = ['stichtag', 'bereich', 'ausgemustert', 'nachweise', 'von'] as const;

function einzeln(wert: string | string[] | undefined): string | null {
  const v = Array.isArray(wert) ? wert[0] : wert;
  return v ? v : null;
}

function liste(wert: string | string[] | undefined): string[] {
  return (Array.isArray(wert) ? wert : wert ? [wert] : []).filter((v) => v !== '');
}

/** Zahl mit Tausenderpunkt (§6.40: Grenzen aus kontext.grenzen, nicht als Literal). */
export function zahlText(n: number): string {
  return n.toLocaleString('de-DE');
}

/** Dateiname aus Content-Disposition (RFC 6266/5987: filename* vor filename). */
export function dateinameAusDisposition(kopf: string | null): string | null {
  if (!kopf) return null;
  const erweitert = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(kopf);
  if (erweitert?.[1]) {
    try {
      return decodeURIComponent(erweitert[1].trim().replace(/^"|"$/g, ''));
    } catch {
      // weiter mit filename=
    }
  }
  const einfach = /filename\s*=\s*"([^"]+)"|filename\s*=\s*([^;]+)/.exec(kopf);
  const name = (einfach?.[1] ?? einfach?.[2])?.trim();
  return name ? name : null;
}

/**
 * Feldfehler einer 400-Antwort der Export-Routen (`{ feldfehler }`, Werte als Text oder Liste) auf die Formularfelder.
 * Der Dienst meldet den Bereich unter `bereichIds` (BE-45), das Formularfeld heißt `bereich`.
 */
export function feldfehlerAusAntwort(json: unknown): Feldfehler {
  const roh = (json as { feldfehler?: unknown } | null)?.feldfehler;
  if (!roh || typeof roh !== 'object') return {};
  const ergebnis: Feldfehler = {};
  for (const [schluessel, wert] of Object.entries(roh as Record<string, unknown>)) {
    const texte = (Array.isArray(wert) ? wert : [wert]).filter((t): t is string => typeof t === 'string' && t !== '');
    if (texte.length === 0) continue;
    const feld = schluessel === 'bereichIds' ? 'bereich' : schluessel;
    ergebnis[feld] = [...(ergebnis[feld] ?? []), ...texte];
  }
  return ergebnis;
}

/** Abfrage aus Formularfeldern (gleiche Namen wie exportAuswahlSchema). */
export function exportQuery(paare: Iterable<[string, FormDataEntryValue]>): string {
  const p = new URLSearchParams();
  for (const [k, v] of paare) if (typeof v === 'string') p.append(k, v);
  return p.toString();
}

/** Rückweg aus dem Bericht auf /export mit denselben Parametern (§8.29), ohne fremde Parameter. */
export function rueckwegZumExport(sp: SuchParams): string {
  const p = new URLSearchParams();
  for (const feld of EXPORT_FELDER) for (const v of liste(sp[feld])) p.append(feld, v);
  const q = p.toString();
  return q ? `/export?${q}` : '/export';
}

/** Stichtag für den Seitentitel: gültiges Datum aus der Adresse, sonst heute. */
export function stichtagAusAdresse(sp: SuchParams, heute: IsoDate): IsoDate {
  const roh = einzeln(sp.stichtag);
  return roh && istIsoDate(roh) ? roh : heute;
}

/**
 * Vorbelegung aus gültigen searchParams (§6.40). Unbekannte Bereiche fallen weg; ein ungültiger Stichtag bleibt
 * im Feld stehen (falls ein Datum) und bekommt den Feldfehler des Dienstes (stichtagGueltig).
 */
export function vorbelegungAus(
  sp: SuchParams,
  kontext: Pick<ExportKontext, 'heute' | 'bereiche'>,
): { vorbelegung: ExportVorbelegung; feldfehler: Feldfehler } {
  const feldfehler: Feldfehler = {};
  const stichtagRoh = einzeln(sp.stichtag);
  let stichtag = kontext.heute;
  if (stichtagRoh !== null) {
    const pruefung = stichtagGueltig(stichtagRoh, kontext.heute);
    if (!pruefung.ok) feldfehler.stichtag = [pruefung.fehler];
    if (istIsoDate(stichtagRoh)) stichtag = stichtagRoh;
  }
  const bekannt = new Set(kontext.bereiche.map((b) => b.id));
  const vonRoh = einzeln(sp.von);
  return {
    vorbelegung: {
      stichtag,
      bereichIds: liste(sp.bereich).filter((id) => bekannt.has(id)),
      mitAusgemusterten: einzeln(sp.ausgemustert) === '1',
      nachweise: einzeln(sp.nachweise) === 'zeitraum' ? 'zeitraum' : 'letzte',
      von: vonRoh !== null && istIsoDate(vonRoh) ? vonRoh : null,
    },
    feldfehler,
  };
}
