// BE-53 (I4e): Domäne Lebenszyklus (F-79–F-83), Nutzung/Kompakt „Ausgemustert“ (F-80). Abnahme docs/backlog.md §16.3.
import { describe, expect, it } from 'vitest';
import { kompaktAussagen, kompaktTexte } from '@/domain/kompakt';
import {
  aufbewahrungBis,
  ausgemustertSperre,
  folgenBrauchenBestaetigung,
  lebenszyklusFolgen,
  nachfristAbgelaufen,
  stammdatenAenderungen,
} from '@/domain/lebenszyklus';
import { nutzungAus, uebernahmeHinweis } from '@/domain/nutzung';
import { AUSGEMUSTERT_FEHLER, KOMPAKT_NUTZUNG_GRUENDE, type Geraet, type GeraetStatusKern, type StammdatenFeld } from '@/domain/types';

const NULL_ZAEHLER = { offeneMaengel: 0, offeneAnlaesse: 0 };

describe('lebenszyklusFolgen – Ausmustern (F-79)', () => {
  it('zugeordnetes personenbezogenes Gerät → Zuordnung lösen', () => {
    const f = lebenszyklusFolgen({ kategorie: 'personenbezogen', zugeordnetAn: 'ma-1' }, false, { art: 'ausmustern' }, NULL_ZAEHLER);
    expect(f).toEqual({ zuordnungLoesen: true, uebernahmeBeenden: false, offeneMaengel: 0, offeneAnlaesse: 0 });
  });
  it('wechselnd mit offener Übernahme → beenden; Zähler offener Mängel/Anlässe', () => {
    const f = lebenszyklusFolgen({ kategorie: 'wechselnd', zugeordnetAn: null }, true, { art: 'ausmustern' }, { offeneMaengel: 2, offeneAnlaesse: 1 });
    expect(f).toEqual({ zuordnungLoesen: false, uebernahmeBeenden: true, offeneMaengel: 2, offeneAnlaesse: 1 });
  });
  it('ohne Zuordnung und Übernahme → keine Bestätigungs-Folge', () => {
    const f = lebenszyklusFolgen({ kategorie: 'ortsgebunden', zugeordnetAn: null }, false, { art: 'ausmustern' }, NULL_ZAEHLER);
    expect(folgenBrauchenBestaetigung(f)).toBe(false);
  });
});

describe('lebenszyklusFolgen – Kategoriewechsel (F-83)', () => {
  it('personenbezogen → wechselnd mit Zuordnung → Zuordnung lösen', () => {
    const f = lebenszyklusFolgen({ kategorie: 'personenbezogen', zugeordnetAn: 'ma-1' }, false, { art: 'kategorie', neu: 'wechselnd' }, NULL_ZAEHLER);
    expect(f.zuordnungLoesen).toBe(true);
    expect(f.uebernahmeBeenden).toBe(false);
    expect(folgenBrauchenBestaetigung(f)).toBe(true);
  });
  it('wechselnd → ortsgebunden mit Übernahme → beenden', () => {
    const f = lebenszyklusFolgen({ kategorie: 'wechselnd', zugeordnetAn: null }, true, { art: 'kategorie', neu: 'ortsgebunden' }, { offeneMaengel: 3, offeneAnlaesse: 0 });
    expect(f).toEqual({ zuordnungLoesen: false, uebernahmeBeenden: true, offeneMaengel: 0, offeneAnlaesse: 0 });
  });
  it('ortsgebunden → wechselnd → keine Folge', () => {
    const f = lebenszyklusFolgen({ kategorie: 'ortsgebunden', zugeordnetAn: null }, false, { art: 'kategorie', neu: 'wechselnd' }, NULL_ZAEHLER);
    expect(folgenBrauchenBestaetigung(f)).toBe(false);
  });
  it('gleiche Kategorie → keine Folge, auch mit Übernahme', () => {
    const f = lebenszyklusFolgen({ kategorie: 'wechselnd', zugeordnetAn: null }, true, { art: 'kategorie', neu: 'wechselnd' }, NULL_ZAEHLER);
    expect(folgenBrauchenBestaetigung(f)).toBe(false);
  });
  it('personenbezogen ohne Zuordnung → keine Folge', () => {
    const f = lebenszyklusFolgen({ kategorie: 'personenbezogen', zugeordnetAn: null }, false, { art: 'kategorie', neu: 'ortsgebunden' }, NULL_ZAEHLER);
    expect(folgenBrauchenBestaetigung(f)).toBe(false);
  });
});

const ALT: Pick<Geraet, StammdatenFeld> = {
  bezeichnung: 'Palettenregal Reihe A',
  inventarnummer: 'L-003',
  hersteller: 'SSI Schäfer',
  typ: null,
  seriennummer: null,
  baujahr: 2015,
  einsatzort: null,
  kategorie: 'ortsgebunden',
};
const neu = (t: Partial<Record<StammdatenFeld, string | number | null>> = {}): Record<StammdatenFeld, string | number | null> => ({ ...ALT, ...t });

