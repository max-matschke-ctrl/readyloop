// Test der Migration: statisch (SQL als Text) und, wenn RL_TEST_PG gesetzt ist, gegen ein echtes Postgres
// mit nachgebauter Supabase-Umgebung (tests/sql/). Beispiel: RL_TEST_PG='host=/var/run/postgresql' npm test
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TOKEN_MUSTER } from '@/domain/nutzung';
import {
  ANLASS_ARTEN,
  BETRIEBSSTATUS,
  DATUMSHERKUNFT,
  EINSATZORTE,
  EREIGNIS_TYPEN,
  FRIST_QUELLEN,
  GERAETE_KATEGORIEN,
  IMPORT_DATEITYPEN,
  IMPORT_QUELLEN,
  KI_QUELLEN,
  KATALOG_FREIGABESTATUS,
  MANGEL_SCHWEREN,
  MANGEL_STATUS,
  PRUEF_ERGEBNISSE,
  PRUEFER_TYPEN,
  ROLLEN,
  LAUF_AUSLOESER,
  LAUF_STATUS,
  MAIL_ARTEN,
  MAIL_FEHLER_CODES,
  POSTEN_ARTEN,
  POSTEN_ROLLEN,
  STUFEN,
  UEBERNAHME_ENDE_ARTEN,
  VERSAND_STATUS,
} from '@/domain/types';

/** I4e (BE-56): Ereignistypen aus 20261206000000_lebenszyklus.sql; ältere Checks kennen sie nicht. */
// I5-Typen ergänzt erst 20261208000000_inkrement5.sql (BE-65); hier wie die I4e-Typen ausgenommen.
const I5_TYPEN: readonly string[] = ['mangel_foto_hinzugefuegt', 'mangel_foto_entfernt', 'nfc_beschrieben'];
const I4E_TYPEN: readonly string[] = ['stammdaten_geaendert', 'aufbewahrung_eingestellt', 'dokument_hochgeladen', ...I5_TYPEN];

const SQL = readFileSync(path.resolve(__dirname, '../supabase/migrations/20261119000000_init.sql'), 'utf8');
const sqlOhneKommentare = SQL.replace(/--.*$/gm, '');
const klein = sqlOhneKommentare.toLowerCase();

const tabellen = [...klein.matchAll(/create table public\.(\w+)/g)].map((m) => m[1]);
const policies = [...klein.matchAll(/create policy (\w+) on ([\w.]+)\s+for (\w+)/g)].map((m) => ({
  name: m[1],
  tabelle: m[2],
  befehl: m[3],
}));

/** Werte aller check-Listen `spalte in ('a', 'b')` für eine Spalte. */
function checkWerte(spalte: string): Set<string> {
  const werte = new Set<string>();
  const re = new RegExp(`check \\(${spalte} in \\(([^)]*)\\)`, 'g');
  for (const m of sqlOhneKommentare.matchAll(re)) for (const w of m[1].matchAll(/'([^']*)'/g)) werte.add(w[1]);
  return werte;
}

