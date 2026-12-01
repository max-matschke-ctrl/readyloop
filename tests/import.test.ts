// BE-31 (I4a): Domäne Import – Normalisierung, Spaltenvorschlag, CSV, Datum, Abgleich, Prüfung, Anlagen.
// Abnahme docs/backlog.md §12 BE-31; heute = '2026-12-01'.
import { describe, expect, it } from 'vitest';
import {
  bereichAus,
  datumAusZelle,
  dublettenWerte,
  excelSerienzahl,
  gruppeAus,
  importAnlagen,
  kategorieAus,
  normalisiereNummer,
  normalisiereText,
  parseCsv,
  pruefeImport,
  spaltenVorschlag,
  type ImportPruefKontext,
} from '@/domain/import';
import type {
  Bereich,
  GeraetegruppeOption,
  ImportEntwurf,
  ImportTabelle,
  ImportVorgaben,
  ImportZuordnung,
} from '@/domain/types';

const HEUTE = '2026-12-01';

const LAGER: Bereich = { id: 'b-lager', organisationId: 'o1', standortId: 's1', name: 'Lager', einsatzort: 'lager_logistik' };
const PRODUKTION: Bereich = { ...LAGER, id: 'b-prod', name: 'Produktion' };

const GRUPPEN: GeraetegruppeOption[] = [
  {
    schluessel: 'leiter',
    label: 'Leitern und Tritte',
    pruefarten: [{ schluessel: 'leiter.wiederkehrend', bezeichnung: 'Wiederkehrende Prüfung', stufe: 'D', intervallMonate: 12, freigabestatus: 'entwurf' }],
  },
  {
    schluessel: 'lastaufnahmemittel',
    label: 'Lastaufnahme- und Anschlagmittel',
    pruefarten: [
      { schluessel: 'lastaufnahmemittel.wiederkehrend', bezeichnung: 'Wiederkehrende Prüfung', stufe: 'B', intervallMonate: 12, freigabestatus: 'freigegeben' },
      { schluessel: 'lastaufnahmemittel.risspruefung', bezeichnung: 'Rissprüfung', stufe: 'B', intervallMonate: 36, freigabestatus: 'freigegeben' },
    ],
  },
];

function kontext(t: Partial<ImportPruefKontext> = {}): ImportPruefKontext {
  return {
    heute: HEUTE,
    alleBereiche: [LAGER, PRODUKTION],
    erlaubteBereichIds: [LAGER.id], // VER nur Lager
    gruppen: GRUPPEN,
    bestand: { inventarnummern: [{ wert: 'l-003', geraetId: 'g-3' }], seriennummern: [{ wert: 'sn-1', geraetId: null }] },
    ...t,
  };
}

const SPALTEN = ['Bezeichnung', 'Inventarnummer', 'Seriennummer', 'Bereich', 'Kategorie', 'Gruppe', 'Prüfart', 'geprüft am', 'Intervall', 'Quelle'];
const ZUORDNUNG: ImportZuordnung = {
  bezeichnung: 0, inventarnummer: 1, seriennummer: 2, bereich: 3, kategorie: 4, geraetegruppe: 5, pruefart: 6, letztePruefung: 7,
};

type Zeile = Partial<Record<'bez' | 'inv' | 'sn' | 'bereich' | 'kat' | 'gruppe' | 'pruefart' | 'datum' | 'frist' | 'quelle', string>>;

function zeile(z: Zeile): string[] {
  return [z.bez ?? '', z.inv ?? '', z.sn ?? '', z.bereich ?? '', z.kat ?? '', z.gruppe ?? '', z.pruefart ?? '', z.datum ?? '', z.frist ?? '', z.quelle ?? ''];
}

const VORGABEN: ImportVorgaben = {
  bereichId: null,
  kategorie: null,
  geraetegruppe: null,
  pruefartBezeichnung: null,
  herstellerfristBestaetigt: false,
  herstellerfristQuelle: null,
};

