// BE-54: Ausmustern, Rücknahme, Sperren (F-79–F-81) mit dem Demo-Repository – US-62, US-63. heute = 2026-12-01.
import { beforeEach, describe, expect, it } from 'vitest';
import { addTage } from '@/domain/datum';
import { planeErinnerungen } from '@/domain/erinnerungen';
import { kompaktAussagen, kompaktTexte } from '@/domain/kompakt';
import { AUSGEMUSTERT_FEHLER, type DemoRolle, type Sitzung } from '@/domain/types';
import {
  anlassErfassen,
  betriebsstatusSetzen,
  geraetVerschieben,
  holeGeraetDetail,
  listeGeraete,
  listePrueferAufgaben,
  nachweisErfassen,
  prueferZuweisen,
  sitzungFuerDemoRolle,
} from '@/server/dienste';
import { etikettErneuern, holeEtiketten } from '@/server/dienste-etiketten';
import { geraetAusmustern, geraetReaktivieren, NICHT_AUSGEMUSTERT } from '@/server/dienste-lebenszyklus';
import { mangelBeheben, mangelErfassen, mangelKenntnisNehmen } from '@/server/dienste-maengel';
import { geraetUebernehmen, holeTokenSeite, listeMeineGeraete, mangelMelden, sucheGeraete } from '@/server/dienste-mitarbeiter';
import { planEingabeAus } from '@/server/erinnerungen/laufdaten';
import { platzhalterPdf } from '@/server/pdf';
import { DEMO_BENUTZER_IDS, DEMO_BEREICH_IDS, DEMO_ORG_ID } from '@/server/repo/demo/daten';
import { demoStandVon, erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';
import { DemoSystemRepository } from '@/server/repo/demo/system-repository';

const HEUTE = '2026-12-01';
const JETZT = new Date('2026-12-01T09:30:00.000Z');
const ZEIT = { heute: HEUTE, jetzt: JETZT };
const GRUND = 'Leiter irreparabel beschädigt';

let repo: DemoRepository;
beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
});
const sitzung = async (rolle: DemoRolle): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;
const idVon = async (inv: string) => (await repo.listeGeraete(DEMO_ORG_ID)).find((g) => g.inventarnummer === inv)!.id;
const detail = async (inv: string, rolle: DemoRolle = 'admin') => (await holeGeraetDetail(await sitzung(rolle), repo, HEUTE, await idVon(inv), JETZT))!;
const ereignisseVon = async (id: string) => (await repo.listeEreignisse(DEMO_ORG_ID)).filter((e) => e.geraetId === id);
async function neuerMangel(inv: string) {
  const r = await mangelErfassen(await sitzung('verantwortlicher'), repo, {
    geraetId: await idVon(inv), geraetPruefartId: null, nachweisId: null, beschreibung: 'Holm verbogen', schwere: 'erheblich',
    termin: addTage(HEUTE, 30), verantwortlichId: DEMO_BENUTZER_IDS.marco, zurueck: null,
  }, ZEIT);
  if (!r.ok) throw new Error(r.fehler);
  return r.id;
}
async function ausmustern(inv: string, rolle: DemoRolle = 'verantwortlicher') {
  return geraetAusmustern(await sitzung(rolle), repo, { geraetId: await idVon(inv), begruendung: GRUND, bestaetigt: true }, JETZT);
}

