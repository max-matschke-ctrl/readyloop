// FE-32/FE-33: reine Hilfen der Export-Seite und des Prüfberichts (Rendern prüft QA-8a im Demo-Modus).
import { describe, expect, it } from 'vitest';
import { EXPORT_STICHTAG_ZUKUNFT } from '@/domain/export';
import type { Bereich, FestgelegteFrist, StichtagGeraet, StichtagPruefart } from '@/domain/types';
import { berichtFrist, nachBereich, nachStichtagErfasst } from './bericht-hilfen';
import {
  dateinameAusDisposition,
  exportQuery,
  feldfehlerAusAntwort,
  rueckwegZumExport,
  stichtagAusAdresse,
  vorbelegungAus,
  zahlText,
} from './export-hilfen';

const FRIST: FestgelegteFrist = {
  monate: 12,
  quelle: 'katalog',
  stufe: 'B',
  fundstelle: 'DGUV Regel 108-007',
  quelleUrl: null,
  katalogEintragId: 'k-1',
  katalogVersion: 1,
  begruendung: null,
  freigegebenVon: 'u-1',
  freigegebenVonName: 'Dr. Jens Hartmann',
  freigegebenAm: '2026-01-15T10:00:00.000Z',
};

function pruefart(teil: Partial<StichtagPruefart> = {}): StichtagPruefart {
  return {
    pruefartId: 'p-1',
    bezeichnung: 'Wiederkehrende Prüfung',
    katalogSchluessel: 'regal',
    katalogEntwurf: false,
    frist: FRIST,
    herstellerfrist: null,
    gbuDokument: null,
    letztePruefung: '2026-06-01',
    letztePruefungHerkunft: 'nachweis',
    status: { status: 'ok', faelligAm: '2027-06-01', restTage: 182 },
    letzterNachweis: null,
    offeneAnlaesse: 0,
    ...teil,
  };
}

const BEREICHE: Bereich[] = [
  { id: 'b-prod', organisationId: 'o', standortId: 's', name: 'Produktion', einsatzort: 'werkstatt_fertigung' },
  { id: 'b-lager', organisationId: 'o', standortId: 's', name: 'Lager', einsatzort: 'lager_logistik' },
];

describe('berichtFrist (FE-33: jede Monatszahl mit Stufe im selben Feld)', () => {
  const faelle: (StichtagPruefart | null)[] = [
    pruefart(),
    pruefart({ frist: null }),
    pruefart({ herstellerfrist: { monate: 6, quelle: 'Betriebsanleitung Kap. 9' } }),
    pruefart({ frist: null, herstellerfrist: { monate: 6, quelle: 'Betriebsanleitung Kap. 9' } }),
    pruefart({ frist: { ...FRIST, monate: 1, quelle: 'gbu', stufe: 'C', begruendung: 'GBU Lager' } }),
    null,
  ];

  it.each(faelle.map((p, i) => [i, p] as const))('Fall %i', (_i, p) => {
    const f = berichtFrist(p);
    const zelle = [f.haupt, f.hersteller ?? ''].join(' ');
    if (/\d+\s+Monat/.test(zelle)) expect(zelle).toContain('Stufe');
  });

  it('mit Frist: fristText wörtlich', () => {
    expect(berichtFrist(pruefart()).haupt).toBe('12 Monate · Prüfkatalog · Stufe B · DGUV Regel 108-007');
  });

  it('ohne Frist: „Frist über GBU festlegen“ ohne Monatszahl', () => {
    const f = berichtFrist(pruefart({ frist: null }));
    expect(f).toEqual({ haupt: 'Frist über GBU festlegen', ohneFrist: true, hersteller: null });
    expect(berichtFrist(null).haupt).toBe('Frist über GBU festlegen');
  });

  it('Herstellerangabe ohne freigegebene Frist: nicht freigegeben, Stufe C', () => {
    expect(berichtFrist(pruefart({ frist: null, herstellerfrist: { monate: 6, quelle: 'BA Kap. 9' } })).hersteller).toBe(
      'Herstellerangabe 6 Monate, nicht freigegeben · Stufe C · BA Kap. 9',
    );
  });
});

