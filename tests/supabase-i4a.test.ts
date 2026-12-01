// BE-35 (I4a): Supabase-Repository gegen den aufzeichnenden Fake-Client – RPCs, Filter, Mapping und
// RPC-Fehler mit Zeilennummer → ImportVorschauState mit Meldung (über den Dienst).
import { describe, expect, it } from 'vitest';
import type { ImportEntwurf, Sitzung } from '@/domain/types';
import { sitzungFuerDemoRolle } from '@/server/dienste';
import { liesBeispielDatei, uebernimmImport } from '@/server/dienste-import';
import { DEMO_BEREICH_IDS, erzeugeDemoStand } from '@/server/repo/demo/daten';
import { erzeugeDemoRepository } from '@/server/repo/demo/repository';
import { RepositoryFehler, vonGeraet } from '@/server/repo/supabase/mapping';
import { supabaseRepository } from '@/server/repo/supabase/repository';
import type { Repository } from '@/server/repo/types';
import { fakeSupabase, type Aufruf } from './hilfen/fake-supabase';

const HEUTE = '2026-12-01';
const stand = erzeugeDemoStand(HEUTE);
const ORG = stand.organisationen[0]!.id;
const IMP = {
  id: '11111111-0000-4000-8000-000000000001', organisationId: ORG, quelle: 'datei' as const, dateiname: 'inventar.csv', dateiTyp: 'csv' as const,
  dateiGroesse: 100, dateiSha256: 'b'.repeat(64), zeilenGesamt: 3, angelegt: 1, erstelltVon: 'u1', kiModell: null,
};
const ANLAGE = {
  zeileNr: 2,
  geraet: { bezeichnung: 'Leiter', inventarnummer: 'L-1', seriennummer: null, hersteller: null, typ: null, baujahr: null, bereichId: 'b1', kategorie: 'wechselnd' as const, geraetegruppe: 'leiter' },
  pruefarten: [{ katalogSchluessel: 'leiter.wiederkehrend', bezeichnung: 'WP', herstellerfristMonate: null, herstellerfristQuelle: null, letztePruefung: null, letztePruefungHerkunft: 'unbekannt' as const }],
};

