// BE-13: Mapping snake_case ↔ Vertrag (hin und zurück) und Postgres-Fehlertexte.
import { describe, expect, it } from 'vitest';
import type { Anlass, Bereich, FestgelegteFrist, GeraetPruefart, ImportEntwurf, Mangel, Nachweis } from '@/domain/types';
import { sitzungFuerDemoRolle } from '@/server/dienste';
import { liesBeispielDatei } from '@/server/dienste-import';
import { KI_MELDUNG, kiSpaltenVorschlagen } from '@/server/dienste-ki';
import { fakeKiAdapter } from '@/server/ki/fake';
import { supabaseRepository } from '@/server/repo/supabase/repository';
import type { Repository } from '@/server/repo/types';
import { fakeSupabase } from './hilfen/fake-supabase';
import {
  importFehlerText,
  kiEinstellungStandard,
  SPALTEN_I4B,
  vonKiEinstellung,
  zuBekannteNamen,
  zuKiAufrufId,
  zuKiEinstellung,
  isoZeit,
  nachweisPfad,
  SPALTEN,
  SPALTEN_I4A,
  vonGeraetImport,
  vonImportAnlage,
  vonImportKopf,
  zuGeraetImport,
  zuImportBestand,
  pgFehlerText,
  vonAnlass,
  vonBereich,
  vonFrist,
  vonGbuDokument,
  vonGeraet,
  vonMangel,
  vonMitgliedschaft,
  vonNachweis,
  vonPruefart,
  zuAnlass,
  zuBenutzer,
  zuBereich,
  zuEreignis,
  zuFrist,
  zuGbuDokument,
  zuGeraet,
  zuKatalog,
  zuMangel,
  zuMitgliedschaft,
  zuNachweis,
  zuPruefart,
  type PruefartZeile,
  vonGeraetToken,
  vonKurzRohdaten,
  vonTokenRohdaten,
  vonUebernahme,
  zuGeraetToken,
  zuKurzRohdaten,
  zuTokenRohdaten,
  zuUebernahme,
  RepositoryFehler,
} from '@/server/repo/supabase/mapping';
import { DEMO_BENUTZER_IDS, DEMO_ORG_ID, erzeugeDemoStand } from '@/server/repo/demo/daten';
import { erzeugeDemoRepository } from '@/server/repo/demo/repository';

const stand = erzeugeDemoStand('2026-11-19');

describe('Mapping hin und zurück', () => {
  it('Bereich', () => {
    for (const b of stand.bereiche) expect(zuBereich(vonBereich(b))).toEqual(b);
    const b: Bereich = stand.bereiche[0];
    expect(vonBereich(b)).toMatchObject({ organisation_id: b.organisationId, standort_id: b.standortId });
  });
  it('Gerät inkl. Betriebsstatus', () => {
    for (const g of stand.geraete) expect(zuGeraet(vonGeraet(g))).toEqual(g);
  });
  it('Prüfart mit FestgelegteFrist-Snapshot und GbuDokument', () => {
    for (const p of stand.pruefarten) expect(zuPruefart(vonPruefart(p))).toEqual(p);
    const mitDok = stand.pruefarten.find((p) => p.gbuDokument !== null)!;
    expect(vonPruefart(mitDok)).toMatchObject({ gbu_dokument_titel: 'GBU Lager 2025, Abschn. 3 Regale', gbu_dokument_url: null });
    const herst = stand.pruefarten.find((p) => p.frist?.quelle === 'hersteller')!;
    expect(vonPruefart(herst)).toMatchObject({ frist_quelle: 'hersteller', frist_stufe: 'C', frist_monate: 6, frist_freigegeben_von_name: 'Dr. Jens Hartmann' });
  });
  it('FestgelegteFrist: alle Felder, Zeitpunkt aus Postgres normalisiert', () => {
    const frist: FestgelegteFrist = {
      monate: 12, quelle: 'katalog', stufe: 'A', fundstelle: 'BetrSichV Anh. 3', quelleUrl: 'https://x.example',
      katalogEintragId: 'k1', katalogVersion: 2, begruendung: null,
      freigegebenVon: 'u1', freigegebenVonName: 'Jens', freigegebenAm: '2026-11-19T08:30:00.000Z',
    };
    const p: GeraetPruefart = { ...stand.pruefarten[0], frist };
    const zeile: PruefartZeile = { ...vonPruefart(p), frist_freigegeben_am: '2026-11-19 08:30:00+00' };
    expect(zuFrist(zeile)).toEqual(frist);
    expect(vonFrist(frist)).toEqual({
      frist_monate: 12, frist_quelle: 'katalog', frist_stufe: 'A', frist_fundstelle: 'BetrSichV Anh. 3',
      frist_quelle_url: 'https://x.example', frist_katalog_eintrag_id: 'k1', frist_katalog_version: 2, frist_begruendung: null,
    });
    expect(Object.keys(vonFrist(frist))).not.toContain('frist_freigegeben_von'); // stempelt der Trigger
    expect(zuFrist({ ...zeile, frist_monate: null })).toBeNull();
    expect(vonFrist(null).frist_monate).toBeNull();
  });
  it('GbuDokument', () => {
    expect(zuGbuDokument(vonGbuDokument({ titel: 'GBU', url: 'https://g.example' }))).toEqual({ titel: 'GBU', url: 'https://g.example' });
    expect(zuGbuDokument(vonGbuDokument(null))).toBeNull();
  });
  it('Nachweis mit Pfad, Dateiname, Empfehlung', () => {
    for (const n of stand.nachweise) expect(zuNachweis(vonNachweis(n))).toEqual(n);
    const n: Nachweis = { ...stand.nachweise[0], fristEmpfehlungMonate: 6 };
    expect(vonNachweis(n)).toMatchObject({
      pdf_pfad: `${n.organisationId}/${n.geraetId}/${n.geraetPruefartId}/${n.id}.pdf`,
      pdf_dateiname: n.pdfDateiname,
      frist_empfehlung_monate: 6,
    });
    expect(nachweisPfad(n)).toBe(vonNachweis(n).pdf_pfad);
  });
  it('Mangel in allen Status', () => {
    expect(new Set(stand.maengel.map((m) => m.status))).toEqual(new Set(['offen', 'in_bearbeitung', 'behoben']));
    for (const m of stand.maengel) expect(zuMangel(vonMangel(m))).toEqual(m);
    const behoben = stand.maengel.find((m) => m.status === 'behoben') as Mangel;
    expect(vonMangel(behoben)).toMatchObject({ behoben_am: behoben.behobenAm, behoben_durch: behoben.behobenDurch, nachweis_id: behoben.nachweisId });
  });
  it('Anlass offen und aufgehoben', () => {
    const a: Anlass = stand.anlaesse[0];
    expect(zuAnlass(vonAnlass(a))).toEqual(a);
    const auf: Anlass = { ...a, aufgehobenVon: 'u', aufgehobenVonName: 'Jens', aufgehobenAm: '2026-11-19T10:00:00.000Z', aufhebungsgrund: 'versehentlich erfasst' };
    expect(zuAnlass(vonAnlass(auf))).toEqual(auf);
    expect(zuAnlass({ ...vonAnlass(a), datum: '2026-11-16', erfasst_am: '2026-11-16T11:00:00+00:00' }).erfasstAm).toBe('2026-11-16T11:00:00.000Z');
  });
  it('Mitgliedschaft: Bereiche nur bei VER, Prüfertypen nur bei Prüfern; Benutzername = anzeigename', () => {
    for (const m of stand.mitgliedschaften) {
      const b = stand.benutzer.find((x) => x.id === m.benutzerId)!;
      const z = vonMitgliedschaft(m, b);
      expect(zuMitgliedschaft(z, m.bereichIds)).toEqual(m);
      expect(zuBenutzer(z, b.email)).toEqual(b);
      expect(zuBenutzer(z)).toEqual({ ...b, email: '' }); // Befund I2-5: ohne Admin-RPC keine E-Mail
    }
    const z = vonMitgliedschaft({ ...stand.mitgliedschaften[0], rolle: 'sifa', prueferTypen: [] }, stand.benutzer[0]);
    expect(zuMitgliedschaft({ ...z, pruefer_typen: ['zbp'] }, ['b1']).bereichIds).toEqual([]);
    expect(zuMitgliedschaft({ ...z, pruefer_typen: ['zbp'] }, ['b1']).prueferTypen).toEqual([]);
  });
  it('Katalog und Ereignis', () => {
    const k = stand.katalog[0];
    const zeile = {
      id: k.id, schluessel: k.schluessel, version: k.version, geraetegruppe: k.geraetegruppe, geraetegruppe_label: k.geraetegruppeLabel,
      pruefart: k.pruefart, einsatzort: k.einsatzort, intervall_monate: k.intervallMonate, stufe: k.stufe, fundstelle: k.fundstelle,
      quelle_url: k.quelleUrl, pruefer_typen: k.prueferTypen, hinweis: k.hinweis, freigabestatus: k.freigabestatus,
      freigegeben_von: k.freigegebenVon, freigegeben_am: k.freigegebenAm,
    };
    expect(zuKatalog(zeile)).toEqual(k);
    expect(zuEreignis({ id: 'e', organisation_id: 'o', geraet_id: null, typ: 'mitglied_gespeichert', akteur_id: null, akteur_name: 'System', zeitpunkt: '2026-11-19 10:00:00.123+01', daten: { a: 1 } }))
      .toEqual({ id: 'e', organisationId: 'o', geraetId: null, typ: 'mitglied_gespeichert', akteurId: '', akteurName: 'System', zeitpunkt: '2026-11-19T09:00:00.123Z', daten: { a: 1 } });
  });
  it('isoZeit lehnt Unsinn ab', () => {
    expect(() => isoZeit('kein datum')).toThrow();
  });
});

