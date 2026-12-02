// BE-63 (I5, US-77, US-78, F-94, F-95): Foto-Dienste im Demo-Modus mit injiziertem `heute`.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MANGEL_FOTO_MAX_BYTES, MANGEL_FOTO_TEXTE, type DemoRolle, type Id, type Sitzung } from '@/domain/types';
import { sitzungFuerDemoRolle } from '@/server/dienste';
import { holeMangel, listeMaengel, mangelErfassen } from '@/server/dienste-maengel';
import { mangelMelden } from '@/server/dienste-mitarbeiter';
import {
  fotoAnsichten,
  fotoTeilFuerAnsicht,
  holeMangelFoto,
  mangelFotoDateiLoeschen,
  mangelFotoEntfernen,
  mangelFotoNachreichen,
  pruefeFotos,
} from '@/server/dienste-mangel-fotos';
import type { Repository } from '@/server/repo/types';
import { DEMO_BEREICH_IDS, DEMO_ORG_ID } from '@/server/repo/demo/daten';
import { demoStandVon, erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';
import { ascii, datei, enthaelt, heic, jpeg, png, pngTypen } from './fixtures/bilder';

const HEUTE = '2026-11-19';
const JETZT = new Date('2026-11-19T10:00:00Z');
const ZEIT = { heute: HEUTE, jetzt: JETZT };
let repo: DemoRepository;
beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
});
const sitzung = async (rolle: DemoRolle): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle))!;
const stand = () => demoStandVon(repo);
const idVon = (inv: string): Id => stand().geraete.find((g) => g.inventarnummer === inv)!.id;
const mangelVon = (inv: string, offen = true) =>
  stand().maengel.find((m) => m.geraetId === idVon(inv) && (offen ? m.status !== 'behoben' : m.status === 'behoben'))!;
const ereignisseZu = (mangelId: Id) => stand().ereignisse.filter((e) => e.daten.mangelId === mangelId).map((e) => e.typ);
const melde = async (dateien: ReturnType<typeof datei>[], inv = 'L-002') =>
  mangelMelden(await sitzung('mitarbeiter'), repo, { geraetId: idVon(inv), schwere: 'erheblich', beschreibung: 'Rad blockiert', dateien }, ZEIT);

describe('pruefeFotos', () => {
  it('leere Dateifelder zählen nicht; ok ohne Fotos', async () => {
    expect(await pruefeFotos([datei(new Uint8Array(0), '')], 0)).toEqual({ ok: true, fotos: [] });
  });
  it('Anzahl inkl. vorhandener, Summe, Typ', async () => {
    expect(await pruefeFotos([datei(jpeg())], 3)).toEqual({ ok: false, fehler: MANGEL_FOTO_TEXTE.zuViele, feld: 'fotos' });
    const gross = jpeg({ entropieBytes: 2.5 * 1024 * 1024 });
    expect(await pruefeFotos([datei(gross), datei(gross)], 0)).toEqual({ ok: false, fehler: MANGEL_FOTO_TEXTE.anfrageZuGross, feld: 'fotos' });
    expect(await pruefeFotos([datei(jpeg({ entropieBytes: MANGEL_FOTO_MAX_BYTES }))], 0)).toMatchObject({ fehler: MANGEL_FOTO_TEXTE.zuGross });
    expect(await pruefeFotos([datei(jpeg()), datei(ascii('%PDF-1.7'))], 0)).toMatchObject({ fehler: MANGEL_FOTO_TEXTE.format });
  });
});

