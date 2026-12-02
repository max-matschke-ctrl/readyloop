// BE-48: Empfängerplan der Sofortmeldung (F-75, Q-94). Fixture wie BE-22: Lager, Produktion (Sifa in Kopie aus), Verwaltung (ohne VER).
import { describe, expect, it } from 'vitest';
import { standardEinstellung } from '@/domain/erinnerungen';
import { mangelSofortSchluessel, planeMangelSofort, type LaufMitglied, type MangelSofortEingabe } from '@/domain/mangel-sofort';
import type { Bereich, ErinnerungEinstellung } from '@/domain/types';

const ORG = 'org-1';
const m = (benutzerId: string, rolle: LaufMitglied['rolle'], bereichIds: string[] = []): LaufMitglied => ({
  benutzerId,
  name: `Name ${benutzerId}`,
  email: `${benutzerId}@example.org`,
  rolle,
  bereichIds,
});
const VER_L = m('u-ver-l', 'verantwortlicher', ['lager']);
const VER_P = m('u-ver-p', 'verantwortlicher', ['prod']);
const SIF = m('u-sif', 'sifa');
const A1 = m('u-a1', 'admin');
const A2 = m('u-a2', 'admin');
const MA = m('u-ma', 'mitarbeiter');
const PRF = m('u-prf', 'pruefer');
const ALLE = [VER_L, VER_P, SIF, A1, A2, MA, PRF];

const bereich = (id: string, name: string): Bereich => ({ id, organisationId: ORG, standortId: 's-1', name, einsatzort: 'innen' }) as unknown as Bereich;
const BEREICHE = { lager: bereich('lager', 'Lager'), prod: bereich('prod', 'Produktion'), verw: bereich('verw', 'Verwaltung') };
const PROD_EINSTELLUNG: ErinnerungEinstellung = { ...standardEinstellung(ORG, 'prod'), sifaInKopie: false, standard: false };

function eingabe(b: keyof typeof BEREICHE, extra: Partial<MangelSofortEingabe> & { melder?: string } = {}): MangelSofortEingabe {
  const { melder = MA.benutzerId, ...rest } = extra;
  return {
    organisation: { id: ORG, name: 'Elbtal Fördertechnik GmbH' } as MangelSofortEingabe['organisation'],
    mangel: { id: 'mg-1', geraetId: 'g-1', geraetPruefartId: null, schwere: 'gefaehrlich', status: 'offen', erfasstVon: melder, erfasstAm: '2026-12-01T08:14:00.000Z' },
    melderRolle: 'mitarbeiter',
    geraet: { id: 'g-1', bezeichnung: 'Elektro-Hubwagen', inventarnummer: 'L-002', bereichId: b, betriebsstatus: 'in_betrieb' },
    bereich: BEREICHE[b],
    pruefartBezeichnung: null,
    einstellung: b === 'prod' ? PROD_EINSTELLUNG : null,
    mitglieder: ALLE,
    bisherigeErfolgreich: [],
    ...rest,
  };
}
const kurz = (e: MangelSofortEingabe) => planeMangelSofort(e).map((x) => `${x.empfaenger.benutzerId}:${x.rolle}${x.hinweis ? '!' : ''}`);