describe('Ausmustern (US-62, F-79)', () => {
  it('Detail vorher: Folgen ohne Namen, darfAusmustern für VER Lager, keine Rücknahme', async () => {
    await neuerMangel('L-008');
    await neuerMangel('L-008');
    const d = await detail('L-008', 'verantwortlicher');
    expect(d.folgen).toEqual({ zuordnungLoesen: false, uebernahmeBeenden: true, offeneMaengel: 2, offeneAnlaesse: 0 });
    expect(JSON.stringify(d.folgen)).not.toMatch(/Jonas|Richter/);
    expect(d).toMatchObject({ darfAusmustern: true, darfReaktivieren: false, ausmusterung: null });
  });

  it('ohne Bestätigung oder Begründung < 10 Zeichen → Feldfehler', async () => {
    const ver = await sitzung('verantwortlicher');
    const id = await idVon('L-008');
    expect(await geraetAusmustern(ver, repo, { geraetId: id, begruendung: GRUND, bestaetigt: false as unknown as true }, JETZT)).toMatchObject({ ok: false, feld: 'bestaetigt' });
    expect(await geraetAusmustern(ver, repo, { geraetId: id, begruendung: '  kaputt   ', bestaetigt: true }, JETZT)).toMatchObject({ ok: false, feld: 'begruendung' });
    expect((await repo.holeGeraet(id))!.betriebsstatus).toBe('in_betrieb');
  });

  it('VER Lager mustert L-008 aus: Status, Zeitpunkt, Grund; Übernahme beendet_verwaltung; Ereignis mit Booleans', async () => {
    const id = await idVon('L-008');
    const maengelVorher = (await repo.listeMaengel(DEMO_ORG_ID)).filter((m) => m.geraetId === id).length;
    const nachweiseVorher = (await repo.listeNachweise(DEMO_ORG_ID)).filter((n) => n.geraetId === id).length;
    expect(await ausmustern('L-008')).toEqual({ ok: true, geraetId: id });
    const g = (await repo.holeGeraet(id))!;
    expect(g).toMatchObject({ betriebsstatus: 'ausgemustert', ausgemustertAm: JETZT.toISOString(), ausgemustertGrund: GRUND });
    const u = demoStandVon(repo).uebernahmen.filter((x) => x.geraetId === id);
    expect(u.every((x) => x.bis !== null)).toBe(true);
    expect(u.find((x) => x.bis === JETZT.toISOString())).toMatchObject({ endeArt: 'beendet_verwaltung', beendetVon: DEMO_BENUTZER_IDS.marco });
    const e = (await ereignisseVon(id)).filter((x) => x.typ === 'betriebsstatus_geaendert').at(-1)!;
    expect(e.daten).toEqual({ alt: 'in_betrieb', neu: 'ausgemustert', begruendung: GRUND, zuordnungGeloest: false, uebernahmeBeendet: true });
    // Nachweise, Mängel, Verlauf bleiben
    const d = await detail('L-008', 'sifa');
    expect(d.nachweise).toHaveLength(nachweiseVorher);
    expect((await repo.listeMaengel(DEMO_ORG_ID)).filter((m) => m.geraetId === id)).toHaveLength(maengelVorher);
    expect(d.ausmusterung).toEqual({ am: HEUTE, grund: GRUND, aufbewahrungBis: 'unbegrenzt', nachfristAbgelaufen: false });
    expect(d).toMatchObject({ darfAusmustern: false, darfReaktivieren: false, darfDokumentHochladen: false });
    expect(d.nutzung?.darfZuordnen ?? false).toBe(false);
  });

  it('ADM mustert P-008 (zugeordnet) aus: Zuordnung gelöst, zuordnung_geaendert { zugeordnet: false }; Jonas sieht P-008 nicht mehr', async () => {
    const id = await idVon('P-008');
    expect((await listeMeineGeraete(await sitzung('mitarbeiter'), repo, HEUTE)).map((g) => g.inventarnummer)).toContain('P-008');
    expect((await detail('P-008')).folgen).toMatchObject({ zuordnungLoesen: true, uebernahmeBeenden: false });
    expect((await ausmustern('P-008', 'admin')).ok).toBe(true);
    expect((await repo.holeGeraet(id))!.zugeordnetAn).toBeNull();
    const e = await ereignisseVon(id);
    expect(e.find((x) => x.typ === 'zuordnung_geaendert' && x.zeitpunkt === JETZT.toISOString())?.daten).toEqual({ zugeordnet: false });
    expect(e.filter((x) => x.typ === 'betriebsstatus_geaendert').at(-1)?.daten).toMatchObject({ zuordnungGeloest: true, uebernahmeBeendet: false });
    expect((await listeMeineGeraete(await sitzung('mitarbeiter'), repo, HEUTE)).map((g) => g.inventarnummer)).not.toContain('P-008');
  });

  it('VER Lager und Gerät in Produktion: nicht angeboten, abgelehnt; SIF/PRF/MA abgelehnt', async () => {
    expect((await detail('P-005', 'verantwortlicher').catch(() => null))?.darfAusmustern ?? false).toBe(false);
    expect((await ausmustern('P-005')).ok).toBe(false);
    for (const rolle of ['sifa', 'pruefer', 'mitarbeiter'] as const) expect((await ausmustern('L-003', rolle)).ok).toBe(false);
    expect((await repo.holeGeraet(await idVon('P-005')))!.betriebsstatus).not.toBe('ausgemustert');
  });

  it('zweites Ausmustern → AUSGEMUSTERT_FEHLER', async () => {
    await ausmustern('L-003');
    expect(await ausmustern('L-003')).toMatchObject({ ok: false, fehler: AUSGEMUSTERT_FEHLER });
  });
});