describe('US-77: Foto beim Melden (MA) und Erfassen (Büro)', () => {
  it('MA meldet mit 1 Foto → Mangel, Foto bereinigt, 2 Ereignisse mit MA als Akteur', async () => {
    const ma = await sitzung('mitarbeiter');
    const r = await melde([datei(jpeg())]);
    expect(r).toMatchObject({ ok: true });
    if (!r.ok) return;
    expect(r.fotoFehler).toBeUndefined();
    expect(ereignisseZu(r.id).sort()).toEqual(['mangel_erfasst', 'mangel_foto_hinzugefuegt']);
    const e = stand().ereignisse.find((x) => x.typ === 'mangel_foto_hinzugefuegt' && x.daten.mangelId === r.id)!;
    expect(e.akteurId).toBe(ma.benutzer.id);
    expect(Object.keys(e.daten).sort()).toEqual(['fotoId', 'groesse', 'mangelId']);
    const foto = stand().mangelFotos.find((f) => f.mangelId === r.id)!;
    expect(foto).toMatchObject({ mime: 'image/jpeg', breite: 640, hoehe: 480, hochgeladenVon: ma.benutzer.id, geraetId: idVon('L-002') });
    const inhalt = stand().mangelFotoInhalte.get(foto.id)!;
    expect(enthaelt(inhalt, 'Exif\0\0')).toBe(false);
    expect(foto.groesse).toBe(inhalt.length);
  });

  it('4 Fotos, PDF, HEIC, zu groß → Feldfehler fotos, kein Mangel', async () => {
    const vorher = stand().maengel.length;
    for (const [dateien, text] of [
      [[datei(jpeg()), datei(jpeg()), datei(jpeg()), datei(jpeg())], MANGEL_FOTO_TEXTE.zuViele],
      [[datei(ascii('%PDF-1.7 x'), 'x.pdf')], MANGEL_FOTO_TEXTE.format],
      [[datei(heic(), 'x.heic')], MANGEL_FOTO_TEXTE.heic],
      [[datei(jpeg({ entropieBytes: MANGEL_FOTO_MAX_BYTES }))], MANGEL_FOTO_TEXTE.zuGross],
    ] as const) {
      expect(await melde([...dateien])).toEqual({ ok: false, fehler: text, feld: 'fotos' });
    }
    expect(stand().maengel.length).toBe(vorher);
    expect(stand().mangelFotos.length).toBe(1); // nur das Demo-Foto
  });

  it('Speicherfehler → Mangel bleibt, fotoFehler', async () => {
    repo.speichereMangelFoto = async () => {
      throw new Error('Speicher nicht erreichbar');
    };
    const vorher = stand().maengel.length;
    const r = await melde([datei(jpeg())]);
    expect(r).toMatchObject({ ok: true, fotoFehler: true });
    expect(stand().maengel.length).toBe(vorher + 1);
  });

  it('VER erfasst im Büro mit 2 Fotos (PNG ohne tEXt)', async () => {
    const ver = await sitzung('verantwortlicher');
    const r = await mangelErfassen(
      ver,
      repo,
      { geraetId: idVon('L-002'), geraetPruefartId: null, nachweisId: null, beschreibung: 'Gabel verbogen', schwere: 'erheblich', termin: '2026-12-01', verantwortlichId: ver.benutzer.id, zurueck: null, dateien: [datei(jpeg()), datei(png(), 'a.png')] },
      ZEIT,
    );
    expect(r).toMatchObject({ ok: true });
    if (!r.ok) return;
    const fotos = stand().mangelFotos.filter((f) => f.mangelId === r.id);
    expect(fotos.map((f) => f.mime).sort()).toEqual(['image/jpeg', 'image/png']);
    const p = fotos.find((f) => f.mime === 'image/png')!;
    expect(pngTypen(stand().mangelFotoInhalte.get(p.id)!)).not.toContain('tEXt');
  });

  it('Fotofehler beim Erfassen → nichts gespeichert', async () => {
    const ver = await sitzung('verantwortlicher');
    const vorher = stand().maengel.length;
    const r = await mangelErfassen(
      ver,
      repo,
      { geraetId: idVon('L-002'), geraetPruefartId: null, nachweisId: null, beschreibung: 'Gabel verbogen', schwere: 'erheblich', termin: '2026-12-01', verantwortlichId: ver.benutzer.id, zurueck: null, dateien: [datei(heic())] },
      ZEIT,
    );
    expect(r).toEqual({ ok: false, fehler: MANGEL_FOTO_TEXTE.heic, feld: 'fotos' });
    expect(stand().maengel.length).toBe(vorher);
  });
});

