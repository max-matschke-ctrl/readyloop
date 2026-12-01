// BE-29 (I3K): drei Aussagen, Texte und Übernahme-Hinweis (F-45, F-48), Abnahme docs/backlog.md §10.
import { describe, expect, it } from 'vitest';
import { kompaktAussagen, kompaktTexte, unklarHinweis } from '@/domain/kompakt';
import { uebernahmeHinweis } from '@/domain/nutzung';
import type {
  FristStatus,
  GeraetStatusKern,
  IsoDate,
  KompaktAussagen,
  OeffentlichePruefart,
  StatusErgebnis,
  VorNutzungGrund,
} from '@/domain/types';

function pa(status: FristStatus, faelligAm: IsoDate | null = null, grund?: VorNutzungGrund): OeffentlichePruefart {
  const s: StatusErgebnis = { status, faelligAm, restTage: null, ...(grund ? { grund } : {}) };
  return {
    bezeichnung: `Prüfart ${status}`,
    status: s,
    frist: status === 'gbu' ? null : { monate: 12, quelle: 'katalog', stufe: 'B', fundstelle: 'DGUV V3' },
    letztePruefung: null,
    letztePruefungHerkunft: 'unbekannt',
    letzterNachweis: null,
  };
}

function kern(t: Partial<GeraetStatusKern> = {}): GeraetStatusKern {
  return {
    bezeichnung: 'Leiter',
    inventarnummer: 'L-1',
    hersteller: null,
    typ: null,
    kategorie: 'wechselnd',
    betriebsstatus: 'in_betrieb',
    gesamtStatus: 'ok',
    gesamtStatusGrund: null,
    naechsteFaelligkeit: '2027-03-12',
    nutzung: 'verwendbar',
    pruefarten: [pa('ok', '2027-03-12')],
    offeneMaengel: 0,
    gefaehrlicherMangelOffen: false,
    ...t,
  };
}

