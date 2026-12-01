// BE-38 (I4b, F-58): deterministischer Fake-Adapter für Demo und Tests – ohne Netz, ohne Schlüssel.
// Gleiche Eingabe → gleiche Ausgabe. Zeichnet die letzte Eingabe auf (nur für Tests; bei Bildern ohne Bilddaten).
import { normalisiereText, spaltenVorschlag } from '@/domain/import';
import { KI_MAX_VORSCHLAEGE, type ImportZielfeld } from '@/domain/types';
import type { KiAdapter, KiAnalyseErgebnis, KiEingabe } from './types';

export const FAKE_MODELL = 'readyloop-fake-1';

/** Unscharfer Abgleich einer kleinen festen Liste (normalisierter Kopf enthält Stichwort). */
const UNSCHARF: readonly { stichwort: string; zielfeld: ImportZielfeld }[] = [
  { stichwort: 'ding', zielfeld: 'bezeichnung' },
  { stichwort: 'nrintern', zielfeld: 'inventarnummer' },
  { stichwort: 'zuletzt', zielfeld: 'letztePruefung' },
];

const INVENTAR = /(?<![\p{L}\d])([A-Z]{1,4}-\d{2,6})(?![\p{L}\d])/u;
const DATUM = /(?<!\d)(\d{4}-\d{2}-\d{2}|\d{1,2}\.\d{1,2}\.\d{4})(?!\d)/;

function isoAus(literal: string): string {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(literal);
  return m ? `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}` : literal;
}

function spalten(eingabe: Extract<KiEingabe, { art: 'spalten' }>): unknown {
  const erlaubt = new Set(eingabe.zielfelder);
  const vorschlag = spaltenVorschlag(eingabe.spalten);
  const zuordnung: { zielfeld: ImportZielfeld; spalte: number; konfidenz: number }[] = [];
  const vergeben = new Set<number>();
  for (const [feld, spalte] of Object.entries(vorschlag) as [ImportZielfeld, number][]) {
    if (!erlaubt.has(feld)) continue;
    zuordnung.push({ zielfeld: feld, spalte, konfidenz: 0.9 });
    vergeben.add(spalte);
  }
  for (const { stichwort, zielfeld } of UNSCHARF) {
    if (!erlaubt.has(zielfeld) || zuordnung.some((z) => z.zielfeld === zielfeld)) continue;
    const i = eingabe.spalten.findIndex((s, idx) => !vergeben.has(idx) && normalisiereText(s).includes(stichwort));
    if (i < 0) continue;
    zuordnung.push({ zielfeld, spalte: i, konfidenz: 0.6 });
    vergeben.add(i);
  }
  return { zuordnung, kopfzeile: null };
}

function text(eingabe: Extract<KiEingabe, { art: 'text' }>): unknown {
  const geraete: unknown[] = [];
  for (const zeile of eingabe.text.split('\n')) {
    if (geraete.length >= KI_MAX_VORSCHLAEGE) break;
    const inv = INVENTAR.exec(zeile);
    if (!inv) continue;
    const datum = DATUM.exec(zeile);
    const zellen = zeile
      .split(/\s*[|;\t]\s*|\s{2,}/)
      .map((z) => z.trim())
      .filter((z) => z !== '' && z !== inv[1] && !DATUM.test(z) && /\p{L}{2,}/u.test(z) && !z.includes('['));
    const norm = normalisiereText(zeile);
    const gruppe = eingabe.gruppen.find((g) => norm.includes(normalisiereText(g.schluessel)));
    geraete.push({
      bezeichnung: zellen[0] ?? null,
      hersteller: zellen[1] ?? null,
      typ: null,
      seriennummer: null,
      inventarnummer: inv[1],
      baujahr: null,
      geraetegruppe: gruppe ? { schluessel: gruppe.schluessel, konfidenz: 0.85 } : null,
      letztePruefung: datum ? { datum: isoAus(datum[1]!), zitat: datum[1] } : null,
    });
  }
  return { geraete };
}

function bild(): unknown {
  return {
    geraete: [
      {
        bezeichnung: 'Akku-Bohrschrauber',
        hersteller: 'Beispiel GmbH',
        typ: 'ABS 18',
        seriennummer: 'SN-4711-0815',
        inventarnummer: null,
        baujahr: 2022,
        geraetegruppe: { schluessel: 'elektro_ortsveraenderlich', konfidenz: 0.92 },
        letztePruefung: null,
      },
    ],
  };
}

export interface FakeKiAdapter extends KiAdapter {
  /** Nur für Tests: letzte Eingabe (Kopie; bei Bildern mit leeren Bilddaten). */
  letzteEingabe(): KiEingabe | null;
  /** Nur für Tests: Anzahl der Aufrufe. */
  aufrufe(): number;
}

export function fakeKiAdapter(): FakeKiAdapter {
  let letzte: KiEingabe | null = null;
  let anzahl = 0;
  return {
    name: 'fake',
    modell: FAKE_MODELL,
    async analysiere(eingabe): Promise<KiAnalyseErgebnis> {
      anzahl += 1;
      letzte = eingabe.art === 'bild' ? { ...eingabe, daten: new Uint8Array(0) } : structuredClone(eingabe);
      const roh = eingabe.art === 'spalten' ? spalten(eingabe) : eingabe.art === 'text' ? text(eingabe) : bild();
      const zeichen = eingabe.art === 'bild' ? eingabe.daten.byteLength : JSON.stringify(eingabe).length;
      return { ok: true, roh, tokenEin: Math.ceil(zeichen / 4), tokenAus: Math.ceil(JSON.stringify(roh).length / 4) };
    },
    letzteEingabe: () => (letzte === null ? null : structuredClone(letzte)),
    aufrufe: () => anzahl,
  };
}
