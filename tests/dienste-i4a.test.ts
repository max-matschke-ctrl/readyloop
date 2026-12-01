// BE-33 (I4a): Import-Dienste über das Demo-Repository – Beispieldatei, Übernahme, Neuprüfung, Signatur, Rechte,
// Ereignisse, Protokoll, Herkunft und Fristen (US-47–US-50, F-49–F-57).
import { beforeEach, describe, expect, it } from 'vitest';
import type { DemoRolle, ImportEntwurf, ImportTabelle, ImportVorgaben, ImportZuordnung, Sitzung } from '@/domain/types';
import { geraetAnlegen, holeGeraetDetail, sitzungFuerDemoRolle } from '@/server/dienste';
import {
  holeImportKontext,
  holeImportProtokoll,
  IMPORT_MELDUNG,
  liesBeispielDatei,
  liesImportDatei,
  listeImporte,
  pruefeImportEntwurf,
  uebernimmImport,
} from '@/server/dienste-import';
import { BEISPIEL_DATEINAME } from '@/server/import/beispiel';
import { DEMO_BEREICH_IDS, DEMO_BENUTZER_IDS, DEMO_ORG_ID } from '@/server/repo/demo/daten';
import { demoStandVon, erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';

const HEUTE = '2026-12-01';
const ZEIT = { heute: HEUTE, jetzt: new Date('2026-12-01T10:00:00Z') };
let repo: DemoRepository;
beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
});

const sitzung = async (rolle: DemoRolle): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;
const VORGABEN: ImportVorgaben = {
  bereichId: DEMO_BEREICH_IDS.lager,
  kategorie: null,
  geraetegruppe: null,
  pruefartBezeichnung: null,
  herstellerfristBestaetigt: false,
  herstellerfristQuelle: null,
};
const entwurf = (tabelle: ImportTabelle, zuordnung: ImportZuordnung, vorgaben: Partial<ImportVorgaben> = {}): ImportEntwurf => ({
  tabelle,
  zuordnung,
  vorgaben: { ...VORGABEN, ...vorgaben },
  ueberschreibungen: [],
});

async function beispiel(s: Sitzung, vorgaben: Partial<ImportVorgaben> = {}): Promise<ImportEntwurf> {
  const d = await liesBeispielDatei(s, true);
  expect(d.status).toBe('ok');
  return entwurf(d.tabelle!, d.zuordnung!, vorgaben);
}

async function csv(s: Sitzung, text: string, name = 'liste.csv'): Promise<ImportEntwurf> {
  const inhalt = new TextEncoder().encode(text);
  const d = await liesImportDatei(s, { name, groesse: inhalt.byteLength, inhalt }, { blatt: null, kopfzeile: null });
  expect(d.status, d.meldung).toBe('ok');
  return entwurf(d.tabelle!, d.zuordnung!);
}

const anzahlGeraete = () => demoStandVon(repo).geraete.length;