describe('kompaktAussagen – Prüfaussage (F-45 Nr. 3)', () => {
  it('ok → geprueft_bis mit naechsteFaelligkeit', () => {
    expect(kompaktAussagen(kern())).toEqual<KompaktAussagen>({
      nutzung: 'verwendbar',
      nutzungGrund: null,
      pruefung: { art: 'geprueft_bis', datum: '2027-03-12' },
      maengel: { art: 'keine' },
    });
  });
  it('bald_faellig → geprueft_bis, Nutzung verwendbar', () => {
    const a = kompaktAussagen(
      kern({ gesamtStatus: 'bald_faellig', naechsteFaelligkeit: '2026-12-10', pruefarten: [pa('bald_faellig', '2026-12-10'), pa('ok', '2027-05-01')] }),
    );
    expect(a.pruefung).toEqual({ art: 'geprueft_bis', datum: '2026-12-10' });
    expect(a.nutzung).toBe('verwendbar');
  });
  it('zwei überfällige Prüfarten → ueberfaellig mit dem früheren Datum', () => {
    const a = kompaktAussagen(
      kern({
        gesamtStatus: 'ueberfaellig',
        nutzung: 'nicht_verwenden',
        naechsteFaelligkeit: '2026-09-01',
        pruefarten: [pa('ueberfaellig', '2026-11-01'), pa('ueberfaellig', '2026-09-01'), pa('ok', '2027-01-01')],
      }),
    );
    expect(a.pruefung).toEqual({ art: 'ueberfaellig', seit: '2026-09-01' });
    expect(a.nutzungGrund).toBe('pruefung_ueberfaellig');
  });
  it('außer Betrieb + Frist abgelaufen → nicht_verwenden „Außer Betrieb“, Prüfung ueberfaellig', () => {
    const a = kompaktAussagen(
      kern({
        betriebsstatus: 'ausser_betrieb',
        gesamtStatus: 'vor_nutzung_pruefen',
        gesamtStatusGrund: 'ausser_betrieb',
        nutzung: 'nicht_verwenden',
        naechsteFaelligkeit: '2026-10-01',
        pruefarten: [pa('vor_nutzung_pruefen', '2026-10-01', 'ausser_betrieb')],
      }),
    );
    expect(a).toMatchObject({ nutzung: 'nicht_verwenden', nutzungGrund: 'ausser_betrieb', pruefung: { art: 'ueberfaellig', seit: '2026-10-01' } });
    expect(kompaktTexte(a).nutzung).toBe('Nicht verwenden – Außer Betrieb');
  });
  it('außer Betrieb + Frist gültig → Prüfung geprueft_bis', () => {
    const a = kompaktAussagen(kern({ betriebsstatus: 'ausser_betrieb', nutzung: 'nicht_verwenden' }));
    expect(a).toMatchObject({ nutzungGrund: 'ausser_betrieb', pruefung: { art: 'geprueft_bis', datum: '2027-03-12' } });
  });
  it('Anlass offen → vor_nutzung_pruefen/anlass', () => {
    const a = kompaktAussagen(
      kern({
        gesamtStatus: 'vor_nutzung_pruefen',
        gesamtStatusGrund: 'anlass',
        nutzung: 'nicht_verwenden',
        pruefarten: [pa('vor_nutzung_pruefen', '2027-03-12', 'anlass')],
      }),
    );
    expect(a).toMatchObject({ nutzungGrund: 'anlass', pruefung: { art: 'vor_nutzung_pruefen', grund: 'anlass' } });
    expect(kompaktTexte(a)).toMatchObject({ nutzung: 'Nicht verwenden – Muss vor der Nutzung geprüft werden', pruefung: 'Prüfung vor der Nutzung nötig' });
  });
  it('Anlass + nicht bestanden an zwei Prüfarten → nicht_bestanden', () => {
    const a = kompaktAussagen(
      kern({
        gesamtStatus: 'vor_nutzung_pruefen',
        nutzung: 'nicht_verwenden',
        pruefarten: [pa('vor_nutzung_pruefen', '2027-03-12', 'anlass'), pa('vor_nutzung_pruefen', '2027-06-01', 'nicht_bestanden')],
      }),
    );
    expect(a).toMatchObject({ nutzungGrund: 'nicht_bestanden', pruefung: { art: 'vor_nutzung_pruefen', grund: 'nicht_bestanden' } });
    expect(kompaktTexte(a)).toMatchObject({ nutzung: 'Nicht verwenden – Letzte Prüfung nicht bestanden', pruefung: 'Letzte Prüfung nicht bestanden' });
  });
  it('unbekannt + gbu → unbekannt', () => {
    const a = kompaktAussagen(kern({ gesamtStatus: 'unbekannt', nutzung: 'unklar', naechsteFaelligkeit: null, pruefarten: [pa('unbekannt'), pa('gbu')] }));
    expect(a).toMatchObject({ nutzung: 'unklar', nutzungGrund: null, pruefung: { art: 'unbekannt' } });
  });
  it('nur gbu → nicht_festgelegt', () => {
    const a = kompaktAussagen(kern({ gesamtStatus: 'gbu', nutzung: 'unklar', naechsteFaelligkeit: null, pruefarten: [pa('gbu')] }));
    expect(a.pruefung).toEqual({ art: 'nicht_festgelegt' });
  });
  it('ohne Prüfart → nicht_festgelegt', () => {
    const a = kompaktAussagen(kern({ gesamtStatus: 'gbu', nutzung: 'unklar', naechsteFaelligkeit: null, pruefarten: [] }));
    expect(a.pruefung).toEqual({ art: 'nicht_festgelegt' });
  });
  it('überfällig + unbekannt → ueberfaellig', () => {
    const a = kompaktAussagen(
      kern({ gesamtStatus: 'ueberfaellig', nutzung: 'nicht_verwenden', naechsteFaelligkeit: '2026-08-01', pruefarten: [pa('unbekannt'), pa('ueberfaellig', '2026-08-01')] }),
    );
    expect(a.pruefung).toEqual({ art: 'ueberfaellig', seit: '2026-08-01' });
  });
});

describe('kompaktAussagen – Mängel (F-45 Nr. 1)', () => {
  it('0 → keine', () => expect(kompaktAussagen(kern()).maengel).toEqual({ art: 'keine' }));
  it('2 erhebliche → offen/2', () => {
    const a = kompaktAussagen(kern({ offeneMaengel: 2 }));
    expect(a.maengel).toEqual({ art: 'offen', anzahl: 2 });
    expect(kompaktTexte(a).maengel).toBe('2 Mängel gemeldet');
  });
  it('1 gefährlich + 1 gering → gefaehrlich/2', () => {
    const a = kompaktAussagen(kern({ offeneMaengel: 2, gefaehrlicherMangelOffen: true, nutzung: 'nicht_verwenden', gesamtStatus: 'vor_nutzung_pruefen' }));
    expect(a.maengel).toEqual({ art: 'gefaehrlich', anzahl: 2 });
    expect(kompaktTexte(a).maengel).toBe('Gefährlicher Mangel gemeldet · 2 Mängel offen');
  });
  it('gefährlicher Mangel bei gültiger Frist → nicht_verwenden „Gefährlicher Mangel gemeldet“, Prüfung geprueft_bis (F-45 Unabhängigkeit)', () => {
    const a = kompaktAussagen(
      kern({ offeneMaengel: 1, gefaehrlicherMangelOffen: true, nutzung: 'nicht_verwenden', gesamtStatus: 'vor_nutzung_pruefen', gesamtStatusGrund: 'gefaehrlicher_mangel' }),
    );
    expect(a).toEqual<KompaktAussagen>({
      nutzung: 'nicht_verwenden',
      nutzungGrund: 'gefaehrlicher_mangel',
      pruefung: { art: 'geprueft_bis', datum: '2027-03-12' },
      maengel: { art: 'gefaehrlich', anzahl: 1 },
    });
    expect(kompaktTexte(a)).toEqual({
      nutzung: 'Nicht verwenden – Gefährlicher Mangel gemeldet',
      nutzungZusatz: null,
      pruefung: 'Geprüft bis 12.03.2027',
      maengel: 'Gefährlicher Mangel gemeldet',
    });
  });
});

