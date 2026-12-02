// BE-43: Stand zum Stichtag (F-67). Heute = 2026-12-01, Zeitzone Europe/Berlin.
import { describe, expect, it } from 'vitest';
import { endeDesTages, standZumStichtag, stichtagGueltig, type StichtagEingabe } from '@/domain/stichtag';
import type { Anlass, Ereignis, FestgelegteFrist, Geraet, GeraetPruefart, Mangel, Nachweis } from '@/domain/types';
import { listeGeraete, sitzungFuerDemoRolle } from '@/server/dienste';
import { erzeugeDemoRepository } from '@/server/repo/demo/repository';

const HEUTE = '2026-12-01';
const ORG = 'org-1';
const LAGER = { id: 'b-lager', organisationId: ORG, standortId: 's', name: 'Lager', einsatzort: 'lager_logistik' as const };
const PROD = { id: 'b-prod', organisationId: ORG, standortId: 's', name: 'Produktion', einsatzort: 'werkstatt_fertigung' as const };
const VERW = { id: 'b-verw', organisationId: ORG, standortId: 's', name: 'Verwaltung', einsatzort: 'buero' as const };

function geraet(teil: Partial<Geraet> = {}): Geraet {
  return {
    id: 'g-1',
    organisationId: ORG,
    bereichId: LAGER.id,
    bezeichnung: 'Gabelstapler',
    inventarnummer: 'L-001',
    geraetegruppe: 'flurfoerderzeug',
    kategorie: 'wechselnd',
    hersteller: null,
    typ: null,
    seriennummer: null,
    baujahr: null,
    einsatzort: null,
    betriebsstatus: 'in_betrieb',
    angelegtAm: '2024-01-10T08:00:00.000Z',
    zugeordnetAn: null,
    importId: null,
    ausgemustertAm: null,
    ausgemustertGrund: null,
    ...teil,
  };
}

function frist(monate: number, freigegebenAm: string): FestgelegteFrist {
  return {
    monate,
    quelle: 'gbu',
    stufe: 'C',
    fundstelle: 'GBU Lager',
    quelleUrl: null,
    katalogEintragId: null,
    katalogVersion: null,
    begruendung: 'Begründung der GBU-Frist',
    freigegebenVon: 'u-sifa',
    freigegebenVonName: 'Sifa',
    freigegebenAm,
  };
}

function pruefart(teil: Partial<GeraetPruefart> = {}): GeraetPruefart {
  return {
    id: 'p-1',
    organisationId: ORG,
    geraetId: 'g-1',
    katalogSchluessel: null,
    bezeichnung: 'Wiederkehrende Prüfung',
    herstellerfristMonate: null,
    herstellerfristQuelle: null,
    frist: frist(12, '2024-01-10T10:00:00.000Z'),
    letztePruefung: '2026-06-01',
    letztePruefungHerkunft: 'nachweis',
    zugewiesenerPrueferId: null,
    gbuDokument: null,
    ...teil,
  };
}

let nr = 0;
function nachweis(pruefdatum: string, teil: Partial<Nachweis> = {}): Nachweis {
  nr += 1;
  return {
    id: `n-${String(nr).padStart(3, '0')}`,
    organisationId: ORG,
    geraetId: 'g-1',
    geraetPruefartId: 'p-1',
    pruefdatum,
    ergebnis: 'ohne_maengel',
    pruefumfang: 'Sichtprüfung',
    prueferName: 'Prüfer Muster',
    prueferBenutzerId: null,
    unterschriftImPdf: true,
    pdfDateiname: 'n.pdf',
    pdfSha256: 'a'.repeat(64),
    fristEmpfehlungMonate: null,
    erfasstVon: 'u-1',
    erfasstAm: `${pruefdatum}T14:00:00.000Z`,
    ...teil,
  };
}

function ereignis(typ: Ereignis['typ'], zeitpunkt: string, daten: Record<string, unknown>): Ereignis {
  nr += 1;
  return { id: `e-${String(nr).padStart(3, '0')}`, organisationId: ORG, geraetId: 'g-1', typ, akteurId: 'u-1', akteurName: 'X', zeitpunkt, daten };
}

