// BE-61 (I5, F-91, F-92): Offline-Schnappschuss und Offline-Anzeige – rein, mit injiziertem `jetzt`.
import { beforeEach, describe, expect, it } from 'vitest';
import { kompaktAussagen } from '@/domain/kompakt';
import {
  offlineAbgelaufen,
  offlineAnzeige,
  offlineEintrag,
  offlineMeineGeraete,
  offlineQr,
  offlineSchluessel,
  offlineStandText,
  offlineVeraltet,
} from '@/domain/offline';
import { OFFLINE_TEXTE, type DemoRolle, type OfflineGeraet, type Sitzung, type TokenSeite } from '@/domain/types';
import { sitzungFuerDemoRolle } from '@/server/dienste';
import { holeTokenSeite, listeMeineGeraete, mangelMelden } from '@/server/dienste-mitarbeiter';
import { DEMO_ORG_ID } from '@/server/repo/demo/daten';
import { demoStandVon, erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';

const HEUTE = '2026-11-19';
const JETZT = new Date('2026-11-19T10:00:00Z');
const ZEIT = { heute: HEUTE, jetzt: JETZT };
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const token = (inv: string) => `demo${inv.replace('-', '')}`.padEnd(22, 'x');

let repo: DemoRepository;
beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
});
const sitzung = async (rolle: DemoRolle): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;

describe('offlineSchluessel', () => {
  it('v1:{benutzer}:{organisation}:{rolle}', async () => {
    const s = await sitzung('mitarbeiter');
    expect(offlineSchluessel(s)).toBe(`v1:${s.benutzer.id}:${s.organisation.id}:mitarbeiter`);
  });
});

describe('Schnappschuss „Meine Geräte“ (F-91)', () => {
  it('enthält keine Personennamen, Mängelbeschreibungen, IDs, Bereichsnamen, Stufe oder Quelle', async () => {
    const s = await sitzung('mitarbeiter');
    // Mangel mit Beschreibung an einem MA-Gerät melden, damit eine Beschreibung im Stand existiert.
    const geraete0 = await listeMeineGeraete(s, repo, HEUTE);
    expect(geraete0.length).toBeGreaterThan(0);
    await mangelMelden(s, repo, { geraetId: geraete0[0].geraetId, schwere: 'erheblich', beschreibung: 'Kabel Isolierung Riss XYZ' }, ZEIT);
    const geraete = await listeMeineGeraete(s, repo, HEUTE);
    const snap = offlineMeineGeraete(s, geraete, JETZT);
    const json = JSON.stringify(snap);
    const stand = demoStandVon(repo);

    expect(snap.version).toBe(1);
    expect(snap.art).toBe('meine_geraete');
    expect(snap.token).toBeNull();
    expect(snap.stand).toBe(JETZT.toISOString());
    expect(snap.eintraege).toHaveLength(geraete.length);
    expect(snap.eintraege.every((e) => e.bezug === 'zugeordnet' || e.bezug === 'uebernommen')).toBe(true);

    for (const n of stand.nachweise) expect(json).not.toContain(n.prueferName);
    for (const b of stand.benutzer) expect(json).not.toContain(b.name);
    for (const m of stand.maengel) expect(json).not.toContain(m.beschreibung);
    for (const b of stand.bereiche) expect(json).not.toContain(b.name);
    // Schlüssel enthält Benutzer-/Org-ID (bleibt auf dem Gerät); Einträge enthalten keine UUID.
    expect(JSON.stringify(snap.eintraege)).not.toMatch(UUID);
    // Keine Fristwerte, Quelle, Stufe (F-44) – als Schlüssel oder Text „Stufe A“ (Gerätenamen wie „6 Stufen“ sind erlaubt).
    expect(json).not.toMatch(/"(stufe|quelle|fundstelle|monate|frist)"|Stufe [A-D]\b|Quelle:/i);
    expect(json).not.toContain('geraetId');
    expect(JSON.stringify(snap.eintraege)).not.toContain(DEMO_ORG_ID); // nur der Schlüssel trägt IDs (F-91)
  });

  it('offlineEintrag übernimmt die drei Aussagen unverändert und Nachweise ohne Prüfername', async () => {
    const s = (await holeTokenSeite(null, repo, ZEIT, token('L-001')))!;
    const e = offlineEintrag(s.ansicht, null);
    expect(e.aussagen).toEqual(kompaktAussagen(s.ansicht));
    expect(e.nachweise).toHaveLength(s.ansicht.pruefarten.length);
    for (const n of e.nachweise) expect(Object.keys(n).sort()).toEqual(['ergebnis', 'pruefart', 'pruefdatum']);
    expect(Object.keys(e).sort()).toEqual(
      ['aussagen', 'betriebsstatus', 'bezeichnung', 'bezug', 'inventarnummer', 'kategorie', 'nachweise', 'naechsteFaelligkeit'].sort(),
    );
  });
});