describe('Rücknahme (US-62, F-81, Q-98)', () => {
  it('nur ADM; Ergebnis außer Betrieb; Felder leer; Zuordnung nicht zurück', async () => {
    await ausmustern('P-008', 'admin');
    const id = await idVon('P-008');
    expect((await detail('P-008', 'admin')).darfReaktivieren).toBe(true);
    expect((await geraetReaktivieren(await sitzung('verantwortlicher'), repo, { geraetId: id, begruendung: 'Versehentlich ausgemustert' }, JETZT)).ok).toBe(false);
    expect((await geraetReaktivieren(await sitzung('sifa'), repo, { geraetId: id, begruendung: 'Versehentlich ausgemustert' }, JETZT)).ok).toBe(false);
    expect(await geraetReaktivieren(await sitzung('admin'), repo, { geraetId: id, begruendung: 'kurz' }, JETZT)).toMatchObject({ ok: false, feld: 'begruendung' });
    expect((await geraetReaktivieren(await sitzung('admin'), repo, { geraetId: id, begruendung: 'Versehentlich ausgemustert' }, JETZT)).ok).toBe(true);
    expect(await repo.holeGeraet(id)).toMatchObject({ betriebsstatus: 'ausser_betrieb', ausgemustertAm: null, ausgemustertGrund: null, zugeordnetAn: null });
    expect((await ereignisseVon(id)).filter((x) => x.typ === 'betriebsstatus_geaendert').at(-1)?.daten).toEqual({
      alt: 'ausgemustert', neu: 'ausser_betrieb', begruendung: 'Versehentlich ausgemustert', zuordnungGeloest: false, uebernahmeBeendet: false,
    });
  });
  it('nicht ausgemustertes Gerät → NICHT_AUSGEMUSTERT', async () => {
    expect(await geraetReaktivieren(await sitzung('admin'), repo, { geraetId: await idVon('L-003'), begruendung: 'Versehentlich ausgemustert' }, JETZT))
      .toMatchObject({ ok: false, fehler: NICHT_AUSGEMUSTERT });
  });
});