function mangel(teil: Partial<Mangel> = {}): Mangel {
  return {
    id: 'm-1',
    organisationId: ORG,
    geraetId: 'g-1',
    geraetPruefartId: 'p-1',
    nachweisId: null,
    beschreibung: 'Seil angerissen',
    schwere: 'gefaehrlich',
    termin: '2026-10-01',
    status: 'offen',
    verantwortlichId: 'u-ver',
    erfasstVon: 'u-ma',
    erfasstVonName: 'Jonas Richter',
    erfasstAm: '2026-10-01T08:00:00.000Z',
    kenntnisVon: null,
    kenntnisVonName: null,
    kenntnisAm: null,
    behobenAm: null,
    behobenDurch: null,
    behebung: null,
    behebungErfasstVon: null,
    behebungErfasstVonName: null,
    behebungErfasstAm: null,
    ...teil,
  };
}

function anlass(teil: Partial<Anlass> = {}): Anlass {
  return {
    id: 'a-1',
    organisationId: ORG,
    geraetId: 'g-1',
    geraetPruefartId: 'p-1',
    art: 'unfall_schadensfall',
    datum: '2026-09-10',
    beschreibung: 'Anfahrschaden',
    erfasstVon: 'u-1',
    erfasstVonName: 'X',
    erfasstAm: '2026-09-10T09:00:00.000Z',
    aufgehobenVon: null,
    aufgehobenVonName: null,
    aufgehobenAm: null,
    aufhebungsgrund: null,
    ...teil,
  };
}

function eingabe(teil: Partial<StichtagEingabe> = {}): StichtagEingabe {
  return {
    geraet: geraet(),
    pruefarten: [pruefart()],
    nachweise: [],
    anlaesse: [],
    maengel: [],
    ereignisse: [],
    bereiche: [LAGER, PROD, VERW],
    katalog: [],
    gruppen: [{ schluessel: 'flurfoerderzeug', label: 'Flurförderzeug' }],
    namen: { 'u-ver': 'Marco Lindner' },
    aufbewahrungJahre: null,
    ...teil,
  };
}

function stand(e: StichtagEingabe, s: string) {
  const r = standZumStichtag(e, s);
  if (r === null) throw new Error('Gerät fehlt');
  return r;
}

describe('endeDesTages', () => {
  it('Sommerzeit und Winterzeit', () => {
    expect(endeDesTages('2026-10-12')).toBe('2026-10-12T21:59:59.999Z');
    expect(endeDesTages('2026-12-01')).toBe('2026-12-01T22:59:59.999Z');
    expect(endeDesTages('2026-03-29')).toBe('2026-03-29T21:59:59.999Z'); // Umstellungstag
    expect(endeDesTages('2026-10-25')).toBe('2026-10-25T22:59:59.999Z');
  });
});

describe('Frist am Stichtag (F-67 Nr. 2)', () => {
  const alt = frist(12, '2026-05-15T10:00:00.000Z');
  const neu = frist(6, '2026-10-12T09:00:00.000Z');
  const e = eingabe({
    pruefarten: [pruefart({ frist: neu })],
    ereignisse: [
      ereignis('frist_freigegeben', alt.freigegebenAm, { pruefartId: 'p-1', alt: null, neu: alt }),
      ereignis('frist_freigegeben', neu.freigegebenAm, { pruefartId: 'p-1', alt, neu }),
    ],
  });

  it('wählt den spätesten Snapshot bis Ende des Stichtags', () => {
    expect(stand(e, '2026-08-23').pruefarten[0].frist?.monate).toBe(12);
    expect(stand(e, '2026-10-12').pruefarten[0].frist?.monate).toBe(6);
    const vorher = stand(e, '2026-05-14').pruefarten[0];
    expect(vorher.frist).toBeNull();
    expect(vorher.status.status).toBe('gbu');
  });

  it('Freigabe 23:30 Berlin zählt für denselben Tag', () => {
    const spaet = frist(3, '2026-10-12T21:30:00.000Z');
    const e2 = eingabe({
      pruefarten: [pruefart({ frist: spaet })],
      ereignisse: [ereignis('frist_freigegeben', spaet.freigegebenAm, { pruefartId: 'p-1', alt: null, neu: spaet })],
    });
    expect(stand(e2, '2026-10-12').pruefarten[0].frist?.monate).toBe(3);
    expect(stand(e2, '2026-10-11').pruefarten[0].frist).toBeNull();
  });

  it('ignoriert Snapshots anderer Prüfarten', () => {
    const fremd = frist(1, '2025-01-01T10:00:00.000Z');
    const e2 = eingabe({
      pruefarten: [pruefart({ frist: neu })],
      ereignisse: [ereignis('frist_freigegeben', fremd.freigegebenAm, { pruefartId: 'p-2', alt: null, neu: fremd })],
    });
    expect(stand(e2, '2026-06-01').pruefarten[0].frist).toBeNull();
  });
});