describe('Supabase-Repository I4a', () => {
  it('importDubletten → RPC import_dubletten, Mapping auf ImportBestand', async () => {
    const { client, aufrufe } = fakeSupabase(() => ({ data: { inventarnummern: [{ wert: 'l003', geraet_id: null }], seriennummern: [] } }));
    const b = await supabaseRepository(client, ORG).importDubletten(ORG, ['l003'], ['sn1']);
    expect(aufrufe[0]).toMatchObject({ art: 'rpc', name: 'import_dubletten', args: { p_org: ORG, p_inventarnummern: ['l003'], p_seriennummern: ['sn1'] } });
    expect(b).toEqual({ inventarnummern: [{ wert: 'l003', geraetId: null }], seriennummern: [] });
  });

  it('importDubletten als PRF (42501) → RepositoryFehler', async () => {
    const { client } = fakeSupabase(() => ({ error: { code: '42501', message: 'Keine Berechtigung' } }));
    await expect(supabaseRepository(client, ORG).importDubletten(ORG, [], [])).rejects.toBeInstanceOf(RepositoryFehler);
  });

  it('geraeteImportieren → RPC geraete_importieren mit p_import/p_geraete (snake_case, zeile_nr, ohne frist_)', async () => {
    const { client, aufrufe } = fakeSupabase(() => ({ data: IMP.id }));
    expect(await supabaseRepository(client, ORG).geraeteImportieren(IMP, [ANLAGE])).toBe(IMP.id);
    const a = aufrufe[0] as Aufruf & { args: { p_import: Record<string, unknown>; p_geraete: Record<string, unknown>[] } };
    expect(a.name).toBe('geraete_importieren');
    expect(a.args.p_import).toEqual({
      id: IMP.id, organisation_id: ORG, quelle: 'datei', dateiname: 'inventar.csv', datei_typ: 'csv', datei_groesse: 100, datei_sha256: 'b'.repeat(64), zeilen_gesamt: 3,
    });
    expect(a.args.p_geraete[0]).toMatchObject({ zeile_nr: 2, geraet: { bereich_id: 'b1', inventarnummer: 'L-1' } });
    expect(JSON.stringify(a.args)).not.toMatch(/"frist_|erstellt_von/);
  });

  it('RPC-Fehler mit Zeilennummer → RepositoryFehler „Zeile n: …“', async () => {
    const { client } = fakeSupabase(() => ({ error: { code: '23505', message: 'Zeile 2: duplicate key value violates unique constraint' } }));
    await expect(supabaseRepository(client, ORG).geraeteImportieren(IMP, [ANLAGE])).rejects.toMatchObject({
      meldung: 'Zeile 2: Inventarnummer ist bereits vergeben.',
      code: '23505',
    });
  });

  it('listeImporte: Tabelle geraet_import, Filter Organisation (+ Person bei VER), neueste zuerst', async () => {
    const zeile = (id: string, am: string) => ({
      id, organisation_id: ORG, quelle: 'datei', dateiname: 'a.csv', datei_typ: 'csv', datei_groesse: 1, datei_sha256: 'c'.repeat(64),
      zeilen_gesamt: 1, angelegt: 1, erstellt_von: 'u1', erstellt_von_name: 'Marco', erstellt_am: am,
    });
    const { client, aufrufe } = fakeSupabase(() => ({ data: [zeile('i1', '2026-11-30 08:00:00+00'), zeile('i2', '2026-12-01 08:00:00+00')] }));
    const repo = supabaseRepository(client, ORG);
    const liste = await repo.listeImporte(ORG, 'u1');
    expect(liste.map((i) => i.id)).toEqual(['i2', 'i1']);
    expect(aufrufe[0]).toMatchObject({ tabelle: 'geraet_import', filter: [['eq', 'organisation_id', ORG], ['eq', 'erstellt_von', 'u1']], sortierung: ['erstellt_am', { ascending: false }] });
    expect(aufrufe[0]!.spalten).not.toMatch(/inhalt|datei_inhalt/);
    await repo.listeImporte(ORG, null);
    expect(aufrufe[1]!.filter).toEqual([['eq', 'organisation_id', ORG]]);
  });

  it('holeImport (maybeSingle, null) und listeGeraeteVonImport (import_id, Organisation)', async () => {
    const g = { ...stand.geraete[0]!, importId: IMP.id };
    const { client, aufrufe } = fakeSupabase((a) => (a.tabelle === 'geraet' ? { data: [vonGeraet(g)] } : { data: null }));
    const repo = supabaseRepository(client, ORG);
    expect(await repo.holeImport(IMP.id)).toBeNull();
    expect(aufrufe[0]).toMatchObject({ tabelle: 'geraet_import', einzeln: true, filter: [['eq', 'id', IMP.id]] });
    const geraete = await repo.listeGeraeteVonImport(IMP.id);
    expect(geraete).toEqual([g]);
    expect(aufrufe[1]).toMatchObject({ tabelle: 'geraet', filter: [['eq', 'import_id', IMP.id], ['eq', 'organisation_id', ORG]] });
    expect(aufrufe[1]!.spalten).toContain('import_id');
  });
});

describe('Dienst über Supabase-Repository: RPC-Fehler → ImportVorschauState', () => {
  it('Zeile 2 scheitert in der RPC → status fehler, Meldung mit Zeile, neue Vorschau, keine Exception', async () => {
    // Lesen aus dem Demo-Stand (Bereiche, Katalog, Geräte), Schreiben über den Fake mit Fehler
    const demo = erzeugeDemoRepository(HEUTE);
    const sitzung = (await sitzungFuerDemoRolle(demo, 'verantwortlicher')) as Sitzung;
    const { client, aufrufe } = fakeSupabase((a) =>
      a.name === 'geraete_importieren' ? { error: { code: '23505', message: 'Zeile 2: duplicate key value violates unique constraint "geraet_organisation_id_inventarnummer_key"' } } : { data: null },
    );
    const supa = supabaseRepository(client, sitzung.organisation.id);
    const repo: Repository = { ...demo, geraeteImportieren: supa.geraeteImportieren } as Repository;
    for (const k of Object.getOwnPropertyNames(Object.getPrototypeOf(demo)) as (keyof Repository)[]) {
      if (k !== ('constructor' as never) && k !== 'geraeteImportieren') (repo as unknown as Record<string, unknown>)[k] = (demo[k] as (...x: unknown[]) => unknown).bind(demo);
    }
    const d = await liesBeispielDatei(sitzung, true);
    const entwurf: ImportEntwurf = {
      tabelle: d.tabelle!, zuordnung: d.zuordnung!, ueberschreibungen: [],
      vorgaben: { bereichId: DEMO_BEREICH_IDS.lager, kategorie: null, geraetegruppe: null, pruefartBezeichnung: null, herstellerfristBestaetigt: false, herstellerfristQuelle: null },
    };
    const r = await uebernimmImport(sitzung, repo, entwurf, [2, 3], HEUTE);
    expect(r.status).toBe('fehler');
    expect(r.meldung).toBe('Nichts angelegt. Zeile 2: Inventarnummer ist bereits vergeben.');
    expect(r.vorschau?.zaehler.gesamt).toBe(14);
    expect(r.importId).toBeUndefined();
    expect(aufrufe.filter((a) => a.name === 'geraete_importieren')).toHaveLength(1);
  });
});
