// BE-47: Supabase-Repository Export (holeExportRohdaten seitenweise, protokolliereExport per RPC) und Mapping.
import { describe, expect, it } from 'vitest';
import type { ExportProtokollDaten } from '@/server/repo/types';
import { sitzungFuerDemoRolle } from '@/server/dienste';
import { EXPORT_KEIN_RECHT, erstelleExportStand, protokolliereExport } from '@/server/dienste-export';
import { erzeugeDemoStand } from '@/server/repo/demo/daten';
import { erzeugeDemoRepository } from '@/server/repo/demo/repository';
import { EXPORT_EREIGNIS_TYPEN, RepositoryFehler, vonExportProtokoll, vonGeraet, vonPruefart, zuExportNamen } from '@/server/repo/supabase/mapping';
import { supabaseRepository } from '@/server/repo/supabase/repository';
import { fakeSupabase, type Aufruf } from './hilfen/fake-supabase';

const HEUTE = '2026-12-01';
const stand = erzeugeDemoStand(HEUTE);
const ORG = stand.organisationen[0]!.id;
const GERAET = stand.geraete.find((g) => g.organisationId === ORG)!;
const PRUEFART = stand.pruefarten.find((p) => p.geraetId === GERAET.id)!;

const DATEN: ExportProtokollDaten = {
  format: 'zip',
  stichtag: HEUTE,
  bereichIds: [GERAET.bereichId],
  geraete: 3,
  pruefarten: 5,
  nachweise: 7,
  mitAusgemusterten: true,
};

describe('Mapping Export (BE-47)', () => {
  it('vonExportProtokoll: Schlüssel wie Ereignis export_erstellt, Kopie der Bereiche', () => {
    const p = vonExportProtokoll(DATEN);
    expect(p).toEqual({ ...DATEN });
    expect(p.bereichIds).not.toBe(DATEN.bereichIds);
  });

  it('zuExportNamen: nur Verantwortliche von Mängeln, keine sonstigen Mitglieder', () => {
    const namen = zuExportNamen(
      [
        { benutzer_id: 'u1', anzeigename: 'Anna' },
        { benutzer_id: 'u2', anzeigename: 'Bernd' },
        { benutzer_id: 'u3', anzeigename: 'Carla' },
      ],
      [{ verantwortlich_id: 'u2' }, { verantwortlich_id: null }, { verantwortlich_id: 'u9' }],
    );
    expect(namen).toEqual({ u2: 'Bernd' });
  });

  it('Ereignistypen für den Stichtag', () => {
    expect([...EXPORT_EREIGNIS_TYPEN].sort()).toEqual(['betriebsstatus_geaendert', 'frist_freigegeben', 'geraet_verschoben', 'stammdaten_geaendert']);
  });
});

describe('supabaseRepository.holeExportRohdaten (BE-47)', () => {
  const pruefartZeilen = Array.from({ length: 2500 }, (_, i) => ({
    ...vonPruefart(PRUEFART),
    id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
  }));
  const fremd = { ...vonPruefart(PRUEFART), id: 'fremd', geraet_id: 'anderes-geraet' };
  const alle = [...pruefartZeilen, fremd];

  const handler = (a: Aufruf) => {
    const range = a.filter.find((f) => f[0] === 'range');
    const seite = <T,>(zeilen: T[]) => (range ? zeilen.slice(Number(range[1]), Number(range[2]) + 1) : zeilen);
    if (a.tabelle === 'organisation') return { data: { id: ORG, name: 'Elbtal Fördertechnik GmbH', bg: 'BGHM' } };
    if (a.tabelle === 'geraet') return { data: seite([vonGeraet(GERAET)]) };
    if (a.tabelle === 'geraet_pruefart') return { data: seite(alle) };
    return { data: [] };
  };

  it('2 500 Prüfarten werden über range vollständig gelesen; Filter Organisation und Bereich', async () => {
    const { client, aufrufe } = fakeSupabase(handler);
    const roh = await supabaseRepository(client, ORG).holeExportRohdaten(ORG, [GERAET.bereichId]);
    expect(roh.geraete.map((g) => g.id)).toEqual([GERAET.id]);
    expect(roh.pruefarten).toHaveLength(2500);
    expect(roh.pruefarten.every((p) => p.geraetId === GERAET.id)).toBe(true);
    const seiten = aufrufe.filter((a) => a.tabelle === 'geraet_pruefart');
    expect(seiten.map((a) => a.filter.find((f) => f[0] === 'range'))).toEqual([
      ['range', '0', 999],
      ['range', '1000', 1999],
      ['range', '2000', 2999],
    ]);
    for (const a of seiten) expect(a.filter).toContainEqual(['eq', 'organisation_id', ORG]);
    const geraet = aufrufe.find((a) => a.tabelle === 'geraet')!;
    expect(geraet.filter).toContainEqual(['eq', 'organisation_id', ORG]);
    expect(geraet.filter).toContainEqual(['in', 'bereich_id', [GERAET.bereichId]]);
    const ereignis = aufrufe.find((a) => a.tabelle === 'ereignis')!;
    expect(ereignis.filter).toContainEqual(['in', 'typ', [...EXPORT_EREIGNIS_TYPEN]]);
    expect(roh.aufbewahrungJahre).toBeNull();
  });

  it('leere Bereichsauswahl → keine Geräteabfrage, keine abhängigen Abfragen', async () => {
    const { client, aufrufe } = fakeSupabase(handler);
    const roh = await supabaseRepository(client, ORG).holeExportRohdaten(ORG, []);
    expect(roh.geraete).toEqual([]);
    expect(aufrufe.some((a) => a.tabelle === 'geraet' || a.tabelle === 'geraet_pruefart')).toBe(false);
  });

  it('Organisation nicht sichtbar → RepositoryFehler 42501', async () => {
    const { client } = fakeSupabase(() => ({ data: null }));
    await expect(supabaseRepository(client, ORG).holeExportRohdaten(ORG, null)).rejects.toMatchObject({ code: '42501' });
  });
});

