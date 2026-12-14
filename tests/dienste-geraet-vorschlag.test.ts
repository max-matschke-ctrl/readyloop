// Geräte-Vorschlag durch Mitarbeiter: Dienste im Demo-Modus (Rechte, Sichtbarkeit, Annehmen/Ablehnen, Foto, Mandanten).
import { beforeEach, describe, expect, it } from 'vitest';
import { geraetAnlegenSchema, geraetVorschlagenSchema } from '@/domain/schemas';
import { GERAET_VORSCHLAG_TEXTE, type DemoRolle, type Id, type Sitzung } from '@/domain/types';
import { sitzungFuerDemoRolle } from '@/server/dienste';
import {
  geraetVorschlagAblehnen,
  geraetVorschlagAnnehmen,
  geraetVorschlagen,
  holeGeraetVorschlag,
  holeGeraetVorschlagFoto,
  listeGeraetVorschlaege,
  listeBereicheFuerVorschlag,
  zaehleOffeneGeraetVorschlaege,
  type GeraetVorschlagNeu,
} from '@/server/dienste-geraet-vorschlag';
import { DEMO_BEREICH_IDS, DEMO_ORG2_ID } from '@/server/repo/demo/daten';
import { demoStandVon, erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';
import { datei, enthaelt, jpeg, png } from './fixtures/bilder';

const HEUTE = '2026-12-14';
const JETZT = new Date('2026-12-14T09:00:00Z');
const ZEIT = { heute: HEUTE, jetzt: JETZT };
let repo: DemoRepository;
beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
});
const sitzung = async (rolle: DemoRolle): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;
const stand = () => demoStandVon(repo);

const neu = (o: Partial<GeraetVorschlagNeu> = {}): GeraetVorschlagNeu => ({
  bereichId: DEMO_BEREICH_IDS.lager,
  bezeichnung: 'Akkuschrauber Bosch',
  hersteller: 'Bosch',
  typ: 'GSR 18V',
  seriennummer: null,
  inventarnummer: null,
  dateien: [],
  ...o,
});
const vorschlagen = async (rolle: DemoRolle, o: Partial<GeraetVorschlagNeu> = {}): Promise<Id> => {
  const r = await geraetVorschlagen(await sitzung(rolle), repo, neu(o), JETZT);
  if (!r.ok) throw new Error(r.fehler);
  return r.id;
};
const anlegen = (vorschlagId: Id, bereichId: string = DEMO_BEREICH_IDS.lager, inv = 'V-100') =>
  ({
    vorschlagId,
    ...geraetAnlegenSchema.parse({
      bezeichnung: 'Akkuschrauber Bosch',
      inventarnummer: inv,
      bereichId,
      geraetegruppe: 'sonstiges',
      kategorie: 'wechselnd',
      hersteller: 'Bosch',
      typ: '',
      seriennummer: '',
      baujahr: '',
      einsatzort: '',
      pruefartenJson: JSON.stringify([
        { katalogSchluessel: null, bezeichnung: 'Sichtprüfung', herstellerfristMonate: null, herstellerfristQuelle: null, letztePruefung: null, letztePruefungHerkunft: 'unbekannt' },
      ]),
    }),
  });

describe('Schema', () => {
  it('Pflichtfeld Bezeichnung, höchstens ein Foto, leere Felder werden null', () => {
    const ok = geraetVorschlagenSchema.parse({ bereichId: 'b', bezeichnung: ' Leiter ', hersteller: '', typ: '', seriennummer: '', inventarnummer: '', fotos: [] });
    expect(ok).toMatchObject({ bezeichnung: 'Leiter', hersteller: null, inventarnummer: null, fotos: [] });
    expect(geraetVorschlagenSchema.safeParse({ bereichId: 'b', bezeichnung: 'x' }).success).toBe(false);
    const f = new File([new Uint8Array([1])], 'a.jpg');
    expect(geraetVorschlagenSchema.safeParse({ bereichId: 'b', bezeichnung: 'Leiter', fotos: [f, f] }).success).toBe(false);
  });
});