describe('kompaktTexte (F-45, Q-64)', () => {
  it('verwendbar → Sätze wörtlich, Datum TT.MM.JJJJ', () => {
    expect(kompaktTexte(kompaktAussagen(kern()))).toEqual({
      nutzung: 'Verwendbar',
      nutzungZusatz: 'Vor Benutzung auf sichtbare Schäden prüfen.',
      pruefung: 'Geprüft bis 12.03.2027',
      maengel: 'Keine offenen Mängel',
    });
  });
  it('überfällig, unklar, 1 Mangel', () => {
    expect(kompaktTexte({ nutzung: 'nicht_verwenden', nutzungGrund: 'pruefung_ueberfaellig', pruefung: { art: 'ueberfaellig', seit: '2026-11-01' }, maengel: { art: 'offen', anzahl: 1 } })).toEqual({
      nutzung: 'Nicht verwenden – Prüfung überfällig',
      nutzungZusatz: null,
      pruefung: 'Prüfung überfällig seit 01.11.2026',
      maengel: '1 Mangel gemeldet',
    });
    expect(kompaktTexte({ nutzung: 'unklar', nutzungGrund: null, pruefung: { art: 'unbekannt' }, maengel: { art: 'keine' } })).toMatchObject({
      nutzung: 'Vor Nutzung Verantwortlichen fragen',
      nutzungZusatz: null,
      pruefung: 'Prüfdatum unbekannt',
    });
    expect(kompaktTexte({ nutzung: 'unklar', nutzungGrund: null, pruefung: { art: 'nicht_festgelegt' }, maengel: { art: 'keine' } }).pruefung).toBe(
      'Prüftermin noch nicht festgelegt',
    );
  });
  it('kein Text enthält „Monate“, „Stufe“, „Quelle“, „GBU“', () => {
    const faelle: GeraetStatusKern[] = [
      kern(),
      kern({ nutzung: 'unklar', gesamtStatus: 'gbu', naechsteFaelligkeit: null, pruefarten: [pa('gbu')] }),
      kern({ nutzung: 'unklar', gesamtStatus: 'unbekannt', naechsteFaelligkeit: null, pruefarten: [pa('unbekannt')] }),
      kern({ nutzung: 'nicht_verwenden', pruefarten: [pa('ueberfaellig', '2026-01-01')], offeneMaengel: 3, gefaehrlicherMangelOffen: true }),
      kern({ nutzung: 'nicht_verwenden', pruefarten: [pa('vor_nutzung_pruefen', '2027-01-01', 'anlass')], offeneMaengel: 1 }),
      kern({ betriebsstatus: 'ausser_betrieb', nutzung: 'nicht_verwenden' }),
    ];
    for (const k of faelle) {
      const a = kompaktAussagen(k);
      const text = JSON.stringify([kompaktTexte(a), unklarHinweis(a)]);
      for (const wort of ['Monate', 'Stufe', 'Quelle', 'GBU']) expect(text).not.toContain(wort);
    }
  });
});

describe('unklarHinweis (F-48)', () => {
  it('unbekannt', () => {
    const a = kompaktAussagen(kern({ gesamtStatus: 'unbekannt', nutzung: 'unklar', naechsteFaelligkeit: null, pruefarten: [pa('unbekannt')] }));
    expect(unklarHinweis(a)).toBe('Prüfdatum unbekannt. Vor der Nutzung beim Verantwortlichen nachfragen.');
  });
  it('nicht_festgelegt', () => {
    const a = kompaktAussagen(kern({ gesamtStatus: 'gbu', nutzung: 'unklar', naechsteFaelligkeit: null, pruefarten: [pa('gbu')] }));
    expect(unklarHinweis(a)).toBe('Prüftermin noch nicht festgelegt. Vor der Nutzung beim Verantwortlichen nachfragen.');
  });
  it('sonst null', () => {
    expect(unklarHinweis(kompaktAussagen(kern()))).toBeNull();
    expect(unklarHinweis(kompaktAussagen(kern({ nutzung: 'nicht_verwenden', pruefarten: [pa('ueberfaellig', '2026-01-01')] })))).toBeNull();
  });
});

describe('Regression F-48: unklar sperrt die Übernahme nicht', () => {
  it("uebernahmeHinweis({wechselnd, in_betrieb}, 'unklar') === null", () => {
    expect(uebernahmeHinweis({ kategorie: 'wechselnd', betriebsstatus: 'in_betrieb' }, 'unklar')).toBeNull();
  });
});