describe('Letzte Prüfung am Stichtag (F-67 Nr. 3)', () => {
  it('gespeichertes Importdatum, dann Nachweis', () => {
    const e = eingabe({
      pruefarten: [pruefart({ letztePruefung: '2025-03-01', letztePruefungHerkunft: 'import' })],
      nachweise: [nachweis('2026-06-01')],
    });
    expect(stand(e, '2026-01-01').pruefarten[0]).toMatchObject({ letztePruefung: '2025-03-01', letztePruefungHerkunft: 'import' });
    expect(stand(e, '2026-06-01').pruefarten[0]).toMatchObject({ letztePruefung: '2026-06-01', letztePruefungHerkunft: 'nachweis' });
  });

  it('gespeichert „nachweis“ → älterer Nachweis zählt', () => {
    const e = eingabe({ nachweise: [nachweis('2026-06-01'), nachweis('2025-06-01')] });
    expect(stand(e, '2026-01-01').pruefarten[0]).toMatchObject({ letztePruefung: '2025-06-01', letztePruefungHerkunft: 'nachweis' });
  });

  it('nicht bestanden ändert die letzte Prüfung nicht, ist aber letzter Nachweis', () => {
    const nb = nachweis('2026-07-01', { ergebnis: 'nicht_bestanden' });
    const e = eingabe({ nachweise: [nachweis('2026-06-01'), nb] });
    const p = stand(e, '2026-08-01').pruefarten[0];
    expect(p.letztePruefung).toBe('2026-06-01');
    expect(p.letzterNachweis?.id).toBe(nb.id);
    expect(p.status).toMatchObject({ status: 'vor_nutzung_pruefen', grund: 'nicht_bestanden' });
  });

  it('nachträglich erfasster Nachweis zählt nach Prüfdatum, erfasstAm sichtbar', () => {
    const n = nachweis('2026-10-22', { erfasstAm: '2026-10-27T10:00:00.000Z' });
    const e = eingabe({ pruefarten: [pruefart({ letztePruefung: '2026-10-22' })], nachweise: [n] });
    const p = stand(e, '2026-10-24').pruefarten[0];
    expect(p.letztePruefung).toBe('2026-10-22');
    expect(p.letzterNachweis?.erfasstAm).toBe('2026-10-27T10:00:00.000Z');
  });

  it('ohne Datum → Prüfdatum unbekannt', () => {
    const e = eingabe({ pruefarten: [pruefart({ letztePruefung: null, letztePruefungHerkunft: 'unbekannt' })] });
    expect(stand(e, HEUTE).pruefarten[0]).toMatchObject({ letztePruefung: null, letztePruefungHerkunft: 'unbekannt', status: { status: 'unbekannt' } });
  });
});

describe('Bereich und Betriebsstatus (F-67 Nr. 1)', () => {
  it('verschoben Lager → Produktion', () => {
    const e = eingabe({
      geraet: geraet({ bereichId: PROD.id }),
      ereignisse: [
        ereignis('geraet_verschoben', '2026-10-02T08:00:00.000Z', { vonBereichId: LAGER.id, nachBereichId: PROD.id }),
      ],
    });
    expect(stand(e, '2026-09-01').bereichAmStichtag).toEqual({ id: LAGER.id, name: 'Lager' });
    expect(stand(e, HEUTE).bereichAmStichtag).toBeNull();
    expect(stand(e, HEUTE).bereichName).toBe('Produktion');
  });

  it('zwei Verschiebungen werden zurückgerechnet', () => {
    const e = eingabe({
      geraet: geraet({ bereichId: VERW.id }),
      ereignisse: [
        ereignis('geraet_verschoben', '2026-11-01T08:00:00.000Z', { vonBereichId: PROD.id, nachBereichId: VERW.id }),
        ereignis('geraet_verschoben', '2026-10-02T08:00:00.000Z', { vonBereichId: LAGER.id, nachBereichId: PROD.id }),
      ],
    });
    expect(stand(e, '2026-09-01').bereichAmStichtag?.name).toBe('Lager');
    expect(stand(e, '2026-10-15').bereichAmStichtag?.name).toBe('Produktion');
    expect(stand(e, '2026-11-01').bereichAmStichtag).toBeNull();
  });

  it('außer Betrieb seit 2026-11-01 → vorher in Betrieb', () => {
    const e = eingabe({
      geraet: geraet({ betriebsstatus: 'ausser_betrieb' }),
      ereignisse: [ereignis('betriebsstatus_geaendert', '2026-11-01T08:00:00.000Z', { alt: 'in_betrieb', neu: 'ausser_betrieb' })],
    });
    expect(stand(e, '2026-09-01').betriebsstatus).toBe('in_betrieb');
    expect(stand(e, '2026-11-01').betriebsstatus).toBe('ausser_betrieb');
  });
});