describe('stammdatenAenderungen (F-83)', () => {
  it('ohne Änderung → []', () => {
    expect(stammdatenAenderungen(ALT, neu(), 2026)).toEqual([]);
  });
  it('nur geänderte Felder, in fester Reihenfolge', () => {
    expect(stammdatenAenderungen(ALT, neu({ kategorie: 'wechselnd', bezeichnung: 'Regal A' }), 2026)).toEqual([
      { feld: 'bezeichnung', alt: 'Palettenregal Reihe A', neu: 'Regal A' },
      { feld: 'kategorie', alt: 'ortsgebunden', neu: 'wechselnd' },
    ]);
  });
  it('Trimmen; leerer String = null', () => {
    expect(stammdatenAenderungen(ALT, neu({ hersteller: '  ', typ: '  RX 2 ' }), 2026)).toEqual([
      { feld: 'hersteller', alt: 'SSI Schäfer', neu: null },
      { feld: 'typ', alt: null, neu: 'RX 2' },
    ]);
  });
  it('Inventarnummer nur Leerraum geändert („L-003 “) → keine Änderung', () => {
    expect(stammdatenAenderungen(ALT, neu({ inventarnummer: 'L-003 ' }), 2026)).toEqual([]);
  });
  it('Baujahr als Text wird Zahl; 1899 und aktuelles Jahr + 1 → Fehler', () => {
    expect(stammdatenAenderungen(ALT, neu({ baujahr: '2016' }), 2026)).toEqual([{ feld: 'baujahr', alt: 2015, neu: 2016 }]);
    expect(() => stammdatenAenderungen(ALT, neu({ baujahr: 1899 }), 2026)).toThrow();
    expect(() => stammdatenAenderungen(ALT, neu({ baujahr: 2027 }), 2026)).toThrow();
    expect(stammdatenAenderungen(ALT, neu({ baujahr: 2026 }), 2026)).toHaveLength(1);
    expect(stammdatenAenderungen(ALT, neu({ baujahr: 1900 }), 2026)).toHaveLength(1);
  });
  it('Einsatzort-Override setzen und zurücksetzen', () => {
    expect(stammdatenAenderungen(ALT, neu({ einsatzort: 'baustelle' }), 2026)).toEqual([{ feld: 'einsatzort', alt: null, neu: 'baustelle' }]);
    expect(stammdatenAenderungen({ ...ALT, einsatzort: 'baustelle' }, neu({ einsatzort: '' }), 2026)).toEqual([
      { feld: 'einsatzort', alt: 'baustelle', neu: null },
    ]);
  });
});

describe('aufbewahrungBis / nachfristAbgelaufen (F-82)', () => {
  it('10 Jahre ab Ausmusterung', () => {
    expect(aufbewahrungBis('2026-12-01T10:00:00Z', 10)).toBe('2036-12-01');
  });
  it('null = unbegrenzt', () => {
    expect(aufbewahrungBis('2026-12-01T10:00:00Z', null)).toBe('unbegrenzt');
  });
  it('29.02.2028 + 1 Jahr = 28.02.2029', () => {
    expect(aufbewahrungBis('2028-02-29T10:00:00Z', 1)).toBe('2029-02-28');
  });
  it('Kalendertag in Europe/Berlin (23:30 UTC = nächster Tag)', () => {
    expect(aufbewahrungBis('2026-11-30T23:30:00Z', 1)).toBe('2027-12-01');
  });
  it('abgelaufen nur, wenn das Datum vor heute liegt; unbegrenzt nie', () => {
    expect(nachfristAbgelaufen('2036-12-01', '2036-12-01')).toBe(false);
    expect(nachfristAbgelaufen('2036-12-01', '2036-12-02')).toBe(true);
    expect(nachfristAbgelaufen('unbegrenzt', '2099-01-01')).toBe(false);
  });
});

describe('ausgemustertSperre (F-80)', () => {
  it('ausgemustert → Meldung, sonst null', () => {
    expect(ausgemustertSperre({ betriebsstatus: 'ausgemustert' })).toBe(AUSGEMUSTERT_FEHLER);
    expect(ausgemustertSperre({ betriebsstatus: 'ausser_betrieb' })).toBeNull();
    expect(ausgemustertSperre({ betriebsstatus: 'in_betrieb' })).toBeNull();
  });
});

describe('Nutzung und Kompakt bei „ausgemustert“ (F-80)', () => {
  const kern = (t: Partial<GeraetStatusKern>): GeraetStatusKern => ({
    bezeichnung: 'Stehleiter',
    inventarnummer: 'L-008',
    hersteller: null,
    typ: null,
    kategorie: 'wechselnd',
    betriebsstatus: 'ausgemustert',
    gesamtStatus: 'ok',
    gesamtStatusGrund: null,
    naechsteFaelligkeit: '2027-03-12',
    nutzung: nutzungAus('ok', 'ausgemustert'),
    pruefarten: [],
    offeneMaengel: 1,
    gefaehrlicherMangelOffen: true,
    ...t,
  });
  it('nutzungAus → nicht_verwenden', () => {
    expect(nutzungAus('ok', 'ausgemustert')).toBe('nicht_verwenden');
  });
  it('Grund „ausgemustert“ steht an erster Stelle, vor gefährlichem Mangel und außer Betrieb', () => {
    expect(KOMPAKT_NUTZUNG_GRUENDE[0]).toBe('ausgemustert');
    const a = kompaktAussagen(kern({}));
    expect(a.nutzungGrund).toBe('ausgemustert');
    expect(kompaktTexte(a).nutzung).toBe('Nicht verwenden – Ausgemustert');
  });
  it('außer Betrieb bleibt „Außer Betrieb“', () => {
    expect(kompaktAussagen(kern({ betriebsstatus: 'ausser_betrieb' })).nutzungGrund).toBe('ausser_betrieb');
  });
  it('uebernahmeHinweis lehnt ausgemustert ab', () => {
    expect(uebernahmeHinweis({ kategorie: 'wechselnd', betriebsstatus: 'ausgemustert' }, 'nicht_verwenden')).toBe('ausser_betrieb');
    expect(uebernahmeHinweis({ kategorie: 'ortsgebunden', betriebsstatus: 'ausgemustert' }, 'nicht_verwenden')).toBe('nicht_wechselnd');
  });
});
