// BE-66 (I5): Supabase-Repository Foto zum Mangel und NFC – Mapping, Reihenfolge Ablage → RPC, Fehlercodes.
// Ergänzt tests/supabase-mapping.test.ts (eigene Datei, gleiche Fake-Hilfe).
import { describe, expect, it, vi } from 'vitest';
import { AUSGEMUSTERT_FEHLER, type MangelFoto } from '@/domain/types';
import { sitzungFuerDemoRolle } from '@/server/dienste';
import { nfcBeschrieben } from '@/server/dienste-etiketten';
import { mangelFotoNachreichen } from '@/server/dienste-mangel-fotos';
import { erzeugeDemoRepository } from '@/server/repo/demo/repository';
import * as m from '@/server/repo/supabase/mapping';
import { supabaseRepository } from '@/server/repo/supabase/repository';
import type { Repository } from '@/server/repo/types';
import { fakeSupabase } from './hilfen/fake-supabase';
import { datei, jpeg } from './fixtures/bilder';

const ORG = '10000000-0000-4000-8000-000000000001';
const GERAET = '20000000-0000-4000-8000-000000000001';
const MANGEL = '30000000-0000-4000-8000-000000000001';
const FOTO = '40000000-0000-4000-8000-000000000001';

const zeile: m.MangelFotoZeile = {
  id: FOTO,
  organisation_id: ORG,
  geraet_id: GERAET,
  mangel_id: MANGEL,
  mime: 'image/png',
  groesse: 1234,
  sha256: 'a'.repeat(64),
  breite: 320,
  hoehe: 240,
  pfad: `${ORG}/${GERAET}/${MANGEL}/${FOTO}.png`,
  hochgeladen_von: '50000000-0000-4000-8000-000000000001',
  hochgeladen_von_name: 'Marco',
  hochgeladen_am: '2026-12-02T08:00:00Z',
  entfernt_am: null,
  entfernt_von_name: null,
  entfernt_grund: null,
  datei_geloescht_am: null,
};

describe('Mapping MangelFoto', () => {
  it('zuMangelFoto / Pfad / RPC-Argumente', () => {
    const f = m.zuMangelFoto(zeile);
    expect(f).toEqual<MangelFoto>({
      id: FOTO, organisationId: ORG, geraetId: GERAET, mangelId: MANGEL, mime: 'image/png', groesse: 1234, sha256: 'a'.repeat(64),
      breite: 320, hoehe: 240, hochgeladenVon: zeile.hochgeladen_von!, hochgeladenVonName: 'Marco', hochgeladenAm: zeile.hochgeladen_am,
      entferntAm: null, entferntVonName: null, entferntGrund: null, dateiGeloeschtAm: null,
    });
    expect(m.mangelFotoPfad(f)).toBe(zeile.pfad);
    expect(m.mangelFotoPfad({ ...f, mime: 'image/jpeg' })).toMatch(/\.jpg$/);
    expect(m.mangelFotoPfad({ ...f, mime: 'image/webp' })).toMatch(/\.webp$/);
    expect(m.vonMangelFotoRpc(f)).toEqual({ id: FOTO, mangelId: MANGEL, mime: 'image/png', groesse: 1234, sha256: 'a'.repeat(64), breite: 320, hoehe: 240 });
    const entfernt = m.zuMangelFoto({ ...zeile, entfernt_am: '2026-12-03T08:00:00Z', entfernt_von_name: 'Katrin', entfernt_grund: 'Person erkennbar' });
    expect(entfernt).toMatchObject({ entferntAm: '2026-12-03T08:00:00Z', entferntVonName: 'Katrin', entferntGrund: 'Person erkennbar' });
    expect(m.zuMangelFoto({ ...zeile, entfernt_am: '2026-12-03T08:00:00Z', entfernt_von_name: 'K', entfernt_grund: 'Person erkennbar', datei_geloescht_am: '2026-12-03T08:00:01Z' }).dateiGeloeschtAm).toBe('2026-12-03T08:00:01Z');
    expect(m.SPALTEN_I5.foto.split(', ').sort()).toEqual(Object.keys(zeile).filter((k) => k !== 'entfernt_von').sort());
  });
});