describe('Migration init', () => {
  it('legt die I1-Tabellen an', () => {
    expect(tabellen.sort()).toEqual(
      [
        'bereich',
        'bereich_verantwortung',
        'ereignis',
        'geraet',
        'geraet_pruefart',
        'katalog_eintrag',
        'mitgliedschaft',
        'nachweis',
        'organisation',
        'standort',
      ].sort(),
    );
  });

  it('jede Tabelle hat RLS aktiviert', () => {
    for (const t of tabellen) expect(klein, t).toContain(`alter table public.${t} enable row level security`);
  });

  it('jede Tabelle mit Betriebsbezug hat organisation_id', () => {
    for (const t of tabellen.filter((x) => x !== 'organisation' && x !== 'katalog_eintrag')) {
      const block = klein.split(`create table public.${t} (`)[1].split(');')[0];
      expect(block, t).toMatch(/organisation_id uuid not null/);
    }
  });

  it('keine DELETE-Policy', () => {
    expect(policies.filter((p) => p.befehl === 'delete')).toEqual([]);
    expect(policies.filter((p) => p.befehl === 'all')).toEqual([]);
  });

  it('keine UPDATE- oder INSERT-Policy auf Ereignis, keine UPDATE-Policy auf Nachweis', () => {
    expect(policies.filter((p) => p.tabelle === 'public.ereignis' && p.befehl !== 'select')).toEqual([]);
    expect(policies.filter((p) => p.tabelle === 'public.nachweis' && p.befehl === 'update')).toEqual([]);
  });

  it('Nachweis und Ereignis per Trigger append-only', () => {
    expect(klein).toMatch(/create trigger nachweis_append_only before update or delete on public\.nachweis/);
    expect(klein).toMatch(/create trigger ereignis_append_only before update or delete on public\.ereignis/);
  });

  it('Katalog: global lesbar, keine Schreib-Policy', () => {
    const k = policies.filter((p) => p.tabelle === 'public.katalog_eintrag');
    expect(k).toEqual([{ name: 'katalog_eintrag_select', tabelle: 'public.katalog_eintrag', befehl: 'select' }]);
    expect(klein).toContain('revoke insert, update, delete, truncate on public.katalog_eintrag from authenticated');
  });

  it('Hilfsfunktionen sind security definer mit search_path', () => {
    for (const f of ['ist_mitglied', 'hat_rolle', 'verantwortet_bereich', 'ist_zugewiesen', 'sieht_geraet']) {
      const block = klein.split(`create or replace function app.${f}(`)[1]?.split('$$;')[0];
      expect(block, f).toBeDefined();
      expect(block).toContain('security definer');
      expect(block).toContain('stable');
      expect(block).toContain('set search_path');
    }
  });

  it('Frist-Konsistenz und Herkunft als Check', () => {
    expect(klein).toContain('constraint frist_vollstaendig check');
    expect(klein).toContain('constraint frist_gbu_begruendung check');
    expect(klein).toContain("check ((letzte_pruefung is null) = (letzte_pruefung_herkunft = 'unbekannt'))");
  });

  it('Storage-Bucket privat, keine UPDATE/DELETE-Policy', () => {
    expect(klein).toMatch(/values \('nachweise', 'nachweise', false/);
    expect(policies.filter((p) => p.tabelle === 'storage.objects').map((p) => p.befehl).sort()).toEqual(['insert', 'select']);
  });

  it.each([
    ['rolle', ROLLEN],
    ['betriebsstatus', BETRIEBSSTATUS],
    ['freigabestatus', KATALOG_FREIGABESTATUS],
    ['einsatzort', EINSATZORTE],
    ['kategorie', GERAETE_KATEGORIEN],
    ['stufe', STUFEN],
    ['frist_stufe', STUFEN],
    ['frist_quelle', FRIST_QUELLEN],
    ['ergebnis', PRUEF_ERGEBNISSE],
    ['letzte_pruefung_herkunft', DATUMSHERKUNFT.filter((h) => h !== 'import' && h !== 'ki_vorschlag')], // I4a/I4b-Herkunft: eigene Migrationen
    // I1-Migration kennt nur die I1-Typen; die I2-Typen prüft BE-9 gegen die I2-Migration.
    ['typ', EREIGNIS_TYPEN.filter((t) => ['geraet_angelegt', 'frist_freigegeben', 'nachweis_erfasst'].includes(t))],
  ] as const)('Check %s enthält genau die Werte aus types.ts', (spalte, werte) => {
    expect([...checkWerte(spalte)].sort()).toEqual([...werte].sort());
  });

  it('Prüfertypen im Katalog-Check', () => {
    for (const t of PRUEFER_TYPEN) expect(sqlOhneKommentare).toContain(`'${t}'`);
  });

  // Review-Befunde Inkrement 1 (statisch)
  const policyBlock = (name: string) => klein.split(`create policy ${name} on`)[1].split(';')[0];
  const funktion = (name: string) => klein.split(`create or replace function app.${name}(`)[1].split('$$;')[0];

  it('Befund 1: Storage-Lesen über die Nachweis-Zeile, nicht pro Gerät', () => {
    const sel = policyBlock('nachweise_select');
    expect(sel).not.toContain('sieht_geraet');
    expect(sel).toContain('from public.nachweis n');
    expect(sel).toContain('n.pdf_pfad = objects.name');
    expect(sel).toContain('app.ist_zugewiesen(n.geraet_pruefart_id)');
  });

  it('Befund 1: Storage-Upload nur in Prüfart-Ordner mit Erfassungsrecht', () => {
    const ins = policyBlock('nachweise_insert');
    expect(ins).not.toContain('sieht_geraet');
    expect(ins).toContain('from public.geraet_pruefart gp');
    expect(ins).toContain('(storage.foldername(objects.name))[3]');
    expect(ins).toContain('app.ist_zugewiesen(gp.id)');
    expect(ins).toMatch(/objects\.name ~ '\^/);
    expect(klein).toContain("geraet_pruefart_id::text || '/' || id::text || '.pdf'");
  });

  it('Befund 3: Katalogzweig prüft F-2-Eintrag, Stufe und Herstellervorrang; gbu/hersteller Stufe C', () => {
    const f = funktion('frist_stempeln');
    const katalog = f.split("elsif new.frist_quelle = 'katalog' then")[1].split('elsif')[0];
    expect(katalog).toContain('wahl.stufe is distinct from new.frist_stufe');
    expect(katalog).toContain('wahl.id is distinct from new.frist_katalog_eintrag_id');
    expect(katalog).toContain('new.herstellerfrist_monate < wahl.intervall_monate');
    expect(f).toContain('wahl := app.katalog_wahl(new.katalog_schluessel, ort)');
    expect(f.split("if new.frist_quelle = 'gbu' then")[1]).toMatch(/^\s*new\.frist_stufe := 'c';/);
    expect(f.split("elsif new.frist_quelle = 'hersteller' then")[1]).toMatch(/^\s*new\.frist_stufe := 'c';/);
  });

  it('Befund 4: Prüfart-INSERT ohne Frist, Datum nicht in der Zukunft, Herkunft nicht nachweis', () => {
    const p = policyBlock('geraet_pruefart_insert');
    expect(p).toContain('frist_monate is null');
    expect(p).toContain("letzte_pruefung <= (now() at time zone 'europe/berlin')::date");
    expect(p).toContain("letzte_pruefung_herkunft <> 'nachweis'");
  });

  it('Befund 5: Nachweis-INSERT nur mit eigener oder leerer pruefer_benutzer_id', () => {
    expect(policyBlock('nachweis_insert')).toContain('(pruefer_benutzer_id is null or pruefer_benutzer_id = auth.uid())');
  });

  it('Befund 6: Stufe-A-Höchstfrist über F-2-Auswahl (exakter Ort vor null, höchste Version)', () => {
    const w = funktion('katalog_wahl');
    expect(w).toContain('k.einsatzort = p_ort');
    expect(w).toContain('k.einsatzort is null');
    expect(w.match(/select max\(x\.version\)/g)).toHaveLength(2);
    expect(w).toContain('if found then');
    expect(funktion('frist_stempeln')).not.toContain('min(k.intervall_monate)');
  });
});

// ---------------------------------------------------------------------------
// Inkrement 2 (BE-9)
// ---------------------------------------------------------------------------

const SQL2 = readFileSync(path.resolve(__dirname, '../supabase/migrations/20261126000000_inkrement2.sql'), 'utf8');
const sql2OhneKommentare = SQL2.replace(/--.*$/gm, '');
const klein2 = sql2OhneKommentare.toLowerCase();
const tabellen2 = [...klein2.matchAll(/create table public\.(\w+)/g)].map((m) => m[1]);
const policies2 = [...klein2.matchAll(/create policy (\w+) on ([\w.]+)\s+for (\w+)/g)].map((m) => ({
  name: m[1],
  tabelle: m[2],
  befehl: m[3],
}));
const alleWerte = (text: string, spalte: string) => {
  const werte = new Set<string>();
  for (const m of text.matchAll(new RegExp(`check \\(${spalte} in \\(([^)]*)\\)`, 'g'))) {
    for (const w of m[1].matchAll(/'([^']*)'/g)) werte.add(w[1]);
  }
  return werte;
};

describe('Migration Inkrement 2', () => {
  it('I1-Migration bleibt unverändert neben I2 bestehen', () => {
    expect(SQL).toContain('-- Readyloop Inkrement 1');
    expect(tabellen2.sort()).toEqual(['anlass', 'mangel']);
  });

  it('jede neue Tabelle hat RLS und organisation_id', () => {
    for (const t of tabellen2) {
      expect(klein2, t).toContain(`alter table public.${t} enable row level security`);
      expect(klein2.split(`create table public.${t} (`)[1].split(');')[0], t).toMatch(/organisation_id uuid not null/);
    }
  });

  it('einzige DELETE-Policy ist bereich_verantwortung (Q-19), keine FOR ALL', () => {
    const del = [...policies, ...policies2].filter((p) => p.befehl === 'delete');
    expect(del).toEqual([{ name: 'bereich_verantwortung_delete', tabelle: 'public.bereich_verantwortung', befehl: 'delete' }]);
    expect(policies2.filter((p) => p.befehl === 'all')).toEqual([]);
  });

  it('keine UPDATE-Policy auf nachweis/ereignis, keine Schreib-Policy auf ereignis', () => {
    expect(policies2.filter((p) => ['public.nachweis', 'public.ereignis'].includes(p.tabelle))).toEqual([]);
  });

  it.each([
    ['art', ANLASS_ARTEN],
    ['schwere', MANGEL_SCHWEREN],
    ['status', MANGEL_STATUS],
    ['typ', EREIGNIS_TYPEN.filter((t) => !['zuordnung_geaendert', 'etikett_erneuert', 'erinnerung_einstellung_gespeichert', 'geraete_importiert', 'ki_import_eingestellt', 'export_erstellt', ...I4E_TYPEN].includes(t))], // I3M/I3/I4a/I4b/I4c/I4e-Typen: eigene Migration
  ] as const)('Check %s enthält genau die Werte aus types.ts', (spalte, werte) => {
    expect([...alleWerte(sql2OhneKommentare, spalte)].sort()).toEqual([...werte].sort());
  });

  it('Prüfertypen der Mitgliedschaft im Check', () => {
    const block = klein2.split('add column pruefer_typen')[1].split(';')[0];
    for (const t of PRUEFER_TYPEN) expect(block).toContain(`'${t}'`);
  });

  it('jede RPC ist security invoker und für authenticated freigegeben', () => {
    const rpcs = [...klein2.matchAll(/create or replace function public\.(\w+)\(/g)].map((m) => m[1]);
    expect(rpcs.sort()).toEqual(['benutzer_id_fuer_email', 'betriebsstatus_setzen', 'frist_setzen', 'geraet_anlegen', 'geraet_verschieben', 'mitglied_speichern']);
    for (const r of rpcs.filter((x) => x !== 'benutzer_id_fuer_email')) {
      const kopf = klein2.split(`create or replace function public.${r}(`)[1].split('$$')[0];
      expect(kopf, r).toContain('security invoker');
      expect(kopf, r).not.toContain('security definer');
    }
    expect(klein2).toMatch(/grant execute on function public\.geraet_anlegen\(jsonb, jsonb\)[^;]*to authenticated/);
  });

  it('Konto-Suche per E-Mail nur für service_role', () => {
    expect(klein2).toContain('revoke all on function public.benutzer_id_fuer_email(text) from public, anon, authenticated');
    expect(klein2).toContain('grant execute on function public.benutzer_id_fuer_email(text) to service_role;');
    expect(klein2).not.toMatch(/benutzer_id_fuer_email\(text\) to authenticated/);
  });

  it('Hilfsfunktionen prüfen aktive Mitgliedschaft', () => {
    for (const f of ['ist_mitglied', 'hat_rolle', 'verantwortet_bereich', 'ist_zugewiesen']) {
      const block = klein2.split(`create or replace function app.${f}(`)[1].split('$$;')[0];
      expect(block, f).toContain('m.aktiv');
      expect(block, f).toContain('security definer');
    }
  });

  it('Spalten-Grants: geraet nur bereich_id/betriebsstatus, nachweis/ereignis ohne UPDATE-Grant', () => {
    expect(klein2).toContain('grant update (bereich_id, betriebsstatus) on public.geraet to authenticated');
    expect(klein2).not.toMatch(/grant update[^;]*on public\.(nachweis|ereignis)/);
    expect(klein2).toMatch(/alter table public\.nachweis\s+add column pdf_dateiname text not null default 'nachweis\.pdf'/);
  });

  it('Ereignisse nur per Trigger (security definer) und Kontext aus set_config', () => {
    const triggerFns = [...klein2.matchAll(/create or replace function app\.(\w+)\(\)\s+returns trigger([^$]*)\$\$/g)];
    expect(triggerFns.length).toBeGreaterThanOrEqual(8);
    for (const [, name, kopf] of triggerFns) expect(kopf, name).toContain('security definer');
    expect(klein2).toContain("set_config('readyloop.kontext'");
    expect(klein2).not.toMatch(/insert into public\.ereignis[^;]*\n[^;]*security invoker/);
  });
});

// ---------------------------------------------------------------------------
// Review-Befunde Inkrement 2 (eigene Migration, bestehende bleiben unverändert)
// ---------------------------------------------------------------------------

const SQL3 = readFileSync(path.resolve(__dirname, '../supabase/migrations/20261127000000_review_i2.sql'), 'utf8');
const klein3 = SQL3.replace(/--.*$/gm, '').toLowerCase();
const block3 = (start: string) => klein3.split(start)[1].split('$$;')[0];

describe('Migration Review I2', () => {
  it('keine neuen Tabellen, keine DELETE- oder FOR-ALL-Policy', () => {
    expect(klein3).not.toMatch(/create table/);
    expect(klein3).not.toMatch(/create policy \w+ on [\w.]+\s+for (delete|all)/);
  });

  it('Befund 1: anlass_erledigt mit Erfassungszeitpunkt bei gleichem Datum', () => {
    const f = block3('create or replace function app.anlass_erledigt(');
    expect(f).toContain('security definer');
    expect(f).toContain("n.ergebnis in ('ohne_maengel', 'maengel_weiterbetrieb')");
    expect(f).toContain('n.pruefdatum > p_datum or (n.pruefdatum = p_datum and n.erfasst_am > p_erfasst_am)');
  });

  it('Befund 3: Aufheben eines erledigten Anlasses wird abgelehnt', () => {
    const f = block3('create or replace function app.anlass_pruefen(');
    const update = f.split("if tg_op = 'insert' then")[1].split('return new;\n  end if;')[1];
    expect(update).toContain('if app.anlass_erledigt(old.geraet_pruefart_id, old.datum, old.erfasst_am) then');
  });

  it('Befund 4: mangel_insert verlangt bei Sifa und VER einen Verantwortlichen', () => {
    const p = klein3.split('create policy mangel_insert on public.mangel')[1].split(';')[0];
    expect(klein3).toContain('drop policy mangel_insert on public.mangel;');
    expect(p).toMatch(/hat_rolle\(organisation_id, array\['sifa'\]\) and verantwortlich_id is not null/);
    expect(p).toMatch(/verantwortet_geraet\(geraet_id\)\s+and verantwortlich_id is not null/);
    expect(p).toContain('app.ist_zugewiesen(geraet_pruefart_id) and verantwortlich_id is null');
  });

  it('Befund 5: email nicht im Spalten-Grant; mitglied_emails nur für Admins; E-Mail nicht änderbar', () => {
    expect(klein3).toContain('revoke select on public.mitgliedschaft from authenticated;');
    const grant = klein3.split('grant select (')[1].split(')')[0];
    expect(grant).not.toContain('email');
    expect(grant).toContain('anzeigename');
    expect(klein3).toContain('revoke update (email) on public.mitgliedschaft from authenticated;');
    const f = block3('create or replace function public.mitglied_emails(');
    expect(f).toContain('security definer');
    expect(f).toContain("app.hat_rolle(p_organisation, array['admin'])");
    const speichern = block3('create or replace function public.mitglied_speichern(').split('else')[0];
    expect(speichern).toContain('security invoker');
    expect(speichern).not.toContain('email');
  });
});

// ---------------------------------------------------------------------------
// Inkrement I3M (BE-19): eigene Migration, frühere bleiben unverändert
// ---------------------------------------------------------------------------

const MIGRATIONEN = path.resolve(__dirname, '../supabase/migrations');
const SQL4 = readFileSync(path.join(MIGRATIONEN, '20261128000000_inkrement3m.sql'), 'utf8');
const sql4OhneKommentare = SQL4.replace(/--.*$/gm, '');
const klein4 = sql4OhneKommentare.toLowerCase();
const tabellen4 = [...klein4.matchAll(/create table public\.(\w+)/g)].map((m) => m[1]);
const policies4 = [...klein4.matchAll(/create policy (\w+) on ([\w.]+)\s+for (\w+)/g)].map((m) => ({
  name: m[1],
  tabelle: m[2],
  befehl: m[3],
}));
const funktionen4 = [...klein4.matchAll(/create or replace function ((?:app|public)\.\w+)\(([^)]*)\)/g)].map((m) => ({
  name: m[1],
  parameter: m[2],
}));
const block4 = (start: string) => klein4.split(start)[1].split('$$;')[0];

describe('Migration Inkrement I3M', () => {
  it('Migrationsversionen sind eindeutig (Zeitstempel-Präfix)', () => {
    const versionen = readdirSync(MIGRATIONEN).filter((f) => f.endsWith('.sql')).map((f) => f.split('_')[0]);
    expect(new Set(versionen).size).toBe(versionen.length);
    // I4 (§16.0.1): Zeitstempel fest; neue Migrationen nur danach (BE-46, BE-50, …; I5: BE-65)
    expect(versionen.indexOf('20261203000000')).toBeGreaterThanOrEqual(0);
    expect(versionen.filter((v) => v > '20261203000000').every((v) => ['20261204000000', '20261205000000', '20261206000000', '20261207000000', '20261208000000', '20261209000000', '20261210000000'].includes(v))).toBe(true);
  });

  it('neue Tabellen geraet_token und uebernahme mit RLS und organisation_id', () => {
    expect(tabellen4.sort()).toEqual(['geraet_token', 'uebernahme']);
    for (const t of tabellen4) {
      expect(klein4, t).toContain(`alter table public.${t} enable row level security`);
      expect(klein4.split(`create table public.${t} (`)[1].split(');')[0], t).toMatch(/organisation_id uuid not null/);
      expect(klein4, t).toContain(`revoke all on public.${t} from anon`);
    }
  });

  it('weiterhin einzige DELETE-Policy auf bereich_verantwortung; keine FOR ALL', () => {
    const del = [...policies, ...policies2, ...policies4].filter((p) => p.befehl === 'delete');
    expect(del).toEqual([{ name: 'bereich_verantwortung_delete', tabelle: 'public.bereich_verantwortung', befehl: 'delete' }]);
    expect(policies4.filter((p) => p.befehl === 'all')).toEqual([]);
  });

  it('keine INSERT/UPDATE-Policy auf uebernahme; Schreiben nur über Funktionen', () => {
    expect(policies4.filter((p) => p.tabelle === 'public.uebernahme')).toEqual([
      { name: 'uebernahme_select', tabelle: 'public.uebernahme', befehl: 'select' },
    ]);
    expect(klein4).toContain('revoke insert, update, delete, truncate on public.uebernahme from authenticated');
  });

  it('grant execute an anon genau einmal (geraet_oeffentlich)', () => {
    const anon = [...klein4.matchAll(/grant execute on function ([^;]*?) to ([^;]*);/g)].filter((m) => /\banon\b/.test(m[2]));
    expect(anon.map((m) => m[1].trim())).toEqual(['public.geraet_oeffentlich(text)']);
    for (const f of [SQL, SQL2, SQL3]) expect(f.toLowerCase()).not.toMatch(/grant execute[^;]*to [^;]*\banon\b/);
  });

  it('jede neue Funktion hat revoke execute from public, anon (geraet_oeffentlich: from public)', () => {
    for (const f of funktionen4) {
      const signatur = `${f.name}(${f.parameter.split(',').map((p) => p.trim().split(/\s+/).at(-1)).filter(Boolean).join(', ')})`;
      if (f.name === 'public.geraet_oeffentlich') {
        expect(klein4).toContain(`revoke execute on function ${signatur} from public;`);
      } else {
        expect(klein4, signatur).toMatch(new RegExp(`revoke execute on function ${signatur.replace(/[().[\]]/g, '\\$&')} from public, anon`));
      }
    }
  });

  it('security definer: QR-Seite, Kurzansicht, Übernahme; etikett_erneuern invoker; search_path gesetzt', () => {
    for (const f of ['public.geraet_oeffentlich(', 'public.ma_kurzansichten(', 'public.uebernahme_starten(', 'public.uebernahme_beenden(']) {
      const kopf = klein4.split(`create or replace function ${f}`)[1].split('$$')[0];
      expect(kopf, f).toContain('security definer');
      expect(kopf, f).toContain('set search_path = public, pg_temp');
    }
    const erneuern = klein4.split('create or replace function public.etikett_erneuern(')[1].split('$$')[0];
    expect(erneuern).toContain('security invoker');
    for (const f of funktionen4) {
      const kopf = klein4.split(`create or replace function ${f.name}(`)[1].split('$$')[0];
      expect(kopf, f.name).toContain('set search_path');
    }
  });

  it.each([
    ['ende_art', UEBERNAHME_ENDE_ARTEN],
    ['typ', EREIGNIS_TYPEN.filter((t) => t !== 'erinnerung_einstellung_gespeichert' && t !== 'geraete_importiert' && t !== 'ki_import_eingestellt' && t !== 'export_erstellt' && !I4E_TYPEN.includes(t))], // I3/I4a/I4b/I4c/I4e-Typ: eigene Migration
  ] as const)('Check %s enthält genau die Werte aus types.ts', (spalte, werte) => {
    expect([...alleWerte(sql4OhneKommentare, spalte)].sort()).toEqual([...werte].sort());
  });

  it('Token: Check-Muster = TOKEN_MUSTER, eindeutig, ein aktiver je Gerät, 16 Zufallsbytes', () => {
    const block = klein4.split('create table public.geraet_token (')[1].split(');')[0];
    const muster = SQL4.split('create table public.geraet_token (')[1].match(/token ~ '([^']*)'/)![1];
    expect(muster).toBe(TOKEN_MUSTER.source);
    expect(block).toContain('token text not null unique');
    expect(klein4).toMatch(/create unique index geraet_token_ein_aktiver on public\.geraet_token \(geraet_id\) where aktiv/);
    expect(block4('create or replace function app.neuer_token(')).toContain('gen_random_bytes(16)');
    expect(block4('create or replace function public.geraet_oeffentlich(')).toContain(`!~ '${TOKEN_MUSTER.source.toLowerCase()}'`);
  });

  it('Übernahme: höchstens eine offene je Gerät, Ende-Felder gekoppelt', () => {
    expect(klein4).toMatch(/create unique index uebernahme_eine_offene on public\.uebernahme \(geraet_id\) where bis is null/);
    expect(klein4).toContain('check ((bis is null) = (ende_art is null))');
  });

  it('geraet_oeffentlich liefert keine Personen- oder Bereichsfelder', () => {
    const json = block4('create or replace function app.geraet_status_json(');
    for (const verboten of ['zugeordnet_an', 'benutzer_name', 'erfasst_von_name', 'anzeigename', 'bereich_id', 'beschreibung', "'bereich_name'"]) {
      expect(json, verboten).not.toContain(verboten);
    }
    expect(json).toContain('where n.rang = 1');
  });

  it('Zuordnung: Spalte mit Check, Spalten-Grant, Ereignis ohne Person', () => {
    expect(klein4).toContain("check (zugeordnet_an is null or kategorie = 'personenbezogen')");
    expect(klein4).toContain('grant update (zugeordnet_an) on public.geraet to authenticated');
    const ereignis = block4('create or replace function app.zuordnung_ereignis(');
    expect(ereignis).toContain("jsonb_build_object('zugeordnet', new.zugeordnet_an is not null)");
    expect(ereignis).not.toMatch(/'zugeordnet_an'|mitglied_name/);
  });

  it('Mitgliedschaft: VER nur mitarbeiter; Austritt-Trigger; Pseudonymisierung mit pg_cron nur wenn verfügbar', () => {
    expect(klein4).toMatch(/create policy mitgliedschaft_insert_mitarbeiter on public\.mitgliedschaft\s+for insert[^;]*rolle = 'mitarbeiter'/);
    expect(block4('create or replace function app.mitarbeiter_austritt(')).toContain("ende_art = 'austritt'");
    expect(block4('create or replace function app.uebernahmen_pseudonymisieren(')).toContain("interval '90 days'");
    expect(klein4).toContain("pg_available_extensions where name = 'pg_cron'");
  });

  it('Mangel: MA-Insert ohne Prüfart/Verantwortlichen mit Termin nach Schwere', () => {
    const p = klein4.split('create policy mangel_insert on public.mangel')[1].split(';')[0];
    expect(p).toMatch(/hat_rolle\(organisation_id, array\['mitarbeiter'\]\)\s+and geraet_pruefart_id is null and nachweis_id is null and verantwortlich_id is null/);
    expect(p).toContain("termin = app.heute() + case schwere when 'gefaehrlich' then 0 when 'erheblich' then 30 else 90 end");
  });
});

// ---------------------------------------------------------------------------
// Review I3M (Backend): eigene Migration, 20261128000000 bleibt unverändert
// ---------------------------------------------------------------------------

const SQL5 = readFileSync(path.join(MIGRATIONEN, '20261129000000_review_i3m.sql'), 'utf8');
const klein5 = SQL5.replace(/--.*$/gm, '').toLowerCase();
const block5 = (start: string) => klein5.split(start)[1].split('$$;')[0];

describe('Migration Review I3M', () => {
  it('F-24: Status-JSON und QR-Seite ohne interne IDs; geraet_id nur für Mitglieder der aktuellen Organisation', () => {
    const json = block5('create or replace function app.geraet_status_json(');
    for (const verboten of ["'id'", "'organisation_id'", "'geraet_pruefart_id'", "'geraet_id'", 'zugeordnet_an', 'benutzer_name', 'beschreibung']) {
      expect(json, verboten).not.toContain(verboten);
    }
    expect(json).toContain("'pruefart_nr', pa.nr");
    const oeffentlich = block5('create or replace function public.geraet_oeffentlich(');
    expect(oeffentlich).toMatch(/if auth\.uid\(\) is not null and p_organisation = v_org and app\.ist_mitglied\(v_org\) then\s+v_json := v_json \|\| jsonb_build_object\('geraet_id'/);
    expect(oeffentlich).toContain('security definer');
    expect(block5('create or replace function public.ma_kurzansichten(')).toContain("'geraet_id', g.id");
  });

  it('anon: genau geraet_oeffentlich(text, uuid); alte Signatur entfernt', () => {
    const anon = [...klein5.matchAll(/grant execute on function ([^;]*?) to ([^;]*);/g)].filter((m) => /\banon\b/.test(m[2]));
    expect(anon.map((m) => m[1].trim())).toEqual(['public.geraet_oeffentlich(text, uuid)']);
    expect(klein5).toContain('drop function public.geraet_oeffentlich(text);');
    expect(klein5).toContain('revoke execute on function public.geraet_oeffentlich(text, uuid) from public;');
  });

  it('F-27/US-32: direkter SELECT nur auf offene Übernahmen (auch MA, auch ADM)', () => {
    const p = klein5.split('create policy uebernahme_select on public.uebernahme')[1].split(';')[0];
    expect(p).toMatch(/using \(\s+bis is null and \(/);
    expect(klein5).toContain('drop policy uebernahme_select on public.uebernahme');
  });

  it('uebernahmen_verlauf: ein Gerät, nur admin, nur 90 Tage, security definer, nicht für anon', () => {
    const kopf = klein5.split('create or replace function public.uebernahmen_verlauf(')[1].split('$$')[0];
    expect(kopf).toMatch(/^p_geraet uuid\)/);
    expect(kopf).toContain('security definer');
    expect(kopf).toContain('set search_path = public, pg_temp');
    expect(kopf).not.toContain('beendet_von');
    const rumpf = block5('create or replace function public.uebernahmen_verlauf(');
    expect(rumpf).toContain('u.geraet_id = p_geraet');
    expect(rumpf).toContain("app.hat_rolle(u.organisation_id, array['admin'])");
    expect(rumpf).toContain("u.bis > now() - interval '90 days'");
    expect(rumpf).toContain('u.pseudonymisiert_am is null');
    expect(klein5).toContain('revoke execute on function public.uebernahmen_verlauf(uuid) from public, anon');
  });

  it('pg_cron fehlt im Supabase-Kontext → RAISE WARNING mit Anweisung (nicht still)', () => {
    const block = klein5.split('do $do$')[1].split('$do$;')[0];
    expect(block).toMatch(/elsif exists \(select 1 from pg_roles where rolname = 'supabase_admin'\) then\s+raise warning/);
    expect(block).toContain('cron.schedule(v_job');
    expect(SQL5).toContain('pg_cron aktivieren');
  });
});

// ---------------------------------------------------------------------------
// Inkrement I3 – E-Mail-Erinnerungen (BE-27): eigene Migration, frühere unverändert
// ---------------------------------------------------------------------------

const SQL6 = readFileSync(path.join(MIGRATIONEN, '20261130000000_inkrement3.sql'), 'utf8');
const sql6OhneKommentare = SQL6.replace(/--.*$/gm, '');
const klein6 = sql6OhneKommentare.toLowerCase();
const tabellen6 = [...klein6.matchAll(/create table public\.(\w+)/g)].map((m) => m[1]);
const policies6 = [...klein6.matchAll(/create policy (\w+) on ([\w.]+)\s+for (\w+)(?:\s+to (\w+))?/g)].map((m) => ({
  name: m[1],
  tabelle: m[2],
  befehl: m[3],
  rolle: m[4],
}));
const funktionen6 = [...klein6.matchAll(/create or replace function ((?:app|public)\.\w+)\(([^)]*)\)/g)].map((m) => ({
  name: m[1],
  signatur: `${m[1]}(${m[2]
    .split(',')
    .map((p) => p.trim().split(/\s+/)[1])
    .filter(Boolean)
    .join(', ')})`,
}));
const block6 = (start: string) => klein6.split(start)[1].split('$$;')[0];
const esc = (t: string) => t.replace(/[().[\]|*+?]/g, '\\$&');
const SYSTEM_RPCS = [
  'public.erinnerung_lauf_starten(date, text, boolean)',
  'public.erinnerung_lauf_beenden(uuid, text)',
  'public.erinnerung_versand_reservieren(jsonb, jsonb)',
  'public.erinnerung_versand_status(uuid, text, int, text, text)',
  'public.erinnerung_status_per_anbieter(text, text)',
  'public.mail_abmelden_system(uuid, uuid, text, boolean)',
];

describe('Migration Inkrement I3', () => {
  it('fünf neue Tabellen, RLS an, organisation_id auf allen außer erinnerung_lauf', () => {
    expect(tabellen6.sort()).toEqual(['erinnerung_einstellung', 'erinnerung_lauf', 'erinnerung_posten', 'mail_abmeldung', 'mail_versand']);
    for (const t of tabellen6) {
      expect(klein6, t).toContain(`alter table public.${t} enable row level security`);
      const block = klein6.split(`create table public.${t} (`)[1].split(');')[0];
      if (t === 'erinnerung_lauf') expect(block).not.toContain('organisation_id');
      else expect(block, t).toMatch(/organisation_id uuid not null/);
    }
  });

  it('keine Policy auf Versand, Posten, Lauf; keine DELETE-Policy; Policies nur für authenticated', () => {
    for (const t of ['mail_versand', 'erinnerung_posten', 'erinnerung_lauf']) {
      expect(policies6.filter((p) => p.tabelle === `public.${t}`), t).toEqual([]);
    }
    expect(policies6.filter((p) => p.befehl === 'delete' || p.befehl === 'all')).toEqual([]);
    expect(policies6.length).toBeGreaterThanOrEqual(6);
    for (const p of policies6) expect(p.rolle, p.name).toBe('authenticated');
    expect(klein6).toMatch(/revoke all on public\.erinnerung_lauf, public\.mail_versand, public\.erinnerung_posten from authenticated/);
  });

  it('Versand ohne Betreff, Inhalt, E-Mail-Adresse (F-41)', () => {
    const block = klein6.split('create table public.mail_versand (')[1].split(');')[0];
    for (const verboten of ['betreff', 'subject', 'html', 'email', 'adresse', 'inhalt']) {
      expect(block.replace(/--.*$/gm, ''), verboten).not.toMatch(new RegExp(`\\b${verboten.trim()}\\b`));
    }
    expect(block).toContain('unique (organisation_id, empfaenger_benutzer_id, lauf_datum)');
    expect(block).toContain('check (versuche between 0 and 3)');
    expect(klein6).toContain('unique (versand_id, schluessel)');
    expect(klein6).toMatch(/create unique index erinnerung_lauf_ein_laufender on public\.erinnerung_lauf \(lauf_datum\) where status = 'laeuft'/);
  });

  it.each([
    ['art', [...MAIL_ARTEN, ...POSTEN_ARTEN, 'pruefer_woche', 'ma_hinweis'].filter((a) => a !== 'mangel_sofort')], // I4d: eigene Migration (BE-50)
    ['status', [...VERSAND_STATUS, ...LAUF_STATUS]],
    ['fehler_code', MAIL_FEHLER_CODES],
    ['ausloeser', LAUF_AUSLOESER],
    ['rolle', POSTEN_ROLLEN],
    ['typ', EREIGNIS_TYPEN.filter((t) => t !== 'geraete_importiert' && t !== 'ki_import_eingestellt' && t !== 'export_erstellt' && !I4E_TYPEN.includes(t))], // I4a/I4b/I4c/I4e-Typ: eigene Migration
  ] as const)('Check %s enthält genau die Werte aus types.ts', (spalte, werte) => {
    expect([...alleWerte(sql6OhneKommentare, spalte)].sort()).toEqual([...new Set(werte)].sort());
  });

  it('jede neue Funktion: revoke execute from public, anon; search_path gesetzt', () => {
    expect(funktionen6.length).toBeGreaterThanOrEqual(18);
    for (const f of funktionen6) {
      expect(klein6, f.signatur).toMatch(new RegExp(`revoke execute on function ${esc(f.signatur)} from public, anon`));
      const kopf = klein6.split(`create or replace function ${f.name}(`)[1].split('$$')[0];
      expect(kopf, f.name).toContain('set search_path');
    }
  });

  it('System-RPCs: security definer, revoke auch von authenticated, grant nur an service_role', () => {
    for (const sig of SYSTEM_RPCS) {
      const name = sig.split('(')[0];
      const kopf = klein6.split(`create or replace function ${name}(`)[1].split('$$')[0];
      expect(kopf, sig).toContain('security definer');
      expect(kopf, sig).toContain('set search_path = public, pg_temp');
      expect(klein6, sig).toMatch(new RegExp(`revoke execute on function ${esc(sig)} from public, anon, authenticated`));
    }
    const grant = klein6.match(/grant execute on function (public\.erinnerung_lauf_starten[^;]*?) to (\w+);/)!;
    expect(grant[2]).toBe('service_role');
    for (const sig of SYSTEM_RPCS) expect(grant[1].replace(/\s+/g, ' '), sig).toContain(sig);
    for (const f of ['app.mail_pseudonymisieren()', 'app.erinnerungen_ausloesen()']) {
      expect(klein6, f).toMatch(new RegExp(`revoke execute on function ${esc(f)} from public, anon, authenticated`));
    }
  });

  it('mail_protokoll: nur ADM/SIF (42501), authenticated ja, anon nein, MA-Hinweise maskiert, kein Personenfilter', () => {
    const kopf = klein6.split('create or replace function public.mail_protokoll(')[1].split('$$')[0];
    expect(kopf).toContain('security definer');
    expect(kopf).not.toMatch(/p_(empfaenger|benutzer|person)/);
    const rumpf = block6('create or replace function public.mail_protokoll(');
    expect(rumpf).toContain("app.hat_rolle(p_org, array['admin', 'sifa'])");
    expect(rumpf).toContain("errcode = '42501'");
    expect(rumpf).toContain("v.art <> 'ma_hinweis' or v.status in ('fehler', 'bounce', 'beschwerde') as sichtbar");
    expect(rumpf).toContain("p_status = 'probleme' and v.status in ('fehler', 'bounce', 'beschwerde')");
    expect(klein6).toContain('grant execute on function public.mail_protokoll(uuid, date, date, text, text, uuid, int, int) to authenticated;');
  });

  it('anon: keine neue Freigabe (grant execute an anon bleibt genau einmal: geraet_oeffentlich)', () => {
    expect([...klein6.matchAll(/grant execute on function [^;]*? to ([^;]*);/g)].filter((m) => /\banon\b/.test(m[1]))).toEqual([]);
    expect(klein6).not.toMatch(/grant [^;]* to [^;]*\banon\b/);
  });

  it('Unveränderlichkeit: Trigger auf Posten, Versand, Lauf; Statusübergänge nach F-41; kein DELETE', () => {
    const versand = block6('create or replace function app.mail_versand_pruefen(');
    expect(versand).toContain("(old.status = 'vorbereitet' and new.status in ('versendet', 'fehler', 'vorschau'))");
    expect(versand).toContain("(old.status = 'versendet' and new.status in ('zugestellt', 'bounce', 'beschwerde'))");
    expect(versand).toContain("(old.status = 'zugestellt' and new.status in ('bounce', 'beschwerde'))");
    for (const t of ['mail_versand', 'erinnerung_posten', 'erinnerung_lauf']) {
      expect(klein6, t).toMatch(new RegExp(`before delete on public\\.${t}\\s+for each row execute function app\\.verbiete_loeschen\\(\\)`));
      expect(klein6, t).toMatch(new RegExp(`before update on public\\.${t}\\s+for each row`));
    }
  });

  it('Einstellung: Trigger stempelt, prüft Auswahl (23514) und schreibt Ereignis mit alt/neu', () => {
    const pruefen = block6('create or replace function app.erinnerung_einstellung_pruefen(');
    expect(pruefen).toContain("errcode = '23514'");
    expect(pruefen).toContain('new.geaendert_von := auth.uid()');
    const ereignis = block6('create or replace function app.erinnerung_einstellung_ereignis(');
    expect(ereignis).toContain("'erinnerung_einstellung_gespeichert'");
    expect(ereignis).toMatch(/'alt', case when tg_op = 'update' then app\.erinnerung_einstellung_json\(old\) else null end/);
    expect(klein6).toContain('check (app.staffel_gueltig(staffel_tage))');
    expect(klein6).toContain('eskalation_sifa <= eskalation_admin and eskalation_admin <= 90');
  });

  it('Jobs: Lauf Mo–Fr 05:00 UTC über pg_net mit Vault-Secrets; Pseudonymisierung 03:20 Berlin; laute Warnung', () => {
    expect(SQL6).toContain("perform cron.schedule(v_job_lauf, '0 5 * * 1-5', v_cmd_lauf)");
    // F-36: Fortsetzung nach Lauf mit Status teilweise (Zeitbudget) – gleicher Auslöser, 05:20 UTC
    expect(SQL6).toContain("v_job_fortsetzung constant text := 'readyloop_erinnerungen_fortsetzung'");
    expect(SQL6).toContain("perform cron.schedule(v_job_fortsetzung, '20 5 * * 1-5', v_cmd_lauf)");
    expect(SQL6).toContain("perform cron.schedule(v_job_pseudo, '20 1,2 * * *', v_cmd_pseudo)");
    expect(SQL6).toContain("extract(hour from now() at time zone 'Europe/Berlin') = 3");
    const ausloesen = block6('create or replace function app.erinnerungen_ausloesen(');
    expect(ausloesen).toContain("name = 'readyloop_cron_url'");
    expect(ausloesen).toContain("name = 'readyloop_cron_secret'");
    expect(ausloesen).toContain('net.http_post(');
    expect(ausloesen).toContain('timeout_milliseconds := 55000');
    expect(ausloesen).toContain(`'{"ausloeser":"pg_cron"}'`);
    expect(SQL6).toMatch(/raise warning 'READYLOOP F-36: Vault-Secrets fehlen/);
    expect(SQL6.match(/message = 'READYLOOP F-36:/g)?.length).toBe(2);
    expect(block6('create or replace function app.mail_pseudonymisieren(')).toContain("interval '90 days'");
  });

  it('Lauf (F-36): teilweise blockiert nicht, manueller Lauf blockiert nicht, vorbereitet abgebrochener Läufe → fehler', () => {
    const starten = block6('create or replace function public.erinnerung_lauf_starten(');
    expect(starten).toMatch(/status = 'fertig' and ausloeser <> 'manuell'/);
    expect(starten).toMatch(/set status = 'fehler', fehler_code = 'abgebrochen'/);
    expect(starten).toMatch(/mv\.status = 'vorbereitet'[\s\S]*l\.status <> 'laeuft'/);
    expect(block6('create or replace function public.erinnerung_lauf_beenden(')).toContain("('fertig', 'teilweise', 'fehler')");
    expect(block6('create or replace function app.erinnerung_lauf_pruefen(')).toContain("('fertig', 'teilweise', 'fehler')");
    const vercel = JSON.parse(readFileSync(path.resolve(__dirname, '../vercel.json'), 'utf8')) as { crons: { path: string; schedule: string }[] };
    expect(vercel.crons).toEqual([
      { path: '/api/cron/erinnerungen', schedule: '0 5 * * 1-5' },
      { path: '/api/cron/erinnerungen', schedule: '20 5 * * 1-5' },
    ]);
  });

  it('frühere Migrationen bleiben unverändert (I3-Ereignistyp nur in der neuen Migration)', () => {
    for (const f of readdirSync(MIGRATIONEN).filter((x) => x.endsWith('.sql') && x < '20261130')) {
      expect(readFileSync(path.join(MIGRATIONEN, f), 'utf8'), f).not.toContain('erinnerung');
    }
  });
});

// ---------------------------------------------------------------------------
// Inkrement I4a – Excel/CSV-Import (BE-34): eigene Migration, frühere unverändert
// ---------------------------------------------------------------------------

const SQL7 = readFileSync(path.join(MIGRATIONEN, '20261202000000_import.sql'), 'utf8');
const sql7OhneKommentare = SQL7.replace(/--.*$/gm, '');
const klein7 = sql7OhneKommentare.toLowerCase();
const policies7 = [...klein7.matchAll(/create policy (\w+) on ([\w.]+)\s+for (\w+)(?:\s+to (\w+))?/g)].map((m) => ({
  name: m[1],
  tabelle: m[2],
  befehl: m[3],
  rolle: m[4],
}));
const kopf7 = (name: string) => klein7.split(`create or replace function ${name}(`)[1].split('$$')[0];
const block7 = (name: string) => klein7.split(`create or replace function ${name}(`)[1].split('$$;')[0];

describe('Migration Inkrement I4a', () => {
  it('Tabelle geraet_import mit RLS, organisation_id, Checks; geraet.import_id mit Fremdschlüssel', () => {
    expect([...klein7.matchAll(/create table public\.(\w+)/g)].map((m) => m[1])).toEqual(['geraet_import']);
    expect(klein7).toContain('alter table public.geraet_import enable row level security');
    const block = klein7.split('create table public.geraet_import (')[1].split(');')[0];
    expect(block).toMatch(/organisation_id uuid not null/);
    expect(block).toContain("check (quelle in ('datei'))");
    expect(block).toContain("check (datei_typ in ('xlsx', 'csv'))");
    expect(block).toContain('check (zeilen_gesamt between 1 and 500)');
    expect(block).toContain('check (angelegt between 1 and zeilen_gesamt)');
    expect(block).toContain('check (length(dateiname) between 1 and 200)');
    expect(block).toContain("check (datei_sha256 ~ '^[0-9a-f]{64}$')");
    expect(block).toContain('unique (id, organisation_id)');
    expect(block).not.toMatch(/\b(inhalt|datei_inhalt|bytes|pfad)\b/); // F-50: keine Datei
    expect(klein7).toMatch(/foreign key \(import_id, organisation_id\) references public\.geraet_import \(id, organisation_id\)/);
    expect(klein7).toContain('revoke all on public.geraet_import from anon');
    expect(klein7).toContain('revoke update, delete, truncate on public.geraet_import from authenticated');
  });

  it('keine UPDATE-/DELETE-Policy auf geraet_import; Trigger verbietet beides (auch service_role)', () => {
    const p = policies7.filter((x) => x.tabelle === 'public.geraet_import');
    expect(p.map((x) => x.befehl).sort()).toEqual(['insert', 'select']);
    for (const x of policies7) expect(x.rolle, x.name).toBe('authenticated');
    expect(klein7).toMatch(/before update or delete on public\.geraet_import\s+for each row execute function app\.verbiete_aenderung\(\)/);
    const select = klein7.split('create policy geraet_import_select')[1].split(';')[0];
    expect(select).toContain("app.hat_rolle(organisation_id, array['admin'])");
    expect(select).toContain("app.hat_rolle(organisation_id, array['verantwortlicher']) and erstellt_von = auth.uid()");
    const insert = klein7.split('create policy geraet_import_insert')[1].split(';')[0];
    expect(insert).toContain("array['admin', 'verantwortlicher']");
    expect(insert).toContain('erstellt_von = auth.uid()');
    // Nur über die RPC (Entscheidung Max): Policy und Stempel-Trigger verlangen die von geraete_importieren gesetzte ID
    expect(insert).toContain("id = app.uuid_oder_null(current_setting('readyloop.import_id', true))");
    expect(block7('app.geraet_import_stempeln')).toContain("current_setting('readyloop.import_id', true)");
    expect(block7('app.geraet_import_stempeln')).toContain("errcode = '42501'");
    const rpc = block7('public.geraete_importieren');
    expect(rpc).toContain("set_config('readyloop.import_id', v_import::text, true)");
    expect(rpc).toContain("set_config('readyloop.import_id', '', true)");
  });

  it.each([
    ['letzte_pruefung_herkunft', DATUMSHERKUNFT.filter((h) => h !== 'ki_vorschlag')],
    ['typ', EREIGNIS_TYPEN.filter((t) => t !== 'ki_import_eingestellt' && t !== 'export_erstellt' && !I4E_TYPEN.includes(t))], // I4b/I4c/I4e: eigene Migration (BE-40, BE-46, BE-56)
  ] as const)('Check %s enthält genau die Werte aus types.ts (inkl. import / geraete_importiert)', (spalte, werte) => {
    expect([...alleWerte(sql7OhneKommentare, spalte)].sort()).toEqual([...new Set(werte)].sort());
  });

  it('Herkunft-Constraint ersetzt, Konsistenz-Check aus init bleibt', () => {
    expect(klein7).toContain('alter table public.geraet_pruefart drop constraint geraet_pruefart_letzte_pruefung_herkunft_check');
    expect(klein7).not.toMatch(/drop constraint letzte_pruefung_herkunft\b/);
    expect(block7('app.pruefart_herkunft_import_pruefen')).toContain('g.import_id is not null');
  });

  it('geraete_importieren: security invoker, search_path, keine Frist-Spalten, 1–500, Zeilennummer im Fehler', () => {
    const kopf = kopf7('public.geraete_importieren');
    expect(kopf).toContain('security invoker');
    expect(kopf).toContain('set search_path = public, pg_temp');
    const rumpf = block7('public.geraete_importieren');
    expect(rumpf).not.toMatch(/(?<![a-z])frist_/); // herstellerfrist_* ist erlaubt, frist_* nie (F-55)
    expect(rumpf).toContain('v_anzahl < 1 or v_anzahl > 500');
    expect(rumpf).toContain("raise exception 'zeile %: %', v_zeile, sqlerrm using errcode = sqlstate");
    expect(rumpf).toContain("v_herkunft not in ('import', 'unbekannt')");
    expect(rumpf).toContain('import_id');
  });

  it('import_dubletten: security definer, Rolle ADM/VER sonst 42501, ≤ 500, Normalisierung wie normalisiereNummer, ID nur bei sieht_geraet', () => {
    expect(kopf7('public.import_dubletten')).toContain('security definer');
    expect(kopf7('public.import_dubletten')).toContain('set search_path = public, pg_temp');
    const rumpf = block7('public.import_dubletten');
    expect(rumpf).toContain("app.hat_rolle(p_org, array['admin', 'verantwortlicher'])");
    expect(rumpf).toContain("errcode = '42501'");
    expect(rumpf).toContain("errcode = '22023'");
    expect(rumpf).toContain("lower(regexp_replace(trim(x), '[\\s-]+', '', 'g'))");
    expect(rumpf).not.toContain("'\\s+'");
    expect(rumpf).toContain('case when app.sieht_geraet(g.id) then g.id end');
    expect(rumpf.match(/jsonb_build_object\('wert', t\.wert, 'geraet_id', t\.geraet_id\)/g)).toHaveLength(2);
  });

  it('Dubletten vor dem Insert (Review I4b): normalisiert wie normalisiereNummer, Liste und Betrieb, Zeilennummer, 23505', () => {
    expect(kopf7('app.import_dubletten_pruefen')).toContain('security definer');
    const pruefen = block7('app.import_dubletten_pruefen');
    expect(pruefen).toContain("lower(regexp_replace(trim(t.e -> 'geraet' ->> 'inventarnummer'), '[\\s-]+', '', 'g'))");
    expect(pruefen).toContain("lower(regexp_replace(trim(g.inventarnummer), '[\\s-]+', '', 'g')) = w.n");
    expect(pruefen).toContain("'zeile %: inventarnummer % steht schon in zeile %'");
    expect(pruefen).toContain("'zeile %: inventarnummer % ist bereits vergeben'");
    expect(pruefen.match(/errcode = '23505'/g)).toHaveLength(2);
    expect(pruefen).not.toContain('seriennummer');
    for (const rpc of [block7('public.geraete_importieren'), block8('public.geraete_importieren')]) {
      const i = rpc.indexOf('perform app.import_dubletten_pruefen(v_org, p_geraete);');
      expect(i).toBeGreaterThan(0);
      expect(i).toBeLessThan(rpc.indexOf('insert into public.geraet_import'));
    }
    expect(klein7).toContain('revoke execute on function app.import_dubletten_pruefen(uuid, jsonb) from public, anon;');
    expect(klein7).toContain('grant execute on function app.import_dubletten_pruefen(uuid, jsonb) to authenticated;');
  });

  it('Rechte: revoke von public, anon für beide RPCs und alle Trigger-Funktionen; grant nur an authenticated', () => {
    for (const f of [
      'public.geraete_importieren(jsonb, jsonb)',
      'public.import_dubletten(uuid, text[], text[])',
      'app.geraet_import_stempeln()',
      'app.geraet_import_ereignis()',
      'app.geraet_angelegt()',
      'app.geraet_import_id_pruefen()',
      'app.pruefart_herkunft_import_pruefen()',
    ]) {
      expect(klein7, f).toContain(`revoke execute on function ${f} from public, anon;`);
    }
    expect(klein7.replace(/\s+/g, ' ')).toContain(
      'grant execute on function public.geraete_importieren(jsonb, jsonb), public.import_dubletten(uuid, text[], text[]) to authenticated;',
    );
    for (const name of [...klein7.matchAll(/create or replace function ((?:app|public)\.\w+)\(/g)].map((m) => m[1])) {
      expect(kopf7(name), name).toContain('set search_path');
    }
  });

  it('anon: keine neue Freigabe (grant execute an anon nur für geraet_oeffentlich)', () => {
    expect(klein7).not.toMatch(/grant [^;]* to [^;]*\banon\b/);
    const alle = readdirSync(MIGRATIONEN)
      .filter((f) => f.endsWith('.sql'))
      .map((f) => readFileSync(path.join(MIGRATIONEN, f), 'utf8').replace(/--.*$/gm, '').toLowerCase());
    const anon = alle.flatMap((s) => [...s.matchAll(/grant execute on function ([^;]*?) to ([^;]*);/g)].filter((m) => /\banon\b/.test(m[2])));
    expect(anon.length).toBeGreaterThan(0);
    for (const m of anon) expect(m[1]).toMatch(/^public\.geraet_oeffentlich\(/); // nur die QR-Seite (Overloads I3M/Review)
  });

  it('Ereignisse: geraete_importiert mit importId, quelle, dateiname, zeilenGesamt, angelegt, bereichIds; geraet_angelegt + importId', () => {
    const ereignis = block7('app.geraet_import_ereignis');
    for (const k of ['importid', 'quelle', 'dateiname', 'zeilengesamt', 'angelegt', 'bereichids']) expect(ereignis, k).toContain(`'${k}'`);
    expect(ereignis).toContain("'geraete_importiert'");
    expect(klein7).toMatch(/after insert on public\.geraet_import\s+for each row execute function app\.geraet_import_ereignis\(\)/);
    expect(block7('app.geraet_angelegt')).toContain("when new.import_id is not null then jsonb_build_object('importid', new.import_id)");
    const stempel = block7('app.geraet_import_stempeln');
    expect(stempel).toContain('new.erstellt_von_name := app.akteur_name(new.organisation_id)');
    expect(stempel).toContain('new.erstellt_am := now()');
  });

  it('frühere Migrationen bleiben unverändert (I4a nur in der neuen Migration)', () => {
    for (const f of readdirSync(MIGRATIONEN).filter((x) => x.endsWith('.sql') && x < '20261202')) {
      const s = readFileSync(path.join(MIGRATIONEN, f), 'utf8');
      expect(s, f).not.toContain('geraet_import');
      expect(s, f).not.toContain('geraete_importiert');
      expect(s, f).not.toContain('import_dubletten');
    }
  });
});

// ---------------------------------------------------------------- I4b (BE-40)

const SQL8 = readFileSync(path.join(MIGRATIONEN, '20261203000000_ki_import.sql'), 'utf8');
const sql8OhneKommentare = SQL8.replace(/--.*$/gm, '');
const klein8 = sql8OhneKommentare.toLowerCase();
const policies8 = [...klein8.matchAll(/create policy (\w+) on ([\w.]+)\s+for (\w+)(?:\s+to (\w+))?/g)].map((m) => ({
  name: m[1],
  tabelle: m[2],
  befehl: m[3],
  rolle: m[4],
}));
const kopf8 = (name: string) => klein8.split(`create or replace function ${name}(`)[1].split('$$')[0];
const block8 = (name: string) => klein8.split(`create or replace function ${name}(`)[1].split('$$;')[0];

/** Werte aller check-Listen `spalte in ('a', …)` in einem SQL-Text. */
function checkWerteIn(sql: string, spalte: string): Set<string> {
  const werte = new Set<string>();
  for (const m of sql.matchAll(new RegExp(`check \\(${spalte} in \\(([^)]*)\\)`, 'g'))) for (const w of m[1].matchAll(/'([^']*)'/g)) werte.add(w[1]);
  return werte;
}

describe('Migration Inkrement I4b', () => {
  it('neue Tabellen ki_einstellung und ki_aufruf, beide mit RLS und organisation_id', () => {
    expect([...klein8.matchAll(/create table public\.(\w+)/g)].map((m) => m[1]).sort()).toEqual(['ki_aufruf', 'ki_einstellung']);
    for (const t of ['ki_einstellung', 'ki_aufruf']) {
      expect(klein8, t).toContain(`alter table public.${t} enable row level security`);
      expect(klein8.split(`create table public.${t} (`)[1].split(');')[0], t).toMatch(/organisation_id uuid (not null|primary key) references public\.organisation/);
      expect(klein8, t).toContain(`revoke all on public.${t} from anon`);
    }
  });

  it('ki_einstellung: SELECT ADM/VER, INSERT/UPDATE nur ADM, keine DELETE-Policy, Zustimmung Pflicht bei aktiv', () => {
    const p = policies8.filter((x) => x.tabelle === 'public.ki_einstellung');
    expect(p.map((x) => x.befehl).sort()).toEqual(['insert', 'select', 'update']);
    for (const x of policies8) expect(x.rolle, x.name).toBe('authenticated');
    expect(klein8.split('create policy ki_einstellung_select')[1].split(';')[0]).toContain("array['admin', 'verantwortlicher']");
    for (const n of ['ki_einstellung_insert', 'ki_einstellung_update']) {
      const rumpf = klein8.split(`create policy ${n}`)[1].split(';')[0];
      expect(rumpf, n).toContain("array['admin']");
      expect(rumpf, n).not.toContain('verantwortlicher');
    }
    expect(klein8).toContain('check (not aktiv or zustimmung_version is not null)');
    expect(klein8).toContain('revoke delete, truncate on public.ki_einstellung from authenticated');
    expect(klein8).toMatch(/before insert or update on public\.ki_einstellung\s+for each row execute function app\.ki_einstellung_stempeln\(\)/);
    expect(klein8).toMatch(/after insert or update on public\.ki_einstellung\s+for each row execute function app\.ki_einstellung_ereignis\(\)/);
    const ereignis = block8('app.ki_einstellung_ereignis');
    for (const k of ["'ki_import_eingestellt'", "'aktiv'", "'zustimmungversion'", "'modell'"]) expect(ereignis, k).toContain(k);
  });

  it('ki_aufruf: keine Policy, keine Benutzerspalte, Checks für quelle und status', () => {
    expect(policies8.filter((x) => x.tabelle === 'public.ki_aufruf')).toEqual([]);
    const block = klein8.split('create table public.ki_aufruf (')[1].split(');')[0];
    expect(block).not.toMatch(/\b(benutzer\w*|erstellt_von|akteur\w*|inhalt|text_)\b/);
    expect(block).toContain("check (quelle in ('tabelle', 'pdf', 'bild'))");
    expect(block).toContain("check (status in ('reserviert', 'ok', 'fehler', 'abgelehnt'))");
    expect(klein8).toContain('revoke insert, update, delete, truncate on public.ki_aufruf from authenticated');
  });

  it.each([
    ['letzte_pruefung_herkunft', DATUMSHERKUNFT],
    ['typ', EREIGNIS_TYPEN.filter((t) => t !== 'export_erstellt' && !I4E_TYPEN.includes(t))], // I4c/I4e: eigene Migration (BE-46, BE-56)
    ['quelle', [...IMPORT_QUELLEN, ...KI_QUELLEN]],
    ['datei_typ', IMPORT_DATEITYPEN],
  ] as const)('Check %s enthält genau die Werte aus types.ts', (spalte, werte) => {
    expect([...checkWerteIn(sql8OhneKommentare, spalte)].sort()).toEqual([...new Set(werte)].sort());
  });

  it('geraet_import: ki_modell genau bei KI-Quelle; geraete_importieren: ki_vorschlag nur bei ki_dokument, keine Frist-Spalten', () => {
    expect(klein8).toContain("check ((quelle = 'datei') = (ki_modell is null))");
    const rumpf = block8('public.geraete_importieren');
    expect(kopf8('public.geraete_importieren')).toContain('security invoker');
    expect(rumpf).not.toMatch(/(?<![a-z])frist_/);
    expect(rumpf).toContain("not (v_herkunft = 'ki_vorschlag' and v_quelle = 'ki_dokument')");
    expect(rumpf).toContain('ki_modell');
    expect(block8('app.pruefart_herkunft_import_pruefen')).toContain("i.quelle = 'ki_dokument'");
    expect(block8('app.geraet_import_ereignis')).toContain("jsonb_build_object('modell', new.ki_modell)");
  });

  it('RPCs: security definer, search_path, ADM/VER sonst 42501, Limit 20 mit Advisory-Lock je Organisation und Tag', () => {
    for (const f of ['public.ki_aufruf_reservieren', 'public.ki_aufruf_abschliessen', 'public.ki_aufrufe_heute', 'public.ki_bekannte_namen']) {
      expect(kopf8(f), f).toContain('security definer');
      expect(kopf8(f), f).toContain('set search_path = public, pg_temp');
      expect(block8(f), f).toContain("errcode = '42501'");
    }
    for (const f of ['public.ki_aufruf_reservieren', 'public.ki_aufrufe_heute', 'public.ki_bekannte_namen']) {
      expect(block8(f), f).toContain("app.hat_rolle(p_org, array['admin', 'verantwortlicher'])");
    }
    const res = block8('public.ki_aufruf_reservieren');
    expect(res).toContain('pg_advisory_xact_lock(hashtext(p_org::text || app.heute()::text))');
    expect(res).toContain('v_anzahl >= 20');
    expect(res).toContain("status <> 'abgelehnt'");
    expect(res).toContain('e.aktiv');
    expect(block8('public.ki_aufruf_abschliessen')).toContain("a.status = 'reserviert'");
    const namen = block8('public.ki_bekannte_namen');
    expect(namen).toContain('m.anzeigename');
    expect(namen).toContain('x.pruefer_name');
  });

  it('Rechte: revoke von public, anon; grant nur an authenticated; anon weiterhin nur geraet_oeffentlich', () => {
    for (const f of [
      'public.ki_aufruf_reservieren(uuid, text, text)',
      'public.ki_aufruf_abschliessen(uuid, text, int, int)',
      'public.ki_aufrufe_heute(uuid)',
      'public.ki_bekannte_namen(uuid)',
      'public.geraete_importieren(jsonb, jsonb)',
      'app.ki_einstellung_stempeln()',
      'app.ki_einstellung_ereignis()',
      'app.pruefart_herkunft_import_pruefen()',
      'app.geraet_import_ereignis()',
    ]) {
      expect(klein8, f).toContain(`revoke execute on function ${f} from public, anon;`);
    }
    for (const name of [...klein8.matchAll(/create or replace function ((?:app|public)\.\w+)\(/g)].map((m) => m[1])) {
      expect(kopf8(name), name).toContain('set search_path');
    }
    expect(klein8).not.toMatch(/grant [^;]* to [^;]*\banon\b/);
    const alle = readdirSync(MIGRATIONEN)
      .filter((f) => f.endsWith('.sql'))
      .map((f) => readFileSync(path.join(MIGRATIONEN, f), 'utf8').replace(/--.*$/gm, '').toLowerCase());
    const anon = alle.flatMap((s) => [...s.matchAll(/grant execute on function ([^;]*?) to ([^;]*);/g)].filter((m) => /\banon\b/.test(m[2])));
    for (const m of anon) expect(m[1]).toMatch(/^public\.geraet_oeffentlich\(/);
  });

  it('frühere Migrationen bleiben unverändert (I4b nur in der neuen Migration)', () => {
    for (const f of readdirSync(MIGRATIONEN).filter((x) => x.endsWith('.sql') && x < '20261203')) {
      const s = readFileSync(path.join(MIGRATIONEN, f), 'utf8');
      expect(s, f).not.toContain('ki_einstellung');
      expect(s, f).not.toContain('ki_aufruf');
      expect(s, f).not.toContain('ki_vorschlag');
    }
  });
});

const PG = process.env.RL_TEST_PG;

describe.skipIf(!PG)('Migration gegen Postgres (RL_TEST_PG)', () => {
  const db = 'rl_migrationstest';
  const psql = (verbindung: string, datei: string, stopp = true) =>
    execFileSync(
      'psql',
      [`${verbindung}`, '-q', '-X', '-v', `ON_ERROR_STOP=${stopp ? 1 : 0}`, '-f', path.resolve(__dirname, datei)],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );

  const zeilen = (() => {
    if (!PG) return [];
    execFileSync('psql', [`${PG} dbname=postgres`, '-q', '-c', `drop database if exists ${db}`, '-c', `create database ${db}`], {
      stdio: 'ignore',
    });
    const ziel = `${PG} dbname=${db}`;
    psql(ziel, 'sql/supabase-stub.sql', false);
    psql(ziel, '../supabase/migrations/20261119000000_init.sql');
    psql(ziel, '../supabase/migrations/20261126000000_inkrement2.sql');
    psql(ziel, '../supabase/migrations/20261127000000_review_i2.sql');
    psql(ziel, '../supabase/migrations/20261128000000_inkrement3m.sql');
    psql(ziel, '../supabase/migrations/20261129000000_review_i3m.sql');
    psql(ziel, '../supabase/migrations/20261130000000_inkrement3.sql');
    psql(ziel, '../supabase/migrations/20261202000000_import.sql');
    psql(ziel, '../supabase/migrations/20261203000000_ki_import.sql');
    return [
      psql(ziel, 'sql/rls-szenario.sql'),
      psql(ziel, 'sql/rls-szenario-i2.sql'),
      psql(ziel, 'sql/rls-szenario-i3m.sql'),
      psql(ziel, 'sql/rls-szenario-i3.sql'),
      psql(ziel, 'sql/rls-szenario-i4a.sql'),
      psql(ziel, 'sql/rls-szenario-i4b.sql'),
    ]
      .join('\n')
      .split('\n')
      .map((z) => z.match(/^(.*) \(erw\. (.*)\): (.*)$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map(([, fall, erwartung, ergebnis]) => ({ fall, erwartung, ergebnis }));
  })();

  it('Szenario liefert Fälle', () => {
    expect(zeilen.length).toBeGreaterThan(120);
  });

  it.each(zeilen.map((z) => [z.fall, z] as const))('%s', (_fall, { erwartung, ergebnis }) => {
    if (erwartung === 'FEHLER') expect(ergebnis).toMatch(/^FEHLER /);
    else expect(ergebnis).toBe(erwartung);
  });
});