describe('US-78: Fotos ansehen, nachreichen, entfernen', () => {
  it('Demo-Foto (F-97) am offenen Lager-Mangel L-003, bereinigt', async () => {
    const m = mangelVon('L-003');
    const fotos = stand().mangelFotos.filter((f) => f.mangelId === m.id);
    expect(fotos).toHaveLength(1);
    expect(pngTypen(stand().mangelFotoInhalte.get(fotos[0].id)!)).toEqual(['IHDR', 'IDAT', 'IEND']);
    const a = (await holeMangel(await sitzung('verantwortlicher'), repo, HEUTE, m.id))!;
    expect(a.fotos).toHaveLength(1);
    expect(a.fotos[0]).toMatchObject({ nr: 1, url: `/api/maengel/fotos/${fotos[0].id}`, entfernt: null });
    expect(a.darfFotoNachreichen).toBe(true);
    expect(a.darfFotoEntfernen).toBe(false);
    expect((await holeMangel(await sitzung('admin'), repo, HEUTE, m.id))!.darfFotoEntfernen).toBe(true);
  });

  it('holeMangelFoto: VER Lager, SIF, ADM ja; VER Produktion, MA nein; PRF nur mit Zuweisung', async () => {
    const m = mangelVon('L-003');
    const id = stand().mangelFotos.find((f) => f.mangelId === m.id)!.id;
    for (const r of ['verantwortlicher', 'sifa', 'admin'] as const) {
      expect(await holeMangelFoto(await sitzung(r), repo, id)).toMatchObject({ mime: 'image/png', dateiname: 'mangel-foto-1.png' });
    }
    const verProd = { ...(await sitzung('verantwortlicher')), bereichIds: [DEMO_BEREICH_IDS.produktion] };
    expect(await holeMangelFoto(verProd, repo, id)).toBeNull();
    expect(await holeMangelFoto(await sitzung('mitarbeiter'), repo, id)).toBeNull();
    const prf = await sitzung('pruefer');
    const siehtMangel = (await listeMaengel(prf, repo, HEUTE, { status: 'alle' })).some((x) => x.id === m.id);
    expect((await holeMangelFoto(prf, repo, id)) !== null).toBe(siehtMangel);
    // PRF ohne Zuweisung: Zuweisung der Prüfart entfernen
    const pa = stand().pruefarten.find((p) => p.id === m.geraetPruefartId)!;
    pa.zugewiesenerPrueferId = null;
    expect(await holeMangelFoto(prf, repo, id)).toBeNull();
    expect(await holeMangelFoto(await sitzung('admin'), repo, 'unbekannt')).toBeNull();
  });

  it('Signatur oder SHA-256 passen nicht → null', async () => {
    const m = mangelVon('L-003');
    const id = stand().mangelFotos.find((f) => f.mangelId === m.id)!.id;
    const adm = await sitzung('admin');
    const original = stand().mangelFotoInhalte.get(id)!;
    const kaputt = new Uint8Array(original);
    kaputt[kaputt.length - 20] ^= 0xff;
    stand().mangelFotoInhalte.set(id, kaputt);
    expect(await holeMangelFoto(adm, repo, id)).toBeNull();
    stand().mangelFotoInhalte.set(id, jpeg());
    expect(await holeMangelFoto(adm, repo, id)).toBeNull();
  });

  it('Nachreichen: VER Lager bis 3, nicht bei behoben, nicht außerhalb des Bereichs, nicht MA/PRF', async () => {
    const ver = await sitzung('verantwortlicher');
    const m = mangelVon('L-003');
    expect(await mangelFotoNachreichen(ver, repo, { mangelId: m.id, dateien: [] }, JETZT)).toMatchObject({ ok: false, feld: 'fotos' });
    expect(await mangelFotoNachreichen(ver, repo, { mangelId: m.id, dateien: [datei(jpeg()), datei(jpeg())] }, JETZT)).toEqual({ ok: true, mangelId: m.id, anzahl: 2 });
    expect(await mangelFotoNachreichen(ver, repo, { mangelId: m.id, dateien: [datei(jpeg())] }, JETZT)).toEqual({ ok: false, fehler: MANGEL_FOTO_TEXTE.zuViele, feld: 'fotos' });
    const a = (await holeMangel(ver, repo, HEUTE, m.id))!;
    expect(a.fotos.map((f) => f.nr)).toEqual([1, 2, 3]);
    expect(a.darfFotoNachreichen).toBe(false);

    const behoben = mangelVon('L-008', false);
    expect(await mangelFotoNachreichen(ver, repo, { mangelId: behoben.id, dateien: [datei(jpeg())] }, JETZT)).toMatchObject({ ok: false });
    expect((await holeMangel(ver, repo, HEUTE, behoben.id))!.darfFotoNachreichen).toBe(false);
    const verProd = { ...ver, bereichIds: [DEMO_BEREICH_IDS.produktion] };
    const lager2 = mangelVon('L-006');
    expect(await mangelFotoNachreichen(verProd, repo, { mangelId: lager2.id, dateien: [datei(jpeg())] }, JETZT)).toMatchObject({ ok: false });
    for (const r of ['mitarbeiter', 'pruefer'] as const) {
      expect(await mangelFotoNachreichen(await sitzung(r), repo, { mangelId: lager2.id, dateien: [datei(jpeg())] }, JETZT)).toMatchObject({ ok: false });
    }
  });

  it('Entfernen: nur ADM mit Grund 10–500; Datei weg, Zeile mit Grund, Ereignis; zweites Mal Fehler', async () => {
    const m = mangelVon('L-003');
    const id = stand().mangelFotos.find((f) => f.mangelId === m.id)!.id;
    for (const r of ['sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'] as const) {
      expect(await mangelFotoEntfernen(await sitzung(r), repo, { fotoId: id, grund: 'Person erkennbar' }, JETZT)).toMatchObject({ ok: false });
    }
    const adm = await sitzung('admin');
    expect(await mangelFotoEntfernen(adm, repo, { fotoId: id, grund: 'Person' }, JETZT)).toEqual({ ok: false, fehler: MANGEL_FOTO_TEXTE.entfernenGrund, feld: 'grund' });
    const inhaltGeladen = vi.spyOn(repo, 'holeMangelFotoInhalt');
    expect(await mangelFotoEntfernen(adm, repo, { fotoId: id, grund: 'Person erkennbar' }, JETZT)).toEqual({ ok: true, mangelId: m.id, dateiGeloescht: true });
    expect(inhaltGeladen).not.toHaveBeenCalled(); // nur Metadaten, nicht den Inhalt
    inhaltGeladen.mockRestore();
    expect(stand().mangelFotos.find((f) => f.id === id)!.dateiGeloeschtAm).toBe(JETZT.toISOString());
    expect(await holeMangelFoto(adm, repo, id)).toBeNull();
    expect(stand().mangelFotoInhalte.has(id)).toBe(false);
    const a = (await holeMangel(await sitzung('verantwortlicher'), repo, HEUTE, m.id))!;
    expect(a.fotos[0]).toMatchObject({ url: null, entfernt: { am: JETZT.toISOString(), vonName: adm.benutzer.name, grund: 'Person erkennbar', dateiNichtGeloescht: false } });
    const e = stand().ereignisse.find((x) => x.typ === 'mangel_foto_entfernt')!;
    expect(e.daten).toEqual({ mangelId: m.id, fotoId: id, grund: 'Person erkennbar' });
    expect(await mangelFotoEntfernen(adm, repo, { fotoId: id, grund: 'Person erkennbar' }, JETZT)).toMatchObject({ ok: false });
  });

  it('Entfernen: Datei-Löschen scheitert → Zeile entfernt, dateiGeloescht false, Hinweis nur für ADM, erneuter Versuch', async () => {
    const m = mangelVon('L-003');
    const id = stand().mangelFotos.find((f) => f.mangelId === m.id)!.id;
    let speicherAus = true;
    const original = repo.loescheEntfernteMangelFotoDatei.bind(repo);
    // Wie Supabase: Storage-Fehler → false, Zeile bleibt entfernt, Datei bleibt liegen.
    const fehlerRepo = new Proxy(repo, {
      get: (ziel, name, empf) => {
        if (name === 'entferneMangelFoto') {
          return async (d: Parameters<Repository['entferneMangelFoto']>[0]) => {
            const f = stand().mangelFotos.find((x) => x.id === d.fotoId)!;
            f.entferntAm = d.jetzt.toISOString();
            f.entferntVonName = d.ereignis.akteurName;
            f.entferntGrund = d.grund;
            stand().ereignisse.push(d.ereignis);
            return { dateiGeloescht: false };
          };
        }
        if (name === 'loescheEntfernteMangelFotoDatei') return async (fotoId: Id, jetzt: Date) => (speicherAus ? false : original(fotoId, jetzt));
        return Reflect.get(ziel, name, empf);
      },
    }) as Repository;
    const adm = await sitzung('admin');
    expect(await mangelFotoEntfernen(adm, fehlerRepo, { fotoId: id, grund: 'Person erkennbar' }, JETZT)).toEqual({ ok: true, mangelId: m.id, dateiGeloescht: false });
    expect(stand().mangelFotoInhalte.has(id)).toBe(true);
    const admSicht = (await holeMangel(adm, repo, HEUTE, m.id))!;
    expect(admSicht.fotos.find((f) => f.id === id)!.entfernt).toMatchObject({ grund: 'Person erkennbar', dateiNichtGeloescht: true });
    expect(await holeMangelFoto(adm, repo, id)).toBeNull(); // entfernt: nie ausgeliefert, auch wenn die Datei noch liegt
    const verSicht = (await holeMangel(await sitzung('verantwortlicher'), repo, HEUTE, m.id))!;
    expect(verSicht.fotos.find((f) => f.id === id)!.entfernt!.dateiNichtGeloescht).toBe(false);

    // erneuter Versuch: nur ADM; scheitert erneut → false; danach gelingt es
    for (const r of ['sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'] as const) {
      expect(await mangelFotoDateiLoeschen(await sitzung(r), fehlerRepo, { fotoId: id }, JETZT)).toMatchObject({ ok: false });
    }
    expect(await mangelFotoDateiLoeschen(adm, fehlerRepo, { fotoId: id }, JETZT)).toEqual({ ok: true, mangelId: m.id, dateiGeloescht: false });
    speicherAus = false;
    expect(await mangelFotoDateiLoeschen(adm, fehlerRepo, { fotoId: id }, JETZT)).toEqual({ ok: true, mangelId: m.id, dateiGeloescht: true });
    expect(stand().mangelFotoInhalte.has(id)).toBe(false);
    expect((await holeMangel(adm, repo, HEUTE, m.id))!.fotos.find((f) => f.id === id)!.entfernt!.dateiNichtGeloescht).toBe(false);
    expect(await mangelFotoDateiLoeschen(adm, repo, { fotoId: id }, JETZT)).toEqual({ ok: true, mangelId: m.id, dateiGeloescht: true });
    expect(stand().ereignisse.filter((e) => e.typ === 'mangel_foto_entfernt' && e.daten.fotoId === id)).toHaveLength(1);
    // nicht entferntes Foto → kein erneuter Versuch
    const neu = await mangelFotoNachreichen(await sitzung('verantwortlicher'), repo, { mangelId: m.id, dateien: [datei(jpeg())] }, JETZT);
    expect(neu).toMatchObject({ ok: true, anzahl: 1 });
    const anderes = stand().mangelFotos.find((f) => f.mangelId === m.id && f.entferntAm === null)!;
    expect(await mangelFotoDateiLoeschen(adm, repo, { fotoId: anderes.id }, JETZT)).toMatchObject({ ok: false });
  });

  it('PRF: keine Namen in der Fotoansicht (hochgeladenVonName und vonName null)', async () => {
    const m = mangelVon('L-003');
    const prf = await sitzung('pruefer');
    const teil = await fotoTeilFuerAnsicht(prf, repo, m, false);
    expect(teil.fotos.length).toBeGreaterThan(0);
    for (const f of teil.fotos) expect(f.hochgeladenVonName).toBeNull();
    const adm = await sitzung('admin');
    await mangelFotoEntfernen(adm, repo, { fotoId: teil.fotos[0].id, grund: 'Person erkennbar' }, JETZT);
    const nachher = await fotoTeilFuerAnsicht(prf, repo, m, false);
    expect(nachher.fotos[0].entfernt).toMatchObject({ vonName: null, dateiNichtGeloescht: false });
    expect(JSON.stringify(nachher)).not.toContain(adm.benutzer.name);
    const ver = await fotoTeilFuerAnsicht(await sitzung('verantwortlicher'), repo, m, true);
    expect(ver.fotos.every((f) => typeof f.hochgeladenVonName === 'string')).toBe(true);
  });

  it('fotoAnsichten: Nummer nach Zeit, entfernte mitgezählt', () => {
    const basis = { organisationId: DEMO_ORG_ID, geraetId: 'g', mangelId: 'm', mime: 'image/jpeg' as const, groesse: 1, sha256: 'a', breite: 40, hoehe: 40, hochgeladenVon: 'u', hochgeladenVonName: 'U' };
    const a = fotoAnsichten([
      { ...basis, id: 'b', hochgeladenAm: '2026-01-02T00:00:00Z', entferntAm: null, entferntVonName: null, entferntGrund: null, dateiGeloeschtAm: null },
      { ...basis, id: 'a', hochgeladenAm: '2026-01-01T00:00:00Z', entferntAm: '2026-01-03T00:00:00Z', entferntVonName: 'K', entferntGrund: 'Person erkennbar', dateiGeloeschtAm: null },
    ]);
    expect(a.map((x) => [x.id, x.nr, x.url])).toEqual([
      ['a', 1, null],
      ['b', 2, '/api/maengel/fotos/b'],
    ]);
  });
});