describe('pgFehlerText', () => {
  it("'23505' → „bereits vorhanden“", () => expect(pgFehlerText('23505')).toContain('bereits vorhanden'));
  it("'42501' → Berechtigung", () => expect(pgFehlerText('42501')).toBe('Keine Berechtigung für diese Aktion.'));
  it("'23514' mit Trigger-Meldung → Meldung durchgereicht", () => {
    expect(pgFehlerText('23514', 'GBU-Frist überschreitet die Herstellerfrist')).toBe('GBU-Frist überschreitet die Herstellerfrist.');
  });
  it("'23514' mit technischer Meldung → allgemeiner Text", () => {
    expect(pgFehlerText('23514', 'new row for relation "x" violates check constraint "y"')).toBe('Die Eingabe verletzt eine fachliche Regel.');
  });
  it('unbekannt → allgemeiner Datenbankfehler', () => expect(pgFehlerText(undefined)).toContain('Datenbankfehler'));
});

// ---------------------------------------------------------------------------
// BE-20: Mapping I3M (Token, Übernahme, Rohdaten der Kurz- und öffentlichen Ansicht)
// ---------------------------------------------------------------------------

describe('Mapping I3M hin und zurück', () => {
  it('Geraet mit zugeordnet_an', () => {
    for (const g of stand.geraete) expect(zuGeraet(vonGeraet(g))).toEqual(g);
    const p008 = stand.geraete.find((g) => g.inventarnummer === 'P-008')!;
    expect(vonGeraet(p008).zugeordnet_an).toBe(DEMO_BENUTZER_IDS.jonas);
  });
  it('GeraetToken', () => {
    for (const t of stand.tokens) expect(zuGeraetToken(vonGeraetToken(t))).toEqual(t);
    const alt = stand.tokens.find((t) => !t.aktiv)!;
    expect(vonGeraetToken(alt)).toMatchObject({ aktiv: false, deaktiviert_am: alt.deaktiviertAm });
    expect(zuGeraetToken({ ...vonGeraetToken(alt), erstellt_am: '2026-11-19 08:30:00+00' }).erstelltAm).toBe('2026-11-19T08:30:00.000Z');
  });
  it('Uebernahme (offen, abgeschlossen, pseudonymisiert)', () => {
    for (const u of stand.uebernahmen) expect(zuUebernahme(vonUebernahme(u))).toEqual(u);
    const p = stand.uebernahmen.find((u) => u.benutzerId === null)!;
    expect(vonUebernahme(p)).toMatchObject({ benutzer_id: null, benutzer_name: null, beendet_von: null, ende_art: 'rueckgabe' });
  });
  it('KurzRohdaten und TokenRohdaten', async () => {
    const repo = erzeugeDemoRepository('2026-11-19');
    const kurz = await repo.listeKurzRohdaten(DEMO_ORG_ID, { art: 'suche', suche: 'le' }, DEMO_BENUTZER_IDS.jonas);
    expect(kurz.length).toBeGreaterThan(2);
    for (const k of kurz) expect(zuKurzRohdaten(vonKurzRohdaten(k))).toEqual(k);
    const l002 = kurz.find((k) => k.geraet.inventarnummer === 'L-002')!;
    expect(vonKurzRohdaten(l002).offene_uebernahme).toMatchObject({ von_mir: true });
    const token = (await repo.holeTokenRohdaten('demoP001xxxxxxxxxxxxxx', null))!;
    expect(zuTokenRohdaten(vonTokenRohdaten(token))).toEqual(token);
    expect(vonTokenRohdaten(token)).toMatchObject({ organisation_name: 'Elbtal Fördertechnik GmbH' });
    expect(Object.keys(vonTokenRohdaten(token))).not.toContain('geraet_id');
    const mitglied = (await repo.holeTokenRohdaten('demoP001xxxxxxxxxxxxxx', { benutzerId: DEMO_BENUTZER_IDS.jonas, organisationId: DEMO_ORG_ID }))!;
    expect(zuTokenRohdaten(vonTokenRohdaten(mitglied))).toEqual(mitglied);
    expect(vonTokenRohdaten(mitglied)).toMatchObject({ geraet_id: mitglied.eigeneOrganisation!.geraetId, gleiche_organisation: true });
  });
  it('JSON aus Postgres: Zeitstempel und Datumswerte normalisiert, seit nur bei eigener Übernahme', () => {
    const roh = zuKurzRohdaten({
      geraet_id: 'g',
      geraet: { bezeichnung: 'Leiter', inventarnummer: null, hersteller: null, typ: null, kategorie: 'wechselnd', betriebsstatus: 'in_betrieb' },
      pruefarten: [{ nr: 1, bezeichnung: 'WP', letzte_pruefung: '2026-10-20', letzte_pruefung_herkunft: 'nachweis', frist: { monate: 12, quelle: 'gbu', stufe: 'C', fundstelle: 'GBU' } }],
      nachweise: [{ pruefart_nr: 1, pruefdatum: '2026-10-20', ergebnis: 'ohne_maengel', erfasst_am: '2026-10-20T13:00:00.123456+00:00', pruefer_name: 'Prüfer Paul' }],
      anlaesse: [],
      offene_maengel: [{ schwere: 'gering' }],
      bereich_name: 'Lager',
      zugeordnet_mir: false,
      offene_uebernahme: { von_mir: false, seit: '2026-11-19T08:00:00+00:00' },
    });
    expect(roh.nachweise[0].erfasstAm).toBe('2026-10-20T13:00:00.123Z');
    expect(roh.offeneUebernahme).toEqual({ vonMir: false, seit: null });
    expect(roh.pruefarten[0].frist).toEqual({ monate: 12, quelle: 'gbu', stufe: 'C', fundstelle: 'GBU' });
    expect(roh.geraetId).toBe('g');
  });
  it('TokenRohJson: geraet_id nur mit gleiche_organisation = true übernommen', () => {
    const basis = {
      geraet: { bezeichnung: 'Leiter', inventarnummer: null, hersteller: null, typ: null, kategorie: 'wechselnd' as const, betriebsstatus: 'in_betrieb' as const },
      pruefarten: [],
      nachweise: [],
      anlaesse: [],
      offene_maengel: [],
      organisation_name: 'Betrieb',
    };
    expect(zuTokenRohdaten(basis).eigeneOrganisation).toBeNull();
    expect(zuTokenRohdaten({ ...basis, geraet_id: 'g' }).eigeneOrganisation).toBeNull();
    expect(zuTokenRohdaten({ ...basis, geraet_id: 'g', gleiche_organisation: true }).eigeneOrganisation).toEqual({ geraetId: 'g' });
  });
});

