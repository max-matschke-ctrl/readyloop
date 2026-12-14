// Migration 20261209000000_geraet_vorschlag.sql – statisch (immer) und, mit RL_TEST_PG, gegen Postgres
// (eigene Datenbank, alle Migrationen in Reihenfolge, Basisszenarien). Ohne RL_TEST_PG werden die DB-Fälle übersprungen.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASIS_SZENARIEN, szenarioZeilen } from './hilfen/pg-migration';
import { MANGEL_FOTO_MAX_BYTES, MANGEL_FOTO_MAX_MEGAPIXEL, MANGEL_FOTO_MAX_PX, MANGEL_FOTO_MIN_PX } from '@/domain/types';

const SQL = readFileSync(path.resolve(__dirname, '../supabase/migrations/20261209000000_geraet_vorschlag.sql'), 'utf8').replace(/--.*$/gm, '');
const klein = SQL.toLowerCase();
const tabelle = klein.split('create table public.geraet_vorschlag (')[1].split('\n);\n')[0];
const rumpf = (name: string) => klein.split(`create or replace function ${name}(`)[1].split('$$;')[0];

describe('Migration Geräte-Vorschlag (statisch)', () => {
  it('Tabelle: Organisation, Mandanten-FKs, Status, Foto-Grenzen wie Mangelfotos, Entscheidung konsistent', () => {
    expect(tabelle).toMatch(/organisation_id uuid not null references public\.organisation/);
    expect(tabelle).toContain('foreign key (bereich_id, organisation_id) references public.bereich (id, organisation_id)');
    expect(tabelle).toContain('foreign key (geraet_id, organisation_id) references public.geraet (id, organisation_id)');
    expect(tabelle).toContain("check (status in ('offen', 'angenommen', 'abgelehnt'))");
    expect(tabelle).toContain(`foto_groesse between 1 and ${MANGEL_FOTO_MAX_BYTES}`);
    expect(tabelle).toContain(`foto_breite between ${MANGEL_FOTO_MIN_PX} and ${MANGEL_FOTO_MAX_PX}`);
    expect(tabelle).toContain(`foto_breite::bigint * foto_hoehe <= ${MANGEL_FOTO_MAX_MEGAPIXEL * 1_000_000}`);
    expect(tabelle).toContain("foto_pfad = organisation_id::text || '/' || id::text || '.'");
    expect(tabelle).toContain("status = 'angenommen' and geraet_id is not null");
    expect(tabelle).toContain("status = 'abgelehnt' and geraet_id is null");
  });

  it('RLS an; nur SELECT-Policy über app.sieht_geraet_vorschlag; kein Schreibrecht für authenticated, kein anon', () => {
    expect(klein).toContain('alter table public.geraet_vorschlag enable row level security');
    expect(klein).toMatch(/create policy geraet_vorschlag_select on public\.geraet_vorschlag\s+for select to authenticated using \(app\.sieht_geraet_vorschlag\(id\)\)/);
    expect(klein).not.toMatch(/create policy [^;]* on public\.geraet_vorschlag\s+for (insert|update|delete|all)/);
    expect(klein).toContain('revoke insert, update, delete, truncate on public.geraet_vorschlag from authenticated');
    expect(klein).toContain('revoke all on public.geraet_vorschlag from anon');
    expect(klein).not.toMatch(/grant [^;]* to [^;]*\banon\b/);
  });

  it('Sichtbarkeit: Vorschlagender (MA/VER/ADM), ADM, VER im Bereich – mit Mandantenbezug über hat_rolle(organisation_id)', () => {
    const s = rumpf('app.sieht_geraet_vorschlag');
    expect(s).toContain('v.vorgeschlagen_von = auth.uid()');
    expect(s).toContain("app.hat_rolle(v.organisation_id, array['mitarbeiter', 'verantwortlicher', 'admin'])");
    expect(s).toContain("app.hat_rolle(v.organisation_id, array['admin'])");
    expect(s).toContain('app.verantwortet_bereich(v.bereich_id)');
    expect(klein).toContain('security definer set search_path = public, pg_temp');
  });

  it('Kein Löschen, Änderung nur aus der RPC (Kontext), Einmaligkeit, Stempel serverseitig', () => {
    expect(klein).toMatch(/create trigger geraet_vorschlag_kein_loeschen before delete on public\.geraet_vorschlag\s+for each row execute function app\.verbiete_aenderung\(\)/);
    const a = rumpf('app.geraet_vorschlag_aenderung');
    expect(a).toContain("k ->> 'rpc' = 'geraet_vorschlag_annehmen' and new.status = 'angenommen'");
    expect(a).toContain("k ->> 'rpc' = 'geraet_vorschlag_ablehnen' and new.status = 'abgelehnt'");
    expect(a).toContain("old.status <> 'offen'");
    expect(a).toContain('new.entschieden_von := auth.uid()');
    const p = rumpf('app.geraet_vorschlag_pruefen');
    expect(p).toContain("new.status := 'offen'");
    expect(p).toContain('new.vorgeschlagen_von is distinct from auth.uid()');
  });

  it('RPCs: Anlegen für MA/VER/ADM der Organisation des Bereichs; Annehmen/Ablehnen nur ADM/VER im Bereich; Datei muss vorliegen', () => {
    const an = rumpf('public.geraet_vorschlag_anlegen');
    expect(an).toContain("app.hat_rolle(b.organisation_id, array['mitarbeiter', 'verantwortlicher', 'admin'])");
    expect(an).toContain("o.bucket_id = 'geraet_vorschlag_fotos'");
    const sp = rumpf('app.geraet_vorschlag_sperren');
    expect(sp).toContain('for update');
    expect(sp).toContain("app.hat_rolle(v.organisation_id, array['admin'])");
    expect(sp).toContain("app.hat_rolle(v.organisation_id, array['verantwortlicher']) and app.verantwortet_bereich(v.bereich_id)");
    expect(sp).toContain("v.status <> 'offen'");
    expect(klein).not.toContain('geraet_vorschlag_entscheiden');
    for (const f of [
      'public.geraet_vorschlag_anlegen(jsonb)',
      'public.geraet_vorschlag_annehmen(uuid, jsonb, jsonb)',
      'public.geraet_vorschlag_ablehnen(uuid, text)',
      'app.geraet_vorschlag_sperren(uuid)',
      'app.geraet_vorschlag_annahme_setzen(uuid, uuid)',
    ]) {
      expect(klein).toContain(`revoke execute on function ${f} from public, anon;`);
      expect(klein).toContain(`grant execute on function ${f} to authenticated;`);
    }
  });

  it('Annehmen in einer Transaktion: erst sperren, dann geraet_anlegen (invoker, RLS), dann Status; nur frisch angelegtes Gerät', () => {
    const an = klein.split('create or replace function public.geraet_vorschlag_annehmen(')[1].split('$$;')[0];
    expect(an).toContain('security invoker');
    const i = [an.indexOf('app.geraet_vorschlag_sperren(p_id)'), an.indexOf('public.geraet_anlegen('), an.indexOf('app.geraet_vorschlag_annahme_setzen(')];
    expect(i.every((x) => x > 0)).toBe(true);
    expect([...i].sort((a, b) => a - b)).toEqual(i);
    expect(an).toContain("jsonb_build_object('organisation_id', v.organisation_id)");
    const setzen = rumpf('app.geraet_vorschlag_annahme_setzen');
    expect(setzen).toContain('app.geraet_vorschlag_sperren(p_id)');
    expect(setzen).toContain('g.organisation_id = v.organisation_id and g.angelegt_am = now()');
    expect(rumpf('public.geraet_vorschlag_ablehnen')).toContain('app.geraet_vorschlag_sperren(p_id)');
  });

  it('Storage: privater Bucket, nur SELECT-Policy über Sichtbarkeit des Vorschlags, kein Upload für authenticated', () => {
    expect(klein).toMatch(/values \('geraet_vorschlag_fotos', 'geraet_vorschlag_fotos', false,/);
    expect(klein).toMatch(/create policy geraet_vorschlag_fotos_select on storage\.objects\s+for select to authenticated/);
    expect(klein).toContain('app.sieht_geraet_vorschlag(v.id)');
    expect(klein).not.toMatch(/create policy [^;]* on storage\.objects\s+for (insert|update|delete|all)/);
  });

  it('keine neuen Ereignistypen (Ereignis entsteht über den bestehenden Anlegen-Pfad)', () => {
    expect(klein).not.toContain('ereignis_typ_check');
  });
});

const PG = process.env.RL_TEST_PG;

describe.skipIf(!PG)('Migration Geräte-Vorschlag gegen Postgres (RL_TEST_PG)', () => {
  const zeilen = PG
    ? szenarioZeilen(PG, 'rl_migrationstest_geraet_vorschlag', '20261209000000', [...BASIS_SZENARIEN, 'sql/rls-szenario-geraet-vorschlag.sql'])
    : [];
  const eigene = zeilen.slice(zeilen.findIndex((z) => z.fall.startsWith('RLS an auf geraet_vorschlag')));

  it('Szenario liefert Fälle', () => {
    expect(eigene.length).toBeGreaterThan(50);
  });

  it.each(eigene.map((z) => [z.fall, z] as const))('%s', (_fall, { erwartung, ergebnis }) => {
    if (erwartung === 'FEHLER') expect(ergebnis).toMatch(/^FEHLER /);
    else expect(ergebnis).toBe(erwartung);
  });

  it('zwei gleichzeitige Annahmen: die zweite wartet auf die Sperre, scheitert und legt kein Gerät an', async () => {
    const ziel = `${PG} dbname=rl_migrationstest_geraet_vorschlag`;
    const sitzung = (sql: string): Promise<{ aus: string; dauer: number }> =>
      new Promise((ok, nein) => {
        const start = Date.now();
        const p = spawn('psql', [ziel, '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=0', '-f', '-'], { stdio: ['pipe', 'pipe', 'pipe'] });
        let aus = '';
        p.stdout.on('data', (d) => (aus += d));
        p.stderr.on('data', (d) => (aus += d));
        p.on('error', nein);
        p.on('close', () => ok({ aus, dauer: Date.now() - start }));
        p.stdin.end(sql);
      });
    const VID = '00000000-0000-0000-0000-0000000f6020';
    const geraet = (id: string) =>
      `jsonb_build_object('id','${id}','bereich_id','00000000-0000-0000-0000-0000000000c1','bezeichnung','Parallel','geraetegruppe','sonstiges','kategorie','wechselnd')`;
    const pruefarten = `jsonb_build_array(jsonb_build_object('bezeichnung','Sichtprüfung'))`;
    const als = (sub: string) => `set role authenticated;\nset request.jwt.claim.sub = '${sub}';\n`;
    const anlegen = await sitzung(
      als('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1') +
        `select geraet_vorschlag_anlegen(jsonb_build_object('id','${VID}','bereichId','00000000-0000-0000-0000-0000000000c1','bezeichnung','Parallel'));`,
    );
    expect(anlegen.aus.trim()).toBe(VID);

    const erste = sitzung(
      als('11111111-1111-1111-1111-111111111111') +
        `begin;\nselect geraet_vorschlag_annehmen('${VID}', ${geraet('00000000-0000-0000-0000-000000006f21')}, ${pruefarten});\n` +
        `select pg_sleep(1.5);\ncommit;\n`,
    );
    await new Promise((r) => setTimeout(r, 500));
    const zweite = sitzung(
      als('33333333-3333-3333-3333-333333333333') +
        `select geraet_vorschlag_annehmen('${VID}', ${geraet('00000000-0000-0000-0000-000000006f22')}, ${pruefarten});\n`,
    );
    const [a, b] = await Promise.all([erste, zweite]);
    expect(a.aus).toContain('00000000-0000-0000-0000-000000006f21');
    expect(a.aus).not.toMatch(/ERROR/);
    expect(b.aus).toMatch(/ERROR:.*bereits entschieden/);
    expect(b.dauer).toBeGreaterThan(700); // hat auf die Zeilensperre der ersten Transaktion gewartet

    const stand = await sitzung(
      `select (select count(*) from geraet where bezeichnung = 'Parallel') || '|' || status || '|' || geraet_id from geraet_vorschlag where id = '${VID}';`,
    );
    expect(stand.aus.trim()).toBe('1|angenommen|00000000-0000-0000-0000-000000006f21');
  }, 20_000);
});