function entwurf(zeilen: Zeile[], t: { zuordnung?: ImportZuordnung; vorgaben?: Partial<ImportVorgaben>; ueberschreibungen?: ImportEntwurf['ueberschreibungen'] } = {}): ImportEntwurf {
  const tabelle: ImportTabelle = {
    quelle: 'datei',
    dateiname: 'inventar.xlsx',
    dateiTyp: 'xlsx',
    dateiGroesse: 1000,
    dateiSha256: 'a'.repeat(64),
    blatt: 'Inventar',
    blaetter: ['Inventar'],
    kopfzeile: 1,
    spalten: SPALTEN,
    zeilen: zeilen.map((z, i) => ({ nr: i + 2, zellen: zeile(z), gekuerzt: [] })),
    ki: null,
    signatur: 'x',
  };
  return {
    tabelle,
    zuordnung: t.zuordnung ?? ZUORDNUNG,
    vorgaben: { ...VORGABEN, ...t.vorgaben },
    ueberschreibungen: t.ueberschreibungen ?? [],
  };
}

const GUELTIG: Zeile = { bez: 'Stehleiter 6 Stufen', inv: 'L-100', bereich: 'Lager', kat: 'mobil', gruppe: 'Leiter', datum: '12.03.2026' };

function texte(e: { meldungen: { text: string }[] }): string {
  return e.meldungen.map((m) => m.text).join(' | ');
}

describe('Normalisierung', () => {
  it('normalisiereText', () => {
    expect(normalisiereText('Inv.-Nr.')).toBe('invnr');
    expect(normalisiereText('Prüfdatum')).toBe('pruefdatum');
    expect(normalisiereText('Größe ÄÖÜ')).toBe('groesseaeoeue');
  });
  it('normalisiereNummer', () => {
    expect(normalisiereNummer(' L 001 ')).toBe('l001');
    expect(normalisiereNummer('SN\t-  1')).toBe('sn1');
    // Entscheidung Max: Leerzeichen und Bindestriche zählen nicht (Backlog-Fall „l 003“ = „L-003“)
    expect(normalisiereNummer('l 003')).toBe(normalisiereNummer('L-003'));
    expect(normalisiereNummer('L-003')).toBe('l003');
    expect(normalisiereNummer('X--1 a')).toBe('x1a');
  });
});

describe('spaltenVorschlag (F-51)', () => {
  it('US-47: Köpfe aus der Excel-Liste', () => {
    const z = spaltenVorschlag(['Inv.-Nr.', 'Bezeichnung', 'Hersteller', 'Fabriknummer', 'geprüft am', 'Prüfintervall', 'Name']);
    expect(z).toEqual({ inventarnummer: 0, bezeichnung: 1, hersteller: 2, seriennummer: 3, letztePruefung: 4 });
    expect(Object.values(z)).not.toContain(5);
    expect(Object.values(z)).not.toContain(6);
  });
  it('doppelte Köpfe → linke Spalte; kein Zielfeld und keine Spalte zweimal', () => {
    const z = spaltenVorschlag(['Bezeichnung', 'Bezeichnung', 'Inventar-Nr', 'S/N', 'Prüfdatum', 'letzte Prüfung']);
    expect(z.bezeichnung).toBe(0);
    expect(z.inventarnummer).toBe(2);
    expect(z.seriennummer).toBe(3);
    expect(z.letztePruefung).toBe(4);
    const werte = Object.values(z);
    expect(new Set(werte).size).toBe(werte.length);
  });
  it('Herstellerfrist nie automatisch, mehrdeutige Köpfe nicht', () => {
    const z = spaltenVorschlag(['Herstellerfrist', 'Prüffrist (Monate)', 'Nr.', 'ID', 'Name']);
    expect(z).toEqual({});
  });
  it('exakt vor „beginnt mit“', () => {
    const z = spaltenVorschlag(['Bezeichnung lang', 'Bezeichnung']);
    expect(z.bezeichnung).toBe(1);
    expect(spaltenVorschlag(['Bezeichnung lang']).bezeichnung).toBe(0);
  });
});

