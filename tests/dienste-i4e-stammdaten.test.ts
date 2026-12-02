// BE-55: Stammdaten/Kategorie (F-83) und Aufbewahrungs-Nachfrist (F-82) mit dem Demo-Repository – US-64, US-65.
import { beforeEach, describe, expect, it } from 'vitest';
import { stammdatenSchema, type StammdatenEingabe } from '@/domain/schemas';
import type { DemoRolle, Geraet, Sitzung } from '@/domain/types';
import { holeGeraetDetail, sitzungFuerDemoRolle } from '@/server/dienste';
import { erstelleExportStand } from '@/server/dienste-export';
import {
  AUFBEWAHRUNG_JAHRE_FEHLER,
  aufbewahrungSetzen,
  FOLGE_UEBERNAHME,
  FOLGE_ZUORDNUNG,
  geraetAusmustern,
  holeAufbewahrung,
  INVENTARNUMMER_VERGEBEN,
  KEINE_AENDERUNG,
  stammdatenSpeichern,
} from '@/server/dienste-lebenszyklus';
import { geraetUebernehmen, holeTokenSeite } from '@/server/dienste-mitarbeiter';
import { DEMO_BENUTZER_IDS, DEMO_ORG_ID } from '@/server/repo/demo/daten';
import { demoStandVon, erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';

const HEUTE = '2026-12-01';
const JETZT = new Date('2026-12-01T09:30:00.000Z');
const ZEIT = { heute: HEUTE, jetzt: JETZT };

let repo: DemoRepository;
beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
});
const sitzung = async (rolle: DemoRolle): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;
const geraetVon = async (inv: string) => (await repo.listeGeraete(DEMO_ORG_ID)).find((g) => g.inventarnummer === inv)!;
const ereignisseVon = async (id: string, typ: string) =>
  (await repo.listeEreignisse(DEMO_ORG_ID)).filter((e) => e.geraetId === id && e.typ === typ);

/** Formularwerte wie vorbelegt (aktueller Stand), mit Änderungen; durch das Schema wie die Action. */
function eingabe(g: Geraet, teil: Record<string, unknown> = {}): StammdatenEingabe {
  return stammdatenSchema.parse({
    geraetId: g.id,
    bezeichnung: g.bezeichnung,
    inventarnummer: g.inventarnummer ?? '',
    hersteller: g.hersteller ?? '',
    typ: g.typ ?? '',
    seriennummer: g.seriennummer ?? '',
    baujahr: g.baujahr === null ? '' : String(g.baujahr),
    einsatzort: g.einsatzort ?? '',
    kategorie: g.kategorie,
    ...teil,
  });
}
async function speichern(inv: string, teil: Record<string, unknown>, rolle: DemoRolle = 'admin') {
  return stammdatenSpeichern(await sitzung(rolle), repo, eingabe(await geraetVon(inv), teil), JETZT);
}