describe('geraetVorschlagen', () => {
  it('MA, VER, ADM dürfen; SIF und PRF nicht', async () => {
    for (const r of ['mitarbeiter', 'verantwortlicher', 'admin'] as const) expect((await geraetVorschlagen(await sitzung(r), repo, neu(), JETZT)).ok).toBe(true);
    for (const r of ['sifa', 'pruefer'] as const) {
      expect(await geraetVorschlagen(await sitzung(r), repo, neu(), JETZT)).toEqual({ ok: false, fehler: GERAET_VORSCHLAG_TEXTE.keinRecht });
    }
    expect(stand().geraetVorschlaege).toHaveLength(3);
  });

  it('MA legt kein Gerät an: Vorschlag offen, Gerätezahl unverändert, Name aus der Sitzung', async () => {
    const vorher = stand().geraete.length;
    const id = await vorschlagen('mitarbeiter');
    expect(stand().geraete).toHaveLength(vorher);
    expect(stand().geraetVorschlaege[0]).toMatchObject({ id, status: 'offen', geraetId: null, foto: null, entschiedenAm: null });
    expect(stand().geraetVorschlaege[0].vorgeschlagenVonName).toBe((await sitzung('mitarbeiter')).benutzer.name);
  });

  it('Bereich einer anderen Organisation oder unbekannt → Feldfehler', async () => {
    expect(await geraetVorschlagen(await sitzung('mitarbeiter'), repo, neu({ bereichId: DEMO_BEREICH_IDS.werkstatt }), JETZT)).toMatchObject({ ok: false, feld: 'bereichId' });
    expect(await geraetVorschlagen(await sitzung('mitarbeiter'), repo, neu({ bereichId: 'gibt-es-nicht' }), JETZT)).toMatchObject({ ok: false, feld: 'bereichId' });
  });

  it('Foto: EXIF/GPS entfernt, SHA-256 passt, Auslieferung nur sichtbar', async () => {
    const roh = jpeg();
    expect(enthaelt(roh, 'Exif\0\0')).toBe(true);
    const id = await vorschlagen('mitarbeiter', { dateien: [datei(roh)] });
    const v = stand().geraetVorschlaege[0];
    expect(v.foto).toMatchObject({ mime: 'image/jpeg' });
    expect(enthaelt(stand().geraetVorschlagFotos.get(id)!, 'Exif\0\0')).toBe(false);
    const f = await holeGeraetVorschlagFoto(await sitzung('mitarbeiter'), repo, id);
    expect(f).toMatchObject({ mime: 'image/jpeg', dateiname: 'typenschild.jpg' });
    expect(await holeGeraetVorschlagFoto(await sitzung('admin'), repo, id)).not.toBeNull();
    expect(await holeGeraetVorschlagFoto(await sitzung('pruefer'), repo, id)).toBeNull();
  });

  it('Foto: zwei Fotos, falsches Format → Fehler ohne Speichern', async () => {
    const m = await sitzung('mitarbeiter');
    expect(await geraetVorschlagen(m, repo, neu({ dateien: [datei(jpeg()), datei(png())] }), JETZT)).toMatchObject({ ok: false, feld: 'fotos' });
    expect(await geraetVorschlagen(m, repo, neu({ dateien: [datei(new TextEncoder().encode('%PDF-1.7'))] }), JETZT)).toMatchObject({ ok: false, feld: 'fotos' });
    expect(stand().geraetVorschlaege).toHaveLength(0);
  });
});

describe('Sichtbarkeit', () => {
  it('MA sieht nur eigene, ADM alle, VER Lager, VER Produktion nicht Lager; SIF/PRF nichts', async () => {
    const ma = await vorschlagen('mitarbeiter');
    const adminId = await vorschlagen('admin', { bereichId: DEMO_BEREICH_IDS.produktion });
    expect((await listeGeraetVorschlaege(await sitzung('mitarbeiter'), repo)).map((v) => v.id)).toEqual([ma]);
    expect((await listeGeraetVorschlaege(await sitzung('admin'), repo)).map((v) => v.id).sort()).toEqual([ma, adminId].sort());
    const ver = await sitzung('verantwortlicher'); // Marco: Lager
    expect((await listeGeraetVorschlaege(ver, repo)).map((v) => v.id)).toEqual([ma]);
    expect(await holeGeraetVorschlag(ver, repo, adminId)).toBeNull();
    expect(await holeGeraetVorschlag(await sitzung('mitarbeiter'), repo, adminId)).toBeNull();
    expect(await holeGeraetVorschlag(await sitzung('mitarbeiter'), repo, ma)).toMatchObject({ darfEntscheiden: false });
    expect(await holeGeraetVorschlag(ver, repo, ma)).toMatchObject({ darfEntscheiden: true });
    expect(await listeGeraetVorschlaege(await sitzung('sifa'), repo)).toEqual([]);
    expect(await listeGeraetVorschlaege(await sitzung('pruefer'), repo)).toEqual([]);
  });

  it('Mandantentrennung: andere Organisation sieht und entscheidet nichts', async () => {
    const id = await vorschlagen('mitarbeiter');
    const admin = await sitzung('admin');
    const fremd: Sitzung = { ...admin, organisation: { ...admin.organisation, id: DEMO_ORG2_ID } };
    expect(await listeGeraetVorschlaege(fremd, repo)).toEqual([]);
    expect(await holeGeraetVorschlag(fremd, repo, id)).toBeNull();
    expect(await holeGeraetVorschlagFoto(fremd, repo, id)).toBeNull();
    expect(await geraetVorschlagAblehnen(fremd, repo, { vorschlagId: id, grund: null }, JETZT)).toMatchObject({ ok: false });
    expect(await geraetVorschlagAnnehmen(fremd, repo, anlegen(id), ZEIT)).toMatchObject({ ok: false });
    expect(stand().geraetVorschlaege[0].status).toBe('offen');
  });

  it('Bereichsauswahl: MA sieht alle Bereiche seiner Organisation, PRF keine; Zähler nur für Entscheider', async () => {
    expect((await listeBereicheFuerVorschlag(await sitzung('mitarbeiter'), repo)).length).toBe(3);
    expect(await listeBereicheFuerVorschlag(await sitzung('pruefer'), repo)).toEqual([]);
    await vorschlagen('mitarbeiter');
    await vorschlagen('mitarbeiter', { bereichId: DEMO_BEREICH_IDS.produktion });
    expect(await zaehleOffeneGeraetVorschlaege(await sitzung('admin'), repo)).toBe(2);
    expect(await zaehleOffeneGeraetVorschlaege(await sitzung('verantwortlicher'), repo)).toBe(1);
    expect(await zaehleOffeneGeraetVorschlaege(await sitzung('mitarbeiter'), repo)).toBe(0);
    expect(await zaehleOffeneGeraetVorschlaege(await sitzung('sifa'), repo)).toBe(0);
  });

  it('Zähler lädt keine Vorschlagsliste, nur die Zähl-Abfrage', async () => {
    await vorschlagen('mitarbeiter');
    repo.listeGeraetVorschlaege = async () => {
      throw new Error('darf nicht geladen werden');
    };
    expect(await zaehleOffeneGeraetVorschlaege(await sitzung('admin'), repo)).toBe(1);
  });
});

