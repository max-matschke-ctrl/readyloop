// BE-39 (I4b): KI-Dienste über das Demo-Repository mit dem deterministischen Fake-Adapter (keine echten KI-Aufrufe).
// US-51–US-54, F-58–F-65: Einstellung, Spaltenvorschlag, PDF, Foto, Limit, Namensentfernung, Herkunft, keine Fristen.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  KI_MAX_AUFRUFE_TAG,
  KI_ZUSTIMMUNG_VERSION,
  type DemoRolle,
  type ImportEntwurf,
  type ImportVorgaben,
  type Sitzung,
} from '@/domain/types';
import { holeGeraetDetail, sitzungFuerDemoRolle } from '@/server/dienste';
import { holeImportKontext, holeImportProtokoll, liesBeispielDatei, pruefeImportEntwurf, uebernimmImport } from '@/server/dienste-import';
import { holeKiStatus, KI_MELDUNG, kiDokumentLesen, kiSpaltenVorschlagen, setzeKiEinstellung } from '@/server/dienste-ki';
import { fakeKiAdapter, FAKE_MODELL, type FakeKiAdapter } from '@/server/ki/fake';
import { kiModus } from '@/server/ki/index';
import type { KiAdapter } from '@/server/ki/types';
import { DEMO_BEREICH_IDS, DEMO_ORG2_ID, DEMO_ORG_ID } from '@/server/repo/demo/daten';
import { demoStandVon, erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';

const HEUTE = '2026-12-01';
const DEMO_NAMEN = ['Katrin Vogel', 'Jens Hartmann', 'Marco Lindner', 'Sabine Krüger', 'Tobias Berger', 'Jonas Richter', 'Aylin Demir'];
const PDF = new Uint8Array(readFileSync(path.resolve(__dirname, 'fixtures/import/liste-mit-text.pdf')));
const SCAN = new Uint8Array(readFileSync(path.resolve(__dirname, 'fixtures/import/scan-ohne-text.pdf')));
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1]);

let repo: DemoRepository;
let ki: FakeKiAdapter;
beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
  ki = fakeKiAdapter();
});

const sitzung = async (rolle: DemoRolle): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;
const VORGABEN: ImportVorgaben = {
  bereichId: DEMO_BEREICH_IDS.lager,
  kategorie: 'wechselnd',
  geraetegruppe: null,
  pruefartBezeichnung: null,
  herstellerfristBestaetigt: false,
  herstellerfristQuelle: null,
};
const einschalten = async () => expect((await setzeKiEinstellung(await sitzung('admin'), repo, true, true)).status).toBe('ok');
const aufrufe = (org = DEMO_ORG_ID) => demoStandVon(repo).kiAufrufe.filter((a) => a.organisationId === org);

async function beispiel(s: Sitzung): Promise<ImportEntwurf> {
  const d = await liesBeispielDatei(s, true);
  return { tabelle: d.tabelle!, zuordnung: d.zuordnung!, vorgaben: VORGABEN, ueberschreibungen: [] };
}