describe('Bericht: Gruppen und Erfassung', () => {
  it('nachBereich behält die Reihenfolge', () => {
    const g = (geraetId: string, bereichId: string, bereichName: string) => ({ geraetId, bereichId, bereichName }) as StichtagGeraet;
    const gruppen = nachBereich([g('1', 'a', 'Lager'), g('2', 'a', 'Lager'), g('3', 'b', 'Produktion')]);
    expect(gruppen.map((x) => [x.name, x.geraete.length])).toEqual([
      ['Lager', 2],
      ['Produktion', 1],
    ]);
  });

  it('erfasst nach dem Stichtag (Berlin)', () => {
    expect(nachStichtagErfasst('2026-10-27T08:00:00.000Z', '2026-10-24')).toBe(true);
    expect(nachStichtagErfasst('2026-10-12T21:30:00.000Z', '2026-10-12')).toBe(false); // 23:30 Berlin
  });
});

describe('Export-Seite (FE-32)', () => {
  const kontext = { heute: '2026-12-01', bereiche: BEREICHE };

  it('ohne Parameter: heute, keine Bereiche, Letzte', () => {
    expect(vorbelegungAus({}, kontext)).toEqual({
      vorbelegung: { stichtag: '2026-12-01', bereichIds: [], mitAusgemusterten: false, nachweise: 'letzte', von: null },
      feldfehler: {},
    });
  });

  it('übernimmt gültige Parameter, verwirft fremde Bereiche', () => {
    const { vorbelegung } = vorbelegungAus(
      { stichtag: '2026-08-23', bereich: ['b-lager', 'fremd'], ausgemustert: '1', nachweise: 'zeitraum', von: '2025-01-01' },
      kontext,
    );
    expect(vorbelegung).toEqual({
      stichtag: '2026-08-23',
      bereichIds: ['b-lager'],
      mitAusgemusterten: true,
      nachweise: 'zeitraum',
      von: '2025-01-01',
    });
  });

  it('Stichtag morgen per URL → Feldfehler am Stichtag, Wert bleibt stehen', () => {
    const { vorbelegung, feldfehler } = vorbelegungAus({ stichtag: '2026-12-02' }, kontext);
    expect(vorbelegung.stichtag).toBe('2026-12-02');
    expect(feldfehler).toEqual({ stichtag: [EXPORT_STICHTAG_ZUKUNFT] });
  });

  it('Rückweg aus dem Bericht mit denselben Parametern, ohne zip', () => {
    expect(rueckwegZumExport({ stichtag: '2026-09-01', bereich: ['a', 'b'], zip: '1', fremd: 'x' })).toBe(
      '/export?stichtag=2026-09-01&bereich=a&bereich=b',
    );
    expect(rueckwegZumExport({})).toBe('/export');
    expect(stichtagAusAdresse({ stichtag: 'kaputt' }, '2026-12-01')).toBe('2026-12-01');
  });

  it('Excel per fetch: Dateiname, Feldfehler, Abfrage, Zahlen', () => {
    expect(
      dateinameAusDisposition(
        "attachment; filename=\"a.xlsx\"; filename*=UTF-8''readyloop-pruefstand_Elbtal-Foerdertechnik_2026-12-01.xlsx",
      ),
    ).toBe('readyloop-pruefstand_Elbtal-Foerdertechnik_2026-12-01.xlsx');
    expect(dateinameAusDisposition('attachment; filename="b.xlsx"')).toBe('b.xlsx');
    expect(dateinameAusDisposition(null)).toBeNull();
    expect(feldfehlerAusAntwort({ feldfehler: { bereichIds: 'Sie können nur Ihre eigenen Bereiche exportieren.' } })).toEqual({
      bereich: ['Sie können nur Ihre eigenen Bereiche exportieren.'],
    });
    expect(feldfehlerAusAntwort({ feldfehler: { stichtag: ['x'] } })).toEqual({ stichtag: ['x'] });
    expect(feldfehlerAusAntwort('kaputt')).toEqual({});
    expect(exportQuery([['stichtag', '2026-12-01'], ['bereich', 'a'], ['bereich', 'b']])).toBe('stichtag=2026-12-01&bereich=a&bereich=b');
    expect(zahlText(5000)).toBe('5.000');
  });
});