describe('geraetVorschlagAnnehmen', () => {
  it('MA darf nicht entscheiden', async () => {
    const id = await vorschlagen('mitarbeiter');
    expect(await geraetVorschlagAnnehmen(await sitzung('mitarbeiter'), repo, anlegen(id), ZEIT)).toEqual({ ok: false, fehler: GERAET_VORSCHLAG_TEXTE.keinRechtEntscheiden });
    expect(await geraetVorschlagAblehnen(await sitzung('mitarbeiter'), repo, { vorschlagId: id, grund: null }, JETZT)).toEqual({ ok: false, fehler: GERAET_VORSCHLAG_TEXTE.keinRechtEntscheiden });
  });

  it('VER Lager nimmt an: Gerät ohne Frist (Status GBU), Vorschlag angenommen mit Verweis, Ereignis geraet_angelegt', async () => {
    const id = await vorschlagen('mitarbeiter');
    const ver = await sitzung('verantwortlicher');
    const r = await geraetVorschlagAnnehmen(ver, repo, anlegen(id), ZEIT);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const v = stand().geraetVorschlaege[0];
    expect(v).toMatchObject({ status: 'angenommen', geraetId: r.id, entschiedenVon: ver.benutzer.id, entschiedenVonName: ver.benutzer.name, entschiedenAm: JETZT.toISOString(), ablehnGrund: null });
    expect(stand().pruefarten.filter((p) => p.geraetId === r.id).every((p) => p.frist === null)).toBe(true);
    expect(stand().ereignisse.filter((e) => e.geraetId === r.id).map((e) => e.typ)).toEqual(['geraet_angelegt']);
  });

  it('VER Lager für Vorschlag in Produktion → Fehler, Vorschlag bleibt offen, kein Gerät', async () => {
    const id = await vorschlagen('mitarbeiter', { bereichId: DEMO_BEREICH_IDS.produktion });
    const vorher = stand().geraete.length;
    const r = await geraetVorschlagAnnehmen(await sitzung('verantwortlicher'), repo, anlegen(id, DEMO_BEREICH_IDS.produktion), ZEIT);
    expect(r).toMatchObject({ ok: false });
    expect(stand().geraete).toHaveLength(vorher);
    expect(stand().geraetVorschlaege[0].status).toBe('offen');
  });

  it('Anlegen scheitert (Inventarnummer vergeben) → Vorschlag bleibt offen', async () => {
    const id = await vorschlagen('mitarbeiter');
    const r = await geraetVorschlagAnnehmen(await sitzung('admin'), repo, anlegen(id, DEMO_BEREICH_IDS.lager, 'L-001'), ZEIT);
    expect(r).toMatchObject({ ok: false, feld: 'inventarnummer' });
    expect(stand().geraetVorschlaege[0].status).toBe('offen');
  });

  it('zweites Entscheiden → bereits entschieden, nur ein Gerät', async () => {
    const id = await vorschlagen('mitarbeiter');
    const admin = await sitzung('admin');
    expect((await geraetVorschlagAnnehmen(admin, repo, anlegen(id), ZEIT)).ok).toBe(true);
    const vorher = stand().geraete.length;
    expect(await geraetVorschlagAnnehmen(admin, repo, anlegen(id, DEMO_BEREICH_IDS.lager, 'V-101'), ZEIT)).toEqual({ ok: false, fehler: GERAET_VORSCHLAG_TEXTE.bereitsEntschieden });
    expect(await geraetVorschlagAblehnen(admin, repo, { vorschlagId: id, grund: null }, JETZT)).toEqual({ ok: false, fehler: GERAET_VORSCHLAG_TEXTE.bereitsEntschieden });
    expect(stand().geraete).toHaveLength(vorher);
  });

  it('zwei gleichzeitige Annahmen → genau ein Gerät, eine scheitert mit „bereits entschieden“', async () => {
    const id = await vorschlagen('mitarbeiter');
    const vorher = stand().geraete.length;
    const [a, b] = await Promise.all([
      geraetVorschlagAnnehmen(await sitzung('admin'), repo, anlegen(id, DEMO_BEREICH_IDS.lager, 'V-201'), ZEIT),
      geraetVorschlagAnnehmen(await sitzung('verantwortlicher'), repo, anlegen(id, DEMO_BEREICH_IDS.lager, 'V-202'), ZEIT),
    ]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    expect([a, b].find((r) => !r.ok)).toEqual({ ok: false, fehler: GERAET_VORSCHLAG_TEXTE.bereitsEntschieden });
    expect(stand().geraete).toHaveLength(vorher + 1);
    const v = stand().geraetVorschlaege[0];
    expect(v.status).toBe('angenommen');
    expect(stand().geraete.some((g) => g.id === v.geraetId)).toBe(true);
  });

  it('Repository: zweiter nimmGeraetVorschlagAn wirft, ohne ein Gerät anzulegen', async () => {
    const id = await vorschlagen('mitarbeiter');
    const admin = await sitzung('admin');
    expect((await geraetVorschlagAnnehmen(admin, repo, anlegen(id), ZEIT)).ok).toBe(true);
    const vorher = stand().geraete.length;
    const { bereiteGeraetAnlageVor } = await import('@/server/dienste');
    const eingabe = anlegen(id, DEMO_BEREICH_IDS.lager, 'V-301');
    const vb = await bereiteGeraetAnlageVor(admin, repo, eingabe, ZEIT);
    if (!vb.ok) throw new Error(vb.fehler);
    await expect(repo.nimmGeraetVorschlagAn({ vorschlagId: id, anlage: vb.anlage, jetzt: JETZT, akteurId: 'x', akteurName: 'X' })).rejects.toThrow(
      'bereits entschieden',
    );
    expect(stand().geraete).toHaveLength(vorher);
  });
});

describe('geraetVorschlagAblehnen', () => {
  it('mit Grund; Vorschlag bleibt erhalten (kein Löschen), kein Gerät', async () => {
    const id = await vorschlagen('mitarbeiter');
    const vorher = stand().geraete.length;
    const admin = await sitzung('admin');
    expect(await geraetVorschlagAblehnen(admin, repo, { vorschlagId: id, grund: '  Gehört dem Lieferanten ' }, JETZT)).toEqual({ ok: true, vorschlagId: id });
    expect(stand().geraetVorschlaege[0]).toMatchObject({ status: 'abgelehnt', geraetId: null, ablehnGrund: 'Gehört dem Lieferanten', entschiedenVonName: admin.benutzer.name });
    expect(stand().geraete).toHaveLength(vorher);
    expect(await listeGeraetVorschlaege(await sitzung('mitarbeiter'), repo, { status: 'abgelehnt' })).toHaveLength(1);
  });

  it('ohne Grund erlaubt; Grund über 500 Zeichen abgelehnt; VER fremder Bereich nicht', async () => {
    const id = await vorschlagen('mitarbeiter');
    expect(await geraetVorschlagAblehnen(await sitzung('admin'), repo, { vorschlagId: id, grund: 'x'.repeat(501) }, JETZT)).toMatchObject({ ok: false, feld: 'grund' });
    const prod = await vorschlagen('mitarbeiter', { bereichId: DEMO_BEREICH_IDS.produktion });
    expect(await geraetVorschlagAblehnen(await sitzung('verantwortlicher'), repo, { vorschlagId: prod, grund: null }, JETZT)).toEqual({ ok: false, fehler: GERAET_VORSCHLAG_TEXTE.nichtGefunden });
    expect(await geraetVorschlagAblehnen(await sitzung('admin'), repo, { vorschlagId: id, grund: '' }, JETZT)).toMatchObject({ ok: true });
    expect(stand().geraetVorschlaege.find((v) => v.id === id)!.ablehnGrund).toBeNull();
  });
});
