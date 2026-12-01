import { describe, expect, it } from 'vitest';
import type { ImportTabelle, ImportVorschau, ImportZeilenErgebnis } from '@/domain/types';
import {
  anlegenText,
  auswahlNachPruefung,
  auswahlText,
  beispielWerte,
  entwurfBauen,
  nichtUebernommen,
  pruefeSchritt2,
  spaltenBuchstabe,
  startVorgaben,
  ueberschreibungSetzen,
  zuordnungSetzen,
} from './import-hilfen';

// Mock-Daten nach Vertrag §13.1 (Server-Funktionen sind bis BE-33 Stubs).
const TABELLE: ImportTabelle = {
  quelle: 'datei',
  dateiname: 'inventar.xlsx',
  dateiTyp: 'xlsx',
  dateiGroesse: 2048,
  dateiSha256: 'a'.repeat(64),
  blatt: 'Inventar',
  blaetter: ['Inventar'],
  kopfzeile: 1,
  spalten: ['Inv.-Nr.', 'Bezeichnung', 'Hersteller', 'Fabriknummer', 'geprüft am', 'Prüfintervall', 'Name'],
  zeilen: [
    { nr: 2, zellen: ['L-101', 'Stehleiter mit sehr langer Bezeichnung über 24', 'Hailo', '', '12.03.2026', '12', 'Erika'], gekuerzt: [] },
    { nr: 3, zellen: ['L-102', '', 'Jungheinrich', 'SN-1', '', '12', 'Max'], gekuerzt: [] },
    { nr: 4, zellen: ['L-103', 'Bohrhammer', 'Bosch', '', '', '', ''], gekuerzt: [] },
    { nr: 5, zellen: ['L-104', 'Akkuschrauber', 'Makita', '', '', '', ''], gekuerzt: [] },
  ],
  ki: null,
  signatur: 'sig',
};
const VORSCHLAG = { inventarnummer: 0, bezeichnung: 1, hersteller: 2, seriennummer: 3, letztePruefung: 4 };

function zeile(nr: number, teil: Partial<ImportZeilenErgebnis>): ImportZeilenErgebnis {
  return {
    nr,
    status: 'bereit',
    waehlbar: true,
    vorausgewaehlt: true,
    bezeichnung: `Gerät ${nr}`,
    inventarnummer: `L-${nr}`,
    seriennummer: null,
    hersteller: null,
    typ: null,
    baujahr: null,
    bereichId: 'b1',
    bereichName: 'Lager',
    kategorie: 'wechselnd',
    geraetegruppe: 'leiter',
    geraetegruppeLabel: 'Leitern und Tritte',
    pruefarten: [
      {
        katalogSchluessel: 'leiter.pruefung',
        bezeichnung: 'Prüfung Leiter',
        katalogEntwurf: true,
        letztePruefung: '2026-03-12',
        letztePruefungHerkunft: 'import',
        herstellerfristMonate: null,
        herstellerfristQuelle: null,
      },
    ],
    meldungen: [],
    dubletten: [],
    ki: null,
    ...teil,
  };
}

const VORSCHAU: ImportVorschau = {
  zeilen: [
    zeile(2, {}),
    zeile(3, {
      status: 'fehler',
      waehlbar: false,
      vorausgewaehlt: false,
      dubletten: [{ feld: 'inventarnummer', ort: 'bestand', geraetId: 'g-3', zeileNr: null }],
      meldungen: [{ art: 'fehler', feld: 'bereich', text: 'Bereich ‚Halle 9‘ gibt es nicht.' }],
      bereichId: null,
      bereichName: null,
    }),
    zeile(4, { status: 'fehler', waehlbar: false, vorausgewaehlt: false, dubletten: [{ feld: 'inventarnummer', ort: 'datei', geraetId: null, zeileNr: 2 }] }),
    zeile(5, { status: 'warnung', vorausgewaehlt: false, dubletten: [{ feld: 'seriennummer', ort: 'bestand', geraetId: null, zeileNr: null }] }),
  ],
  zaehler: { gesamt: 4, bereit: 1, warnung: 1, fehler: 2 },
  ignorierteSpalten: ['Prüfintervall'],
  hinweise: [],
};