describe('Supabase-Repository I5', () => {
  it('speichereMangelFoto: erst Ablage per Service-Role, dann RPC mangel_foto_anlegen; kein Upload/INSERT über den Benutzer-Client', async () => {
    const { client, aufrufe } = fakeSupabase(() => ({ data: FOTO }));
    const reihenfolge: string[] = [];
    const repo = supabaseRepository(client, ORG, {
      fotoAblegen: async (pfad) => void reihenfolge.push(`ablage:${pfad}`),
    });
    const inhalt = new Uint8Array([1, 2, 3]);
    await repo.speichereMangelFoto(m.zuMangelFoto(zeile), inhalt, {} as never);
    reihenfolge.push(...aufrufe.map((a) => `${a.art}:${a.name ?? a.tabelle}`));
    expect(reihenfolge).toEqual([`ablage:${zeile.pfad}`, 'rpc:mangel_foto_anlegen']);
    expect(aufrufe[0].args).toEqual({ p_foto: m.vonMangelFotoRpc(m.zuMangelFoto(zeile)) });
  });

  it('speichereMangelFoto: RPC-Fehler 42501 → Datei wieder gelöscht, RepositoryFehler; Aufräumen scheitert → geloggt (verwaist)', async () => {
    const { client } = fakeSupabase(() => ({ error: { code: '42501', message: 'keine Berechtigung' } }));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const geloescht: string[] = [];
    const repo = supabaseRepository(client, ORG, { fotoAblegen: async () => undefined, fotoLoeschen: async (p) => void geloescht.push(p) });
    await expect(repo.speichereMangelFoto(m.zuMangelFoto(zeile), new Uint8Array([1]), {} as never)).rejects.toMatchObject({
      meldung: 'Keine Berechtigung für diese Aktion.',
      code: '42501',
    });
    expect(geloescht).toEqual([zeile.pfad]);
    expect(log).not.toHaveBeenCalled();

    const repo2 = supabaseRepository(client, ORG, {
      fotoAblegen: async () => undefined,
      fotoLoeschen: async () => {
        throw new Error('Netz');
      },
    });
    await expect(repo2.speichereMangelFoto(m.zuMangelFoto(zeile), new Uint8Array([1]), {} as never)).rejects.toMatchObject({ code: '42501' });
    expect(log.mock.calls[0][0]).toContain('verwaist');
    log.mockRestore();
  });

  it('listeMangelFotos, holeMangelFotoInhalt (entfernt → null, ohne Download)', async () => {
    let aktuell: m.MangelFotoZeile = zeile;
    const { client, aufrufe } = fakeSupabase((a) =>
      a.art === 'download' ? { data: new Blob([new Uint8Array([9, 8, 7])]) } : a.tabelle === 'mangel_foto' ? { data: a.einzeln ? aktuell : [aktuell] } : { data: null },
    );
    const repo = supabaseRepository(client, ORG);
    expect((await repo.listeMangelFotos(MANGEL))[0].id).toBe(FOTO);
    expect(aufrufe[0]).toMatchObject({ tabelle: 'mangel_foto', op: 'select', spalten: m.SPALTEN_I5.foto });
    expect(aufrufe[0].filter).toContainEqual(['eq', 'mangel_id', MANGEL]);
    const geladen = await repo.holeMangelFotoInhalt(FOTO);
    expect(geladen?.inhalt).toEqual(new Uint8Array([9, 8, 7]));
    expect(aufrufe.at(-1)).toMatchObject({ art: 'download', tabelle: m.MANGEL_FOTO_BUCKET, pfad: zeile.pfad });
    aktuell = { ...zeile, entfernt_am: '2026-12-03T08:00:00Z', entfernt_von_name: 'Katrin', entfernt_grund: 'Person erkennbar' };
    const vorher = aufrufe.length;
    expect(await repo.holeMangelFotoInhalt(FOTO)).toBeNull();
    expect(aufrufe.slice(vorher).some((a) => a.art === 'download')).toBe(false);
  });

  it('entferneMangelFoto: RPC, danach Datei löschen (ein Wiederholversuch); RPC-Fehler → nichts gelöscht', async () => {
    const { client, aufrufe } = fakeSupabase((a) => (a.tabelle === 'mangel_foto' ? { data: zeile } : { data: null }));
    const geloescht: string[] = [];
    let fehlschlaege = 1;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const repo = supabaseRepository(client, ORG, {
      fotoLoeschen: async (pfad) => {
        if (fehlschlaege-- > 0) throw new Error('Netz');
        geloescht.push(pfad);
      },
      fotoDateiMarkieren: async () => undefined,
    });
    expect(await repo.entferneMangelFoto({ fotoId: FOTO, grund: 'Person erkennbar', jetzt: new Date(), ereignis: {} as never })).toEqual({ dateiGeloescht: true });
    expect(aufrufe.filter((a) => a.art === 'rpc').map((a) => [a.name, a.args])).toEqual([['mangel_foto_entfernen', { p_foto: FOTO, p_grund: 'Person erkennbar' }]]);
    expect(geloescht).toEqual([zeile.pfad]);

    const fehler = fakeSupabase((a) => (a.art === 'rpc' ? { error: { code: '42501', message: 'x' } } : { data: zeile }));
    const geloescht2: string[] = [];
    const repo2 = supabaseRepository(fehler.client, ORG, { fotoLoeschen: async (p) => void geloescht2.push(p) });
    await expect(repo2.entferneMangelFoto({ fotoId: FOTO, grund: 'Person erkennbar', jetzt: new Date(), ereignis: {} as never })).rejects.toMatchObject({ code: '42501' });
    expect(geloescht2).toEqual([]);
    log.mockRestore();
  });

  it('entferneMangelFoto: Löschen scheitert zweimal → dateiGeloescht false, nicht markiert; erneuter Versuch löscht und markiert', async () => {
    let aktuell: m.MangelFotoZeile = zeile;
    const { client, aufrufe } = fakeSupabase((a) => (a.tabelle === 'mangel_foto' ? { data: aktuell } : { data: null }));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    let speicherAus = true;
    const geloescht: string[] = [];
    const markiert: string[] = [];
    const repo = supabaseRepository(client, ORG, {
      fotoLoeschen: async (pfad) => {
        if (speicherAus) throw new Error('Netz');
        geloescht.push(pfad);
      },
      fotoDateiMarkieren: async (id) => void markiert.push(id),
    });
    expect(await repo.entferneMangelFoto({ fotoId: FOTO, grund: 'Person erkennbar', jetzt: new Date(), ereignis: {} as never })).toEqual({ dateiGeloescht: false });
    expect(log).toHaveBeenCalledTimes(2);
    expect(markiert).toEqual([]);

    aktuell = { ...zeile, entfernt_am: '2026-12-03T08:00:00Z', entfernt_von_name: 'Katrin', entfernt_grund: 'Person erkennbar' };
    expect(await repo.loescheEntfernteMangelFotoDatei(FOTO, new Date())).toBe(false);
    speicherAus = false;
    expect(await repo.loescheEntfernteMangelFotoDatei(FOTO, new Date())).toBe(true);
    expect(geloescht).toEqual([zeile.pfad]);
    expect(markiert).toEqual([FOTO]);
    aktuell = { ...aktuell, datei_geloescht_am: '2026-12-03T09:00:00Z' };
    expect(await repo.loescheEntfernteMangelFotoDatei(FOTO, new Date())).toBe(true);
    expect(geloescht).toHaveLength(1); // bereits markiert: kein Storage-Aufruf
    aktuell = zeile;
    await expect(repo.loescheEntfernteMangelFotoDatei(FOTO, new Date())).rejects.toMatchObject({ meldung: 'Das Foto ist nicht entfernt.' });
    // holeMangelFoto: nur die Zeile, kein Download
    const vorher = aufrufe.length;
    expect((await repo.holeMangelFoto(FOTO))?.id).toBe(FOTO);
    expect(aufrufe.slice(vorher).map((a) => a.art)).not.toContain('download');
    log.mockRestore();
  });

  it('protokolliereNfcBeschrieben: nur Gerät und Schreibschutz an die RPC', async () => {
    const { client, aufrufe } = fakeSupabase(() => ({ data: null }));
    const repo = supabaseRepository(client, ORG);
    await repo.protokolliereNfcBeschrieben({
      id: 'e', organisationId: ORG, geraetId: GERAET, typ: 'nfc_beschrieben', akteurId: 'u', akteurName: 'Marco', zeitpunkt: '2026-12-02T08:00:00Z', daten: { schreibgeschuetzt: true },
    });
    expect(aufrufe.map((a) => [a.name, a.args])).toEqual([['nfc_beschrieben_protokollieren', { p_geraet: GERAET, p_schreibgeschuetzt: true }]]);
  });

  it('Dienste mit Fake-Supabase: P0001 (ausgemustert) → AUSGEMUSTERT_FEHLER; 42501 beim Nachreichen → Rechtefehler', async () => {
    const demo = erzeugeDemoRepository('2026-12-01');
    const ver = (await sitzungFuerDemoRolle(demo, 'verantwortlicher'))!;
    const geraete = await demo.listeGeraete(ver.organisation.id);
    const l001 = geraete.find((g) => g.inventarnummer === 'L-001')!;
    const mitFehler = (code: string, message: string): Repository => {
      const { client } = fakeSupabase((a) => (a.art === 'rpc' ? { error: { code, message } } : { data: [] }));
      const sb = supabaseRepository(client, ver.organisation.id, { fotoAblegen: async () => undefined });
      const ersetzt: Partial<Repository> = { protokolliereNfcBeschrieben: sb.protokolliereNfcBeschrieben, speichereMangelFoto: sb.speichereMangelFoto };
      return new Proxy(demo, {
        get: (ziel, name, empf) => (name in ersetzt ? ersetzt[name as keyof Repository] : Reflect.get(ziel, name, empf)),
      }) as Repository;
    };
    const jetzt = new Date('2026-12-01T09:30:00Z');
    await expect(nfcBeschrieben(ver, mitFehler('P0001', AUSGEMUSTERT_FEHLER), { geraetId: l001.id, schreibgeschuetzt: true }, jetzt))
      .rejects.toMatchObject({ meldung: AUSGEMUSTERT_FEHLER, code: 'P0001' });
    await expect(nfcBeschrieben(ver, mitFehler('42501', 'x'), { geraetId: l001.id, schreibgeschuetzt: true }, jetzt))
      .rejects.toMatchObject({ meldung: 'Keine Berechtigung für diese Aktion.' });
    // Nachreichen: Speicherfehler (RPC 42501) → Dienst meldet „nicht gespeichert“ am Feld fotos
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const offen = (await demo.listeMaengel(ver.organisation.id)).find((x) => x.status !== 'behoben' && geraete.find((g) => g.id === x.geraetId)?.bereichId === ver.bereichIds[0])!;
    expect(await mangelFotoNachreichen(ver, mitFehler('42501', 'x'), { mangelId: offen.id, dateien: [datei(jpeg())] }, jetzt))
      .toEqual({ ok: false, fehler: 'Das Foto konnte nicht gespeichert werden.', feld: 'fotos' });
    log.mockRestore();
  });
});