describe('Einstellung (F-58, US-51)', () => {
  it('Default aus: kein KI-Vorschlag, Kontext ki.verfuegbar = false', async () => {
    const s = await sitzung('verantwortlicher');
    const kontext = await holeImportKontext(s, repo, true, HEUTE);
    expect(kontext.ki).toMatchObject({ modus: 'fake', verfuegbar: false, aufrufeHeute: 0, maxAufrufe: KI_MAX_AUFRUFE_TAG, modell: FAKE_MODELL });
    const r = await kiSpaltenVorschlagen(s, repo, ki, await beispiel(s), HEUTE);
    expect(r).toEqual({ status: 'fehler', meldung: KI_MELDUNG.nichtEingeschaltet });
    expect(ki.aufrufe()).toBe(0);
    expect(aufrufe()).toEqual([]);
  });

  it('ADM ohne Zustimmung → Feldfehler; mit → aktiv, Version, Modell, Ereignis; aus ohne Zustimmung', async () => {
    const adm = await sitzung('admin');
    expect(await setzeKiEinstellung(adm, repo, true, false)).toEqual({
      status: 'fehler',
      meldung: 'Bitte bestätigen Sie den Text.',
      feldfehler: { zustimmung: ['Bitte bestätigen Sie den Text.'] },
    });
    expect(await setzeKiEinstellung(adm, repo, true, true)).toEqual({ status: 'ok', meldung: 'KI-Import eingeschaltet' });
    const status = (await holeKiStatus(adm, repo, HEUTE))!;
    expect(status.einstellung).toMatchObject({ aktiv: true, zustimmungVersion: KI_ZUSTIMMUNG_VERSION, modell: FAKE_MODELL, geaendertVonName: 'Katrin Vogel' });
    expect(status.verfuegbar).toBe(true);
    expect(await setzeKiEinstellung(adm, repo, false, false)).toEqual({ status: 'ok', meldung: 'KI-Import ausgeschaltet' });
    const ereignisse = demoStandVon(repo).ereignisse.filter((e) => e.typ === 'ki_import_eingestellt');
    expect(ereignisse.map((e) => e.daten)).toEqual([
      { aktiv: true, zustimmungVersion: 1, modell: FAKE_MODELL },
      { aktiv: false, zustimmungVersion: null, modell: null },
    ]);
    expect(ereignisse.every((e) => e.geraetId === null && e.organisationId === DEMO_ORG_ID)).toBe(true);
  });

  it('VER, SIF dürfen nicht einstellen; Status nur für ADM/VER', async () => {
    expect((await setzeKiEinstellung(await sitzung('verantwortlicher'), repo, true, true)).status).toBe('fehler');
    expect((await setzeKiEinstellung(await sitzung('sifa'), repo, true, true)).status).toBe('fehler');
    expect(await holeKiStatus(await sitzung('verantwortlicher'), repo, HEUTE)).not.toBeNull();
    expect(await holeKiStatus(await sitzung('sifa'), repo, HEUTE)).toBeNull();
    expect(await holeKiStatus(await sitzung('pruefer'), repo, HEUTE)).toBeNull();
    expect(demoStandVon(repo).kiEinstellungen).toEqual([]);
  });
});

