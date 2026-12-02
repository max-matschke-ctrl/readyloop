// BE-49: Sofortversand gefährlicher Mangel (F-74–F-78, US-60, US-61, US-68) gegen Demo-System-Repository und Vorschau-Adapter.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MANGEL_SOFORT_MAX_STUNDE, POSTEN_IN_SUMME_LABEL, type Mangel, type MangelSchwere, type Sitzung } from '@/domain/types';
import { sitzungFuerDemoRolle } from '@/server/dienste';
import { listeMailProtokoll } from '@/server/dienste-erinnerungen';
import { fuehreErinnerungslaufAus } from '@/server/erinnerungen/lauf';
import { sendeMangelSofort } from '@/server/erinnerungen/mangel-sofort';
import type { MailAdapter, MailSendeErgebnis } from '@/server/mail/types';
import { leereVorschau, listeVorschauMails, vorschauAdapter } from '@/server/mail/vorschau';
import { DEMO_BENUTZER_IDS, DEMO_ORG2_ID, DEMO_ORG_ID } from '@/server/repo/demo/daten';
import { demoStandVon, erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';
import { DemoSystemRepository } from '@/server/repo/demo/system-repository';
import type { DemoStand } from '@/server/repo/demo/daten';

const HEUTE = '2026-11-30'; // Montag
const JETZT = new Date('2026-11-30T08:14:00Z');
const B = DEMO_BENUTZER_IDS;
const PERSONEN = ['Katrin Vogel', 'Jens Hartmann', 'Marco Lindner', 'Sabine Krüger', 'Tobias Berger', 'Jonas Richter', 'Aylin Demir'];
const BESCHREIBUNG = 'Seil angerissen – Hans Beispiel informiert';
const sofort = async () => undefined;

let repo: DemoRepository;
let stand: DemoStand;
let system: DemoSystemRepository;
let zaehler = 0;

beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
  stand = demoStandVon(repo);
  system = new DemoSystemRepository(stand);
  leereVorschau();
  vi.stubEnv('MAIL_ABMELDE_SECRET', 'x'.repeat(40));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

function geraet(inv: string) {
  return stand.geraete.find((g) => g.inventarnummer === inv && g.organisationId === DEMO_ORG_ID)!;
}

/** Mangel direkt im Demo-Stand (wie nach erfolgreichem mangelMelden/mangelErfassen). */
function neuerMangel(inv: string, erfasstVon: string, schwere: MangelSchwere = 'gefaehrlich', erfasstAm = JETZT.toISOString()): Mangel {
  zaehler += 1;
  const m: Mangel = {
    id: `00000000-0000-4000-9000-${String(zaehler).padStart(12, '0')}`,
    organisationId: DEMO_ORG_ID,
    geraetId: geraet(inv).id,
    geraetPruefartId: null,
    nachweisId: null,
    beschreibung: BESCHREIBUNG,
    schwere,
    termin: HEUTE,
    status: 'offen',
    verantwortlichId: null,
    erfasstVon,
    erfasstVonName: 'Jonas Richter',
    erfasstAm,
    kenntnisVon: null,
    kenntnisVonName: null,
    kenntnisAm: null,
    behobenAm: null,
    behobenDurch: null,
    behebung: null,
    behebungErfasstVon: null,
    behebungErfasstVonName: null,
    behebungErfasstAm: null,
  };
  stand.maengel.push(m);
  // wie Trigger mangel_erfasst_rolle bzw. DemoRepository.erfasseMangel: Rolle zum Meldezeitpunkt
  const rolle = stand.mitgliedschaften.find((x) => x.organisationId === DEMO_ORG_ID && x.benutzerId === erfasstVon)?.rolle;
  if (rolle) stand.melderRollen = { ...stand.melderRollen, [m.id]: rolle };
  return m;
}

const senden = (mangel: Mangel, extra: Partial<Parameters<typeof sendeMangelSofort>[2]> = {}, adapter: MailAdapter | null = vorschauAdapter()) =>
  sendeMangelSofort(system, adapter, { organisationId: DEMO_ORG_ID, mangelId: mangel.id, melderBenutzerId: mangel.erfasstVon, jetzt: JETZT, heute: HEUTE, warte: sofort, ...extra });

const sofortVersaende = () => stand.mailVersand.filter((v) => v.art === 'mangel_sofort');
const empfaengerVon = (mangel: Mangel) =>
  stand.erinnerungPosten
    .filter((p) => p.art === 'mangel_sofort' && p.schluessel.startsWith(`mangel:${mangel.id}:`))
    .map((p) => `${p.empfaengerBenutzerId}:${p.rolle}`)
    .sort();
const sitzung = async (rolle: 'admin' | 'sifa'): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;

function fehlerAdapter(anzahl: { n: number }): MailAdapter {
  return {
    modus: 'resend',
    async senden(): Promise<MailSendeErgebnis> {
      anzahl.n += 1;
      return { ok: false, fehlerCode: 'anbieter_fehler', wiederholbar: true };
    },
  };
}

describe('US-60: Empfänger und Versand', () => {
  it('Jonas meldet an L-002 (Lager) → Marco zuständig, Jens zur Kenntnis; Protokoll mit zwei Sofortmeldungen', async () => {
    const m = neuerMangel('L-002', B.jonas);
    expect(await senden(m)).toEqual({ mails: 2, fehler: 0, uebersprungen: 0, limit: false });
    expect(empfaengerVon(m)).toEqual([`${B.jens}:kopie`, `${B.marco}:zustaendig`].sort());
    const mails = listeVorschauMails(DEMO_ORG_ID);
    expect(mails).toHaveLength(2);
    for (const mail of mails) {
      expect(mail.art).toBe('mangel_sofort');
      expect(mail.betreff).toBe('Readyloop · Elbtal Fördertechnik GmbH: Gefährlicher Mangel – Elektro-Hubwagen nicht verwenden');
      expect(mail.text).toContain(`/maengel/${m.id}`);
      expect(mail.listUnsubscribe).toBeNull();
    }
    const marco = mails.find((x) => x.an === stand.benutzer.find((b) => b.id === B.marco)!.email)!;
    expect(marco.text).toMatch(/Rolle: +Sie sind zuständig/);
    const jens = mails.find((x) => x.an === stand.benutzer.find((b) => b.id === B.jens)!.email)!;
    expect(jens.text).toMatch(/Rolle: +Zur Kenntnis/);

    const versaende = sofortVersaende();
    expect(versaende.map((v) => [v.status, v.laufId, v.laufDatum, v.versuche])).toEqual([
      ['vorschau', null, HEUTE, 1],
      ['vorschau', null, HEUTE, 1],
    ]);
    const seite = await listeMailProtokoll(await sitzung('sifa'), repo, HEUTE, { art: 'mangel_sofort' }, 'vorschau');
    expect(seite.gesamt).toBe(2);
    for (const e of seite.eintraege) {
      expect(e.empfaenger?.name).toMatch(/Marco Lindner|Jens Hartmann/);
      expect(e.posten).toHaveLength(1);
      expect(e.posten[0]).toMatchObject({ stufe: 'gefaehrlich', stufeLabel: 'Gefährlicher Mangel', faelligAm: HEUTE, inSumme: false, bereichName: 'Lager' });
    }
    expect(JSON.stringify(seite)).not.toContain('Jonas');
  });

  it('US-61: Mails ohne Namen und ohne Beschreibung; gemeldet von: Mitarbeiter/in', async () => {
    await senden(neuerMangel('L-002', B.jonas));
    for (const mail of listeVorschauMails(DEMO_ORG_ID)) {
      for (const teil of [mail.betreff, mail.text, mail.html]) {
        for (const n of PERSONEN) expect(teil).not.toContain(n);
        expect(teil).not.toContain('Seil angerissen');
      }
      for (const teil of [mail.text, mail.html]) expect(teil).toMatch(/gemeldet von:\s+Mitarbeiter\/in/i);
    }
  });

  it('Produktion (Sifa in Kopie aus) → nur Sabine', async () => {
    const m = neuerMangel('P-001', B.jonas);
    await senden(m);
    expect(empfaengerVon(m)).toEqual([`${B.sabine}:zustaendig`]);
  });

  it('Verwaltung (kein VER) → Sifa zuständig mit Hinweis „Bereich ohne Verantwortlichen“', async () => {
    const m = neuerMangel('V-001', B.jonas);
    await senden(m);
    expect(empfaengerVon(m)).toEqual([`${B.jens}:zustaendig`]);
    expect(listeVorschauMails(DEMO_ORG_ID)[0].text).toContain('Sie sind zuständig · Bereich ohne Verantwortlichen');
  });

  it('Marco erfasst selbst in Lager → nur die Sifa; Meldung als Verantwortliche/r', async () => {
    const m = neuerMangel('L-002', B.marco);
    await senden(m);
    expect(empfaengerVon(m)).toEqual([`${B.jens}:kopie`]);
    expect(listeVorschauMails(DEMO_ORG_ID)[0].text).toMatch(/Gemeldet von: +Verantwortliche\/r/);
  });

  it('F-76: Rolle zum Meldezeitpunkt, nicht die heutige; ohne Mitgliedschaft trotzdem versendet („Mitglied des Betriebs“)', async () => {
    const m = neuerMangel('L-002', B.marco);
    const ms = stand.mitgliedschaften.find((x) => x.organisationId === DEMO_ORG_ID && x.benutzerId === B.marco)!;
    const alt = ms.rolle;
    ms.rolle = 'pruefer';
    try {
      await senden(m);
    } finally {
      ms.rolle = alt;
    }
    expect(listeVorschauMails(DEMO_ORG_ID)[0].text).toMatch(/Gemeldet von: +Verantwortliche\/r/);

    const ohne = neuerMangel('V-001', '00000000-0000-4000-8000-0000000000ff');
    await senden(ohne);
    expect(empfaengerVon(ohne)).toEqual([`${B.jens}:zustaendig`]);
    expect(listeVorschauMails(DEMO_ORG_ID)[0].text).toMatch(/Gemeldet von: +Mitglied des Betriebs/);
  });

  it('erheblich oder gering → keine Sofortmail', async () => {
    expect((await senden(neuerMangel('L-002', B.jonas, 'erheblich'))).mails).toBe(0);
    expect((await senden(neuerMangel('L-002', B.jonas, 'gering'))).mails).toBe(0);
    expect(sofortVersaende()).toHaveLength(0);
  });

  it('Doppel-Auslösung (gleichzeitig und nacheinander) → je Empfänger genau ein Versand', async () => {
    const m = neuerMangel('L-002', B.jonas);
    const [a, b] = await Promise.all([senden(m), senden(m)]);
    expect(a.mails + b.mails).toBe(2);
    expect(a.uebersprungen + b.uebersprungen).toBe(2);
    expect(await senden(m)).toEqual({ mails: 0, fehler: 0, uebersprungen: 0, limit: false }); // Plan ohne Empfänger
    expect(sofortVersaende()).toHaveLength(2);
    expect(listeVorschauMails(DEMO_ORG_ID)).toHaveLength(2);
  });

  it('Modus aus (Adapter null) → nichts, kein Protokolleintrag', async () => {
    expect(await senden(neuerMangel('L-002', B.jonas), {}, null)).toEqual({ mails: 0, fehler: 0, uebersprungen: 0, limit: false });
    expect(sofortVersaende()).toHaveLength(0);
  });

  it('behoben oder Gerät ausgemustert → nichts', async () => {
    const m = neuerMangel('L-002', B.jonas);
    m.status = 'behoben';
    expect((await senden(m)).mails).toBe(0);
    const m2 = neuerMangel('L-003', B.jonas);
    geraet('L-003').betriebsstatus = 'ausgemustert';
    expect((await senden(m2)).mails).toBe(0);
    expect(sofortVersaende()).toHaveLength(0);
  });

  it('Trockenlauf → Vorschau ohne Datensätze', async () => {
    const r = await senden(neuerMangel('L-002', B.jonas), { trockenlauf: true });
    expect(r.mails).toBe(2);
    expect(listeVorschauMails(DEMO_ORG_ID)).toHaveLength(2);
    expect(sofortVersaende()).toHaveLength(0);
  });
});

describe('US-61: Schutz gegen fremde Auslöser', () => {
  it('fremde Organisation oder fremder Erfasser → kein Versand', async () => {
    const m = neuerMangel('L-002', B.jonas);
    expect((await senden(m, { organisationId: DEMO_ORG2_ID })).mails).toBe(0);
    expect((await senden(m, { melderBenutzerId: B.marco })).mails).toBe(0);
    expect((await senden(m, { mangelId: 'unbekannt' })).mails).toBe(0);
    expect(sofortVersaende()).toHaveLength(0);
  });

  it('31. Sofort-Versand in der Stunde → limit, Nachholung im nächsten Lauf', async () => {
    for (let i = 0; i < MANGEL_SOFORT_MAX_STUNDE / 2; i += 1) await senden(neuerMangel('L-002', B.jonas, 'gefaehrlich', new Date(JETZT.getTime() - 60_000).toISOString()));
    expect(sofortVersaende()).toHaveLength(MANGEL_SOFORT_MAX_STUNDE);
    const m = neuerMangel('L-002', B.jonas);
    expect(await senden(m)).toEqual({ mails: 0, fehler: 0, uebersprungen: 0, limit: true });
    expect(empfaengerVon(m)).toEqual([]);
    // Nächster Lauf (1 Tag später) holt nach.
    const morgen = new Date(JETZT.getTime() + 24 * 3600_000);
    await fuehreErinnerungslaufAus(system, vorschauAdapter(), { heute: '2026-12-01', jetzt: morgen, ausloeser: 'manuell', organisationIds: [DEMO_ORG_ID], warte: sofort });
    expect(empfaengerVon(m)).toEqual([`${B.jens}:kopie`, `${B.marco}:zustaendig`].sort());
  });
});

describe('Fehler und Nachholung (Q-96)', () => {
  it('Adapter liefert zweimal anbieter_fehler → fehler (2 Versuche, 1 Wartezeit); Lauf holt genau einmal nach', async () => {
    const m = neuerMangel('L-002', B.jonas);
    const anzahl = { n: 0 };
    const wartezeiten: number[] = [];
    const r = await senden(m, { warte: async (ms) => void wartezeiten.push(ms) }, fehlerAdapter(anzahl));
    expect(r).toEqual({ mails: 0, fehler: 2, uebersprungen: 0, limit: false });
    expect(anzahl.n).toBe(4); // 2 Empfänger × 2 Versuche
    expect(wartezeiten).toEqual([1000, 1000]);
    expect(sofortVersaende().map((v) => [v.status, v.versuche, v.fehlerCode])).toEqual([
      ['fehler', 2, 'anbieter_fehler'],
      ['fehler', 2, 'anbieter_fehler'],
    ]);

    const lauf = (jetzt: Date) =>
      fuehreErinnerungslaufAus(system, vorschauAdapter(), { heute: HEUTE, jetzt, ausloeser: 'manuell', erzwingen: true, organisationIds: [DEMO_ORG_ID], warte: sofort });
    await lauf(new Date(JETZT.getTime() + 3600_000));
    const nachgeholt = sofortVersaende().filter((v) => v.status === 'vorschau');
    expect(nachgeholt).toHaveLength(2);
    await lauf(new Date(JETZT.getTime() + 2 * 3600_000));
    expect(sofortVersaende().filter((v) => v.status === 'vorschau')).toHaveLength(2);
    expect(listeVorschauMails(DEMO_ORG_ID).filter((x) => x.art === 'mangel_sofort')).toHaveLength(2);
  });

  it('Nachholung nur ≤ 7 Tage, offen, nicht ausgemustert; Lauf ohne Melder-Prüfung', async () => {
    const alt = neuerMangel('L-002', B.jonas, 'gefaehrlich', '2026-11-22T08:00:00.000Z'); // 8 Tage
    const grenze = neuerMangel('L-002', B.jonas, 'gefaehrlich', '2026-11-23T08:00:00.000Z'); // 7 Tage
    const behoben = neuerMangel('L-002', B.jonas);
    behoben.status = 'behoben';
    const inArbeit = neuerMangel('P-001', B.jonas);
    inArbeit.status = 'in_bearbeitung';
    expect(await system.offeneGefaehrlicheMaengel(DEMO_ORG_ID, '2026-11-23')).toEqual([grenze.id, inArbeit.id]);
    expect(await system.offeneGefaehrlicheMaengel(DEMO_ORG2_ID, '2026-11-23')).toEqual([]);
    await fuehreErinnerungslaufAus(system, vorschauAdapter(), { heute: HEUTE, jetzt: JETZT, ausloeser: 'manuell', organisationIds: [DEMO_ORG_ID], warte: sofort });
    expect(empfaengerVon(alt)).toEqual([]);
    expect(empfaengerVon(grenze)).toHaveLength(2);
    expect(empfaengerVon(inArbeit)).toEqual([`${B.sabine}:zustaendig`]);
  });

  it('Lauf-Start: hängende Sofort-Versände > 15 Min. → fehler/abgebrochen, jüngere bleiben', async () => {
    const m1 = neuerMangel('L-002', B.jonas);
    const m2 = neuerMangel('P-001', B.jonas);
    const reserviere = async (m: Mangel, erstelltAm: string) => {
      const daten = (await system.holeMangelSofortDaten(DEMO_ORG_ID, m.id, HEUTE))!;
      const empf = m.geraetId === geraet('L-002').id ? B.marco : B.sabine;
      const id = `00000000-0000-4000-a000-${String((zaehler += 1)).padStart(12, '0')}`;
      return system.reserviereMangelSofort({
        versand: { id, organisationId: DEMO_ORG_ID, laufId: null, laufDatum: HEUTE, art: 'mangel_sofort', empfaengerBenutzerId: empf, status: 'vorbereitet', versuche: 0, anbieterId: null, fehlerCode: null, postenAnzahl: 1, erstelltAm, versendetAm: null, statusAm: erstelltAm },
        posten: [{ id: `${id.slice(0, -1)}1`, organisationId: DEMO_ORG_ID, versandId: id, schluessel: `mangel:${m.id}:${empf}`, art: 'mangel_sofort', stufe: 'gefaehrlich', geraetId: daten.geraet.id, geraetPruefartId: null, bereichId: daten.bereich.id, bezugDatum: HEUTE, rolle: 'zustaendig', empfaengerBenutzerId: empf, inSumme: false, erstelltAm }],
      });
    };
    expect(await reserviere(m1, new Date(JETZT.getTime() - 20 * 60_000).toISOString())).toBe('ok');
    expect(await reserviere(m2, new Date(JETZT.getTime() - 5 * 60_000).toISOString())).toBe('ok');
    expect(await reserviere(m1, JETZT.toISOString())).toBe('bereits');
    await system.starteLauf({ laufDatum: HEUTE, ausloeser: 'manuell', erzwingen: true, jetzt: JETZT.toISOString() });
    expect(sofortVersaende().map((v) => [v.status, v.fehlerCode])).toEqual([
      ['fehler', 'abgebrochen'],
      ['vorbereitet', null],
    ]);
    // Nach fehler ist der Schlüssel wieder frei.
    expect(await reserviere(m1, JETZT.toISOString())).toBe('ok');
  });

  it('Sofort-Versand am selben Tag blockiert die Sammelmail nicht (partieller Unique-Index)', async () => {
    await senden(neuerMangel('L-002', B.jonas));
    const r = await fuehreErinnerungslaufAus(system, vorschauAdapter(), { heute: HEUTE, jetzt: JETZT, ausloeser: 'manuell', organisationIds: [DEMO_ORG_ID], warte: sofort });
    expect(r.status).toBe('fertig');
    const marcoHeute = stand.mailVersand.filter((v) => v.empfaengerBenutzerId === B.marco && v.laufDatum === HEUTE);
    expect(marcoHeute.map((v) => v.art).sort()).toEqual(['frist_digest', 'mangel_sofort']);
  });
});

describe('US-68: Kennzeichen „in Summe genannt“ im Protokoll (Demo)', () => {
  it('Sammelmail mit 51 Posten: genau der 51. hat inSumme', async () => {
    const seite = await listeMailProtokoll(await sitzung('sifa'), repo, HEUTE, {}, 'vorschau');
    const gross = seite.eintraege.find((e) => e.postenAnzahl === 51)!;
    expect(gross).toBeDefined();
    expect(gross.empfaenger).toEqual({ name: 'Dr. Jens Hartmann', rolle: 'sifa' });
    expect(gross.posten).toHaveLength(51);
    expect(gross.posten.map((p, i) => (p.inSumme ? i : -1)).filter((i) => i >= 0)).toEqual([50]);
    expect(POSTEN_IN_SUMME_LABEL).toBe('in Summe genannt');
    expect(seite.eintraege.filter((e) => e !== gross).every((e) => e.posten.every((p) => !p.inSumme))).toBe(true);
  });
});