describe('Anlässe (F-67 Nr. 4)', () => {
  it('erledigt durch Nachweis', () => {
    const e = eingabe({ anlaesse: [anlass()], nachweise: [nachweis('2026-06-01'), nachweis('2026-09-20')] });
    const mitte = stand(e, '2026-09-15');
    expect(mitte.pruefarten[0].offeneAnlaesse).toBe(1);
    expect(mitte.pruefarten[0].status).toMatchObject({ status: 'vor_nutzung_pruefen', grund: 'anlass' });
    expect(mitte.gesamtStatusGrund).toBe('anlass');
    expect(stand(e, '2026-09-20').pruefarten[0].offeneAnlaesse).toBe(0);
    expect(stand(e, '2026-09-09').pruefarten[0].offeneAnlaesse).toBe(0);
  });

  it('aufgehoben', () => {
    const e = eingabe({
      anlaesse: [anlass({ aufgehobenAm: '2026-09-12T08:00:00.000Z', aufgehobenVon: 'u-1', aufgehobenVonName: 'X', aufhebungsgrund: 'Fehlmeldung' })],
      nachweise: [nachweis('2026-06-01')],
    });
    expect(stand(e, '2026-09-11').pruefarten[0].offeneAnlaesse).toBe(1);
    expect(stand(e, '2026-09-12').pruefarten[0].offeneAnlaesse).toBe(0);
  });
});

describe('Mängel (F-67 Nr. 5)', () => {
  it('gefährlich erfasst und behoben', () => {
    const e = eingabe({
      nachweise: [nachweis('2026-06-01')],
      maengel: [mangel({ status: 'behoben', behobenAm: '2026-11-11' })],
    });
    const offen = stand(e, '2026-11-01');
    expect(offen.offeneMaengel.map((m) => m.id)).toEqual(['m-1']);
    expect(offen.gesamtStatus).toBe('vor_nutzung_pruefen');
    expect(offen.gesamtStatusGrund).toBe('gefaehrlicher_mangel');
    expect(offen.offeneMaengel[0].verantwortlichName).toBe('Marco Lindner');
    expect(JSON.stringify(offen)).not.toContain('Jonas Richter');
    const danach = stand(e, '2026-11-11');
    expect(danach.offeneMaengel).toEqual([]);
    expect(danach.gesamtStatus).toBe('ok');
    expect(stand(e, '2026-09-30').offeneMaengel).toEqual([]);
  });

  it('Kenntnis und Termin', () => {
    const e = eingabe({
      maengel: [mangel({ status: 'in_bearbeitung', kenntnisAm: '2026-10-05T07:00:00.000Z', kenntnisVon: 'u-ver', kenntnisVonName: 'M' })],
    });
    expect(stand(e, '2026-10-04').offeneMaengel[0].statusAmStichtag).toBe('offen');
    expect(stand(e, '2026-10-05').offeneMaengel[0].statusAmStichtag).toBe('in_bearbeitung');
    expect(stand(e, '2026-10-15').offeneMaengel[0].terminUeberschritten).toBe(true);
    expect(stand(e, '2026-10-01').offeneMaengel[0].terminUeberschritten).toBe(false);
  });
});

