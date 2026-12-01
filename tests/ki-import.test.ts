// BE-37 (I4b, F-60–F-62): Namensentfernung, Prüfung der KI-Ausgabe, Umwandlung in die Import-Tabelle, pruefeImport mit KI.
import { describe, expect, it } from 'vitest';
import { datumAusZelle, importAnlagen, pruefeImport, type ImportPruefKontext } from '@/domain/import';
import {
  entferneNamenTabelle,
  entferneNamenText,
  kiGeraeteZuTabelle,
  kiZuordnungFuerTabelle,
  KI_MELDUNG_PERSONENBEZUG,
  KI_TABELLEN_FELDER,
  pruefeKiAusgabe,
  type KiPruefKontext,
} from '@/domain/ki-import';
import {
  IMPORT_ZIELFELDER,
  IMPORT_ZIELFELD_LABEL,
  KI_BEISPIELZEILEN,
  KI_MAX_VORSCHLAEGE,
  type Bereich,
  type GeraetegruppeOption,
  type ImportEntwurf,
  type ImportTabelle,
  type KiGeraetVorschlag,
} from '@/domain/types';

const HEUTE = '2026-12-01';
const NAMEN = ['Marco Lindner', 'Dr. Jens Hartmann', 'Sabine Krüger', 'Prüfer Paul'];
const GRUPPEN = [
  { schluessel: 'leiter', label: 'Leitern und Tritte' },
  { schluessel: 'elektro_ortsveraenderlich', label: 'Ortsveränderliche elektrische Betriebsmittel, Leitungen' },
];

describe('entferneNamenTabelle (F-61 a–d)', () => {
  const spalten = ['Inv.-Nr.', 'Bezeichnung', 'Verantwortlicher', 'Prüfer', 'E-Mail', 'Ausgegeben an', 'Bemerkung', 'Gerätename', 'Prüfergebnis'];
  const zeile = (n: number, bemerkung: string) => [`L-${n}`, 'Leiter', 'Erika Musterfrau', 'Hans Beispiel', 'e@x.de', 'Max Mustermann', bemerkung, 'Leiter', 'ok'];

  it('Personenspalten entfernt, „Gerätename“ und „Prüfergebnis“ bleiben; Indizes in die Datei', () => {
    const r = entferneNamenTabelle(spalten, [zeile(1, '')], []);
    expect(r.bereinigung.spaltenEntfernt).toEqual(['Verantwortlicher', 'Prüfer', 'E-Mail', 'Ausgegeben an']);
    expect(r.spalten).toEqual(['Inv.-Nr.', 'Bezeichnung', 'Bemerkung', 'Gerätename', 'Prüfergebnis']);
    expect(r.spaltenIndex).toEqual([0, 1, 6, 7, 8]);
    expect(JSON.stringify(r)).not.toMatch(/Erika|Musterfrau|Hans Beispiel|Mustermann|e@x\.de/);
  });

  it('bekannte Namen in Werten → [Name], auch „Nachname, Vorname“ und ohne Titel; Nachname allein bleibt', () => {
    const r = entferneNamenTabelle(
      ['Bemerkung'],
      [['Bemerkung: Marco Lindner fragen'], ['Lindner, Marco'], ['lindner'], ['bei Jens Hartmann'], ['Sabine Krueger hat es'], ['Hartmann, Dr. Jens']],
      NAMEN,
    );
    // Umlaut-Variante (Krueger = Krüger); 6. Zeile („Hartmann, Dr. Jens“) fällt unter die Grenze KI_BEISPIELZEILEN
    expect(r.zeilen.map((z) => z[0])).toEqual(['Bemerkung: [Name] fragen', '[Name]', 'lindner', 'bei [Name]', '[Name] hat es']);
    expect(entferneNamenTabelle(['B'], [['Hartmann, Dr. Jens']], NAMEN).zeilen[0]![0]).toBe('[Name]');
  });

  it('E-Mail und Telefonnummern ersetzt; reine Ziffernfolgen (Seriennummern) bleiben', () => {
    const r = entferneNamenTabelle(['Info'], [['Tel. +49 351 123456'], ['0351/123456'], ['kontakt: a.b@firma.de'], ['SN 0351123456'], ['Baujahr 2019']], []);
    expect(r.zeilen.map((z) => z[0])).toEqual(['Tel. [Telefon]', '[Telefon]', 'kontakt: [E-Mail]', 'SN 0351123456', 'Baujahr 2019']);
    expect(r.bereinigung.ersetzungen).toBe(3);
  });

  it('höchstens KI_BEISPIELZEILEN Zeilen, leere Zeilen übersprungen; Zähler stimmen', () => {
    const zeilen = [['', '', '', '', '', '', '', '', ''], ...Array.from({ length: 9 }, (_, i) => zeile(i, i === 0 ? 'Marco Lindner' : ''))];
    const r = entferneNamenTabelle(spalten, zeilen, NAMEN);
    expect(r.zeilen).toHaveLength(KI_BEISPIELZEILEN);
    expect(r.zeilen[0]![2]).toBe('[Name]');
    expect(r.bereinigung).toEqual({ spaltenEntfernt: ['Verantwortlicher', 'Prüfer', 'E-Mail', 'Ausgegeben an'], ersetzungen: 1 });
  });
});

