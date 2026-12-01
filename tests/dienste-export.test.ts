// BE-45: Export-Dienst mit dem Demo-Repository (US-55, US-56, US-59; F-66–F-73). heute = 2026-12-01.
import { beforeEach, describe, expect, it } from 'vitest';
import { addTage } from '@/domain/datum';
import { EXPORT_BEREICH_FREMD, EXPORT_STICHTAG_ZUKUNFT, exportZeilen, nachweiseFuerZip } from '@/domain/export';
import { EXPORT_BERICHT_MAX_ZEILEN, type DemoRolle, type ExportAuswahl, type Sitzung } from '@/domain/types';
import { listeGeraete, sitzungFuerDemoRolle } from '@/server/dienste';
import { erstelleExportStand, holeExportKontext, protokolliereExport, pruefeExportAuswahl } from '@/server/dienste-export';
import { DEMO_BEREICH_IDS, DEMO_BENUTZER_IDS } from '@/server/repo/demo/daten';
import { demoStandVon, erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';

const HEUTE = '2026-12-01';
const JETZT = new Date('2026-12-01T09:30:00.000Z');
const ZEIT = { heute: HEUTE, jetzt: JETZT };

let repo: DemoRepository;
beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
});
const sitzung = async (rolle: DemoRolle): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;
const auswahl = (teil: Partial<ExportAuswahl> = {}): ExportAuswahl => ({
  stichtag: HEUTE,
  bereichIds: [],
  mitAusgemusterten: false,
  nachweise: { umfang: 'letzte' },
  ...teil,
});

async function stand(rolle: DemoRolle, teil: Partial<ExportAuswahl> = {}, format: 'xlsx' | 'bericht' | 'zip' = 'xlsx') {
  const r = await erstelleExportStand(await sitzung(rolle), repo, auswahl(teil), format, ZEIT);
  if (!r.ok) throw new Error(r.meldung);
  return r.wert;
}
const geraet = (s: Awaited<ReturnType<typeof stand>>['stand'], inv: string) => s.geraete.find((g) => g.inventarnummer === inv)!;

describe('pruefeExportAuswahl (F-66, F-72)', () => {
  it('Default: Stichtag heute, alle Bereiche, letzte', async () => {
    expect(await pruefeExportAuswahl(await sitzung('sifa'), repo, {}, HEUTE)).toEqual({ ok: true, wert: auswahl() });
  });

  it('URLSearchParams mit mehreren Bereichen und Zeitraum', async () => {
    const p = new URLSearchParams([
      ['stichtag', '2026-08-01'],
      ['bereich', DEMO_BEREICH_IDS.lager],
      ['bereich', DEMO_BEREICH_IDS.produktion],
      ['ausgemustert', '1'],
      ['nachweise', 'zeitraum'],
      ['von', '2025-01-01'],
    ]);
    expect(await pruefeExportAuswahl(await sitzung('admin'), repo, p, HEUTE)).toEqual({
      ok: true,
      wert: { stichtag: '2026-08-01', bereichIds: [DEMO_BEREICH_IDS.lager, DEMO_BEREICH_IDS.produktion], mitAusgemusterten: true,
        nachweise: { umfang: 'zeitraum', von: '2025-01-01' } },
    });
  });

  it('VER mit fremdem Bereich → Feldfehler bereichIds (nicht still ignoriert)', async () => {
    const r = await pruefeExportAuswahl(await sitzung('verantwortlicher'), repo, { bereich: [DEMO_BEREICH_IDS.produktion] }, HEUTE);
    expect(r).toMatchObject({ ok: false, feldfehler: { bereichIds: EXPORT_BEREICH_FREMD } });
    const eigen = await pruefeExportAuswahl(await sitzung('verantwortlicher'), repo, { bereich: DEMO_BEREICH_IDS.lager }, HEUTE);
    expect(eigen.ok).toBe(true);
  });

  it('Bereich einer anderen Organisation → Feldfehler', async () => {
    const r = await pruefeExportAuswahl(await sitzung('admin'), repo, { bereich: [DEMO_BEREICH_IDS.werkstatt] }, HEUTE);
    expect(r).toMatchObject({ ok: false, feldfehler: { bereichIds: EXPORT_BEREICH_FREMD } });
  });

  it('Stichtag außerhalb, ungültig; Zeitraum ohne Start', async () => {
    const s = await sitzung('sifa');
    expect(await pruefeExportAuswahl(s, repo, { stichtag: '2026-12-02' }, HEUTE)).toMatchObject({ ok: false, feldfehler: { stichtag: EXPORT_STICHTAG_ZUKUNFT } });
    expect(await pruefeExportAuswahl(s, repo, { stichtag: '2016-11-30' }, HEUTE)).toMatchObject({ ok: false, feldfehler: { stichtag: expect.any(String) } });
    expect(await pruefeExportAuswahl(s, repo, { stichtag: '2026-02-30' }, HEUTE)).toMatchObject({ ok: false, feldfehler: { stichtag: expect.any(String) } });
    expect(await pruefeExportAuswahl(s, repo, { nachweise: 'zeitraum' }, HEUTE)).toMatchObject({ ok: false, feldfehler: { von: expect.any(String) } });
    expect(await pruefeExportAuswahl(s, repo, { bereich: 'kein-uuid' }, HEUTE)).toMatchObject({ ok: false, feldfehler: { bereichIds: expect.any(String) } });
  });

  it('PRF und MA ohne Recht', async () => {
    for (const rolle of ['pruefer', 'mitarbeiter'] as const) {
      expect((await pruefeExportAuswahl(await sitzung(rolle), repo, {}, HEUTE)).ok).toBe(false);
      expect((await erstelleExportStand(await sitzung(rolle), repo, auswahl(), 'xlsx', ZEIT)).ok).toBe(false);
    }
  });
});