describe('Existenz und Ausmusterung', () => {
  it('angelegt nach dem Stichtag → null', () => {
    const e = eingabe({ geraet: geraet({ angelegtAm: '2026-11-20T09:00:00.000Z' }) });
    expect(standZumStichtag(e, '2026-11-19')).toBeNull();
    expect(standZumStichtag(e, '2026-11-20')).not.toBeNull();
  });

  it('ausgemustert 2026-11-25', () => {
    const e = eingabe({
      geraet: geraet({ betriebsstatus: 'ausgemustert' }),
      ereignisse: [ereignis('betriebsstatus_geaendert', '2026-11-25T09:00:00.000Z', { alt: 'in_betrieb', neu: 'ausgemustert' })],
      aufbewahrungJahre: 10,
    });
    const s = stand(e, '2026-11-26');
    expect(s.betriebsstatus).toBe('ausgemustert');
    expect(s.ausgemustertAm).toBe('2026-11-25');
    expect(s.aufbewahrungBis).toBe('2036-11-25');
    expect(stand(e, '2026-11-24')).toMatchObject({ betriebsstatus: 'in_betrieb', ausgemustertAm: null, aufbewahrungBis: null });
    expect(stand({ ...e, aufbewahrungJahre: null }, '2026-11-26').aufbewahrungBis).toBe('unbegrenzt');
  });

  it('ohne Ereignis: Zeitpunkt aus dem Gerät; unbekannter Zeitpunkt (Bestand) → unbegrenzt, keine Schätzung', () => {
    const mitDatum = eingabe({
      geraet: geraet({ betriebsstatus: 'ausgemustert', ausgemustertAm: '2026-11-25T09:00:00.000Z', ausgemustertGrund: 'Gerät verschrottet' }),
      aufbewahrungJahre: 10,
    });
    expect(stand(mitDatum, '2026-11-26')).toMatchObject({ ausgemustertAm: '2026-11-25', aufbewahrungBis: '2036-11-25' });
    const bestand = eingabe({
      geraet: geraet({ betriebsstatus: 'ausgemustert', ausgemustertAm: null, ausgemustertGrund: 'Ausgemustert vor Inkrement 4 (Bestand, Zeitpunkt unbekannt)' }),
      aufbewahrungJahre: 1,
    });
    expect(stand(bestand, '2026-11-26')).toMatchObject({ betriebsstatus: 'ausgemustert', ausgemustertAm: null, aufbewahrungBis: 'unbegrenzt' });
  });
});

describe('Katalog-Entwurf und Gruppe', () => {
  it('Schlüssel ohne freigegebenen Eintrag → Entwurf', () => {
    const e = eingabe({ pruefarten: [pruefart({ katalogSchluessel: 'flurfoerderzeug.wiederkehrend' })] });
    const s = stand(e, HEUTE);
    expect(s.pruefarten[0].katalogEntwurf).toBe(true);
    expect(s.geraetegruppeLabel).toBe('Flurförderzeug');
  });
});

describe('stichtagGueltig', () => {
  it('Grenzen', () => {
    expect(stichtagGueltig(HEUTE, HEUTE)).toEqual({ ok: true });
    expect(stichtagGueltig('2026-12-02', HEUTE).ok).toBe(false);
    expect(stichtagGueltig('2016-12-01', HEUTE)).toEqual({ ok: true });
    expect(stichtagGueltig('2016-11-30', HEUTE).ok).toBe(false);
    expect(stichtagGueltig('2026-02-30', HEUTE).ok).toBe(false);
    expect(stichtagGueltig('heute', HEUTE).ok).toBe(false);
  });
});

describe('Regression F-67 Nr. 7: Stichtag heute = Geräteliste', () => {
  it('alle Demo-Geräte', async () => {
    const repo = erzeugeDemoRepository(HEUTE);
    const sitzung = (await sitzungFuerDemoRolle(repo, 'sifa'))!;
    const liste = await listeGeraete(sitzung, repo, HEUTE);
    const org = sitzung.organisation.id;
    const [geraete, pruefarten, nachweise, anlaesse, maengel, ereignisse, bereiche, katalog] = await Promise.all([
      repo.listeGeraete(org),
      repo.listePruefarten(org),
      repo.listeNachweise(org),
      repo.listeAnlaesse(org),
      repo.listeMaengel(org),
      repo.listeEreignisse(org),
      repo.listeBereiche(org),
      repo.listeKatalog(),
    ]);
    expect(liste.length).toBe(geraete.length);
    for (const eintrag of liste) {
      const g = geraete.find((x) => x.id === eintrag.geraet.id)!;
      const s = stand(
        {
          geraet: g,
          pruefarten: pruefarten.filter((p) => p.geraetId === g.id),
          nachweise: nachweise.filter((n) => n.geraetId === g.id),
          anlaesse: anlaesse.filter((a) => a.geraetId === g.id),
          maengel: maengel.filter((m) => m.geraetId === g.id),
          ereignisse: ereignisse.filter((x) => x.geraetId === g.id),
          bereiche,
          katalog,
          gruppen: [],
          namen: {},
          aufbewahrungJahre: null,
        },
        HEUTE,
      );
      expect({ inv: g.inventarnummer, status: s.gesamtStatus, faellig: s.naechsteFaelligkeit }).toEqual({
        inv: g.inventarnummer,
        status: eintrag.gesamtStatus,
        faellig: eintrag.naechsteFaelligkeit,
      });
      const proPruefart = Object.fromEntries(s.pruefarten.map((p) => [p.pruefartId, p.status.status]));
      expect(proPruefart).toEqual(Object.fromEntries(eintrag.pruefarten.map((p) => [p.id, p.status])));
      expect(s.bereichAmStichtag).toBeNull();
    }
  });
});