describe('entferneNamenText (F-61 b–d)', () => {
  it('„Prüfer: Hans Beispiel“ → „Prüfer: [entfernt]“', () => {
    expect(entferneNamenText('Prüfer: Hans Beispiel', []).text).toBe('Prüfer: [entfernt]');
  });

  it('„geprüft von … am 12.03.2026“ → Rest der Zeile ersetzt, Datum geht verloren (gewollt)', () => {
    const r = entferneNamenText('L-1 Leiter geprüft von Hans Beispiel am 12.03.2026\nL-2 Tritt', []);
    expect(r.text).toBe('L-1 Leiter geprüft von [entfernt]\nL-2 Tritt');
    expect(r.text).not.toContain('12.03.2026');
    expect(r.bereinigung.ersetzungen).toBe(1);
  });

  it('„Unterschrift: ________“ ersetzt; weitere Bezeichner', () => {
    expect(entferneNamenText('Unterschrift: ________', []).text).toBe('Unterschrift: [entfernt]');
    expect(entferneNamenText('Befähigte Person: K. Muster', []).text).toBe('Befähigte Person: [entfernt]');
    expect(entferneNamenText('Name: Tom', []).text).toBe('Name: [entfernt]');
    expect(entferneNamenText('erstellt von Tom am 1.1.2026', []).text).toBe('erstellt von [entfernt]');
  });

  it('bekannte Namen, E-Mail, Telefon im Fließtext; Text ohne Muster unverändert', () => {
    const r = entferneNamenText('Rückfragen an Marco Lindner, info@beispiel.example, Tel. 0351/123456', NAMEN);
    expect(r.text).toBe('Rückfragen an [Name], [E-Mail], Tel. [Telefon]');
    expect(r.bereinigung.ersetzungen).toBe(3);
    const ohne = 'L-200 | Stehleiter 3 Stufen | Zarges | geprüft am 12.03.2026';
    expect(entferneNamenText(ohne, NAMEN)).toEqual({ text: ohne, bereinigung: { spaltenEntfernt: [], ersetzungen: 0 } });
  });

  it('„Prüfergebnis: ohne Mängel“ ist kein Personen-Bezeichner', () => {
    expect(entferneNamenText('Prüfergebnis: ohne Mängel', []).text).toBe('Prüfergebnis: ohne Mängel');
  });
});

const kontext = (art: KiPruefKontext['art'], quelltext: string | null, extra: Partial<KiPruefKontext> = {}): KiPruefKontext => ({
  art,
  gruppen: GRUPPEN,
  quelltext,
  bekannteNamen: NAMEN,
  heute: HEUTE,
  spaltenAnzahl: 4,
  ...extra,
});

const geraet = (extra: Record<string, unknown> = {}) => ({
  bezeichnung: 'Stehleiter',
  hersteller: 'Zarges',
  typ: null,
  seriennummer: null,
  inventarnummer: 'L-200',
  baujahr: 2020,
  geraetegruppe: { schluessel: 'leiter', konfidenz: 0.9 },
  letztePruefung: null,
  ...extra,
});