describe('Kategorie und Stammdaten (US-64, F-83)', () => {
  it('P-005 von Jonas übernommen → ortsgebunden ohne Bestätigung: Feldfehler mit Folgen-Satz', async () => {
    const p005 = await geraetVon('P-005');
    expect((await geraetUebernehmen(await sitzung('mitarbeiter'), repo, { geraetId: p005.id }, ZEIT)).ok).toBe(true);
    expect(await speichern('P-005', { kategorie: 'ortsgebunden' })).toEqual({ ok: false, fehler: FOLGE_UEBERNAHME, feld: 'folgenBestaetigt' });
    expect((await repo.holeGeraet(p005.id))!.kategorie).toBe('wechselnd');
  });

  it('mit Bestätigung: Übernahme beendet_verwaltung, Ereignis stammdaten_geaendert mit aenderungen und uebernahmeBeendet', async () => {
    const p005 = await geraetVon('P-005');
    await geraetUebernehmen(await sitzung('mitarbeiter'), repo, { geraetId: p005.id }, ZEIT);
    expect(await speichern('P-005', { kategorie: 'ortsgebunden', folgenBestaetigt: 'on' })).toEqual({ ok: true, geraetId: p005.id, etikettHinweis: false });
    expect((await repo.holeGeraet(p005.id))!.kategorie).toBe('ortsgebunden');
    const u = demoStandVon(repo).uebernahmen.filter((x) => x.geraetId === p005.id);
    expect(u.every((x) => x.bis !== null)).toBe(true);
    expect(u.at(-1)).toMatchObject({ endeArt: 'beendet_verwaltung' });
    const [e] = await ereignisseVon(p005.id, 'stammdaten_geaendert');
    expect(e.daten).toEqual({ aenderungen: [{ feld: 'kategorie', alt: 'wechselnd', neu: 'ortsgebunden' }], zuordnungGeloest: false, uebernahmeBeendet: true });
    expect(e.akteurName).toBe('Katrin Vogel');
  });

  it('P-008 personenbezogen (zugeordnet) → wechselnd: Folge Zuordnung; mit Bestätigung gelöst + zuordnung_geaendert', async () => {
    const p008 = await geraetVon('P-008');
    expect(await speichern('P-008', { kategorie: 'wechselnd' })).toMatchObject({ ok: false, fehler: FOLGE_ZUORDNUNG, feld: 'folgenBestaetigt' });
    expect((await speichern('P-008', { kategorie: 'wechselnd', folgenBestaetigt: 'on' })).ok).toBe(true);
    expect(await repo.holeGeraet(p008.id)).toMatchObject({ kategorie: 'wechselnd', zugeordnetAn: null });
    expect((await ereignisseVon(p008.id, 'zuordnung_geaendert')).at(-1)?.daten).toEqual({ zugeordnet: false });
    expect((await ereignisseVon(p008.id, 'stammdaten_geaendert'))[0].daten).toMatchObject({ zuordnungGeloest: true, uebernahmeBeendet: false });
  });

  it('Inventarnummer „l 003“ (L-003 existiert) → Feldfehler ohne Daten des anderen Geräts', async () => {
    const r = await speichern('L-008', { inventarnummer: 'l 003' });
    expect(r).toEqual({ ok: false, fehler: INVENTARNUMMER_VERGEBEN, feld: 'inventarnummer' });
    // VER Lager: Dublette auch gegen Geräte außerhalb des eigenen Bereichs
    const p = (await geraetVon('P-005')).inventarnummer!;
    expect(await speichern('L-008', { inventarnummer: p.toLowerCase().replace('-', ' ') }, 'verantwortlicher')).toMatchObject({ ok: false, feld: 'inventarnummer' });
  });

  it('eigene Inventarnummer nur anders geschrieben → keine Dublette', async () => {
    expect(await speichern('L-003', { inventarnummer: 'L-003 ' })).toEqual({ ok: false, fehler: KEINE_AENDERUNG });
    expect((await speichern('L-003', { inventarnummer: 'L 003' })).ok).toBe(true);
  });

  it('Bezeichnung geändert → etikettHinweis; alte QR-URL funktioniert weiter', async () => {
    const l003 = await geraetVon('L-003');
    const token = demoStandVon(repo).tokens.find((t) => t.geraetId === l003.id && t.aktiv)!.token;
    expect(await speichern('L-003', { bezeichnung: 'Palettenregal A' })).toEqual({ ok: true, geraetId: l003.id, etikettHinweis: true });
    expect((await holeTokenSeite(null, repo, ZEIT, token))?.ansicht.bezeichnung).toBe('Palettenregal A');
    const [e] = await ereignisseVon(l003.id, 'stammdaten_geaendert');
    expect(e.daten).toMatchObject({ aenderungen: [{ feld: 'bezeichnung', alt: 'Palettenregal Reihe A', neu: 'Palettenregal A' }] });
  });

  it('ohne Änderung → „Keine Änderung.“, kein Ereignis', async () => {
    const l003 = await geraetVon('L-003');
    expect(await speichern('L-003', {})).toEqual({ ok: false, fehler: KEINE_AENDERUNG });
    expect(await ereignisseVon(l003.id, 'stammdaten_geaendert')).toEqual([]);
  });

  it('Einsatzort-Override mit kürzerer Katalogfrist → Hinweis, Frist unverändert; zurücksetzen auf Bereich', async () => {
    const l008 = await geraetVon('L-008');
    const vorher = (await holeGeraetDetail(await sitzung('admin'), repo, HEUTE, l008.id, JETZT))!;
    expect((await speichern('L-008', { einsatzort: 'baustelle' })).ok).toBe(true);
    const nachher = (await holeGeraetDetail(await sitzung('admin'), repo, HEUTE, l008.id, JETZT))!;
    expect(nachher.geraet.einsatzort).toBe('baustelle');
    expect(nachher.pruefarten.map((p) => p.pruefart.frist)).toEqual(vorher.pruefarten.map((p) => p.pruefart.frist));
    expect((await speichern('L-008', { einsatzort: '' })).ok).toBe(true);
    expect((await repo.holeGeraet(l008.id))!.einsatzort).toBeNull();
    const e = await ereignisseVon(l008.id, 'stammdaten_geaendert');
    expect(e.map((x) => x.daten.aenderungen)).toEqual([
      [{ feld: 'einsatzort', alt: null, neu: 'baustelle' }],
      [{ feld: 'einsatzort', alt: 'baustelle', neu: null }],
    ]);
  });

  it('Baujahr außerhalb 1900 … aktuelles Jahr → Schema-Fehler', () => {
    const basis = { geraetId: '00000000-0000-4000-8000-000000000001', bezeichnung: 'Leiter', inventarnummer: '', hersteller: '', typ: '', seriennummer: '', einsatzort: '', kategorie: 'wechselnd' };
    const jahr = new Date().getFullYear();
    expect(stammdatenSchema.safeParse({ ...basis, baujahr: '1899' }).success).toBe(false);
    expect(stammdatenSchema.safeParse({ ...basis, baujahr: String(jahr + 1) }).success).toBe(false);
    expect(stammdatenSchema.safeParse({ ...basis, baujahr: '1900' }).success).toBe(true);
    expect(stammdatenSchema.safeParse({ ...basis, baujahr: String(jahr) }).success).toBe(true);
  });

  it('SIF, PRF, MA abgelehnt; VER Lager nicht für Produktion; ausgemustert gesperrt', async () => {
    for (const rolle of ['sifa', 'pruefer', 'mitarbeiter'] as const) {
      expect((await speichern('L-003', { bezeichnung: 'Regal' }, rolle)).ok).toBe(false);
    }
    expect((await speichern('P-005', { bezeichnung: 'Trommel' }, 'verantwortlicher')).ok).toBe(false);
    expect((await speichern('L-003', { bezeichnung: 'Regal' }, 'verantwortlicher')).ok).toBe(true);
    const l008 = await geraetVon('L-008');
    await geraetAusmustern(await sitzung('admin'), repo, { geraetId: l008.id, begruendung: 'Leiter irreparabel beschädigt', bestaetigt: true }, JETZT);
    expect(await speichern('L-008', { bezeichnung: 'Leiter alt' })).toMatchObject({ ok: false, fehler: 'Das Gerät ist ausgemustert.' });
  });
});