describe('Beispieldatei (F-57, US-47, US-48)', () => {
  it('liest die eingebaute CSV, schlägt Spalten vor, Prüfintervall und Verantwortlicher nicht zugeordnet', async () => {
    const d = await liesBeispielDatei(await sitzung('verantwortlicher'), true);
    expect(d.status).toBe('ok');
    expect(d.tabelle).toMatchObject({ quelle: 'datei', dateiname: BEISPIEL_DATEINAME, dateiTyp: 'csv', kopfzeile: 1, blatt: null, ki: null });
    expect(d.tabelle!.zeilen).toHaveLength(14);
    expect(d.tabelle!.signatur).toMatch(/^\d+\.[A-Za-z0-9_-]{43}$/);
    expect(d.zuordnung).toEqual({
      inventarnummer: 0, bezeichnung: 1, hersteller: 2, seriennummer: 3, bereich: 4, kategorie: 5, geraetegruppe: 6, letztePruefung: 7,
    });
  });

  it('nur im Demo-Modus und nur mit Recht', async () => {
    expect((await liesBeispielDatei(await sitzung('admin'), false)).meldung).toBe(IMPORT_MELDUNG.nurDemo);
    for (const rolle of ['sifa', 'pruefer', 'mitarbeiter'] as const) {
      expect((await liesBeispielDatei(await sitzung(rolle), true)).status).toBe('fehler');
    }
  });

  it('VER Lager, Vorgabe Lager: Zähler und Fälle aus F-57 (festgeschrieben)', async () => {
    const s = await sitzung('verantwortlicher');
    const r = await pruefeImportEntwurf(s, repo, await beispiel(s), HEUTE);
    expect(r.status).toBe('ok');
    const v = r.vorschau!;
    expect(v.zaehler).toEqual({ gesamt: 14, bereit: 4, warnung: 3, fehler: 7 });
    expect(v.ignorierteSpalten).toEqual(['Prüfintervall', 'Verantwortlicher']);
    const status = Object.fromEntries(v.zeilen.map((z) => [z.nr, z.status]));
    expect(status).toEqual({
      2: 'bereit', 3: 'bereit', 4: 'fehler', 5: 'bereit', 6: 'fehler', 7: 'fehler', 8: 'fehler',
      9: 'warnung', 10: 'fehler', 11: 'warnung', 12: 'fehler', 13: 'fehler', 14: 'warnung', 15: 'bereit',
    });
    const zeile = (nr: number) => v.zeilen.find((z) => z.nr === nr)!;
    const texte = (nr: number) => zeile(nr).meldungen.map((m) => m.text).join(' | ');
    // L-003: im Bestand, im eigenen Bereich → mit Geräte-ID (Link)
    expect(zeile(4).dubletten).toEqual([{ feld: 'inventarnummer', ort: 'bestand', geraetId: expect.any(String), zeileNr: null }]);
    expect(texte(4)).toContain('Inventarnummer L-003 gibt es im Betrieb schon');
    expect(zeile(6).dubletten).toEqual([{ feld: 'inventarnummer', ort: 'datei', geraetId: null, zeileNr: 5 }]);
    expect(texte(7)).toContain('Bezeichnung fehlt');
    expect(texte(8)).toContain('liegt in der Zukunft');
    expect(texte(9)).toContain('nur Monat angegeben – Prüfdatum unbekannt');
    expect(texte(10)).toContain('gibt es nicht');
    expect(zeile(11).vorausgewaehlt).toBe(false);
    expect(zeile(11).waehlbar).toBe(true);
    expect(texte(12)).toContain('Kategorie fehlt');
    expect(texte(13)).toContain('gehört nicht zu Ihren Bereichen');
    // Lastaufnahmemittel: Datum nur an der ersten Prüfart in Katalogreihenfolge (Entscheidung Max)
    expect(texte(5)).toContain('Datum gilt für: Wiederkehrende Prüfung');
    expect(zeile(5).pruefarten.map((p) => [p.bezeichnung.split(' ')[0], p.letztePruefung, p.letztePruefungHerkunft])).toEqual([
      ['Wiederkehrende', '2026-03-12', 'import'],
      ['Rissprüfung', null, 'unbekannt'],
    ]);
    expect(zeile(2).pruefarten[0]).toMatchObject({ katalogSchluessel: 'leiter.wiederkehrend', katalogEntwurf: true });
    expect(zeile(15).pruefarten).toEqual([expect.objectContaining({ katalogSchluessel: null, bezeichnung: 'Wiederkehrende Prüfung' })]);
  });

  it('ADM: Zeile Produktion ist bereit', async () => {
    const s = await sitzung('admin');
    const r = await pruefeImportEntwurf(s, repo, await beispiel(s), HEUTE);
    expect(r.vorschau!.zaehler).toEqual({ gesamt: 14, bereit: 5, warnung: 3, fehler: 6 });
  });

  it('Inventarnummer in fremdem Bereich → Fehler ohne Geräte-ID; „p 001“ = P-001 (normalisiert)', async () => {
    const s = await sitzung('verantwortlicher');
    const e = await csv(s, 'Inventarnummer;Bezeichnung;Kategorie\np 001;Kran Altliste;fest\nL001;Leiter;mobil\n');
    const v = (await pruefeImportEntwurf(s, repo, e, HEUTE)).vorschau!;
    expect(v.zeilen[0]!.dubletten).toEqual([{ feld: 'inventarnummer', ort: 'bestand', geraetId: null, zeileNr: null }]);
    expect(v.zeilen[0]!.meldungen.map((m) => m.text).join()).toContain('in einem anderen Bereich vorhanden');
    expect(JSON.stringify(v)).not.toContain('Brückenkran'); // keine Gerätedaten aus fremden Bereichen
    expect(v.zeilen[1]!.dubletten[0]).toMatchObject({ ort: 'bestand', geraetId: expect.any(String) });
  });

  it('Kontext: VER nur eigene Bereiche, ADM alle; Gruppen mit Katalogreihenfolge; eingerichtet; Beispiel nur Demo', async () => {
    const ver = await holeImportKontext(await sitzung('verantwortlicher'), repo, true);
    expect(ver.eingerichtet).toBe(true);
    expect(ver.beispielVerfuegbar).toBe(true);
    expect(ver.bereiche.map((b) => b.name)).toEqual(['Lager']);
    expect(ver.gruppen.find((g) => g.schluessel === 'lastaufnahmemittel')!.pruefarten[0]!.bezeichnung).toBe('Wiederkehrende Prüfung');
    const adm = await holeImportKontext(await sitzung('admin'), repo, false);
    expect(adm.bereiche.length).toBeGreaterThan(1);
    expect(adm.beispielVerfuegbar).toBe(false);
    expect(await holeImportKontext(await sitzung('sifa'), repo, true)).toEqual({ eingerichtet: false, bereiche: [], gruppen: [], beispielVerfuegbar: false, ki: null });
  });
});