describe('pruefeKiAusgabe (F-62)', () => {
  const TEXT = 'L-200 | Stehleiter | Zarges | geprüft am 12.03.2026\nL-201 | Tritt';

  it('ungültiges Schema → ok: false', () => {
    expect(pruefeKiAusgabe({ geraete: 'x' }, kontext('text', TEXT)).ok).toBe(false);
    expect(pruefeKiAusgabe(null, kontext('text', TEXT)).ok).toBe(false);
    expect(pruefeKiAusgabe({ zuordnung: 'x' }, kontext('spalten', 'a')).ok).toBe(false);
  });

  it('zusätzliche Felder (frist, intervall, vorschrift) verworfen und gemeldet', () => {
    const r = pruefeKiAusgabe({ geraete: [geraet({ frist: '2027-01-01', intervall: 12, vorschrift: 'DGUV' })], frist: 1 }, kontext('text', TEXT));
    if (!r.ok || r.ausgabe.art !== 'geraete') throw new Error('erwartet ok');
    expect(Object.keys(r.ausgabe.geraete[0]!).sort()).toEqual(
      ['baujahr', 'bezeichnung', 'geraetegruppe', 'hersteller', 'inventarnummer', 'letztePruefung', 'seriennummer', 'typ'],
    );
    expect(r.verworfen).toEqual(expect.arrayContaining(['Feld „frist“ verworfen.', 'Feld „intervall“ verworfen.', 'Feld „vorschrift“ verworfen.']));
    expect(JSON.stringify(r.ausgabe)).not.toMatch(/frist|intervall|DGUV/);
  });

  it('Gruppe mit unbekanntem Schlüssel → null; Konfidenz außerhalb 0–1 → null', () => {
    const r = pruefeKiAusgabe(
      { geraete: [geraet({ geraetegruppe: { schluessel: 'rakete', konfidenz: 0.9 } }), geraet({ geraetegruppe: { schluessel: 'leiter', konfidenz: 1.4 } })] },
      kontext('text', TEXT),
    );
    if (!r.ok || r.ausgabe.art !== 'geraete') throw new Error('erwartet ok');
    expect(r.ausgabe.geraete.map((g) => g.geraetegruppe)).toEqual([null, null]);
  });

  it('Datum nur mit Zitat im Quelltext, das genau dieses Datum ergibt; sonst null', () => {
    const fall = (letztePruefung: unknown) => {
      const r = pruefeKiAusgabe({ geraete: [geraet({ letztePruefung })] }, kontext('text', TEXT));
      if (!r.ok || r.ausgabe.art !== 'geraete') throw new Error('erwartet ok');
      return r.ausgabe.geraete[0]!.letztePruefung;
    };
    expect(fall({ datum: '2026-03-12', zitat: 'geprüft am  12.03.2026' })).toEqual({ datum: '2026-03-12', zitat: 'geprüft am 12.03.2026' });
    expect(fall({ datum: '2026-03-12', zitat: 'geprüft am 12.03.2025' })).toBeNull(); // Zitat nicht im Text
    expect(fall({ datum: '2026-03-13', zitat: '12.03.2026' })).toBeNull(); // Zitat ergibt anderes Datum
    expect(fall({ datum: '2026-03-12', zitat: '' })).toBeNull();
  });

  it('Art bild → Datum immer null; höchstens ein Gerät', () => {
    const r = pruefeKiAusgabe(
      { geraete: [geraet({ letztePruefung: { datum: '2026-03-12', zitat: '12.03.2026' } }), geraet()] },
      kontext('bild', null),
    );
    if (!r.ok || r.ausgabe.art !== 'geraete') throw new Error('erwartet ok');
    expect(r.ausgabe.geraete).toHaveLength(1);
    expect(r.ausgabe.geraete[0]!.letztePruefung).toBeNull();
  });

  it('Feldwert mit bekanntem Namen oder E-Mail → Feld null + „Angabe entfernt (Personenbezug)“', () => {
    const r = pruefeKiAusgabe(
      { geraete: [geraet({ bezeichnung: 'Leiter von Marco Lindner', hersteller: 'kontakt@zarges.example' })] },
      kontext('text', TEXT),
    );
    if (!r.ok || r.ausgabe.art !== 'geraete') throw new Error('erwartet ok');
    expect(r.ausgabe.geraete[0]).toMatchObject({ bezeichnung: null, hersteller: null, inventarnummer: 'L-200' });
    expect(r.entfernt[0]).toEqual(['bezeichnung', 'hersteller']);
    expect(r.verworfen).toContain(KI_MELDUNG_PERSONENBEZUG);
  });

  it('mehr als KI_MAX_VORSCHLAEGE Geräte → gekappt mit Hinweis', () => {
    const r = pruefeKiAusgabe({ geraete: Array.from({ length: KI_MAX_VORSCHLAEGE + 5 }, () => geraet()) }, kontext('text', TEXT));
    if (!r.ok || r.ausgabe.art !== 'geraete') throw new Error('erwartet ok');
    expect(r.ausgabe.geraete).toHaveLength(KI_MAX_VORSCHLAEGE);
    expect(r.verworfen.some((v) => v.startsWith('Mehr als 200'))).toBe(true);
  });

  it('Spalten: herstellerfristMonate verworfen, Spalte außerhalb verworfen, Duplikate nach Konfidenz', () => {
    const r = pruefeKiAusgabe(
      {
        zuordnung: [
          { zielfeld: 'bezeichnung', spalte: 1, konfidenz: 0.7 },
          { zielfeld: 'bezeichnung', spalte: 2, konfidenz: 0.9 },
          { zielfeld: 'herstellerfristMonate', spalte: 3, konfidenz: 0.99 },
          { zielfeld: 'inventarnummer', spalte: 9, konfidenz: 0.9 },
          { zielfeld: 'letztePruefung', spalte: 0, konfidenz: 0.6 },
        ],
        kopfzeile: 2,
        intervall: 12,
      },
      kontext('spalten', 'a', { spaltenAnzahl: 4 }),
    );
    if (!r.ok || r.ausgabe.art !== 'spalten') throw new Error('erwartet ok');
    expect(r.ausgabe.zuordnung).toEqual([
      { zielfeld: 'bezeichnung', spalte: 2, konfidenz: 0.9 },
      { zielfeld: 'letztePruefung', spalte: 0, konfidenz: 0.6 },
    ]);
    expect(r.ausgabe.kopfzeile).toBe(2);
    expect(r.verworfen).toEqual(expect.arrayContaining(['Zielfeld „herstellerfristMonate“ verworfen.', 'Feld „intervall“ verworfen.']));
  });
});

