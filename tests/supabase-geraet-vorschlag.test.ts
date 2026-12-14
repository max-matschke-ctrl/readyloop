// Geräte-Vorschlag: Supabase-Repository – Mapping, Reihenfolge Ablage → RPC, Fehlercodes, Annehmen/Ablehnen über RPC, Zähler.
import { describe, expect, it, vi } from 'vitest';
import type { GeraetVorschlag } from '@/domain/types';
import * as m from '@/server/repo/supabase/mapping';
import { supabaseRepository } from '@/server/repo/supabase/repository';
import { fakeSupabase } from './hilfen/fake-supabase';

const ORG = '10000000-0000-4000-8000-000000000001';
const ID = '60000000-0000-4000-8000-000000000001';
const BEREICH = '30000000-0000-4000-8000-000000000001';

const zeile: m.GeraetVorschlagZeile = {
  id: ID, organisation_id: ORG, bereich_id: BEREICH, bezeichnung: 'Akkuschrauber', hersteller: 'Bosch', typ: null, seriennummer: null,
  inventarnummer: null, foto_mime: 'image/jpeg', foto_groesse: 99, foto_sha256: 'b'.repeat(64), foto_breite: 640, foto_hoehe: 480,
  foto_pfad: `${ORG}/${ID}.jpg`, vorgeschlagen_von: '50000000-0000-4000-8000-000000000001', vorgeschlagen_von_name: 'Tim',
  vorgeschlagen_am: '2026-12-14T08:00:00Z', status: 'offen', geraet_id: null, entschieden_von: null, entschieden_von_name: null,
  entschieden_am: null, ablehn_grund: null,
};

describe('Mapping GeraetVorschlag', () => {
  it('zuGeraetVorschlag, Pfad, RPC-Argumente, Spaltenliste = Zeile', () => {
    const v = m.zuGeraetVorschlag(zeile);
    expect(v).toMatchObject({ id: ID, organisationId: ORG, bereichId: BEREICH, status: 'offen', geraetId: null, foto: { mime: 'image/jpeg', groesse: 99, breite: 640, hoehe: 480 } });
    expect(m.zuGeraetVorschlag({ ...zeile, foto_mime: null, foto_sha256: null, foto_pfad: null }).foto).toBeNull();
    expect(m.vorschlagFotoPfad({ ...v, foto: v.foto! })).toBe(zeile.foto_pfad);
    const rpc = m.vonGeraetVorschlagRpc(v);
    expect(rpc).toMatchObject({ id: ID, bereichId: BEREICH, bezeichnung: 'Akkuschrauber', hersteller: 'Bosch' });
    expect(rpc).not.toHaveProperty('organisation_id');
    expect(rpc).not.toHaveProperty('status');
    expect(m.VORSCHLAG_SPALTEN.split(', ').sort()).toEqual(Object.keys(zeile).sort());
  });
});

