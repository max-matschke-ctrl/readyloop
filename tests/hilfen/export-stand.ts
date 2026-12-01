// Fixtures für Export-Tests (BE-44): ExportStand von Hand gebaut, unabhängig von standZumStichtag.
import type { ExportStand, FestgelegteFrist, FristStatus, StichtagGeraet, StichtagNachweis, StichtagPruefart } from '@/domain/types';

export const FRIST_B: FestgelegteFrist = {
  monate: 12,
  quelle: 'katalog',
  stufe: 'B',
  fundstelle: 'DGUV Regel 108-007, Abschn. 4',
  quelleUrl: 'https://publikationen.dguv.de/regelwerk/108-007',
  katalogEintragId: 'k-1',
  katalogVersion: 2,
  begruendung: null,
  freigegebenVon: 'u-sifa',
  freigegebenVonName: 'Dr. Jens Hartmann',
  freigegebenAm: '2026-01-15T10:00:00.000Z',
};

export function nachweisFixture(teil: Partial<StichtagNachweis> & Pick<StichtagNachweis, 'id' | 'pruefartId' | 'pruefdatum'>): StichtagNachweis {
  return {
    ergebnis: 'ohne_maengel',
    pruefumfang: 'Sichtprüfung',
    prueferName: 'Tobias Berger, Prüfdienst Berger',
    fristEmpfehlungMonate: null,
    erfasstAm: `${teil.pruefdatum}T14:00:00.000Z`,
    pdfDateiname: 'bericht.pdf',
    pdfSha256: 'ab'.repeat(32),
    ...teil,
  };
}

export function pruefartFixture(teil: Partial<StichtagPruefart> & Pick<StichtagPruefart, 'pruefartId'>): StichtagPruefart {
  return {
    bezeichnung: 'Wiederkehrende Prüfung',
    katalogSchluessel: 'regal.experteninspektion',
    katalogEntwurf: false,
    frist: FRIST_B,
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

export function geraetFixture(teil: Partial<StichtagGeraet> & Pick<StichtagGeraet, 'geraetId'>): StichtagGeraet {
  return {
    bezeichnung: 'Palettenregal Reihe A',
    inventarnummer: 'L-003',
    geraetegruppe: 'regal',
    geraetegruppeLabel: 'Regale',
    kategorie: 'ortsgebunden',
    hersteller: 'SSI Schäfer',
    typ: null,
    seriennummer: null,
    baujahr: 2015,
    bereichId: 'b-lager',
    bereichName: 'Lager',
    bereichAmStichtag: null,
    betriebsstatus: 'in_betrieb',
    ausgemustertAm: null,
    aufbewahrungBis: null,
    gesamtStatus: 'ok',
    gesamtStatusGrund: null,
    naechsteFaelligkeit: '2027-06-01',
    pruefarten: [],
    offeneMaengel: [],
    ...teil,
  };
}

export function standFixture(geraete: StichtagGeraet[], teil: Partial<ExportStand> = {}): ExportStand {
  const zaehler = { ueberfaellig: 0, vor_nutzung_pruefen: 0, unbekannt: 0, gbu: 0, bald_faellig: 0, ok: 0 } as Record<FristStatus, number>;
  for (const g of geraete) zaehler[g.gesamtStatus] += 1;
  return {
    organisation: { name: 'Elbtal Fördertechnik GmbH', bg: 'BG Holz und Metall' },
    auswahl: { stichtag: '2026-12-01', bereichIds: [], mitAusgemusterten: false, nachweise: { umfang: 'letzte' } },
    heute: '2026-12-01',
    erstelltAm: '2026-12-01T09:30:00.000Z',
    erstelltVonName: 'Dr. Jens Hartmann',
    bereiche: [{ id: 'b-lager', name: 'Lager' }],
    rekonstruiert: false,
    geraete,
    zaehler: {
      ...zaehler,
      ausgemustert: 0,
      offeneMaengel: geraete.reduce((n, g) => n + g.offeneMaengel.length, 0),
      gefaehrlich: geraete.reduce((n, g) => n + g.offeneMaengel.filter((m) => m.schwere === 'gefaehrlich').length, 0),
    },
    katalogEntwuerfe: geraete.reduce((n, g) => n + g.pruefarten.filter((p) => p.katalogEntwurf).length, 0),
    aufbewahrungJahre: null,
    ...teil,
  };
}