describe('offlineQr (F-91 b, Q-109)', () => {
  it('anonym → null', async () => {
    const seite = (await holeTokenSeite(null, repo, ZEIT, token('L-001')))!;
    expect(offlineQr(null, seite, JETZT)).toBeNull();
  });
  it('andere Organisation → null', async () => {
    const s = await sitzung('verantwortlicher');
    const seite = (await holeTokenSeite(s, repo, ZEIT, token('L-001')))!;
    expect(offlineQr(s, { ...seite, andereOrganisation: true }, JETZT)).toBeNull();
    expect(offlineQr(s, { ...seite, angemeldet: false }, JETZT)).toBeNull();
  });
  it('angemeldet, gleiche Organisation → token gesetzt, genau ein Eintrag ohne Prüfername', async () => {
    const s = await sitzung('verantwortlicher');
    const seite: TokenSeite = (await holeTokenSeite(s, repo, ZEIT, token('L-001')))!;
    const snap = offlineQr(s, seite, JETZT)!;
    expect(snap.art).toBe('qr');
    expect(snap.token).toBe(token('L-001'));
    expect(snap.eintraege).toHaveLength(1);
    expect(snap.eintraege[0].bezug).toBeNull();
    expect(snap.organisationName).toBe(seite.ansicht.organisationName);
    const json = JSON.stringify(snap);
    for (const p of seite.ansicht.pruefarten) if (p.letzterNachweis) expect(json).not.toContain(p.letzterNachweis.prueferName);
    expect(JSON.stringify(snap.eintraege)).not.toMatch(UUID);
  });
});

// ---------------------------------------------------------------------------
// offlineAnzeige (F-92)
// ---------------------------------------------------------------------------

const STAND = '2026-12-02T07:00:00.000Z'; // 08:00 Uhr Berlin
const plus = (ms: number) => new Date(Date.parse(STAND) + ms);
const MIN = 60_000;
const STD = 60 * MIN;
const TAG = 24 * STD;

function eintrag(teil: Partial<OfflineGeraet> = {}): OfflineGeraet {
  return {
    bezeichnung: 'Leiter',
    inventarnummer: 'L-1',
    kategorie: 'wechselnd',
    betriebsstatus: 'in_betrieb',
    aussagen: { nutzung: 'verwendbar', nutzungGrund: null, pruefung: { art: 'geprueft_bis', datum: '2027-03-12' }, maengel: { art: 'keine' } },
    naechsteFaelligkeit: '2027-03-12',
    nachweise: [{ pruefart: 'Sichtprüfung', pruefdatum: '2026-03-12', ergebnis: 'ohne_maengel' }],
    bezug: 'zugeordnet',
    ...teil,
  };
}

describe('offlineStandText', () => {
  it('Europe/Berlin', () => {
    expect(offlineStandText(STAND)).toBe('Stand von 02.12.2026, 08:00 Uhr');
    expect(offlineStandText('2026-07-01T06:30:00Z')).toBe('Stand von 01.07.2026, 08:30 Uhr');
  });
});