describe('parseCsv', () => {
  it('Semikolon, Anführungszeichen, Escape, Zeilenumbruch im Feld, CRLF und LF, leere letzte Zeile', () => {
    const r = parseCsv('a;b;c\r\n"x;y";"sagt ""hi""";"Zeile1\nZeile2"\n1;2;3\n');
    expect(r.trennzeichen).toBe(';');
    expect(r.zeilen).toEqual([
      ['a', 'b', 'c'],
      ['x;y', 'sagt "hi"', 'Zeile1\nZeile2'],
      ['1', '2', '3'],
    ]);
  });
  it('Tab-getrennt', () => {
    expect(parseCsv('a\tb\n1\t2').zeilen).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseCsv('a\tb\n1\t2').trennzeichen).toBe('\t');
  });
  it('Komma und BOM', () => {
    const r = parseCsv('﻿a,b\n1,2');
    expect(r.trennzeichen).toBe(',');
    expect(r.zeilen).toEqual([['a', 'b'], ['1', '2']]);
  });
  it('Trennzeichen-Erkennung: häufigstes in der Kopfzeile außerhalb von Anführungszeichen', () => {
    expect(parseCsv('a;b,c;d\n1;2;3').trennzeichen).toBe(';');
    expect(parseCsv('"a;b;c",d,e\n1,2,3').trennzeichen).toBe(',');
  });
  it('leere Zeilen in der Mitte bleiben erhalten (Zeilennummern)', () => {
    expect(parseCsv('a;b\n\n1;2\n').zeilen).toEqual([['a', 'b'], [''], ['1', '2']]);
  });
});

describe('datumAusZelle (F-52, Q-74)', () => {
  it('erkannte Formate', () => {
    expect(datumAusZelle('12.03.2026', HEUTE)).toEqual({ datum: '2026-03-12', meldung: null });
    expect(datumAusZelle('2.3.2026', HEUTE)).toEqual({ datum: '2026-03-02', meldung: null });
    expect(datumAusZelle('2026-03-12', HEUTE)).toEqual({ datum: '2026-03-12', meldung: null });
    expect(datumAusZelle('46093', HEUTE)).toEqual({ datum: '2026-03-12', meldung: null });
  });
  it('zweistelliges Jahr → Datum mit Warnung', () => {
    const r = datumAusZelle('12.03.26', HEUTE);
    expect(r.datum).toBe('2026-03-12');
    expect(r.meldung?.art).toBe('warnung');
  });
  it.each(['03/2025', 'März 2025', 'ca. 2023', 'siehe Ordner', '2023'])('%s → kein Datum, Warnung', (w) => {
    const r = datumAusZelle(w, HEUTE);
    expect(r.datum).toBeNull();
    expect(r.meldung?.art).toBe('warnung');
    expect(r.meldung?.feld).toBe('letztePruefung');
  });
  it('„03/2025“ nennt „nur Monat angegeben“', () => {
    expect(datumAusZelle('03/2025', HEUTE).meldung?.text).toContain('nur Monat angegeben – Prüfdatum unbekannt');
  });
  it.each(['31.02.2026', '02.12.2026', '1949-12-31'])('%s → kein Datum, Fehler', (w) => {
    const r = datumAusZelle(w, HEUTE);
    expect(r.datum).toBeNull();
    expect(r.meldung?.art).toBe('fehler');
  });
  it('heute ist erlaubt; leer → null ohne Meldung', () => {
    expect(datumAusZelle('01.12.2026', HEUTE).datum).toBe('2026-12-01');
    expect(datumAusZelle('', HEUTE)).toEqual({ datum: null, meldung: null });
    expect(datumAusZelle('   ', HEUTE)).toEqual({ datum: null, meldung: null });
  });
  it('excelSerienzahl: 1900-System', () => {
    expect(excelSerienzahl(1)).toBe('1900-01-01');
    expect(excelSerienzahl(59)).toBe('1900-02-28');
    expect(excelSerienzahl(60)).toBeNull();
    expect(excelSerienzahl(61)).toBe('1900-03-01');
    expect(excelSerienzahl(46093.75)).toBe('2026-03-12');
    expect(excelSerienzahl(0)).toBeNull();
    expect(excelSerienzahl(100001)).toBeNull();
  });
});

describe('Abgleich Kategorie, Gruppe, Bereich', () => {
  it('kategorieAus', () => {
    expect(kategorieAus('PSA')).toBe('personenbezogen');
    expect(kategorieAus('persönlich')).toBe('personenbezogen');
    expect(kategorieAus('ortsfest')).toBe('ortsgebunden');
    expect(kategorieAus('Pool')).toBe('wechselnd');
    expect(kategorieAus('Wechselnder Einsatzort')).toBe('wechselnd');
    expect(kategorieAus('xyz')).toBeNull();
  });
  it('gruppeAus', () => {
    expect(gruppeAus('Leitern und Tritte', GRUPPEN)?.schluessel).toBe('leiter');
    expect(gruppeAus('leiter', GRUPPEN)?.schluessel).toBe('leiter');
    expect(gruppeAus('Schweißgerät', GRUPPEN)).toBeNull();
  });
  it('bereichAus', () => {
    expect(bereichAus(' lager ', [LAGER, PRODUKTION])?.id).toBe(LAGER.id);
    expect(bereichAus('Halle 9', [LAGER, PRODUKTION])).toBeNull();
  });
});