describe('supabaseRepository.protokolliereExport (BE-47)', () => {
  it('RPC export_protokollieren mit p_org und p_daten', async () => {
    const { client, aufrufe } = fakeSupabase(() => ({ data: null }));
    const repo = supabaseRepository(client, ORG);
    await repo.protokolliereExport(ORG, DATEN, {} as never);
    expect(aufrufe).toHaveLength(1);
    expect(aufrufe[0]).toMatchObject({ art: 'rpc', name: 'export_protokollieren', args: { p_org: ORG, p_daten: { ...DATEN } } });
  });

  it('RPC-Fehler 42501 → RepositoryFehler; Dienst liefert Rechtefehler', async () => {
    const { client } = fakeSupabase((a) => (a.art === 'rpc' ? { error: { code: '42501', message: 'Keine Berechtigung' } } : { data: [] }));
    const repo = supabaseRepository(client, ORG);
    await expect(repo.protokolliereExport(ORG, DATEN, {} as never)).rejects.toBeInstanceOf(RepositoryFehler);

    // Stand aus dem Demo-Repository, Protokoll über das Supabase-Repository.
    const demo = erzeugeDemoRepository(HEUTE);
    const sitzung = (await sitzungFuerDemoRolle(demo, 'sifa'))!;
    const jetzt = new Date(`${HEUTE}T10:00:00Z`);
    const auswahl = { stichtag: HEUTE, bereichIds: [], mitAusgemusterten: false, nachweise: { umfang: 'letzte' as const } };
    const s = await erstelleExportStand(sitzung, demo, auswahl, 'xlsx', { heute: HEUTE, jetzt });
    expect(s.ok).toBe(true);
    if (!s.ok) return;
    const r = await protokolliereExport(sitzung, repo, s.wert.stand, 'xlsx', 0, jetzt);
    expect(r).toMatchObject({ ok: false, meldung: EXPORT_KEIN_RECHT });
  });

  it('anderer RPC-Fehler wird nicht als Rechtefehler verschluckt', async () => {
    const { client } = fakeSupabase(() => ({ error: { code: '22023', message: 'ungültig' } }));
    const demo = erzeugeDemoRepository(HEUTE);
    const sitzung = (await sitzungFuerDemoRolle(demo, 'sifa'))!;
    const jetzt = new Date(`${HEUTE}T10:00:00Z`);
    const auswahl = { stichtag: HEUTE, bereichIds: [], mitAusgemusterten: false, nachweise: { umfang: 'letzte' as const } };
    const s = await erstelleExportStand(sitzung, demo, auswahl, 'xlsx', { heute: HEUTE, jetzt });
    if (!s.ok) throw new Error('Stand erwartet');
    await expect(protokolliereExport(sitzung, supabaseRepository(client, ORG), s.wert.stand, 'xlsx', 0, jetzt)).rejects.toBeInstanceOf(RepositoryFehler);
  });

  it('Lesefehler 42501 beim Stand → Dienst liefert Rechtefehler', async () => {
    const { client } = fakeSupabase(() => ({ data: null }));
    const sitzung = (await sitzungFuerDemoRolle(erzeugeDemoRepository(HEUTE), 'sifa'))!;
    const auswahl = { stichtag: HEUTE, bereichIds: [], mitAusgemusterten: false, nachweise: { umfang: 'letzte' as const } };
    const r = await erstelleExportStand(sitzung, supabaseRepository(client, ORG), auswahl, 'xlsx', { heute: HEUTE, jetzt: new Date() });
    expect(r).toMatchObject({ ok: false, meldung: EXPORT_KEIN_RECHT });
  });
});