const DATEI = { name: 'liste.pdf', groesse: 1000, sha256: 'a'.repeat(64), typ: 'pdf' as const };
const META = { modell: 'claude-sonnet-5-5', quelle: 'pdf' as const, bereinigung: { spaltenEntfernt: [], ersetzungen: 2 }, gruppen: GRUPPEN };
const VORSCHLAEGE: KiGeraetVorschlag[] = [
  { ...geraet(), letztePruefung: { datum: '2026-03-12', zitat: 'geprüft am 12.03.2026' } } as KiGeraetVorschlag,
  { ...geraet({ inventarnummer: 'L-201', bezeichnung: 'Tritt', geraetegruppe: { schluessel: 'leiter', konfidenz: 0.55 } }) } as KiGeraetVorschlag,
];

describe('kiGeraeteZuTabelle und kiZuordnungFuerTabelle (F-60)', () => {
  it('feste Spalten ohne Herstellerfrist, Bereich, Kategorie, Prüfart; quelle ki_dokument; ki.zeilen mit Meta', () => {
    const t = kiGeraeteZuTabelle(VORSCHLAEGE, DATEI, { ...META, entfernt: [[], ['hersteller']] });
    expect(t.spalten).toEqual(KI_TABELLEN_FELDER.map((f) => IMPORT_ZIELFELD_LABEL[f]));
    expect(t.spalten).toEqual(
      IMPORT_ZIELFELDER.filter((f) => !['herstellerfristMonate', 'herstellerfristQuelle', 'bereich', 'kategorie', 'pruefart'].includes(f)).map(
        (f) => IMPORT_ZIELFELD_LABEL[f],
      ),
    );
    expect(t).toMatchObject({ quelle: 'ki_dokument', dateiTyp: 'pdf', dateiname: 'liste.pdf', kopfzeile: 1, blatt: null });
    expect(t.zeilen[0]!.zellen).toEqual(['Stehleiter', 'L-200', '', 'Zarges', '', '2020', 'leiter', '2026-03-12']);
    expect(t.zeilen[1]!.zellen[6]).toBe(''); // Konfidenz < 0,8 → nicht in der Zelle
    expect(t.ki!.zeilen[1]!.meta).toEqual({
      gruppeVorschlag: { schluessel: 'leiter', label: 'Leitern und Tritte', konfidenz: 0.55 },
      datumZitat: null,
      entfernt: ['hersteller'],
    });
    expect(t.ki!.zeilen[0]!.meta.datumZitat).toBe('geprüft am 12.03.2026');
    expect(kiZuordnungFuerTabelle(t)).toEqual(Object.fromEntries(KI_TABELLEN_FELDER.map((f, i) => [f, i])));
  });
});

