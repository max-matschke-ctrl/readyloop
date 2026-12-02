// DB-Teil der Migrationstests I4 (RL_TEST_PG): eigene Datenbank je Testdatei, alle Migrationen in Reihenfolge,
// danach die Basisszenarien (Daten) und das Szenario der Migration. Zeilen "<Fall> (erw. <Erwartung>): <Ergebnis>".
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';

export const BASIS_SZENARIEN = [
  'sql/rls-szenario.sql',
  'sql/rls-szenario-i2.sql',
  'sql/rls-szenario-i3m.sql',
  'sql/rls-szenario-i3.sql',
  'sql/rls-szenario-i4a.sql',
  'sql/rls-szenario-i4b.sql',
];

export interface SzenarioZeile {
  fall: string;
  erwartung: string;
  ergebnis: string;
}

const TESTS = path.resolve(__dirname, '..');
const MIGRATIONEN = path.resolve(TESTS, '../supabase/migrations');

function psql(verbindung: string, datei: string, stopp = true): string {
  return execFileSync('psql', [verbindung, '-q', '-X', '-v', `ON_ERROR_STOP=${stopp ? 1 : 0}`, '-f', path.resolve(TESTS, datei)], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

/**
 * Legt `db` neu an, spielt alle Migrationen bis einschließlich `bis` ein und liefert die Zeilen aller Szenarien.
 * `bestand`: Datei, die unmittelbar vor der Migration `bestand.vor` läuft (Altdaten für Backfill-Tests).
 */
export function szenarioZeilen(
  pg: string,
  db: string,
  bis: string,
  szenarien: readonly string[],
  bestand?: { vor: string; datei: string },
): SzenarioZeile[] {
  execFileSync('psql', [`${pg} dbname=postgres`, '-q', '-c', `drop database if exists ${db}`, '-c', `create database ${db}`], {
    stdio: 'ignore',
  });
  const ziel = `${pg} dbname=${db}`;
  psql(ziel, 'sql/supabase-stub.sql', false);
  for (const f of readdirSync(MIGRATIONEN).filter((x) => x.endsWith('.sql') && x.split('_')[0] <= bis).sort()) {
    if (bestand && f.split('_')[0] === bestand.vor) psql(ziel, bestand.datei);
    psql(ziel, path.join('../supabase/migrations', f));
  }
  return szenarien
    .map((s) => psql(ziel, s))
    .join('\n')
    .split('\n')
    .map((z) => z.match(/^(.*) \(erw\. (.*)\): (.*)$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map(([, fall, erwartung, ergebnis]) => ({ fall, erwartung, ergebnis }));
}