describe('KI-Spaltenvorschlag (F-60 1, F-61, US-52)', () => {
  it('an die KI gehen keine Namen und keine Spalte „Verantwortlicher“, ≤ 5 Zeilen; Übernahme: Quelle ki_tabelle, Modell, Herkunft import', async () => {
    await einschalten();
    const s = await sitzung('verantwortlicher');
    const e = await beispiel(s);
    const r = await kiSpaltenVorschlagen(s, repo, ki, e, HEUTE);
    expect(r.status, r.meldung).toBe('ok');
    const eingabe = ki.letzteEingabe()!;
    if (eingabe.art !== 'spalten') throw new Error('erwartet spalten');
    const gesendet = JSON.stringify(eingabe);
    for (const n of ['Erika Musterfrau', 'Max Mustermann', ...DEMO_NAMEN]) expect(gesendet).not.toContain(n);
    expect(eingabe.spalten).not.toContain('Verantwortlicher');
    expect(eingabe.beispiele.length).toBeLessThanOrEqual(5);
    expect(eingabe.zielfelder).not.toContain('herstellerfristMonate');

    expect(r.tabelle).toMatchObject({ quelle: 'ki_tabelle', ki: { modell: FAKE_MODELL, quelle: 'tabelle', zeilen: [], bereinigung: { spaltenEntfernt: ['Verantwortlicher'] } } });
    expect(r.tabelle!.zeilen).toEqual(e.tabelle.zeilen); // Werte bleiben aus der Datei
    expect(r.tabelle!.signatur).not.toBe(e.tabelle.signatur);
    expect(r.zuordnung).toMatchObject({ bezeichnung: 1, inventarnummer: 0 });
    expect(r.zuordnungKonfidenz!.bezeichnung).toBe(0.9);
    expect(r.meldung).toContain('1 Spalte und 0 Angaben vor dem KI-Aufruf entfernt.');
    expect(aufrufe()).toMatchObject([{ status: 'ok', quelle: 'tabelle', modell: FAKE_MODELL }]);
    expect(Object.keys(aufrufe()[0]!)).not.toContain('benutzerId');

    const neu: ImportEntwurf = { ...e, tabelle: r.tabelle!, zuordnung: r.zuordnung! };
    const v = (await pruefeImportEntwurf(s, repo, neu, HEUTE)).vorschau!;
    const bereit = v.zeilen.filter((z) => z.vorausgewaehlt).map((z) => z.nr);
    expect(bereit.length).toBeGreaterThan(0);
    const u = await uebernimmImport(s, repo, neu, bereit, HEUTE);
    expect(u.status, u.meldung).toBe('ok');
    const p = (await holeImportProtokoll(s, repo, u.importId!))!;
    expect(p.import).toMatchObject({ quelle: 'ki_tabelle', kiModell: FAKE_MODELL });
    const stand = demoStandVon(repo);
    const neueGeraete = stand.geraete.filter((g) => g.importId === u.importId).map((g) => g.id);
    const herkunft = new Set(stand.pruefarten.filter((x) => neueGeraete.includes(x.geraetId)).map((x) => x.letztePruefungHerkunft));
    expect([...herkunft].every((h) => h === 'import' || h === 'unbekannt')).toBe(true);
    expect(stand.ereignisse.find((x) => x.typ === 'geraete_importiert')!.daten).toMatchObject({ quelle: 'ki_tabelle', modell: FAKE_MODELL });
  });

  it('veränderte Tabelle → abgelehnt ohne Aufruf', async () => {
    await einschalten();
    const s = await sitzung('verantwortlicher');
    const e = await beispiel(s);
    const r = await kiSpaltenVorschlagen(s, repo, ki, { ...e, tabelle: { ...e.tabelle, spalten: ['X', ...e.tabelle.spalten.slice(1)] } }, HEUTE);
    expect(r).toEqual({ status: 'fehler', meldung: KI_MELDUNG.veraendert });
    expect(ki.aufrufe()).toBe(0);
  });

  it('Anbieterfehler → Meldung ohne KI, Aufruf zählt (Status fehler); ungültige Antwort ebenso', async () => {
    await einschalten();
    const s = await sitzung('verantwortlicher');
    const fehler: KiAdapter = { name: 'fake', modell: 'x', analysiere: async () => ({ ok: false, fehler: 'rate_limit' }) };
    expect(await kiSpaltenVorschlagen(s, repo, fehler, await beispiel(s), HEUTE)).toEqual({ status: 'fehler', meldung: KI_MELDUNG.nichtVerfuegbar });
    const muell: KiAdapter = { name: 'fake', modell: 'x', analysiere: async () => ({ ok: true, roh: { frist: 12 }, tokenEin: 5, tokenAus: 1 }) };
    expect(await kiSpaltenVorschlagen(s, repo, muell, await beispiel(s), HEUTE)).toEqual({ status: 'fehler', meldung: KI_MELDUNG.nichtVerfuegbar });
    expect(aufrufe().map((a) => [a.status, a.tokenEin])).toEqual([['fehler', null], ['fehler', 5]]);
  });

  it('Abschluss wirft → fachliches Ergebnis bleibt, Log nur Fehlercode', async () => {
    await einschalten();
    const s = await sitzung('verantwortlicher');
    const e = await beispiel(s);
    const geheim = 'Erika Musterfrau Zeile 3';
    repo.kiAufrufAbschliessen = async () => {
      throw Object.assign(new Error(geheim), { code: '40001' });
    };
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const r = await kiSpaltenVorschlagen(s, repo, ki, e, HEUTE);
      expect(r.status, r.meldung).toBe('ok');
      expect(r.tabelle!.quelle).toBe('ki_tabelle');
      expect(log).toHaveBeenCalledWith('kiAufrufAbschliessen', '40001');
      expect(JSON.stringify(log.mock.calls)).not.toContain(geheim);

      const fehler: KiAdapter = { name: 'fake', modell: 'x', analysiere: async () => ({ ok: false, fehler: 'rate_limit' }) };
      expect(await kiSpaltenVorschlagen(s, repo, fehler, e, HEUTE)).toEqual({ status: 'fehler', meldung: KI_MELDUNG.nichtVerfuegbar });
    } finally {
      log.mockRestore();
    }
  });
});