describe('pruefeImport mit KI (BE-37)', () => {
  const bereich: Bereich = { id: 'b1', organisationId: 'o', standortId: 's', name: 'Lager', typ: 'lager_logistik' } as unknown as Bereich;
  const gruppen: GeraetegruppeOption[] = [
    { schluessel: 'leiter', label: 'Leitern und Tritte', pruefarten: [{ schluessel: 'leiter.w', bezeichnung: 'Wiederkehrende Prüfung', stufe: 'B', intervallMonate: 12, freigabestatus: 'entwurf' }] },
  ] as GeraetegruppeOption[];
  const pk: ImportPruefKontext = { heute: HEUTE, alleBereiche: [bereich], erlaubteBereichIds: ['b1'], gruppen, bestand: { inventarnummern: [], seriennummern: [] } };
  const vorgaben = { bereichId: 'b1', kategorie: 'wechselnd' as const, geraetegruppe: null, pruefartBezeichnung: null, herstellerfristBestaetigt: false, herstellerfristQuelle: null };

  it('ki_dokument: Herkunft ki_vorschlag, alle abgewählt, Gruppe ≥ 0,8 gesetzt, darunter Sonstiges + Hinweis; Zuordnung erzwungen 1:1', () => {
    const t = { ...kiGeraeteZuTabelle(VORSCHLAEGE, DATEI, META), signatur: 'x' } as ImportTabelle;
    // Browser versucht, die Herstellerfrist auf die Baujahr-Spalte zu legen → ignoriert (Q-82)
    const entwurf: ImportEntwurf = { tabelle: t, zuordnung: { bezeichnung: 0, herstellerfristMonate: 5 }, vorgaben: { ...vorgaben, herstellerfristBestaetigt: true, herstellerfristQuelle: 'x' }, ueberschreibungen: [] };
    const v = pruefeImport(entwurf, pk);
    expect(v.zeilen.map((z) => z.vorausgewaehlt)).toEqual([false, false]);
    expect(v.zeilen[0]).toMatchObject({ geraetegruppe: 'leiter', inventarnummer: 'L-200', hersteller: 'Zarges', baujahr: 2020 });
    expect(v.zeilen[0]!.pruefarten[0]).toMatchObject({ letztePruefung: '2026-03-12', letztePruefungHerkunft: 'ki_vorschlag', herstellerfristMonate: null });
    expect(v.zeilen[0]!.ki!.datumZitat).toBe('geprüft am 12.03.2026');
    expect(v.zeilen[1]!.geraetegruppe).toBe('sonstiges');
    expect(v.zeilen[1]!.meldungen).toContainEqual({ art: 'hinweis', feld: 'geraetegruppe', text: 'KI vermutet: Leitern und Tritte (55 %). Bitte selbst wählen.' });
    expect(v.hinweise[0]).toBe('Alle KI-Vorschläge sind abgewählt. Prüfen Sie jede Zeile, bevor Sie sie auswählen.');
    const a = importAnlagen(v, [1, 2]);
    if (!a.ok) throw new Error(a.fehler);
    expect(a.anlagen[0]!.pruefarten[0]).toMatchObject({ letztePruefungHerkunft: 'ki_vorschlag', herstellerfristMonate: null });
    expect(JSON.stringify(a.anlagen)).not.toMatch(/"frist/);
  });

  it('entfernte Felder → Warnung „Angabe entfernt (Personenbezug)“', () => {
    const t = { ...kiGeraeteZuTabelle(VORSCHLAEGE, DATEI, { ...META, entfernt: [['hersteller'], []] }), signatur: 'x' } as ImportTabelle;
    const v = pruefeImport({ tabelle: t, zuordnung: {}, vorgaben, ueberschreibungen: [] }, pk);
    expect(v.zeilen[0]!.status).toBe('warnung');
    expect(v.zeilen[0]!.meldungen).toContainEqual({ art: 'warnung', feld: 'hersteller', text: 'Angabe entfernt (Personenbezug)' });
  });

  it('zweistellige Jahreszahl im Zitat → dieselbe Warnung wie beim Datei-Import (Q-74); vierstellig → keine', () => {
    const zweistellig = [{ ...VORSCHLAEGE[0]!, letztePruefung: { datum: '2026-03-12', zitat: 'geprüft 12.03.26' } }];
    const t = { ...kiGeraeteZuTabelle(zweistellig, DATEI, META), signatur: 'x' } as ImportTabelle;
    const v = pruefeImport({ tabelle: t, zuordnung: {}, vorgaben, ueberschreibungen: [] }, pk);
    const erwartet = datumAusZelle('12.03.26', HEUTE).meldung!;
    expect(erwartet.text).toBe('Letzte Prüfung „12.03.26“: Jahr zweistellig – gelesen als 12.03.2026.');
    expect(v.zeilen[0]!.meldungen).toContainEqual(erwartet);
    expect(v.zeilen[0]!.pruefarten[0]!.letztePruefung).toBe('2026-03-12');

    const beides = [{ ...VORSCHLAEGE[0]!, letztePruefung: { datum: '2026-03-12', zitat: '12.03.26 (12.03.2026)' } }];
    const t2 = { ...kiGeraeteZuTabelle(beides, DATEI, META), signatur: 'x' } as ImportTabelle;
    const v2 = pruefeImport({ tabelle: t2, zuordnung: {}, vorgaben, ueberschreibungen: [] }, pk);
    expect(v2.zeilen[0]!.meldungen.filter((m) => m.feld === 'letztePruefung' && m.art === 'warnung')).toEqual([]);
  });

  it('ki_tabelle: Herkunft import, KI-Meta je Zeile null, Vorauswahl wie Datei', () => {
    const t: ImportTabelle = {
      quelle: 'ki_tabelle', dateiname: 'x.csv', dateiTyp: 'csv', dateiGroesse: 10, dateiSha256: 'a'.repeat(64), blatt: null, blaetter: [],
      kopfzeile: 1, spalten: ['Ding', 'Wann'], zeilen: [{ nr: 2, zellen: ['Leiter', '12.03.2026'], gekuerzt: [] }],
      ki: { modell: 'm', quelle: 'tabelle', bereinigung: { spaltenEntfernt: [], ersetzungen: 0 }, zeilen: [] }, signatur: 'x',
    };
    const v = pruefeImport({ tabelle: t, zuordnung: { bezeichnung: 0, letztePruefung: 1 }, vorgaben, ueberschreibungen: [] }, pk);
    expect(v.zeilen[0]).toMatchObject({ vorausgewaehlt: true, ki: null });
    expect(v.zeilen[0]!.pruefarten[0]!.letztePruefungHerkunft).toBe('import');
    expect(v.hinweise).not.toContain('Alle KI-Vorschläge sind abgewählt. Prüfen Sie jede Zeile, bevor Sie sie auswählen.');
  });
});