describe('Übernahme (F-54, F-55, F-56, US-49, US-50)', () => {
  it('VER Lager übernimmt alle bereiten Zeilen: Geräte, Herkunft, keine Frist, Token, Ereignisse, Protokoll', async () => {
    const s = await sitzung('verantwortlicher');
    const e = await beispiel(s);
    const v = (await pruefeImportEntwurf(s, repo, e, HEUTE)).vorschau!;
    const bereit = v.zeilen.filter((z) => z.vorausgewaehlt).map((z) => z.nr);
    expect(bereit).toEqual([2, 3, 5, 15]);
    const vorher = anzahlGeraete();
    const r = await uebernimmImport(s, repo, e, bereit, HEUTE);
    expect(r.status, r.meldung).toBe('ok');
    expect(r.meldung).toBe('4 Geräte angelegt.');
    expect(anzahlGeraete()).toBe(vorher + 4);

    const stand = demoStandVon(repo);
    const neu = stand.geraete.filter((g) => g.importId === r.importId);
    expect(neu).toHaveLength(4);
    expect(new Set(neu.map((g) => g.bereichId))).toEqual(new Set([DEMO_BEREICH_IDS.lager]));
    const pruefarten = stand.pruefarten.filter((p) => neu.some((g) => g.id === p.geraetId));
    expect(pruefarten.every((p) => p.frist === null)).toBe(true); // F-55
    expect(new Set(pruefarten.map((p) => p.letztePruefungHerkunft))).toEqual(new Set(['import', 'unbekannt']));
    for (const g of neu) {
      expect(stand.tokens.filter((t) => t.geraetId === g.id && t.aktiv)).toHaveLength(1);
      expect(g.einsatzort).toBeNull();
    }

    // Ereignisse: genau ein geraete_importiert, je Gerät geraet_angelegt mit importId
    const importiert = stand.ereignisse.filter((x) => x.typ === 'geraete_importiert');
    expect(importiert).toHaveLength(1);
    expect(importiert[0]).toMatchObject({
      geraetId: null,
      akteurId: DEMO_BENUTZER_IDS.marco,
      daten: { importId: r.importId, quelle: 'datei', dateiname: BEISPIEL_DATEINAME, zeilenGesamt: 14, angelegt: 4, bereichIds: [DEMO_BEREICH_IDS.lager] },
    });
    const angelegt = stand.ereignisse.filter((x) => x.typ === 'geraet_angelegt' && x.daten.importId === r.importId);
    expect(angelegt.map((x) => x.geraetId).sort()).toEqual(neu.map((g) => g.id).sort());

    // Geräteakte (US-50): Herkunft „Import aus Datei“, keine Frist
    const leiter = neu.find((g) => g.inventarnummer === 'L-100')!;
    const detail = (await holeGeraetDetail(s, repo, HEUTE, leiter.id))!;
    expect(detail.pruefarten[0]!.pruefart).toMatchObject({ letztePruefung: '2026-03-12', letztePruefungHerkunft: 'import', frist: null });

    // Protokoll und Liste
    const imp = (await listeImporte(s, repo))[0]!;
    expect(imp).toMatchObject({ id: r.importId, angelegt: 4, zeilenGesamt: 14, erstelltVon: DEMO_BENUTZER_IDS.marco, erstelltVonName: 'Marco Lindner', kiModell: null });
    expect(imp.dateiSha256).toMatch(/^[0-9a-f]{64}$/);
    const p = (await holeImportProtokoll(s, repo, r.importId!))!;
    expect(p.geraete.map((g) => g.inventarnummer)).toEqual(['L-100', 'L-101', 'L-102', 'L-110']);
    expect(p.geraete.every((g) => g.bereichName === 'Lager')).toBe(true);
    expect(JSON.stringify(p)).not.toContain('Erika'); // Spalte „Verantwortlicher“ wird nie übernommen
  });

  it('Sicht: anderer VER sieht den Import nicht; ADM ja; SIF/PRF/MA → null bzw. []', async () => {
    const s = await sitzung('verantwortlicher');
    const r = await uebernimmImport(s, repo, await beispiel(s), [2], HEUTE);
    expect(r.status).toBe('ok');
    // Sabine (VER Produktion) – gleiche Organisation, nicht Ersteller
    const sabine = { ...s, benutzer: { ...s.benutzer, id: DEMO_BENUTZER_IDS.sabine, name: 'Sabine Krüger' }, bereichIds: [DEMO_BEREICH_IDS.produktion] };
    expect(await listeImporte(sabine, repo)).toEqual([]);
    expect(await holeImportProtokoll(sabine, repo, r.importId!)).toBeNull();
    expect((await listeImporte(await sitzung('admin'), repo)).map((i) => i.id)).toEqual([r.importId]);
    expect((await holeImportProtokoll(await sitzung('admin'), repo, r.importId!))!.geraete).toHaveLength(1);
    for (const rolle of ['sifa', 'pruefer', 'mitarbeiter'] as const) {
      expect(await listeImporte(await sitzung(rolle), repo)).toEqual([]);
      expect(await holeImportProtokoll(await sitzung(rolle), repo, r.importId!)).toBeNull();
    }
  });

  it('Neuprüfung: zwischen Vorschau und Bestätigung wird L-100 angelegt → nichts gespeichert, neue Vorschau mit Fehler', async () => {
    const s = await sitzung('verantwortlicher');
    const e = await beispiel(s);
    const v = (await pruefeImportEntwurf(s, repo, e, HEUTE)).vorschau!;
    expect(v.zeilen.find((z) => z.nr === 2)!.status).toBe('bereit');
    const anlage = await geraetAnlegen(s, repo, {
      bezeichnung: 'Zweiter Tab', inventarnummer: 'L-100', bereichId: DEMO_BEREICH_IDS.lager, geraetegruppe: 'sonstiges', kategorie: 'wechselnd',
      hersteller: null, typ: null, seriennummer: null, baujahr: null, einsatzort: null,
      pruefartenJson: [{ katalogSchluessel: null, bezeichnung: 'Sichtprüfung', herstellerfristMonate: null, herstellerfristQuelle: null, letztePruefung: null, letztePruefungHerkunft: 'unbekannt' }],
    }, ZEIT);
    expect(anlage.ok).toBe(true);
    const vorher = anzahlGeraete();
    const r = await uebernimmImport(s, repo, e, [2, 3], HEUTE);
    expect(r.status).toBe('fehler');
    expect(r.meldung).toContain('Nichts angelegt');
    expect(r.vorschau!.zeilen.find((z) => z.nr === 2)!.status).toBe('fehler');
    expect(anzahlGeraete()).toBe(vorher);
    expect(demoStandVon(repo).importe).toHaveLength(0);
  });

  it('Auswahl: Fehlerzeile oder leere Auswahl → fehler, nichts gespeichert; Warnzeile wählbar', async () => {
    const s = await sitzung('verantwortlicher');
    const e = await beispiel(s);
    const vorher = anzahlGeraete();
    expect((await uebernimmImport(s, repo, e, [2, 4], HEUTE)).status).toBe('fehler');
    expect((await uebernimmImport(s, repo, e, [], HEUTE)).status).toBe('fehler');
    expect(anzahlGeraete()).toBe(vorher);
    const r = await uebernimmImport(s, repo, e, [11], HEUTE);
    expect(r.status).toBe('ok');
    expect(anzahlGeraete()).toBe(vorher + 1);
  });

  it('veränderte Tabelle (eine Zelle) → „Die Importdaten wurden verändert …“, nichts gespeichert', async () => {
    const s = await sitzung('verantwortlicher');
    const e = await beispiel(s);
    const zeilen = e.tabelle.zeilen.map((z) => ({ ...z, zellen: [...z.zellen] }));
    zeilen[0]!.zellen[1] = 'Untergeschoben';
    const falsch = { ...e, tabelle: { ...e.tabelle, zeilen } };
    expect(await pruefeImportEntwurf(s, repo, falsch, HEUTE)).toEqual({ status: 'fehler', meldung: IMPORT_MELDUNG.veraendert });
    const vorher = anzahlGeraete();
    expect((await uebernimmImport(s, repo, falsch, [2], HEUTE)).meldung).toBe(IMPORT_MELDUNG.veraendert);
    expect(anzahlGeraete()).toBe(vorher);
  });

  it('SIF, PRF, MA: jeder Import-Dienst abgelehnt', async () => {
    const ver = await sitzung('verantwortlicher');
    const e = await beispiel(ver);
    for (const rolle of ['sifa', 'pruefer', 'mitarbeiter'] as const) {
      const s = await sitzung(rolle);
      const inhalt = new TextEncoder().encode('Bezeichnung\nLeiter\n');
      expect((await liesImportDatei(s, { name: 'a.csv', groesse: inhalt.byteLength, inhalt }, { blatt: null, kopfzeile: null })).status).toBe('fehler');
      expect((await pruefeImportEntwurf(s, repo, e, HEUTE)).meldung).toBe(IMPORT_MELDUNG.keinRecht);
      expect((await uebernimmImport(s, repo, e, [2], HEUTE)).meldung).toBe(IMPORT_MELDUNG.keinRecht);
    }
    expect(demoStandVon(repo).importe).toHaveLength(0);
  });

  it('ohne Bezeichnung-Zuordnung keine Vorschau', async () => {
    const s = await sitzung('verantwortlicher');
    const e = await beispiel(s);
    const { bezeichnung: _weg, ...rest } = e.zuordnung;
    void _weg;
    expect((await pruefeImportEntwurf(s, repo, { ...e, zuordnung: rest }, HEUTE)).meldung).toBe(IMPORT_MELDUNG.ohneBezeichnung);
  });

  it('US-50: Herstellerfrist nur mit Bestätigung und Quelle; Quelle mit Importvermerk; nie eine Frist', async () => {
    const s = await sitzung('verantwortlicher');
    const e = await beispiel(s);
    const mitFrist = { ...e, zuordnung: { ...e.zuordnung, herstellerfristMonate: 8 } };
    const ohne = (await pruefeImportEntwurf(s, repo, mitFrist, HEUTE)).vorschau!;
    expect(ohne.zeilen.find((z) => z.nr === 2)!.status).toBe('fehler');
    const mit = { ...mitFrist, vorgaben: { ...mitFrist.vorgaben, herstellerfristBestaetigt: true, herstellerfristQuelle: 'Betriebsanleitung' } };
    const v = (await pruefeImportEntwurf(s, repo, mit, HEUTE)).vorschau!;
    expect(v.zeilen.find((z) => z.nr === 2)!.pruefarten[0]).toMatchObject({
      herstellerfristMonate: 12,
      herstellerfristQuelle: `Betriebsanleitung (Import ${BEISPIEL_DATEINAME})`,
    });
    const r = await uebernimmImport(s, repo, mit, [2], HEUTE);
    expect(r.status).toBe('ok');
    const g = demoStandVon(repo).geraete.find((x) => x.importId === r.importId)!;
    const p = demoStandVon(repo).pruefarten.find((x) => x.geraetId === g.id)!;
    expect(p).toMatchObject({ herstellerfristMonate: 12, frist: null });
  });

  it('„ca. 2023“ → Prüfdatum unbekannt, Herkunft unbekannt', async () => {
    const s = await sitzung('verantwortlicher');
    const r = await uebernimmImport(s, repo, await beispiel(s), [14], HEUTE);
    expect(r.status).toBe('ok');
    const g = demoStandVon(repo).geraete.find((x) => x.importId === r.importId)!;
    expect(demoStandVon(repo).pruefarten.filter((x) => x.geraetId === g.id).map((x) => [x.letztePruefung, x.letztePruefungHerkunft])).toEqual([
      [null, 'unbekannt'],
    ]);
  });
});