describe('Ausgemustert überall richtig (US-63, F-80)', () => {
  let mangelId: string;
  beforeEach(async () => {
    mangelId = await neuerMangel('L-008');
    expect((await ausmustern('L-008')).ok).toBe(true);
  });

  it('listeGeraete ohne Filter ohne L-008, mit ausgemustert: true mit L-008', async () => {
    for (const rolle of ['admin', 'sifa', 'verantwortlicher'] as const) {
      const s = await sitzung(rolle);
      expect((await listeGeraete(s, repo, HEUTE)).map((e) => e.geraet.inventarnummer)).not.toContain('L-008');
      expect((await listeGeraete(s, repo, HEUTE, { ausgemustert: true })).find((e) => e.geraet.inventarnummer === 'L-008')?.geraet.betriebsstatus).toBe('ausgemustert');
    }
  });

  it('Prüfer-Ansicht, Etiketten, MA-Suche und „Meine Geräte“ ohne L-008', async () => {
    const id = await idVon('L-008');
    expect((await listePrueferAufgaben(await sitzung('pruefer'), repo, HEUTE)).some((a) => a.geraet.id === id)).toBe(false);
    const etiketten = await holeEtiketten(await sitzung('admin'), repo, ZEIT, {});
    expect(etiketten.etiketten.map((e) => e.inventarnummer)).not.toContain('L-008');
    expect((await holeEtiketten(await sitzung('admin'), repo, ZEIT, { geraetIds: [id] })).etiketten).toHaveLength(0);
    const ma = await sitzung('mitarbeiter');
    expect((await sucheGeraete(ma, repo, HEUTE, 'L-008')).map((g) => g.inventarnummer)).toEqual([]);
    expect((await sucheGeraete(ma, repo, HEUTE, 'Stehleiter')).map((g) => g.inventarnummer)).not.toContain('L-008');
    expect((await listeMeineGeraete(ma, repo, HEUTE)).map((g) => g.inventarnummer)).not.toContain('L-008');
  });

  it('Erinnerungslauf: keine Posten zu L-008 (Fristen, Prüfer-Woche, MA-Hinweis)', async () => {
    const id = await idVon('L-008');
    const sys = new DemoSystemRepository(demoStandVon(repo));
    const eingabe = planEingabeAus(await sys.holeLaufDaten(DEMO_ORG_ID, HEUTE), HEUTE);
    expect(eingabe.pruefarten.some((p) => p.geraetId === id)).toBe(false);
    expect(eingabe.maGeraete.some((g) => g.geraetId === id)).toBe(false);
    const plan = planeErinnerungen(eingabe);
    expect(JSON.stringify(plan)).not.toContain(id);
  });

  it('QR-Seite anonym und als MA: „Nicht verwenden – Ausgemustert“, keine Übernahme, kein Mangel melden', async () => {
    const token = demoStandVon(repo).tokens.find((t) => t.geraetId === (demoStandVon(repo).geraete.find((g) => g.inventarnummer === 'L-008')!.id) && t.aktiv)!.token;
    const anonym = (await holeTokenSeite(null, repo, ZEIT, token))!;
    expect(anonym.ansicht.nutzung).toBe('nicht_verwenden');
    expect(kompaktTexte(kompaktAussagen(anonym.ansicht)).nutzung).toBe('Nicht verwenden – Ausgemustert');
    const ma = await sitzung('mitarbeiter');
    const alsMa = (await holeTokenSeite(ma, repo, ZEIT, token))!;
    expect(alsMa.kurz?.uebernahmeHinweis).toBe('ausser_betrieb');
    const id = await idVon('L-008');
    expect(await geraetUebernehmen(ma, repo, { geraetId: id }, ZEIT)).toMatchObject({ ok: false });
    expect(await mangelMelden(ma, repo, { geraetId: id, schwere: 'gering', beschreibung: 'Fußkappe fehlt' }, ZEIT)).toMatchObject({ ok: false, fehler: AUSGEMUSTERT_FEHLER });
  });

  it('schreibende Dienste → „Das Gerät ist ausgemustert.“', async () => {
    const id = await idVon('L-008');
    const ver = await sitzung('verantwortlicher');
    const adm = await sitzung('admin');
    const pruefart = (await detail('L-008')).pruefarten[0].pruefart.id;
    const sperre = { ok: false, fehler: AUSGEMUSTERT_FEHLER };
    expect(await nachweisErfassen(ver, repo, {
      geraetPruefartId: pruefart, pruefdatum: HEUTE, ergebnis: 'ohne_maengel', pruefumfang: 'Wiederkehrende Prüfung', prueferName: 'Tobias Berger',
      unterschriftImPdf: true, pdf: { name: 'bericht.pdf', inhalt: platzhalterPdf('Test') },
    } as Parameters<typeof nachweisErfassen>[2], ZEIT)).toMatchObject(sperre);
    expect(await anlassErfassen(ver, repo, { geraetId: id, geraetPruefartIds: [pruefart], art: 'unfall_schadensfall', datum: HEUTE, beschreibung: 'Leiter umgefallen' }, ZEIT)).toMatchObject(sperre);
    expect(await prueferZuweisen(adm, repo, { geraetPruefartId: pruefart, prueferId: DEMO_BENUTZER_IDS.tobias }, JETZT)).toMatchObject(sperre);
    expect(await geraetVerschieben(adm, repo, { geraetId: id, bereichId: DEMO_BEREICH_IDS.produktion, begruendung: 'Umzug' }, JETZT)).toMatchObject(sperre);
    expect(await betriebsstatusSetzen(adm, repo, { geraetId: id, betriebsstatus: 'in_betrieb', begruendung: null }, JETZT)).toMatchObject({ ok: false });
    expect((await repo.holeGeraet(id))!.betriebsstatus).toBe('ausgemustert');
    expect(await mangelErfassen(ver, repo, {
      geraetId: id, geraetPruefartId: null, nachweisId: null, beschreibung: 'Holm verbogen', schwere: 'erheblich', termin: addTage(HEUTE, 30),
      verantwortlichId: DEMO_BENUTZER_IDS.marco, zurueck: null,
    }, ZEIT)).toMatchObject(sperre);
    expect(await etikettErneuern(adm, repo, { geraetId: id, bestaetigung: 'on' }, JETZT)).toMatchObject(sperre);
  });

  it('offener Mangel: Kenntnis und Behebung bleiben möglich', async () => {
    const id = await idVon('L-008');
    const ver = await sitzung('verantwortlicher');
    const mangel = (await repo.listeMaengel(DEMO_ORG_ID)).find((m) => m.id === mangelId)!;
    expect(mangel).toMatchObject({ geraetId: id, status: 'offen' });
    expect((await mangelKenntnisNehmen(ver, repo, { mangelId: mangel.id, verantwortlichId: DEMO_BENUTZER_IDS.marco, termin: addTage(HEUTE, 7) }, ZEIT)).ok).toBe(true);
    expect((await mangelBeheben(ver, repo, { mangelId: mangel.id, behobenAm: HEUTE, behobenDurch: 'Werkstatt', behebung: 'Fußkappe ersetzt' }, ZEIT)).ok).toBe(true);
  });
});