describe('import-hilfen', () => {
  it('Spaltenbuchstaben wie Excel', () => {
    expect([0, 1, 25, 26, 49].map(spaltenBuchstabe)).toEqual(['A', 'B', 'Z', 'AA', 'AX']);
  });

  it('Beispielwerte: erste drei nicht leere, je höchstens 24 Zeichen mit „…“', () => {
    const w = beispielWerte(TABELLE, 1);
    expect(w).toHaveLength(3);
    expect(w[0]).toHaveLength(24);
    expect(w[0]!.endsWith('…')).toBe(true);
    expect(w.slice(1)).toEqual(['Bohrhammer', 'Akkuschrauber']);
  });

  it('nicht übernommene Köpfe', () => {
    expect(nichtUebernommen(TABELLE.spalten, VORSCHLAG)).toEqual(['Prüfintervall', 'Name']);
  });

  it('eine Spalte gehört höchstens einem Zielfeld', () => {
    const z = zuordnungSetzen(VORSCHLAG, 'typ', 2);
    expect(z.typ).toBe(2);
    expect(z.hersteller).toBeUndefined();
    expect(zuordnungSetzen(z, 'typ', null).typ).toBeUndefined();
  });

  it('VER mit einem Bereich: Bereich vorausgewählt', () => {
    expect(startVorgaben(['b1']).bereichId).toBe('b1');
    expect(startVorgaben(['b1', 'b2']).bereichId).toBeNull();
  });

  it('Entwurf: ohne Haken keine Herstellerfrist-Spalten (F-55), Standard-Prüfart als null', () => {
    const v = { ...startVorgaben([]), pruefartBezeichnung: 'Wiederkehrende Prüfung', herstellerfristQuelle: 'Betriebsanleitung' };
    const e = entwurfBauen(TABELLE, { ...VORSCHLAG, herstellerfristMonate: 5 }, v, []);
    expect(e.zuordnung.herstellerfristMonate).toBeUndefined();
    expect(e.vorgaben.herstellerfristQuelle).toBeNull();
    expect(e.vorgaben.pruefartBezeichnung).toBeNull();
    const mit = entwurfBauen(TABELLE, { ...VORSCHLAG, herstellerfristMonate: 5 }, { ...v, herstellerfristBestaetigt: true }, []);
    expect(mit.zuordnung.herstellerfristMonate).toBe(5);
    expect(mit.vorgaben.herstellerfristQuelle).toBe('Betriebsanleitung');
    expect(new Set(Object.values(mit.zuordnung)).size).toBe(Object.values(mit.zuordnung).length);
  });

  it('Schritt 2: ohne Bezeichnung kein Weiter; Quelle Pflicht ohne Quell-Spalte', () => {
    expect(pruefeSchritt2({}, startVorgaben([])).bezeichnung).toBe('Bitte eine Spalte für die Bezeichnung wählen.');
    const v = { ...startVorgaben([]), herstellerfristBestaetigt: true, herstellerfristQuelle: 'BA' };
    expect(pruefeSchritt2({ bezeichnung: 1, herstellerfristMonate: 5 }, v).herstellerfristQuelle).toBeDefined();
    expect(pruefeSchritt2({ bezeichnung: 1, herstellerfristMonate: 5, herstellerfristQuelle: 6 }, v)).toEqual({});
  });

  it('Überschreibungen ersetzen je Zeile', () => {
    const l = ueberschreibungSetzen([{ nr: 3, kategorie: 'wechselnd' }], { nr: 3, bereichId: 'b1' });
    expect(l).toEqual([{ nr: 3, bereichId: 'b1' }]);
    expect(ueberschreibungSetzen(l, { nr: 3 })).toEqual([]);
  });

  it('Auswahl: erst vorausgewählte, nach Neuprüfung nur noch wählbare, neu bereite kommen dazu', () => {
    expect(auswahlNachPruefung(null, null, VORSCHAU)).toEqual([2]);
    const neu: ImportVorschau = {
      ...VORSCHAU,
      zeilen: VORSCHAU.zeilen.map((z) =>
        z.nr === 2 ? { ...z, status: 'fehler', waehlbar: false, vorausgewaehlt: false } : z.nr === 3 ? { ...z, status: 'bereit', waehlbar: true, vorausgewaehlt: true } : z,
      ),
    };
    expect(auswahlNachPruefung([2, 5], VORSCHAU, neu)).toEqual([3, 5]);
  });

  it('Texte Bestätigung und Zähler', () => {
    expect(anlegenText(1)).toBe('1 Gerät anlegen');
    expect(anlegenText(8)).toBe('8 Geräte anlegen');
    expect(auswahlText(8, 2)).toBe('8 ausgewählt, davon 2 ausgeblendet');
    expect(auswahlText(7, 0)).toBe('7 ausgewählt');
  });
});