describe('Kontext', () => {
  it('VER nur eigene Bereiche, Grenzen, minStichtag', async () => {
    const k = await holeExportKontext(await sitzung('verantwortlicher'), repo, HEUTE);
    expect(k.bereiche.map((b) => b.name)).toEqual(['Lager']);
    expect(k.minStichtag).toBe('2016-12-01');
    expect(k.grenzen).toEqual({ xlsxZeilen: 5000, berichtZeilen: 1000, zipDateien: 500, zipBytes: 300 * 1024 * 1024 });
    expect((await holeExportKontext(await sitzung('admin'), repo, HEUTE)).bereiche.map((b) => b.name)).toEqual(['Lager', 'Produktion', 'Verwaltung']);
  });
});

describe('erstelleExportStand (US-55, US-56)', () => {
  it('Stichtag heute = Geräteliste (Regression F-67 Nr. 7), sortiert nach Bereich und Inventarnummer', async () => {
    const { stand: s } = await stand('sifa');
    const liste = await listeGeraete(await sitzung('sifa'), repo, HEUTE);
    expect(s.geraete).toHaveLength(liste.length);
    for (const e of liste) {
      const g = s.geraete.find((x) => x.geraetId === e.geraet.id)!;
      expect([g.inventarnummer, g.gesamtStatus, g.naechsteFaelligkeit]).toEqual([e.geraet.inventarnummer, e.gesamtStatus, e.naechsteFaelligkeit]);
    }
    expect(s.geraete.map((g) => g.inventarnummer)).toEqual([
      'L-001', 'L-002', 'L-003', 'L-004', 'L-005', 'L-006', 'L-007', 'L-008',
      'P-001', 'P-002', 'P-003', 'P-004', 'P-005', 'P-006', 'P-007', 'P-008', 'P-009',
      'V-001', 'V-002', 'V-003',
    ]);
    expect(s.rekonstruiert).toBe(false);
    expect(s.erstelltVonName).toBe('Dr. Jens Hartmann');
    expect(s.bereiche.map((b) => b.name)).toEqual(['Lager', 'Produktion', 'Verwaltung']);
    expect(Object.values(s.zaehler).length).toBeGreaterThan(6);
    expect(s.zaehler.gefaehrlich).toBe(1);
    expect(s.katalogEntwuerfe).toBeGreaterThan(0);
  });

  it('Demo-Fälle F-73: Frist-Neufestlegung, Verschiebung, außer Betrieb, behobener Mangel, nachgetragener Nachweis', async () => {
    const vor = (tage: number) => addTage(HEUTE, -tage);
    // (1) Frist P-003: vor der Neufestlegung 12 Monate, danach 6
    expect(geraet((await stand('sifa', { stichtag: vor(151) })).stand, 'P-003').pruefarten[0].frist?.monate).toBe(12);
    expect(geraet((await stand('sifa', { stichtag: vor(150) })).stand, 'P-003').pruefarten[0].frist?.monate).toBe(6);
    // (2) L-007 war in der Produktion
    const vorUmzug = (await stand('sifa', { stichtag: vor(101) })).stand;
    expect(geraet(vorUmzug, 'L-007').bereichAmStichtag?.name).toBe('Produktion');
    expect(geraet(vorUmzug, 'L-007').bereichName).toBe('Lager');
    expect(geraet((await stand('sifa', { stichtag: vor(100) })).stand, 'L-007').bereichAmStichtag).toBeNull();
    // (3) V-003 vor 31 Tagen noch in Betrieb
    expect(geraet((await stand('sifa', { stichtag: vor(31) })).stand, 'V-003').betriebsstatus).toBe('in_betrieb');
    expect(geraet((await stand('sifa', { stichtag: vor(30) })).stand, 'V-003').betriebsstatus).toBe('ausser_betrieb');
    // (4) P-002: Mangel bis vor 20 Tagen offen
    expect(geraet((await stand('sifa', { stichtag: vor(21) })).stand, 'P-002').offeneMaengel.map((m) => m.schwere)).toEqual(['erheblich']);
    expect(geraet((await stand('sifa', { stichtag: vor(20) })).stand, 'P-002').offeneMaengel).toEqual([]);
    // (5) V-002: Nachweis zählt nach Prüfdatum, erfasst 5 Tage später
    const v002 = geraet((await stand('sifa', { stichtag: vor(198) })).stand, 'V-002').pruefarten[0];
    expect(v002.letztePruefung).toBe(vor(200));
    expect(v002.letzterNachweis?.erfasstAm.slice(0, 10)).toBe(vor(195));
  });

  it('Stichtag vor 100 Tagen: Rekonstruktion gekennzeichnet; Geräte nach Anlage', async () => {
    const s = (await stand('sifa', { stichtag: addTage(HEUTE, -100) })).stand;
    expect(s.rekonstruiert).toBe(true);
    expect(exportZeilen(s, []).info.some(([l]) => l === 'Hinweis')).toBe(true);
    expect((await stand('sifa', { stichtag: addTage(HEUTE, -801) })).stand.geraete).toEqual([]);
  });

  it('VER: nur Lager; Bereichsauswahl filtert nach aktuellem Bereich', async () => {
    const s = (await stand('verantwortlicher')).stand;
    expect(new Set(s.geraete.map((g) => g.bereichName))).toEqual(new Set(['Lager']));
    expect(s.bereiche).toEqual([{ id: DEMO_BEREICH_IDS.lager, name: 'Lager' }]);
    const p = (await stand('admin', { bereichIds: [DEMO_BEREICH_IDS.produktion] })).stand;
    expect(p.geraete.every((g) => g.bereichId === DEMO_BEREICH_IDS.produktion)).toBe(true);
    const vorUmzug = (await stand('admin', { bereichIds: [DEMO_BEREICH_IDS.produktion], stichtag: addTage(HEUTE, -101) })).stand;
    expect(vorUmzug.geraete.some((g) => g.inventarnummer === 'L-007')).toBe(false);
  });

  it('Ausgemusterte nur mit Option', async () => {
    const st = demoStandVon(repo);
    const g = st.geraete.find((x) => x.inventarnummer === 'L-004')!;
    g.betriebsstatus = 'ausgemustert';
    st.ereignisse.push({ id: 'aus-1', organisationId: g.organisationId, geraetId: g.id, typ: 'betriebsstatus_geaendert', akteurId: DEMO_BENUTZER_IDS.katrin,
      akteurName: 'Katrin Vogel', zeitpunkt: '2026-11-25T09:00:00.000Z', daten: { alt: 'in_betrieb', neu: 'ausgemustert' } });
    expect(geraet((await stand('sifa')).stand, 'L-004')).toBeUndefined();
    const mit = (await stand('sifa', { mitAusgemusterten: true })).stand;
    expect(geraet(mit, 'L-004')).toMatchObject({ betriebsstatus: 'ausgemustert', ausgemustertAm: '2026-11-25', aufbewahrungBis: 'unbegrenzt' });
    expect(mit.zaehler.ausgemustert).toBe(1);
    expect(geraet((await stand('sifa', { stichtag: '2026-11-24' })).stand, 'L-004').betriebsstatus).toBe('in_betrieb');
  });

  it('Datensparsamkeit: keine Melder, Halter, Übernahmen (F-68)', async () => {
    const { stand: s, alleNachweise } = await stand('sifa');
    const text = JSON.stringify({ s, z: exportZeilen(s, alleNachweise) });
    for (const name of ['Jonas Richter', 'Aylin Demir']) expect(text).not.toContain(name);
    expect(text).not.toMatch(/erfasstVon|zugeordnetAn|uebernahme/i);
    expect(geraet(s, 'P-004').offeneMaengel[0].verantwortlichName).toBe('Sabine Krüger');
  });

  it('Grenze Bericht: > 1 000 Zeilen → Meldung mit Anzahl; Excel geht', async () => {
    const st = demoStandVon(repo);
    const vorlage = st.pruefarten.find((p) => p.geraetId === st.geraete[0].id)!;
    for (let i = 0; i < EXPORT_BERICHT_MAX_ZEILEN; i += 1) st.pruefarten.push({ ...vorlage, id: `zusatz-${i}`, bezeichnung: `Zusatz ${i}` });
    const r = await erstelleExportStand(await sitzung('sifa'), repo, auswahl(), 'bericht', ZEIT);
    expect(r).toMatchObject({ ok: false, meldung: 'Der Bericht hätte 1022 Zeilen. Bitte nach Bereichen aufteilen oder Excel verwenden.' });
    expect((await erstelleExportStand(await sitzung('sifa'), repo, auswahl(), 'xlsx', ZEIT)).ok).toBe(true);
  });

  it('Nachweise für das ZIP: letzte und Zeitraum', async () => {
    const { stand: s, alleNachweise } = await stand('sifa');
    const letzte = nachweiseFuerZip(s, { umfang: 'letzte' }, alleNachweise);
    const l008 = geraet(s, 'L-008').pruefarten[0].pruefartId;
    expect(letzte.filter((n) => n.pruefartId === l008)).toHaveLength(1);
    const zeitraum = nachweiseFuerZip(s, { umfang: 'zeitraum', von: addTage(HEUTE, -3650) }, alleNachweise);
    expect(zeitraum.filter((n) => n.pruefartId === l008)).toHaveLength(2);
    // P-004: neuester nicht bestanden + Nachweis der letzten bestandenen Prüfung
    const p004 = geraet(s, 'P-004').pruefarten[0].pruefartId;
    expect(letzte.filter((n) => n.pruefartId === p004).map((n) => n.ergebnis)).toEqual(['nicht_bestanden', 'ohne_maengel']);
  });
});

describe('protokolliereExport (F-71, US-59)', () => {
  it('genau ein Ereignis export_erstellt ohne Gerät', async () => {
    const s = await sitzung('verantwortlicher');
    const { stand: st } = await stand('verantwortlicher', { bereichIds: [DEMO_BEREICH_IDS.lager] });
    const vorher = demoStandVon(repo).ereignisse.length;
    expect(await protokolliereExport(s, repo, st, 'zip', 7, JETZT)).toEqual({ ok: true, wert: null });
    const neu = demoStandVon(repo).ereignisse.slice(vorher);
    expect(neu).toHaveLength(1);
    expect(neu[0]).toMatchObject({
      typ: 'export_erstellt',
      geraetId: null,
      akteurName: 'Marco Lindner',
      zeitpunkt: JETZT.toISOString(),
      daten: { format: 'zip', stichtag: HEUTE, bereichIds: [DEMO_BEREICH_IDS.lager], geraete: st.geraete.length, nachweise: 7, mitAusgemusterten: false },
    });
    await protokolliereExport(s, repo, st, 'xlsx', 7, JETZT);
    expect(demoStandVon(repo).ereignisse.at(-1)!.daten.nachweise).toBe(0);
  });
});