describe('PDF und Typenschild-Foto (F-60 2/3, F-61, F-62, US-53)', () => {
  it('PDF: nur bereinigter Text an die KI; Vorschau mit KI-Zeilen, alle abgewählt; Übernahme: ki_vorschlag, keine Frist', async () => {
    await einschalten();
    const s = await sitzung('verantwortlicher');
    const r = await kiDokumentLesen(s, repo, ki, { name: 'C:\\temp\\liste.pdf', groesse: PDF.byteLength, inhalt: PDF }, false, HEUTE);
    expect(r.status, r.meldung).toBe('ok');
    const eingabe = ki.letzteEingabe()!;
    if (eingabe.art !== 'text') throw new Error('erwartet text');
    expect(eingabe.text).not.toMatch(/Marco Lindner|Hans Beispiel|info@beispiel\.example|0351\/123456|%PDF/);
    expect(eingabe.text).toContain('Prüfer: [entfernt]');
    expect(eingabe.gruppen.map((g) => g.schluessel)).toContain('leiter');
    expect(eingabe.gruppen.map((g) => g.schluessel)).not.toContain('sonstiges');

    const t = r.tabelle!;
    expect(t).toMatchObject({ quelle: 'ki_dokument', dateiTyp: 'pdf', dateiname: 'liste.pdf', dateiGroesse: PDF.byteLength });
    expect(t.dateiSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(t.zeilen).toHaveLength(3);
    expect(t.ki!.bereinigung.ersetzungen).toBe(4);
    expect(r.zuordnung).toMatchObject({ bezeichnung: 0, inventarnummer: 1, letztePruefung: 7 });

    const entwurf: ImportEntwurf = { tabelle: t, zuordnung: r.zuordnung!, vorgaben: VORGABEN, ueberschreibungen: [] };
    const v = (await pruefeImportEntwurf(s, repo, entwurf, HEUTE)).vorschau!;
    expect(v.zeilen.every((z) => !z.vorausgewaehlt)).toBe(true);
    expect(v.zeilen.map((z) => z.pruefarten[0]?.letztePruefung ?? null)).toEqual(['2026-03-12', '2025-11-20', null]);
    expect(v.zeilen[0]!.ki!.datumZitat).toBe('12.03.2026');
    expect(v.zeilen[0]).toMatchObject({ geraetegruppe: 'leiter', ki: { gruppeVorschlag: { schluessel: 'leiter', konfidenz: 0.85 } } });

    const u = await uebernimmImport(s, repo, entwurf, [1, 3], HEUTE);
    expect(u.status, u.meldung).toBe('ok');
    const stand = demoStandVon(repo);
    const neu = stand.geraete.filter((g) => g.importId === u.importId);
    expect(neu.map((g) => g.inventarnummer).sort()).toEqual(['L-200', 'L-202']);
    const pa = stand.pruefarten.filter((x) => neu.some((g) => g.id === x.geraetId));
    expect(pa.every((x) => x.frist === null && x.herstellerfristMonate === null)).toBe(true);
    const leiter = neu.find((g) => g.inventarnummer === 'L-200')!;
    const detail = (await holeGeraetDetail(s, repo, HEUTE, leiter.id))!;
    expect(detail.pruefarten[0]!.pruefart).toMatchObject({ letztePruefung: '2026-03-12', letztePruefungHerkunft: 'ki_vorschlag', frist: null });
    expect(stand.importe.find((i) => i.id === u.importId)).toMatchObject({ quelle: 'ki_dokument', dateiTyp: 'pdf', kiModell: FAKE_MODELL });
  });

  it('PDF ohne Text → Meldung ohne Aufruf und ohne Zähler; falscher Typ → Feldfehler', async () => {
    await einschalten();
    const s = await sitzung('verantwortlicher');
    expect(await kiDokumentLesen(s, repo, ki, { name: 'scan.pdf', groesse: SCAN.byteLength, inhalt: SCAN }, false, HEUTE)).toEqual({
      status: 'fehler',
      meldung: KI_MELDUNG.pdfOhneText,
    });
    const txt = new TextEncoder().encode('hallo');
    expect(await kiDokumentLesen(s, repo, ki, { name: 'x.png', groesse: txt.byteLength, inhalt: txt }, true, HEUTE)).toMatchObject({
      status: 'fehler',
      feldfehler: { datei: [KI_MELDUNG.falscherTyp] },
    });
    expect(ki.aufrufe()).toBe(0);
    expect(aufrufe()).toEqual([]);
  });

  it('Foto ohne Bestätigung → Feldfehler, Zähler unverändert; mit → ein Vorschlag ohne Datum', async () => {
    await einschalten();
    const s = await sitzung('verantwortlicher');
    const datei = { name: 'typenschild.jpg', groesse: JPEG.byteLength, inhalt: JPEG };
    expect(await kiDokumentLesen(s, repo, ki, datei, false, HEUTE)).toEqual({
      status: 'fehler',
      meldung: KI_MELDUNG.fotoBestaetigen,
      feldfehler: { keineNamenBestaetigt: [KI_MELDUNG.fotoBestaetigen] },
    });
    expect(aufrufe()).toEqual([]);
    const r = await kiDokumentLesen(s, repo, ki, datei, true, HEUTE);
    expect(r.status, r.meldung).toBe('ok');
    expect(r.tabelle).toMatchObject({ quelle: 'ki_dokument', dateiTyp: 'bild', ki: { quelle: 'bild' } });
    expect(r.tabelle!.zeilen).toHaveLength(1);
    expect(r.tabelle!.zeilen[0]!.zellen[0]).toBe('Akku-Bohrschrauber');
    expect(r.tabelle!.zeilen[0]!.zellen[7]).toBe(''); // nie ein Datum aus Fotos
    expect(aufrufe()).toMatchObject([{ quelle: 'bild', status: 'ok' }]);
  });
});

describe('Tageslimit (F-63, US-54)', () => {
  it('20 Aufrufe → 21. abgelehnt ohne Adapter-Aufruf; andere Organisation nicht betroffen; Folgetag frei', async () => {
    await einschalten();
    const s = await sitzung('verantwortlicher');
    const e = await beispiel(s);
    for (let i = 0; i < KI_MAX_AUFRUFE_TAG; i++) expect((await kiSpaltenVorschlagen(s, repo, ki, e, HEUTE)).status).toBe('ok');
    expect(ki.aufrufe()).toBe(20);
    expect(await kiSpaltenVorschlagen(s, repo, ki, e, HEUTE)).toEqual({ status: 'fehler', meldung: KI_MELDUNG.limit });
    expect(ki.aufrufe()).toBe(20);
    expect((await holeKiStatus(s, repo, HEUTE))!.aufrufeHeute).toBe(20);

    await repo.speichereKiEinstellung(DEMO_ORG2_ID, true, 1, FAKE_MODELL);
    expect(await repo.kiAufrufReservieren(DEMO_ORG2_ID, 'tabelle', FAKE_MODELL, HEUTE, 'buero')).not.toBeNull();
    expect((await kiSpaltenVorschlagen(s, repo, ki, e, '2026-12-02')).status).toBe('ok');
    expect(ki.aufrufe()).toBe(21);
  });
});

describe('Supabase-Modus ohne ANTHROPIC_API_KEY (F-58)', () => {
  const ENV = { ...process.env };
  afterEach(() => {
    process.env = { ...ENV };
  });

  it('kiModus null → holeKiStatus null, Kontext ki null, Einstellen und Nutzen abgelehnt', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon';
    delete process.env.ANTHROPIC_API_KEY;
    expect(kiModus()).toBeNull();
    const adm = await sitzung('admin');
    expect(await holeKiStatus(adm, repo, HEUTE)).toBeNull();
    expect((await holeImportKontext(adm, repo, false, HEUTE)).ki).toBeNull();
    expect(await setzeKiEinstellung(adm, repo, true, true)).toEqual({ status: 'fehler', meldung: KI_MELDUNG.nichtEingerichtet });
    expect((await kiDokumentLesen(adm, repo, ki, { name: 'a.pdf', groesse: PDF.byteLength, inhalt: PDF }, false, HEUTE)).meldung).toBe(
      KI_MELDUNG.nichtEingerichtet,
    );
  });
});