describe('planeMangelSofort (F-75)', () => {
  it('Lager, Melder MA → VER Lager zuständig, SIF Kopie, Schlüssel mangel:{m}:{ver}', () => {
    const plan = planeMangelSofort(eingabe('lager'));
    expect(plan.map((p) => [p.empfaenger.benutzerId, p.rolle, p.hinweis])).toEqual([
      ['u-sif', 'kopie', null],
      ['u-ver-l', 'zustaendig', null],
    ]);
    expect(plan[1].schluessel).toBe('mangel:mg-1:u-ver-l');
    expect(plan[1].schluessel).toBe(mangelSofortSchluessel('mg-1', 'u-ver-l'));
    expect(plan[1].empfaenger).toEqual({ benutzerId: 'u-ver-l', email: 'u-ver-l@example.org', rolle: 'verantwortlicher' });
  });
  it('Produktion (sifaInKopie = false) → nur VER Produktion', () => {
    expect(kurz(eingabe('prod'))).toEqual(['u-ver-p:zustaendig']);
  });
  it('Verwaltung → SIF zuständig mit Hinweis „Bereich ohne Verantwortlichen“', () => {
    const plan = planeMangelSofort(eingabe('verw'));
    expect(plan).toHaveLength(1);
    expect(plan[0]).toMatchObject({ rolle: 'zustaendig', hinweis: 'Bereich ohne Verantwortlichen', empfaenger: { benutzerId: 'u-sif' } });
  });
  it('Verwaltung ohne aktive SIF → ADM-Auswahl bzw. alle ADM', () => {
    const ohneSif = ALLE.filter((x) => x !== SIF);
    expect(kurz(eingabe('verw', { mitglieder: ohneSif }))).toEqual(['u-a1:zustaendig!', 'u-a2:zustaendig!']);
    const auswahl = { ...standardEinstellung(ORG, 'verw'), adminEmpfaengerIds: ['u-a2'], standard: false };
    expect(kurz(eingabe('verw', { mitglieder: ohneSif, einstellung: auswahl }))).toEqual(['u-a2:zustaendig!']);
    // Auswahl nicht mehr aktiv → alle
    const veraltet = { ...auswahl, adminEmpfaengerIds: ['u-weg'] };
    expect(kurz(eingabe('verw', { mitglieder: ohneSif, einstellung: veraltet }))).toEqual(['u-a1:zustaendig!', 'u-a2:zustaendig!']);
  });
  it('Melder = VER Lager → nur SIF (Q-94)', () => {
    expect(kurz(eingabe('lager', { melder: VER_L.benutzerId, melderRolle: 'verantwortlicher' }))).toEqual(['u-sif:kopie']);
  });
  it('Melder = VER Produktion in Produktion → keine Mail', () => {
    expect(planeMangelSofort(eingabe('prod', { melder: VER_P.benutzerId }))).toEqual([]);
  });
  it('deaktivierte (nicht übergeben) und ohne E-Mail werden ausgelassen', () => {
    expect(kurz(eingabe('lager', { mitglieder: ALLE.filter((x) => x !== VER_L) }))).toEqual(['u-sif:zustaendig!']);
    expect(kurz(eingabe('lager', { mitglieder: ALLE.map((x) => (x === SIF ? { ...x, email: ' ' } : x)) }))).toEqual(['u-ver-l:zustaendig']);
  });
  it('bisherigeErfolgreich enthält Schlüssel → dieser Empfänger fehlt', () => {
    expect(kurz(eingabe('lager', { bisherigeErfolgreich: ['mangel:mg-1:u-ver-l'] }))).toEqual(['u-sif:kopie']);
  });
  it('erheblich, behoben, ausgemustert → []', () => {
    const basis = eingabe('lager');
    expect(planeMangelSofort({ ...basis, mangel: { ...basis.mangel, schwere: 'erheblich' } })).toEqual([]);
    expect(planeMangelSofort({ ...basis, mangel: { ...basis.mangel, schwere: 'gering' } })).toEqual([]);
    expect(planeMangelSofort({ ...basis, mangel: { ...basis.mangel, status: 'behoben' } })).toEqual([]);
    expect(planeMangelSofort({ ...basis, geraet: { ...basis.geraet, betriebsstatus: 'ausgemustert' } })).toEqual([]);
  });
  it('in_bearbeitung und außer Betrieb lösen weiter aus', () => {
    const basis = eingabe('lager');
    expect(planeMangelSofort({ ...basis, mangel: { ...basis.mangel, status: 'in_bearbeitung' } })).toHaveLength(2);
    expect(planeMangelSofort({ ...basis, geraet: { ...basis.geraet, betriebsstatus: 'ausser_betrieb' } })).toHaveLength(2);
  });
  it('zuständig und in Kopie → eine Mail als zuständig', () => {
    const sifAuchVer = { ...SIF, rolle: 'verantwortlicher' as const, bereichIds: ['lager'] };
    expect(kurz(eingabe('lager', { mitglieder: [sifAuchVer, m('u-sif2', 'sifa')] }))).toEqual(['u-sif:zustaendig', 'u-sif2:kopie']);
  });
  it('deterministisch bei vertauschter Eingabe', () => {
    const a = planeMangelSofort(eingabe('lager'));
    const b = planeMangelSofort(eingabe('lager', { mitglieder: [...ALLE].reverse() }));
    expect(b).toEqual(a);
    expect(planeMangelSofort(eingabe('verw', { mitglieder: [...ALLE].reverse().filter((x) => x !== SIF) }))).toEqual(
      planeMangelSofort(eingabe('verw', { mitglieder: ALLE.filter((x) => x !== SIF) })),
    );
  });
});