describe('Supabase-Repository Geräte-Vorschlag', () => {
  const vorschlag = (): GeraetVorschlag => m.zuGeraetVorschlag(zeile);

  it('speichern: erst Ablage per Service-Role, dann RPC geraet_vorschlag_anlegen; ohne Foto keine Ablage', async () => {
    const { client, aufrufe } = fakeSupabase(() => ({ data: ID }));
    const reihenfolge: string[] = [];
    const repo = supabaseRepository(client, ORG, { vorschlagFotoAblegen: async (p) => void reihenfolge.push(`ablage:${p}`) });
    await repo.speichereGeraetVorschlag(vorschlag(), new Uint8Array([1]));
    reihenfolge.push(...aufrufe.map((a) => `${a.art}:${a.name ?? a.tabelle}`));
    expect(reihenfolge).toEqual([`ablage:${zeile.foto_pfad}`, 'rpc:geraet_vorschlag_anlegen']);
    const { client: c2, aufrufe: a2 } = fakeSupabase(() => ({ data: ID }));
    const ablage = vi.fn();
    await supabaseRepository(c2, ORG, { vorschlagFotoAblegen: ablage }).speichereGeraetVorschlag({ ...vorschlag(), foto: null }, null);
    expect(ablage).not.toHaveBeenCalled();
    expect(a2.map((a) => a.name)).toEqual(['geraet_vorschlag_anlegen']);
  });

  it('speichern: RPC-Fehler 42501 → Datei gelöscht, RepositoryFehler', async () => {
    const { client } = fakeSupabase(() => ({ error: { code: '42501', message: 'x' } }));
    const geloescht: string[] = [];
    const repo = supabaseRepository(client, ORG, { vorschlagFotoAblegen: async () => undefined, vorschlagFotoLoeschen: async (p) => void geloescht.push(p) });
    await expect(repo.speichereGeraetVorschlag(vorschlag(), new Uint8Array([1]))).rejects.toMatchObject({ code: '42501' });
    expect(geloescht).toEqual([zeile.foto_pfad]);
  });

  it('ablehnen: nur über RPC geraet_vorschlag_ablehnen, kein direkter UPDATE', async () => {
    const { client, aufrufe } = fakeSupabase(() => ({ data: null }));
    const repo = supabaseRepository(client, ORG);
    await repo.lehneGeraetVorschlagAb({ id: ID, grund: 'doppelt', jetzt: new Date(), akteurId: 'a', akteurName: 'A' });
    expect(aufrufe).toHaveLength(1);
    expect(aufrufe[0]).toMatchObject({ art: 'rpc', name: 'geraet_vorschlag_ablehnen', args: { p_id: ID, p_grund: 'doppelt' } });
  });

  it('annehmen: ein RPC-Aufruf geraet_vorschlag_annehmen (Gerät + Status in einer Transaktion), kein geraet_anlegen davor', async () => {
    const { client, aufrufe } = fakeSupabase(() => ({ data: 'g' }));
    const repo = supabaseRepository(client, ORG);
    const GID = '70000000-0000-4000-8000-000000000001';
    const geraet = {
      id: GID, organisationId: ORG, bereichId: zeile.bereich_id, bezeichnung: 'Akkuschrauber', inventarnummer: null,
      geraetegruppe: 'sonstiges', kategorie: 'wechselnd', hersteller: null, typ: null, seriennummer: null, baujahr: null,
      einsatzort: null, betriebsstatus: 'in_betrieb', angelegtAm: '2026-12-14T09:00:00Z', zugeordnetAn: null, importId: null,
      ausgemustertAm: null, ausgemustertGrund: null,
    } as const;
    const pruefart = {
      id: '70000000-0000-4000-8000-000000000002', organisationId: ORG, geraetId: GID, katalogSchluessel: null, bezeichnung: 'Sichtprüfung',
      herstellerfristMonate: null, herstellerfristQuelle: null, frist: null, letztePruefung: null, letztePruefungHerkunft: 'unbekannt',
      zugewiesenerPrueferId: null, gbuDokument: null,
    } as const;
    await repo.nimmGeraetVorschlagAn({
      vorschlagId: ID,
      anlage: { geraet: { ...geraet }, pruefarten: [{ ...pruefart }], ereignis: {} as never, token: {} as never },
      jetzt: new Date(),
      akteurId: 'a',
      akteurName: 'A',
    });
    expect(aufrufe).toHaveLength(1);
    expect(aufrufe[0]).toMatchObject({
      art: 'rpc',
      name: 'geraet_vorschlag_annehmen',
      args: { p_id: ID, p_geraet: { id: GID, bezeichnung: 'Akkuschrauber' }, p_pruefarten: [{ bezeichnung: 'Sichtprüfung', letzte_pruefung_herkunft: 'unbekannt' }] },
    });
    expect(JSON.stringify(aufrufe[0])).not.toMatch(/"frist_(monate|quelle|stufe)"/);
  });

  it('Zähler: nur Zähl-Abfrage status = offen (VER zusätzlich Bereiche), keine Zeilen', async () => {
    const { client, aufrufe } = fakeSupabase(() => ({ data: null, count: 3 }));
    const repo = supabaseRepository(client, ORG);
    expect(await repo.zaehleOffeneGeraetVorschlaege(ORG, null)).toBe(3);
    expect(await repo.zaehleOffeneGeraetVorschlaege(ORG, [BEREICH])).toBe(3);
    expect(await repo.zaehleOffeneGeraetVorschlaege(ORG, [])).toBe(0);
    expect(aufrufe).toHaveLength(2);
    expect(aufrufe[0]).toMatchObject({ tabelle: 'geraet_vorschlag', op: 'select', spalten: 'id', filter: [['eq', 'organisation_id', ORG], ['eq', 'status', 'offen']] });
    expect(aufrufe[1].filter).toContainEqual(['in', 'bereich_id', [BEREICH]]);
  });

  it('liste und hole mappen Zeilen (neueste zuerst)', async () => {
    const neuer = { ...zeile, id: '60000000-0000-4000-8000-000000000002', vorgeschlagen_am: '2026-12-14T09:00:00Z' };
    const { client } = fakeSupabase((a) => ({ data: a.einzeln ? zeile : [zeile, neuer] }));
    const repo = supabaseRepository(client, ORG);
    expect((await repo.listeGeraetVorschlaege(ORG)).map((v) => v.id)).toEqual([neuer.id, ID]);
    expect((await repo.holeGeraetVorschlag(ID))?.bezeichnung).toBe('Akkuschrauber');
  });
});