describe('Aufbewahrungs-Nachfrist (US-65, F-82)', () => {
  it('Default unbegrenzt; nur ADM liest und setzt', async () => {
    expect((await holeAufbewahrung(await sitzung('admin'), repo)).jahre).toBeNull();
    for (const rolle of ['sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'] as const) {
      await expect(holeAufbewahrung(await sitzung(rolle), repo)).rejects.toThrow();
      expect((await aufbewahrungSetzen(await sitzung(rolle), repo, 10, JETZT)).ok).toBe(false);
    }
  });

  it('10 Jahre: Ereignis alt null/neu 10; gleicher Wert ohne Ereignis; 0 und 31 → Feldfehler', async () => {
    const adm = await sitzung('admin');
    expect(await aufbewahrungSetzen(adm, repo, 10, JETZT)).toMatchObject({ ok: true, jahre: 10, geaendertVon: DEMO_BENUTZER_IDS.katrin });
    expect((await aufbewahrungSetzen(adm, repo, 10, JETZT)).ok).toBe(true);
    for (const j of [0, 31]) expect(await aufbewahrungSetzen(adm, repo, j, JETZT)).toEqual({ ok: false, fehler: AUFBEWAHRUNG_JAHRE_FEHLER, feld: 'jahre' });
    expect((await aufbewahrungSetzen(adm, repo, null, JETZT)).ok).toBe(true);
    const e = (await repo.listeEreignisse(DEMO_ORG_ID)).filter((x) => x.typ === 'aufbewahrung_eingestellt');
    expect(e.map((x) => x.daten)).toEqual([{ alt: null, neu: 10 }, { alt: 10, neu: null }]);
    expect(e.every((x) => x.geraetId === null)).toBe(true);
  });

  it('ausgemustert am 01.12.2026 + 10 Jahre → aufbewahrungBis 2036-12-01 im Detail und im Export', async () => {
    const adm = await sitzung('admin');
    const l008 = await geraetVon('L-008');
    await geraetAusmustern(adm, repo, { geraetId: l008.id, begruendung: 'Leiter irreparabel beschädigt', bestaetigt: true }, JETZT);
    await aufbewahrungSetzen(adm, repo, 10, JETZT);
    const d = (await holeGeraetDetail(await sitzung('sifa'), repo, HEUTE, l008.id, JETZT))!;
    expect(d.ausmusterung).toMatchObject({ am: '2026-12-01', aufbewahrungBis: '2036-12-01', nachfristAbgelaufen: false });
    const r = await erstelleExportStand(await sitzung('sifa'), repo,
      { stichtag: HEUTE, bereichIds: [], mitAusgemusterten: true, nachweise: { umfang: 'letzte' } }, 'xlsx', ZEIT);
    if (!r.ok) throw new Error(r.meldung);
    expect(r.wert.stand.geraete.find((g) => g.inventarnummer === 'L-008')).toMatchObject({ ausgemustertAm: '2026-12-01', aufbewahrungBis: '2036-12-01' });
  });

  it('Nachfrist abgelaufen (injiziertes heute) → nachfristAbgelaufen, Nachweise weiter lesbar', async () => {
    const adm = await sitzung('admin');
    const l008 = await geraetVon('L-008');
    await geraetAusmustern(adm, repo, { geraetId: l008.id, begruendung: 'Leiter irreparabel beschädigt', bestaetigt: true }, JETZT);
    await aufbewahrungSetzen(adm, repo, 1, JETZT);
    const spaeter = '2027-12-02';
    const d = (await holeGeraetDetail(await sitzung('sifa'), repo, spaeter, l008.id, new Date(`${spaeter}T09:00:00Z`)))!;
    expect(d.ausmusterung).toMatchObject({ aufbewahrungBis: '2027-12-01', nachfristAbgelaufen: true });
    expect(d.nachweise.length).toBeGreaterThan(0);
  });

  it('Bestand vor I4e ohne Zeitpunkt: am null, Aufbewahrung unbegrenzt, nie abgelaufen', async () => {
    const l008 = await geraetVon('L-008');
    const g = demoStandVon(repo).geraete.find((x) => x.id === l008.id)!;
    Object.assign(g, { betriebsstatus: 'ausgemustert', ausgemustertAm: null, ausgemustertGrund: 'Ausgemustert vor Inkrement 4 (Bestand, Zeitpunkt unbekannt)' });
    await aufbewahrungSetzen(await sitzung('admin'), repo, 1, JETZT);
    const spaeter = '2040-01-01';
    const d = (await holeGeraetDetail(await sitzung('sifa'), repo, spaeter, l008.id, new Date(`${spaeter}T09:00:00Z`)))!;
    expect(d.ausmusterung).toEqual({
      am: null, grund: 'Ausgemustert vor Inkrement 4 (Bestand, Zeitpunkt unbekannt)', aufbewahrungBis: 'unbegrenzt', nachfristAbgelaufen: false,
    });
  });
});