describe('Demo-Repository I4a', () => {
  it('importDubletten über alle Bereiche, normalisiert (Leerzeichen/Bindestriche egal), ≤ 500', async () => {
    const b = await repo.importDubletten(DEMO_ORG_ID, ['l 003', 'P001', 'x-9'], ['h2x392w01234']);
    expect(b.inventarnummern.map((d) => d.wert)).toEqual(['l003', 'p001']);
    expect(b.seriennummern).toHaveLength(1);
    await expect(repo.importDubletten(DEMO_ORG_ID, Array.from({ length: 501 }, (_, i) => `x${i}`), [])).rejects.toThrow();
  });

  it('geraeteImportieren ist atomar: doppelte Inventarnummer in Zeile 3 → nichts gespeichert, Fehler nennt die Zeile', async () => {
    const vorher = anzahlGeraete();
    const anlage = (zeileNr: number, inv: string) => ({
      zeileNr,
      geraet: { bezeichnung: 'X', inventarnummer: inv, seriennummer: null, hersteller: null, typ: null, baujahr: null, bereichId: DEMO_BEREICH_IDS.lager, kategorie: 'wechselnd' as const, geraetegruppe: 'sonstiges' },
      pruefarten: [{ katalogSchluessel: null, bezeichnung: 'WP', herstellerfristMonate: null, herstellerfristQuelle: null, letztePruefung: null, letztePruefungHerkunft: 'unbekannt' as const }],
    });
    const imp = {
      id: '99999999-0000-4000-8000-000000000001', organisationId: DEMO_ORG_ID, quelle: 'datei' as const, dateiname: 'a.csv', dateiTyp: 'csv' as const,
      dateiGroesse: 10, dateiSha256: 'a'.repeat(64), zeilenGesamt: 2, angelegt: 2, erstelltVon: DEMO_BENUTZER_IDS.marco, kiModell: null,
    };
    await expect(repo.geraeteImportieren(imp, [anlage(2, 'N-1'), anlage(3, 'L-001')])).rejects.toThrow(/^Zeile 3: /);
    expect(anzahlGeraete()).toBe(vorher);
    // normalisiert wie normalisiereNummer (Bestand und Liste), wie RPC app.import_dubletten_pruefen
    await expect(repo.geraeteImportieren(imp, [anlage(2, ' l 001 ')])).rejects.toThrow(/^Zeile 2: Inventarnummer/);
    await expect(repo.geraeteImportieren(imp, [anlage(2, 'N-7'), anlage(3, 'n 7')])).rejects.toThrow(/^Zeile 3: /);
    expect(anzahlGeraete()).toBe(vorher);
    expect(demoStandVon(repo).importe).toHaveLength(0);
    const herkunft = anlage(2, 'N-2');
    herkunft.pruefarten[0] = { ...herkunft.pruefarten[0]!, letztePruefung: '2026-01-01' as never, letztePruefungHerkunft: 'pruefbericht' as never };
    await expect(repo.geraeteImportieren(imp, [herkunft])).rejects.toThrow(/nicht erlaubt/);
  });
});