describe('offlineAnzeige', () => {
  it('Regel 5: +2 h, verwendbar → „Verwendbar laut Stand 08:00 Uhr“ mit Zusatz', () => {
    const a = offlineAnzeige(eintrag(), STAND, plus(2 * STD))!;
    expect(a.nutzung).toBe('verwendbar');
    expect(a.texte.nutzung).toContain('laut Stand 08:00 Uhr');
    expect(a.zusatz).toBe(OFFLINE_TEXTE.seitdem);
    expect(a.texte.nutzungZusatz).not.toBeNull();
    expect(a.texte.maengel).toContain('Keine offenen Mängel (Stand 02.12.2026, 08:00 Uhr)');
    expect(a.texte.pruefung).toContain('Geprüft bis 12.03.2027');
    expect(a.standText).toBe('Stand von 02.12.2026, 08:00 Uhr');
    expect(a.veraltet).toBe(false);
    expect(a.zeitlichUeberfaellig).toBe(false);
  });

  it('genau 12 h → noch frisch', () => {
    const a = offlineAnzeige(eintrag(), STAND, plus(12 * STD))!;
    expect(a.nutzung).toBe('verwendbar');
    expect(a.veraltet).toBe(false);
    expect(offlineVeraltet(STAND, plus(12 * STD))).toBe(false);
  });

  it('Regel 4: 12 h + 1 min → unklar/veraltet, nirgends „Verwendbar“', () => {
    const a = offlineAnzeige(eintrag(), STAND, plus(12 * STD + MIN))!;
    expect(a.nutzung).toBe('unklar');
    expect(a.nutzungGrund).toBe('veraltet');
    expect(a.veraltet).toBe(true);
    expect(a.texte.nutzung).toBe(OFFLINE_TEXTE.veraltet);
    expect(JSON.stringify(a)).not.toMatch(/Verwendbar/);
  });

  it('Stand in der Zukunft: bis 5 min Toleranz frisch, darüber veraltet (nie „Verwendbar“)', () => {
    expect(offlineVeraltet(STAND, plus(-5 * MIN))).toBe(false);
    expect(offlineAnzeige(eintrag(), STAND, plus(-5 * MIN))!.nutzung).toBe('verwendbar');
    expect(offlineVeraltet(STAND, plus(-5 * MIN - 1000))).toBe(true);
    const a = offlineAnzeige(eintrag(), STAND, plus(-3 * STD))!;
    expect(a.veraltet).toBe(true);
    expect(a.nutzung).toBe('unklar');
    expect(a.nutzungGrund).toBe('veraltet');
    expect(JSON.stringify(a)).not.toMatch(/Verwendbar/);
  });

  it('Regel 2: nicht_verwenden bleibt auch nach 3 Tagen', () => {
    const e = eintrag({
      aussagen: { nutzung: 'nicht_verwenden', nutzungGrund: 'gefaehrlicher_mangel', pruefung: { art: 'geprueft_bis', datum: '2027-03-12' }, maengel: { art: 'gefaehrlich', anzahl: 1 } },
    });
    const a = offlineAnzeige(e, STAND, plus(3 * TAG))!;
    expect(a.nutzung).toBe('nicht_verwenden');
    expect(a.texte.nutzung).toBe('Nicht verwenden – Gefährlicher Mangel gemeldet');
    expect(a.nutzungGrund).toBe('gefaehrlicher_mangel');
  });

  it('Regel 3: Fälligkeit 2026-12-02, jetzt 03.12. 07:00 Berlin → „Prüfung überfällig seit 03.12.2026“', () => {
    const e = eintrag({ naechsteFaelligkeit: '2026-12-02', aussagen: { nutzung: 'verwendbar', nutzungGrund: null, pruefung: { art: 'geprueft_bis', datum: '2026-12-02' }, maengel: { art: 'keine' } } });
    const a = offlineAnzeige(e, STAND, new Date('2026-12-03T06:00:00Z'))!;
    expect(a.nutzung).toBe('nicht_verwenden');
    expect(a.texte.nutzung).toBe('Nicht verwenden – Prüfung überfällig');
    expect(a.texte.pruefung).toContain('Prüfung überfällig seit 03.12.2026');
    expect(a.zeitlichUeberfaellig).toBe(true);
    expect(JSON.stringify(a.texte)).not.toMatch(/Verwendbar/);
  });

  it('Regel 3 greift nicht am Fälligkeitstag selbst (Berlin)', () => {
    const e = eintrag({ naechsteFaelligkeit: '2026-12-02' });
    const a = offlineAnzeige(e, STAND, plus(2 * STD))!;
    expect(a.zeitlichUeberfaellig).toBe(false);
    expect(a.nutzung).toBe('verwendbar');
  });

  it('Regel 1: genau 7 Tage → angezeigt, 7 Tage + 1 min → null', () => {
    expect(offlineAnzeige(eintrag(), STAND, plus(7 * TAG))).not.toBeNull();
    expect(offlineAbgelaufen(STAND, plus(7 * TAG))).toBe(false);
    expect(offlineAnzeige(eintrag(), STAND, plus(7 * TAG + MIN))).toBeNull();
    expect(offlineAbgelaufen(STAND, plus(7 * TAG + MIN))).toBe(true);
  });

  it('ungültiger Stand → abgelaufen', () => {
    expect(offlineAbgelaufen('kein Datum', plus(0))).toBe(true);
    expect(offlineAnzeige(eintrag(), 'kein Datum', plus(0))).toBeNull();
  });

  it('unklar im Schnappschuss bleibt unklar (frisch), mit Zusatz', () => {
    const e = eintrag({ naechsteFaelligkeit: null, aussagen: { nutzung: 'unklar', nutzungGrund: null, pruefung: { art: 'unbekannt' }, maengel: { art: 'keine' } } });
    const a = offlineAnzeige(e, STAND, plus(STD))!;
    expect(a.nutzung).toBe('unklar');
    expect(a.nutzungGrund).toBeNull();
    expect(a.texte.pruefung).toContain('Prüfdatum unbekannt');
  });
});