describe('pruefeImport (F-52, F-53)', () => {
  it('gültige Zeile mit Gruppe leiter und Datum → bereit, Prüfart aus dem Katalog, Herkunft import', () => {
    const v = pruefeImport(entwurf([GUELTIG]), kontext());
    const z = v.zeilen[0]!;
    expect(z.status).toBe('bereit');
    expect(z.waehlbar).toBe(true);
    expect(z.vorausgewaehlt).toBe(true);
    expect(z.bereichId).toBe(LAGER.id);
    expect(z.kategorie).toBe('wechselnd');
    expect(z.geraetegruppe).toBe('leiter');
    expect(z.pruefarten).toEqual([
      {
        katalogSchluessel: 'leiter.wiederkehrend',
        bezeichnung: 'Wiederkehrende Prüfung',
        katalogEntwurf: true,
        letztePruefung: '2026-03-12',
        letztePruefungHerkunft: 'import',
        herstellerfristMonate: null,
        herstellerfristQuelle: null,
      },
    ]);
  });

  it('Inventarnummer im Bestand → Fehler mit Dublette; doppelt in der Datei → zweite Fehler mit Verweis', () => {
    const v = pruefeImport(
      entwurf([{ ...GUELTIG, inv: ' l - 003 ' }, { ...GUELTIG, inv: 'X-1' }, { ...GUELTIG, inv: 'x-1' }]),
      kontext(),
    );
    const [bestand, erste, zweite] = v.zeilen;
    expect(bestand!.status).toBe('fehler');
    expect(bestand!.dubletten).toEqual([{ feld: 'inventarnummer', ort: 'bestand', geraetId: 'g-3', zeileNr: null }]);
    expect(texte(bestand!)).toContain('gibt es im Betrieb schon');
    expect(erste!.status).toBe('bereit');
    expect(zweite!.status).toBe('fehler');
    expect(zweite!.dubletten).toEqual([{ feld: 'inventarnummer', ort: 'datei', geraetId: null, zeileNr: erste!.nr }]);
  });

  it('Backlog-Fall: „l 003“ ist Dublette zu L-003 (Bestand mit Bindestrich, Datei mit Leerzeichen); „X1“ und „x-1“ in der Datei ebenso', () => {
    const k = kontext({ bestand: { inventarnummern: [{ wert: 'L-003', geraetId: 'g-3' }], seriennummern: [] } });
    const v = pruefeImport(entwurf([{ ...GUELTIG, inv: 'l 003' }, { ...GUELTIG, inv: 'X1' }, { ...GUELTIG, inv: 'x-1' }]), k);
    expect(v.zeilen[0]!.status).toBe('fehler');
    expect(v.zeilen[0]!.dubletten).toEqual([{ feld: 'inventarnummer', ort: 'bestand', geraetId: 'g-3', zeileNr: null }]);
    expect(v.zeilen[1]!.status).toBe('bereit');
    expect(v.zeilen[2]!.dubletten).toEqual([{ feld: 'inventarnummer', ort: 'datei', geraetId: null, zeileNr: v.zeilen[1]!.nr }]);
  });

  it('Inventarnummer in fremdem Bereich → Fehler ohne Geräte-ID', () => {
    const k = kontext({ bestand: { inventarnummern: [{ wert: 'p-001', geraetId: null }], seriennummern: [] } });
    const z = pruefeImport(entwurf([{ ...GUELTIG, inv: 'P-001' }]), k).zeilen[0]!;
    expect(z.status).toBe('fehler');
    expect(z.dubletten[0]!.geraetId).toBeNull();
    expect(texte(z)).toContain('in einem anderen Bereich vorhanden');
  });

  it('Seriennummer im Bestand → Warnung, nicht vorausgewählt, wählbar', () => {
    const z = pruefeImport(entwurf([{ ...GUELTIG, sn: 'sn-1' }]), kontext()).zeilen[0]!;
    expect(z.status).toBe('warnung');
    expect(z.vorausgewaehlt).toBe(false);
    expect(z.waehlbar).toBe(true);
    expect(z.dubletten[0]).toMatchObject({ feld: 'seriennummer', ort: 'bestand' });
  });

  it('Bereiche: fremd, unbekannt, Vorgabe, Überschreibung', () => {
    const v = pruefeImport(
      entwurf([
        { ...GUELTIG, inv: 'A', bereich: 'Produktion' },
        { ...GUELTIG, inv: 'B', bereich: 'Halle 9' },
        { ...GUELTIG, inv: 'C', bereich: '' },
        { ...GUELTIG, inv: 'D', bereich: 'Halle 9' },
      ], {
        vorgaben: { bereichId: LAGER.id },
        ueberschreibungen: [{ nr: 5, bereichId: LAGER.id }],
      }),
      kontext(),
    );
    const [fremd, unbekannt, vorgabe, ueber] = v.zeilen;
    expect(fremd!.status).toBe('fehler');
    expect(texte(fremd!)).toContain('gehört nicht zu Ihren Bereichen');
    expect(unbekannt!.status).toBe('fehler');
    expect(texte(unbekannt!)).toContain('gibt es nicht');
    expect(vorgabe!.status).toBe('bereit');
    expect(vorgabe!.bereichId).toBe(LAGER.id);
    expect(ueber!.status).toBe('bereit');
    expect(ueber!.bereichId).toBe(LAGER.id);
  });

  it('Überschreibung schlägt Spalte und Vorgabe auch bei Kategorie und Gruppe', () => {
    const z = pruefeImport(
      entwurf([{ ...GUELTIG, kat: 'xyz' }], { vorgaben: { kategorie: 'ortsgebunden' }, ueberschreibungen: [{ nr: 2, kategorie: 'personenbezogen', geraetegruppe: 'sonstiges' }] }),
      kontext(),
    ).zeilen[0]!;
    expect(z.status).toBe('bereit');
    expect(z.kategorie).toBe('personenbezogen');
    expect(z.geraetegruppe).toBe('sonstiges');
    expect(z.pruefarten[0]!.katalogSchluessel).toBeNull();
  });

  it('Kategorie fehlt ohne Vorgabe → Fehler; unbekannt → Fehler', () => {
    const v = pruefeImport(entwurf([{ ...GUELTIG, kat: '' }, { ...GUELTIG, inv: 'Z', kat: 'xyz' }]), kontext());
    expect(v.zeilen.map((z) => z.status)).toEqual(['fehler', 'fehler']);
  });

  it('Lastaufnahmemittel mit Datum → Datum nur an der ersten Prüfart, Hinweis „Datum gilt für“', () => {
    const v = pruefeImport(entwurf([{ ...GUELTIG, gruppe: 'lastaufnahmemittel' }]), kontext());
    const z = v.zeilen[0]!;
    expect(z.pruefarten.map((p) => [p.bezeichnung, p.letztePruefung, p.letztePruefungHerkunft])).toEqual([
      ['Wiederkehrende Prüfung', '2026-03-12', 'import'],
      ['Rissprüfung', null, 'unbekannt'],
    ]);
    expect(z.meldungen).toContainEqual({ art: 'hinweis', feld: 'letztePruefung', text: 'Datum gilt für: Wiederkehrende Prüfung.' });
    expect(z.status).toBe('bereit');
    expect(v.hinweise).toContain('Datum gilt bei mehreren Prüfarten nur für die erste.');
  });

  it('unbekannte Gruppe → Sonstiges mit Warnung', () => {
    const z = pruefeImport(entwurf([{ ...GUELTIG, gruppe: 'Schweißgerät' }]), kontext()).zeilen[0]!;
    expect(z.status).toBe('warnung');
    expect(z.geraetegruppe).toBe('sonstiges');
    expect(z.geraetegruppeLabel).toBe('Sonstiges (ohne Katalogeintrag)');
  });

  it('Sonstiges: Default-Prüfart, Spalte, Vorgabe, abgeschalteter Default', () => {
    const ohneSpalte: ImportZuordnung = { ...ZUORDNUNG };
    delete ohneSpalte.pruefart;
    const sonstig = { ...GUELTIG, gruppe: '' };
    const standard = pruefeImport(entwurf([sonstig], { zuordnung: ohneSpalte }), kontext()).zeilen[0]!;
    expect(standard.status).toBe('bereit');
    expect(standard.geraetegruppe).toBe('sonstiges');
    expect(standard.pruefarten.map((p) => p.bezeichnung)).toEqual(['Wiederkehrende Prüfung']);

    const ausSpalte = pruefeImport(entwurf([{ ...sonstig, pruefart: 'Sichtprüfung' }]), kontext()).zeilen[0]!;
    expect(ausSpalte.pruefarten.map((p) => p.bezeichnung)).toEqual(['Sichtprüfung']);

    const vorgabe = pruefeImport(entwurf([sonstig], { vorgaben: { pruefartBezeichnung: 'Jahresprüfung' } }), kontext()).zeilen[0]!;
    expect(vorgabe.pruefarten.map((p) => p.bezeichnung)).toEqual(['Jahresprüfung']);

    const aus = pruefeImport(entwurf([sonstig], { vorgaben: { pruefartBezeichnung: '' } }), kontext()).zeilen[0]!;
    expect(aus.status).toBe('fehler');
    expect(texte(aus)).toContain('Prüfart fehlt');
  });

  describe('Herstellerfrist (F-55)', () => {
    const mitFrist: ImportZuordnung = { ...ZUORDNUNG, herstellerfristMonate: 8 };
    it('ohne Bestätigung → jede Zeile mit Wert Fehler, ohne Wert unverändert', () => {
      const v = pruefeImport(entwurf([{ ...GUELTIG, frist: '12' }, { ...GUELTIG, inv: 'Y', frist: '' }], { zuordnung: mitFrist }), kontext());
      expect(v.zeilen.map((z) => z.status)).toEqual(['fehler', 'bereit']);
    });
    it('mit Bestätigung ohne Quelle → Fehler', () => {
      const v = pruefeImport(entwurf([{ ...GUELTIG, frist: '12' }], { zuordnung: mitFrist, vorgaben: { herstellerfristBestaetigt: true } }), kontext());
      expect(v.zeilen[0]!.status).toBe('fehler');
    });
    it('mit Bestätigung und Quelle → Monate und Quelle mit Importvermerk; 0 und 121 → Fehler', () => {
      const v = pruefeImport(
        entwurf([{ ...GUELTIG, frist: '12' }, { ...GUELTIG, inv: 'Y', frist: '0' }, { ...GUELTIG, inv: 'Z', frist: '121' }], {
          zuordnung: mitFrist,
          vorgaben: { herstellerfristBestaetigt: true, herstellerfristQuelle: 'Betriebsanleitung' },
        }),
        kontext(),
      );
      expect(v.zeilen.map((z) => z.status)).toEqual(['bereit', 'fehler', 'fehler']);
      expect(v.zeilen[0]!.pruefarten[0]).toMatchObject({ herstellerfristMonate: 12, herstellerfristQuelle: 'Betriebsanleitung (Import inventar.xlsx)' });
    });
    it('Quelle aus der Spalte schlägt die Vorgabe', () => {
      const v = pruefeImport(
        entwurf([{ ...GUELTIG, frist: '24', quelle: 'Typenschild' }], {
          zuordnung: { ...mitFrist, herstellerfristQuelle: 9 },
          vorgaben: { herstellerfristBestaetigt: true, herstellerfristQuelle: 'Betriebsanleitung' },
        }),
        kontext(),
      );
      expect(v.zeilen[0]!.pruefarten[0]!.herstellerfristQuelle).toBe('Typenschild (Import inventar.xlsx)');
    });
  });

  it('Bezeichnung fehlt oder zu lang → Fehler', () => {
    const v = pruefeImport(entwurf([{ ...GUELTIG, bez: '' }, { ...GUELTIG, inv: 'Y', bez: 'x'.repeat(121) }, { ...GUELTIG, inv: 'Z', bez: 'x'.repeat(120) }]), kontext());
    expect(v.zeilen.map((z) => z.status)).toEqual(['fehler', 'fehler', 'bereit']);
  });

  it('Datum: Zukunft → Fehler; „03/2025“ → Warnung, Prüfdatum unbekannt', () => {
    const v = pruefeImport(entwurf([{ ...GUELTIG, datum: '02.12.2026' }, { ...GUELTIG, inv: 'Y', datum: '03/2025' }]), kontext());
    expect(v.zeilen[0]!.status).toBe('fehler');
    expect(v.zeilen[1]!.status).toBe('warnung');
    expect(v.zeilen[1]!.pruefarten[0]).toMatchObject({ letztePruefung: null, letztePruefungHerkunft: 'unbekannt' });
  });

  it('gekürzte zugeordnete Zelle → Warnung', () => {
    const e = entwurf([GUELTIG]);
    e.tabelle.zeilen[0]!.gekuerzt = [2];
    expect(pruefeImport(e, kontext()).zeilen[0]!.status).toBe('warnung');
    e.tabelle.zeilen[0]!.gekuerzt = [9]; // nicht zugeordnet
    expect(pruefeImport(e, kontext()).zeilen[0]!.status).toBe('bereit');
  });

  it('Zähler und ignorierte Spalten; deterministisch', () => {
    const e = entwurf([GUELTIG, { ...GUELTIG, inv: 'Y', sn: 'SN-1' }, { ...GUELTIG, inv: 'Z', bez: '' }]);
    const v = pruefeImport(e, kontext());
    expect(v.zaehler).toEqual({ gesamt: 3, bereit: 1, warnung: 1, fehler: 1 });
    expect(v.ignorierteSpalten).toEqual(['Intervall', 'Quelle']);
    expect(pruefeImport(e, kontext())).toEqual(v);
  });

  it('setzt nie eine Frist', () => {
    const v = pruefeImport(entwurf([GUELTIG]), kontext());
    expect(JSON.stringify(v)).not.toMatch(/"frist/);
  });
});

describe('importAnlagen (F-54)', () => {
  const v = pruefeImport(
    entwurf([GUELTIG, { ...GUELTIG, inv: 'Y', sn: 'SN-1' }, { ...GUELTIG, inv: 'Z', bez: '' }, { ...GUELTIG, inv: 'W', datum: '' }]),
    kontext(),
  );
  it('nur gewählte, wählbare Zeilen; kein Feld frist; Herkunft nur import/unbekannt', () => {
    const r = importAnlagen(v, [2, 3, 5]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.anlagen.map((a) => a.zeileNr)).toEqual([2, 3, 5]);
    expect(r.anlagen[0]!.geraet).toMatchObject({ bezeichnung: 'Stehleiter 6 Stufen', bereichId: LAGER.id, kategorie: 'wechselnd', geraetegruppe: 'leiter' });
    for (const a of r.anlagen) {
      expect(Object.keys(a.geraet)).not.toContain('frist');
      for (const p of a.pruefarten) {
        expect(Object.keys(p).some((k) => k.startsWith('frist'))).toBe(false);
        expect(['import', 'unbekannt']).toContain(p.letztePruefungHerkunft);
      }
    }
    expect(r.anlagen[2]!.pruefarten[0]).toMatchObject({ letztePruefung: null, letztePruefungHerkunft: 'unbekannt' });
  });
  it('Fehlerzeile in der Auswahl → ok: false', () => {
    expect(importAnlagen(v, [2, 4]).ok).toBe(false);
  });
  it('leere Auswahl oder unbekannte Zeile → ok: false', () => {
    expect(importAnlagen(v, [])).toEqual({ ok: false, fehler: 'Bitte mindestens eine Zeile auswählen.' });
    expect(importAnlagen(v, [99]).ok).toBe(false);
  });
});

describe('dublettenWerte', () => {
  it('normalisiert, eindeutig, ohne Leere', () => {
    const e = entwurf([{ ...GUELTIG, inv: ' L 1 ', sn: 'A b' }, { ...GUELTIG, inv: 'l1', sn: '' }, { ...GUELTIG, inv: 'L-2', sn: 'ab' }]);
    expect(dublettenWerte(e)).toEqual({ inventarnummern: ['l1', 'l2'], seriennummern: ['ab'] });
  });
  it('höchstens 500 je Liste', () => {
    const e = entwurf(Array.from({ length: 501 }, (_, i) => ({ ...GUELTIG, inv: `I-${i}` })));
    expect(dublettenWerte(e).inventarnummern).toHaveLength(500);
  });
});