describe('Mapping I4a hin und zurück (BE-35)', () => {
  const imp = {
    id: '11111111-0000-4000-8000-000000000001', organisationId: DEMO_ORG_ID, quelle: 'datei' as const, dateiname: 'inventar.xlsx',
    dateiTyp: 'xlsx' as const, dateiGroesse: 1234, dateiSha256: 'a'.repeat(64), zeilenGesamt: 12, angelegt: 7,
    erstelltVon: DEMO_BENUTZER_IDS.marco, erstelltVonName: 'Marco Lindner', erstelltAm: '2026-12-01T09:30:00.000Z', kiModell: null,
  };

  it('GeraetImport ↔ geraet_import; Zeitstempel normalisiert', () => {
    expect(zuGeraetImport(vonGeraetImport(imp))).toEqual(imp);
    expect(zuGeraetImport({ ...vonGeraetImport(imp), erstellt_am: '2026-12-01 09:30:00+00' }).erstelltAm).toBe('2026-12-01T09:30:00.000Z');
    expect(SPALTEN_I4A.geraetImport.split(', ')).toEqual(Object.keys(vonGeraetImport(imp)));
  });

  it('Geraet.importId ↔ geraet.import_id; ältere Zeilen ohne Spalte → null', () => {
    const g = { ...erzeugeDemoStand('2026-12-01').geraete[0]!, importId: imp.id };
    expect(vonGeraet(g).import_id).toBe(imp.id);
    expect(zuGeraet(vonGeraet(g))).toEqual(g);
    const { import_id: _weg, ...ohne } = vonGeraet(g);
    void _weg;
    expect(zuGeraet(ohne).importId).toBeNull();
    expect(SPALTEN.geraet).toContain('import_id');
  });

  it('Herkunft import in Prüfarten bleibt erhalten', () => {
    const p = { ...erzeugeDemoStand('2026-12-01').pruefarten[0]!, letztePruefung: '2026-03-12', letztePruefungHerkunft: 'import' as const };
    expect(zuPruefart(vonPruefart(p))).toEqual(p);
  });

  it('Import-Kopf und Anlage für geraete_importieren: snake_case, zeile_nr, keine Frist-Felder, kein erstellt_*', () => {
    expect(vonImportKopf(imp)).toEqual({
      id: imp.id, organisation_id: DEMO_ORG_ID, quelle: 'datei', dateiname: 'inventar.xlsx', datei_typ: 'xlsx',
      datei_groesse: 1234, datei_sha256: 'a'.repeat(64), zeilen_gesamt: 12,
    });
    const anlage = vonImportAnlage({
      zeileNr: 4,
      geraet: { bezeichnung: 'Leiter', inventarnummer: 'L-1', seriennummer: null, hersteller: 'Zarges', typ: null, baujahr: 2020, bereichId: 'b1', kategorie: 'wechselnd', geraetegruppe: 'leiter' },
      pruefarten: [{ katalogSchluessel: 'leiter.wiederkehrend', bezeichnung: 'Wiederkehrende Prüfung', herstellerfristMonate: 12, herstellerfristQuelle: 'BA (Import x.csv)', letztePruefung: '2026-03-12', letztePruefungHerkunft: 'import' }],
    });
    expect(anlage).toEqual({
      zeile_nr: 4,
      geraet: { bereich_id: 'b1', bezeichnung: 'Leiter', inventarnummer: 'L-1', seriennummer: null, hersteller: 'Zarges', typ: null, baujahr: 2020, kategorie: 'wechselnd', geraetegruppe: 'leiter' },
      pruefarten: [{ katalog_schluessel: 'leiter.wiederkehrend', bezeichnung: 'Wiederkehrende Prüfung', herstellerfrist_monate: 12, herstellerfrist_quelle: 'BA (Import x.csv)', letzte_pruefung: '2026-03-12', letzte_pruefung_herkunft: 'import' }],
    });
    expect(JSON.stringify(anlage)).not.toMatch(/"frist_/);
  });

  it('import_dubletten-JSON → ImportBestand; null/leer → leere Listen', () => {
    expect(zuImportBestand({ inventarnummern: [{ wert: 'l003', geraet_id: 'g3' }, { wert: 'p001', geraet_id: null }], seriennummern: [] })).toEqual({
      inventarnummern: [{ wert: 'l003', geraetId: 'g3' }, { wert: 'p001', geraetId: null }],
      seriennummern: [],
    });
    expect(zuImportBestand(null)).toEqual({ inventarnummern: [], seriennummern: [] });
  });

  it('importFehlerText: Zeilennummer bleibt, Grund deutsch', () => {
    expect(importFehlerText('23505', 'Zeile 7: duplicate key value violates unique constraint')).toBe('Zeile 7: Inventarnummer ist bereits vergeben.');
    expect(importFehlerText('42501', 'Zeile 4: new row violates row-level security policy')).toBe('Zeile 4: Keine Berechtigung für diese Aktion.');
    expect(importFehlerText('23514', 'Zeile 3: Mindestens eine Prüfart')).toBe('Zeile 3: Mindestens eine Prüfart.');
    expect(importFehlerText('23514', 'Zeile 5: new row violates check constraint "x"')).toBe('Zeile 5: Die Eingabe verletzt eine fachliche Regel.');
    expect(importFehlerText('22023', 'Import: 1 bis 500 Geräte je Import')).toContain('Datenbankfehler');
  });
});

// ---------------------------------------------------------------- I4b (BE-41)

describe('Mapping und Repository I4b (BE-41)', () => {
  const ORG = '10000000-0000-4000-8000-000000000001';
  const einstellung = {
    organisationId: ORG, aktiv: true, zustimmungVersion: 1, modell: 'claude-sonnet-5-5',
    geaendertVon: 'u1', geaendertVonName: 'Katrin Vogel', geaendertAm: '2026-12-01T09:30:00.000Z',
  };

  it('KiEinstellung ↔ ki_einstellung; Spaltenliste = Mapping; fehlende Zeile → aus', () => {
    expect(zuKiEinstellung(vonKiEinstellung(einstellung))).toEqual(einstellung);
    expect(zuKiEinstellung({ ...vonKiEinstellung(einstellung), geaendert_am: '2026-12-01 09:30:00+00' }).geaendertAm).toBe('2026-12-01T09:30:00.000Z');
    expect(SPALTEN_I4B.kiEinstellung.split(', ')).toEqual(Object.keys(vonKiEinstellung(einstellung)));
    expect(kiEinstellungStandard(ORG)).toEqual({ organisationId: ORG, aktiv: false, zustimmungVersion: null, modell: null, geaendertVon: null, geaendertVonName: null, geaendertAm: null });
  });

  it('GeraetImport.kiModell ↔ ki_modell; p_import nur mit ki_modell bei KI-Quelle', () => {
    const imp = {
      id: 'i1', organisationId: ORG, quelle: 'ki_dokument' as const, dateiname: 'liste.pdf', dateiTyp: 'pdf' as const, dateiGroesse: 9000,
      dateiSha256: 'a'.repeat(64), zeilenGesamt: 3, angelegt: 2, erstelltVon: 'u1', erstelltVonName: 'Marco', erstelltAm: '2026-12-01T09:30:00.000Z',
      kiModell: 'claude-sonnet-5-5',
    };
    expect(zuGeraetImport(vonGeraetImport(imp))).toEqual(imp);
    const { ki_modell: _m, ...ohne } = vonGeraetImport(imp);
    void _m;
    expect(zuGeraetImport(ohne).kiModell).toBeNull();
    expect(vonImportKopf(imp)).toMatchObject({ quelle: 'ki_dokument', datei_typ: 'pdf', ki_modell: 'claude-sonnet-5-5' });
    expect(vonImportKopf({ ...imp, quelle: 'datei', dateiTyp: 'csv', kiModell: null })).not.toHaveProperty('ki_modell');
  });

  it('RPC-Antworten: Reservierung null = Limit; bekannte Namen ohne Leerwerte', () => {
    expect(zuKiAufrufId('a-b')).toBe('a-b');
    expect(zuKiAufrufId(null)).toBeNull();
    expect(zuKiAufrufId('')).toBeNull();
    expect(zuBekannteNamen([' Marco Lindner ', '', null, 'Prüfer Paul'])).toEqual(['Marco Lindner', 'Prüfer Paul']);
    expect(zuBekannteNamen(null)).toEqual([]);
  });

  it('Repository: Einstellung lesen (fehlt → aus) und speichern (Upsert ohne Stempel), RPCs mit Parametern', async () => {
    const { client, aufrufe } = fakeSupabase((a) => {
      if (a.tabelle === 'ki_einstellung' && a.op === 'upsert') return { data: vonKiEinstellung(einstellung) };
      if (a.name === 'ki_aufruf_reservieren') return { data: null };
      if (a.name === 'ki_aufrufe_heute') return { data: 20 };
      if (a.name === 'ki_bekannte_namen') return { data: ['Katrin Vogel'] };
      return { data: null };
    });
    const repo = supabaseRepository(client, ORG);
    expect(await repo.holeKiEinstellung(ORG)).toEqual(kiEinstellungStandard(ORG));
    expect(aufrufe[0]).toMatchObject({ tabelle: 'ki_einstellung', einzeln: true, filter: [['eq', 'organisation_id', ORG]] });
    expect(await repo.speichereKiEinstellung(ORG, true, 1, 'claude-sonnet-5-5', { id: 'x', name: 'ignoriert' })).toEqual(einstellung);
    expect(aufrufe[1]).toMatchObject({
      tabelle: 'ki_einstellung',
      op: 'upsert',
      werte: { organisation_id: ORG, aktiv: true, zustimmung_version: 1, modell: 'claude-sonnet-5-5' },
      optionen: { onConflict: 'organisation_id' },
    });
    expect(JSON.stringify(aufrufe[1]!.werte)).not.toMatch(/geaendert/);
    expect(await repo.kiAufrufReservieren(ORG, 'pdf', 'm', '2026-12-01', 'buero')).toBeNull();
    expect(aufrufe[2]).toMatchObject({ art: 'rpc', name: 'ki_aufruf_reservieren', args: { p_org: ORG, p_quelle: 'pdf', p_modell: 'm' } });
    await repo.kiAufrufAbschliessen('k1', 'ok', 10, 2);
    expect(aufrufe[3]).toMatchObject({ name: 'ki_aufruf_abschliessen', args: { p_id: 'k1', p_status: 'ok', p_token_ein: 10, p_token_aus: 2 } });
    expect(await repo.kiAufrufeHeute(ORG, '2026-12-01')).toBe(20);
    expect(await repo.bekannteNamen(ORG)).toEqual(['Katrin Vogel']);
  });

  it('RPC-Fehler (42501) → RepositoryFehler', async () => {
    const { client } = fakeSupabase(() => ({ error: { code: '42501', message: 'Keine Berechtigung' } }));
    await expect(supabaseRepository(client, ORG).bekannteNamen(ORG)).rejects.toBeInstanceOf(RepositoryFehler);
  });

  it('Dienst über Fake-Supabase: ki_aufruf_reservieren → null wird als Limit-Meldung abgebildet, kein Adapter-Aufruf', async () => {
    const demo = erzeugeDemoRepository('2026-12-01');
    const sitzung = (await sitzungFuerDemoRolle(demo, 'verantwortlicher'))!;
    const { client } = fakeSupabase((a) => {
      if (a.tabelle === 'ki_einstellung') return { data: { ...vonKiEinstellung(einstellung), organisation_id: sitzung.organisation.id } };
      if (a.name === 'ki_bekannte_namen') return { data: [] };
      return { data: null }; // ki_aufruf_reservieren → null (Limit)
    });
    const supa = supabaseRepository(client, sitzung.organisation.id);
    const repo = Object.assign(Object.create(demo) as Repository, {
      holeKiEinstellung: supa.holeKiEinstellung,
      kiAufrufReservieren: supa.kiAufrufReservieren,
      kiAufrufAbschliessen: supa.kiAufrufAbschliessen,
      bekannteNamen: supa.bekannteNamen,
    });
    const ki = fakeKiAdapter();
    const d = await liesBeispielDatei(sitzung, true);
    const entwurf: ImportEntwurf = {
      tabelle: d.tabelle!, zuordnung: d.zuordnung!, ueberschreibungen: [],
      vorgaben: { bereichId: null, kategorie: null, geraetegruppe: null, pruefartBezeichnung: null, herstellerfristBestaetigt: false, herstellerfristQuelle: null },
    };
    expect(await kiSpaltenVorschlagen(sitzung, repo, ki, entwurf, '2026-12-01')).toEqual({ status: 'fehler', meldung: KI_MELDUNG.limit });
    expect(ki.aufrufe()).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// BE-51: Supabase-System-Repository Sofortmeldung (F-75, F-77) gegen den Fake-Client
// ---------------------------------------------------------------------------
describe('I4d: Supabase-System-Repository Sofortmeldung (BE-51)', async () => {
  const { erzeugeDemoStand, DEMO_ORG_ID, DEMO_BENUTZER_IDS } = await import('@/server/repo/demo/daten');
  const { supabaseSystemRepository } = await import('@/server/repo/supabase/system-repository');
  const m = await import('@/server/repo/supabase/mapping');
  const st = erzeugeDemoStand('2026-11-30');
  const ORG = DEMO_ORG_ID;
  const mangel = st.maengel.find((x) => x.schwere === 'gefaehrlich' && x.organisationId === ORG)!; // P-004, Produktion, von Sabine
  const geraet = st.geraete.find((g) => g.id === mangel.geraetId)!;
  const bereich = st.bereiche.find((b) => b.id === geraet.bereichId)!;
  const benutzer = new Map(st.benutzer.map((b) => [b.id, b]));
  const mitglieder = st.mitgliedschaften.filter((x) => x.organisationId === ORG).map((x) => m.vonMitgliedschaft(x, benutzer.get(x.benutzerId)!));
  const verantwortung = st.mitgliedschaften
    .filter((x) => x.organisationId === ORG)
    .flatMap((x) => x.bereichIds.map((b, i) => ({ id: `${x.id}-${i}`, mitgliedschaft_id: x.id, bereich_id: b })));
  const einstellung = st.erinnerungEinstellungen.find((e) => e.bereichId === bereich.id)!;

  const handler = (a: import('./hilfen/fake-supabase').Aufruf) => {
    switch (a.tabelle) {
      case 'mangel':
        return {
          data: a.spalten?.startsWith('id, geraet_id')
            ? [{ id: mangel.id, geraet_id: geraet.id, erfasst_am: mangel.erfasstAm }]
            : [{ ...m.vonMangel(mangel), erfasst_rolle: 'verantwortlicher' }],
        };
      case 'organisation':
        return { data: [{ id: ORG, name: 'Elbtal Fördertechnik GmbH', bg: null }] };
      case 'geraet':
        return { data: a.spalten === 'id, betriebsstatus' ? [{ id: geraet.id, betriebsstatus: geraet.betriebsstatus }] : [m.vonGeraet(geraet)] };
      case 'bereich':
        return { data: [m.vonBereich(bereich)] };
      case 'erinnerung_einstellung':
        return { data: [m.vonErinnerungEinstellung(einstellung)] };
      case 'mitgliedschaft':
        return { data: mitglieder };
      case 'bereich_verantwortung':
        return { data: verantwortung };
      case 'erinnerung_posten':
        return { data: [{ id: 'p1', schluessel: `mangel:${mangel.id}:${DEMO_BENUTZER_IDS.jens}`, mail_versand: { status: 'versendet' } }] };
      default:
        return { data: [] };
    }
  };

  it('holeMangelSofortDaten: Eingabe für planeMangelSofort, jede Abfrage mit organisation_id, nur lesend', async () => {
    const { client, aufrufe } = fakeSupabase(handler);
    const d = (await supabaseSystemRepository(client).holeMangelSofortDaten(ORG, mangel.id, '2026-11-30'))!;
    expect(d.mangel).toMatchObject({ id: mangel.id, schwere: 'gefaehrlich', erfasstVon: mangel.erfasstVon });
    expect(d.melderRolle).toBe('verantwortlicher');
    expect(d.geraet).toEqual({ id: geraet.id, bezeichnung: geraet.bezeichnung, inventarnummer: geraet.inventarnummer, bereichId: bereich.id, betriebsstatus: geraet.betriebsstatus });
    expect(d.bereich.name).toBe('Produktion');
    expect(d.einstellung?.sifaInKopie).toBe(false);
    expect(d.mitglieder.every((x) => x.email !== '')).toBe(true);
    expect(d.mitglieder.find((x) => x.benutzerId === DEMO_BENUTZER_IDS.sabine)?.bereichIds).toEqual([bereich.id]);
    expect(d.bisherigeErfolgreich).toEqual([`mangel:${mangel.id}:${DEMO_BENUTZER_IDS.jens}`]);
    for (const a of aufrufe) {
      expect(a.art, a.tabelle).toBe('from');
      expect(a.op).toBe('select');
      const orgFilter = a.filter.some(([op, s, w]) => op === 'eq' && (s === 'organisation_id' || (a.tabelle === 'organisation' && s === 'id')) && w === ORG);
      expect(orgFilter, a.tabelle).toBe(true);
    }
    const posten = aufrufe.find((a) => a.tabelle === 'erinnerung_posten')!;
    expect(posten.filter).toContainEqual(['eq', 'art', 'mangel_sofort']);
    expect(posten.filter).toContainEqual(['in', 'mail_versand.status', ['vorbereitet', 'versendet', 'zugestellt', 'bounce', 'beschwerde']]);
  });

  it('holeMangelSofortDaten: fremder Mangel → null', async () => {
    const { client } = fakeSupabase((a) => (a.tabelle === 'mangel' ? { data: [] } : handler(a)));
    expect(await supabaseSystemRepository(client).holeMangelSofortDaten(ORG, mangel.id, '2026-11-30')).toBeNull();
  });

  it('offeneGefaehrlicheMaengel: Filter Schwere/Status/Zeitraum mit organisation_id, ausgemustert entfällt', async () => {
    const { client, aufrufe } = fakeSupabase(handler);
    const repo = supabaseSystemRepository(client);
    expect(await repo.offeneGefaehrlicheMaengel(ORG, '2026-11-15')).toEqual([mangel.id]);
    const q = aufrufe.find((a) => a.tabelle === 'mangel')!;
    expect(q.filter).toEqual(
      expect.arrayContaining([
        ['eq', 'organisation_id', ORG],
        ['eq', 'schwere', 'gefaehrlich'],
        ['in', 'status', ['offen', 'in_bearbeitung']],
        ['gte', 'erfasst_am', '2026-11-14T00:00:00Z'],
      ]),
    );
    expect(aufrufe.find((a) => a.tabelle === 'geraet')!.filter).toContainEqual(['eq', 'organisation_id', ORG]);
    // Meldedatum vor „seit“ (Berlin) → nicht enthalten
    expect(await repo.offeneGefaehrlicheMaengel(ORG, '2026-11-30')).toEqual([]);
    const { client: c2 } = fakeSupabase((a) => (a.tabelle === 'geraet' ? { data: [{ id: geraet.id, betriebsstatus: 'ausgemustert' }] } : handler(a)));
    expect(await supabaseSystemRepository(c2).offeneGefaehrlicheMaengel(ORG, '2026-11-15')).toEqual([]);
  });

  it('reserviereMangelSofort → RPC mangel_sofort_reservieren; Mapping laufId null; Antwort geprüft', async () => {
    const antwort = { wert: 'bereits' as unknown };
    const { client, aufrufe } = fakeSupabase((a) => (a.art === 'rpc' ? { data: antwort.wert } : { data: [] }));
    const repo = supabaseSystemRepository(client);
    const versand = {
      id: 'v1', organisationId: ORG, laufId: null, laufDatum: '2026-11-30', art: 'mangel_sofort' as const, empfaengerBenutzerId: DEMO_BENUTZER_IDS.marco,
      status: 'vorbereitet' as const, versuche: 0, anbieterId: null, fehlerCode: null, postenAnzahl: 1, erstelltAm: '2026-11-30T08:00:00.000Z', versendetAm: null, statusAm: '2026-11-30T08:00:00.000Z',
    };
    const posten = [{
      id: 'p1', organisationId: ORG, versandId: 'v1', schluessel: `mangel:${mangel.id}:${DEMO_BENUTZER_IDS.marco}`, art: 'mangel_sofort' as const, stufe: 'gefaehrlich',
      geraetId: geraet.id, geraetPruefartId: null, bereichId: bereich.id, bezugDatum: '2026-11-30', rolle: 'zustaendig' as const, empfaengerBenutzerId: DEMO_BENUTZER_IDS.marco, inSumme: false, erstelltAm: '2026-11-30T08:00:00.000Z',
    }];
    expect(await repo.reserviereMangelSofort({ versand, posten })).toBe('bereits');
    expect(aufrufe).toHaveLength(1);
    expect(aufrufe[0]).toMatchObject({
      art: 'rpc',
      name: 'mangel_sofort_reservieren',
      args: {
        p_versand: { id: 'v1', organisation_id: ORG, lauf_id: null, lauf_datum: '2026-11-30', art: 'mangel_sofort', empfaenger_benutzer_id: DEMO_BENUTZER_IDS.marco },
        p_posten: [{ id: 'p1', schluessel: posten[0].schluessel, geraet_id: geraet.id, geraet_pruefart_id: null, bereich_id: bereich.id, bezug_datum: '2026-11-30', rolle: 'zustaendig' }],
      },
    });
    antwort.wert = 'ok';
    expect(await repo.reserviereMangelSofort({ versand, posten })).toBe('ok');
    antwort.wert = 'limit';
    expect(await repo.reserviereMangelSofort({ versand, posten })).toBe('limit');
    antwort.wert = true;
    await expect(repo.reserviereMangelSofort({ versand, posten })).rejects.toThrow(m.RepositoryFehler);
    expect(() => m.vonMangelSofortReservierung({ ...versand, laufId: 'l1' }, posten)).toThrow(m.RepositoryFehler);
    expect(() => m.vonMangelSofortReservierung({ ...versand, art: 'frist_digest' }, posten)).toThrow(m.RepositoryFehler);
  });

  it('Mapping: laufId null und inSumme hin und zurück', () => {
    const v = { ...st.mailVersand[0], laufId: null, art: 'mangel_sofort' as const };
    expect(m.zuMailVersand(m.vonMailVersand(v))).toEqual(v);
    const p = { ...st.erinnerungPosten[0], inSumme: true };
    expect(m.zuErinnerungPosten(m.vonErinnerungPosten(p))).toEqual(p);
    expect(m.zuErinnerungPosten({ ...m.vonErinnerungPosten(p), in_summe: undefined }).inSumme).toBe(false);
  });
});

describe('Mapping und Repository I4e (BE-59)', async () => {
  const m = await import('@/server/repo/supabase/mapping');
  const { AUSGEMUSTERT_FEHLER } = await import('@/domain/types');
  const { erzeugeDemoRepository } = await import('@/server/repo/demo/repository');
  const lz = await import('@/server/dienste-lebenszyklus');
  const { platzhalterPdf } = await import('@/server/pdf');
  const ORG = '10000000-0000-4000-8000-000000000001';
  const GERAET = '50000000-0000-4000-8000-000000000001';

  it('Geraet.ausgemustert* aus der Zeile; vonGeraet schreibt sie nicht', () => {
    const zeile = {
      id: GERAET, organisation_id: ORG, bereich_id: ORG, bezeichnung: 'Stehleiter', inventarnummer: 'L-008', geraetegruppe: 'leiter',
      kategorie: 'wechselnd', hersteller: null, typ: null, seriennummer: null, baujahr: null, einsatzort: null, betriebsstatus: 'ausgemustert',
      angelegt_am: '2026-01-01T00:00:00Z', zugeordnet_an: null, import_id: null, ausgemustert_am: '2026-12-01T09:30:00Z', ausgemustert_grund: 'Holm verbogen und gerissen',
    } as unknown as Parameters<typeof m.zuGeraet>[0];
    const g = m.zuGeraet(zeile);
    expect(g).toMatchObject({ ausgemustertAm: '2026-12-01T09:30:00.000Z', ausgemustertGrund: 'Holm verbogen und gerissen' });
    expect(m.zuGeraet({ ...zeile, ausgemustert_am: undefined, ausgemustert_grund: undefined } as never)).toMatchObject({ ausgemustertAm: null, ausgemustertGrund: null });
    expect(Object.keys(m.vonGeraet(g))).not.toContain('ausgemustert_am');
    expect(m.SPALTEN.geraet).toContain('ausgemustert_am');
  });

  it('GeraetDokument und AufbewahrungEinstellung hin und zurück; Pfad aus Organisation/Gerät/ID', () => {
    const d = {
      id: '70000000-0000-4000-8000-000000000001', organisationId: ORG, geraetId: GERAET, art: 'betriebsanleitung' as const, titel: 'Anleitung',
      dateiname: 'a.pdf', groesse: 123, sha256: 'a'.repeat(64), hochgeladenVon: '40000000-0000-4000-8000-000000000003', hochgeladenVonName: 'Marco Lindner',
      hochgeladenAm: '2026-12-01T09:30:00Z',
    };
    const zeile = m.vonGeraetDokument(d);
    expect(zeile.pfad).toBe(`${ORG}/${GERAET}/${d.id}.pdf`);
    expect(m.zuGeraetDokument({ ...zeile, hochgeladen_von_name: d.hochgeladenVonName, hochgeladen_am: d.hochgeladenAm })).toEqual(d);
    expect(m.zuAufbewahrung({ organisation_id: ORG, nachweis_aufbewahrung_jahre: 10, geaendert_von: null, geaendert_von_name: 'Katrin', geaendert_am: null }))
      .toEqual({ organisationId: ORG, jahre: 10, geaendertVon: null, geaendertVonName: 'Katrin', geaendertAm: null });
    expect(m.aufbewahrungStandard(ORG).jahre).toBeNull();
    expect(m.EXPORT_EREIGNIS_TYPEN).toContain('stammdaten_geaendert');
  });

  it('pgFehlerText: P0001 → AUSGEMUSTERT_FEHLER, 23505 Inventarnummer', () => {
    expect(m.pgFehlerText('P0001', AUSGEMUSTERT_FEHLER)).toBe(AUSGEMUSTERT_FEHLER);
    expect(m.pgFehlerText('P0001', 'anderes')).not.toBe(AUSGEMUSTERT_FEHLER);
    expect(m.pgFehlerText('23505', 'Diese Inventarnummer gibt es schon.')).toBe('Diese Inventarnummer gibt es schon.');
    expect(m.pgFehlerText('23505', 'duplicate key')).toBe('Eintrag bereits vorhanden.');
  });

  it('Repository: RPCs ausmustern/reaktivieren/stammdaten mit Argumenten; Aufbewahrung Upsert; fehlende Zeile → unbegrenzt', async () => {
    const { client, aufrufe } = fakeSupabase(() => ({ data: null }));
    const repo = supabaseRepository(client, ORG);
    await repo.ausmustern({ geraetId: GERAET, grund: 'Holm verbogen', jetzt: '2026-12-01T09:30:00Z', ereignisse: [] });
    await repo.reaktivieren({ geraetId: GERAET, grund: 'Versehentlich', ereignis: {} as never });
    const werte = { bezeichnung: 'Leiter', inventarnummer: null, hersteller: null, typ: null, seriennummer: null, baujahr: 2016, einsatzort: 'baustelle', kategorie: 'ortsgebunden' };
    await repo.speichereStammdaten({ geraetId: GERAET, werte, folgenBestaetigt: true, jetzt: '2026-12-01T09:30:00Z', ereignisse: [] });
    expect(aufrufe.map((a) => [a.name, a.args])).toEqual([
      ['geraet_ausmustern', { p_geraet: GERAET, p_grund: 'Holm verbogen' }],
      ['geraet_reaktivieren', { p_geraet: GERAET, p_grund: 'Versehentlich' }],
      ['geraet_stammdaten_speichern', { p_geraet: GERAET, p_daten: werte, p_folgen_bestaetigt: true }],
    ]);
    expect(await repo.holeAufbewahrung(ORG)).toEqual(m.aufbewahrungStandard(ORG));
    await repo.speichereAufbewahrung(ORG, 10, {} as never);
    expect(aufrufe.at(-1)).toMatchObject({ tabelle: 'aufbewahrung_einstellung', op: 'upsert', werte: { organisation_id: ORG, nachweis_aufbewahrung_jahre: 10 }, optionen: { onConflict: 'organisation_id' } });
  });

  it('Repository: Dokument erst Ablage per Service-Role, dann RPC geraet_dokument_anlegen; Download über die Zeile', async () => {
    const pdf = platzhalterPdf('x');
    const zeile = {
      id: '70000000-0000-4000-8000-000000000001', organisation_id: ORG, geraet_id: GERAET, art: 'betriebsanleitung', titel: 'Anleitung', dateiname: 'a.pdf',
      groesse: pdf.length, sha256: 'a'.repeat(64), pfad: `${ORG}/${GERAET}/70000000-0000-4000-8000-000000000001.pdf`, hochgeladen_von: null,
      hochgeladen_von_name: 'Marco', hochgeladen_am: '2026-12-01T09:30:00Z',
    };
    const { client, aufrufe } = fakeSupabase((a) =>
      a.art === 'download' ? { data: new Blob([new Uint8Array(pdf)]) } : a.tabelle === 'geraet_dokument' && a.op === 'select' ? { data: a.einzeln ? zeile : [zeile] } : { data: null },
    );
    const abgelegt: [string, Uint8Array][] = [];
    const repo = supabaseRepository(client, ORG, { dokumentAblegen: async (pfad, inhalt) => void abgelegt.push([pfad, inhalt]) });
    await repo.speichereDokument(m.zuGeraetDokument(zeile as never), pdf, {} as never);
    // Q-104: Datei per Service-Role, Zeile per RPC; kein Storage-Upload und kein INSERT über den Benutzer-Client.
    expect(abgelegt).toEqual([[zeile.pfad, pdf]]);
    expect(aufrufe.map((a) => [a.art, a.name ?? a.tabelle])).toEqual([['rpc', 'geraet_dokument_anlegen']]);
    expect(aufrufe[0].args).toEqual({
      p_id: zeile.id, p_geraet: GERAET, p_titel: 'Anleitung', p_dateiname: 'a.pdf', p_groesse: pdf.length, p_sha256: 'a'.repeat(64),
    });
    const geladen = await repo.holeDokumentInhalt(zeile.id);
    expect(geladen?.inhalt).toEqual(pdf);
    expect(aufrufe.at(-1)).toMatchObject({ art: 'download', tabelle: 'dokumente', pfad: zeile.pfad });
    expect((await repo.listeDokumente(GERAET))[0].titel).toBe('Anleitung');
  });

  it('Dienste mit Fake-Supabase: P0001 → AUSGEMUSTERT_FEHLER; 22023 → Feldfehler folgenBestaetigt; 23505 → inventarnummer', async () => {
    // Stand und Sitzung aus dem Demo-Repository, Schreiben über das Supabase-Repository (Rennen: DB lehnt ab).
    const demo = erzeugeDemoRepository('2026-12-01');
    const sitzung = (await sitzungFuerDemoRolle(demo, 'admin'))!;
    const geraete = await demo.listeGeraete(sitzung.organisation.id);
    const l003 = geraete.find((g) => g.inventarnummer === 'L-003')!;
    const mitFehler = (code: string, message: string): Repository => {
      const { client } = fakeSupabase((a) => (a.art === 'rpc' || a.art === 'upload' ? { error: { code, message } } : { data: [] }));
      const sb = supabaseRepository(client, sitzung.organisation.id);
      const ersetzt: Partial<Repository> = { ausmustern: sb.ausmustern, speichereStammdaten: sb.speichereStammdaten, speichereDokument: sb.speichereDokument };
      return new Proxy(demo, {
        get: (ziel, name, empf) => (name in ersetzt ? ersetzt[name as keyof Repository] : Reflect.get(ziel, name, empf)),
      }) as Repository;
    };
    const jetzt = new Date('2026-12-01T09:30:00Z');
    await expect(lz.geraetAusmustern(sitzung, mitFehler('P0001', AUSGEMUSTERT_FEHLER), { geraetId: l003.id, begruendung: 'Regal abgebaut und entsorgt', bestaetigt: true }, jetzt))
      .rejects.toMatchObject({ meldung: AUSGEMUSTERT_FEHLER, code: 'P0001' });
    const eingabe = {
      geraetId: l003.id, bezeichnung: 'Regal A', inventarnummer: 'L-003', hersteller: l003.hersteller, typ: l003.typ, seriennummer: l003.seriennummer,
      baujahr: l003.baujahr, einsatzort: '' as const, kategorie: l003.kategorie, folgenBestaetigt: false,
    };
    expect(await lz.stammdatenSpeichern(sitzung, mitFehler('22023', 'Folgen des Kategoriewechsels nicht bestätigt'), eingabe, jetzt))
      .toEqual({ ok: false, fehler: 'Bitte die Folgen bestätigen.', feld: 'folgenBestaetigt' });
    expect(await lz.stammdatenSpeichern(sitzung, mitFehler('23505', 'Diese Inventarnummer gibt es schon.'), eingabe, jetzt))
      .toEqual({ ok: false, fehler: lz.INVENTARNUMMER_VERGEBEN, feld: 'inventarnummer' });
  });
});
