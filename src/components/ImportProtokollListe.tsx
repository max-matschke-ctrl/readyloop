import Link from 'next/link';
import type { GeraetImport, ImportProtokoll, ImportQuelle } from '@/domain/types';
import { tagVon, zeitpunkt } from './format';

/** Quelle im Protokoll (§8.26). */
export const IMPORT_QUELLE_TEXT: Record<ImportQuelle, string> = {
  datei: 'Datei',
  ki_tabelle: 'Datei, Spalten per KI zugeordnet',
  ki_dokument: 'KI-Vorschlag aus Dokument',
};

const KOPF =
  '[&>th]:sticky [&>th]:top-0 [&>th]:z-10 [&>th]:h-12 [&>th]:bg-steel-50 [&>th]:px-3 [&>th]:font-medium [&>th]:text-ink [&>th]:shadow-[inset_0_-1px_0_var(--color-steel-200)]';
const ZEILE = 'align-middle hover:bg-steel-50 [&:not(:last-child)>td]:border-b [&>td]:border-steel-200 [&>td]:px-3 [&>td]:py-2 [&>td]:h-12';

/**
 * Importe (§8.25, Tabelle §6.7 ohne Plakette): Datum, Datei (Link zum Protokoll), Quelle, Zeilen, Angelegt, Von.
 * Unter 640 px als Liste ohne horizontales Scrollen.
 */
export function ImportProtokollListe({ importe }: { importe: GeraetImport[] }) {
  return (
    <>
      <div className="karte hidden overflow-x-clip sm:block">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <caption className="sr-only">Importe, neueste zuerst</caption>
          <thead className="text-left">
            <tr className={KOPF}>
              <th scope="col">Datum</th>
              <th scope="col">Datei</th>
              <th scope="col">Quelle</th>
              <th scope="col" className="text-right">
                Zeilen
              </th>
              <th scope="col" className="text-right">
                Angelegt
              </th>
              <th scope="col">Von</th>
            </tr>
          </thead>
          <tbody>
            {importe.map((i) => (
              <tr key={i.id} className={ZEILE}>
                <td className="whitespace-nowrap font-mono tabular-nums">
                  <time dateTime={i.erstelltAm}>{zeitpunkt(i.erstelltAm)}</time>
                </td>
                <td className="min-w-0 max-w-80">
                  <Link href={`/import/${i.id}`} className="link font-mono [overflow-wrap:anywhere]">
                    {i.dateiname}
                  </Link>
                </td>
                <td>{IMPORT_QUELLE_TEXT[i.quelle]}</td>
                <td className="text-right tabular-nums">{i.zeilenGesamt}</td>
                <td className="text-right tabular-nums">{i.angelegt}</td>
                <td>{i.erstelltVonName}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul aria-label="Importe, neueste zuerst" className="karte divide-y divide-steel-200 sm:hidden">
        {importe.map((i) => (
          <li key={i.id} className="space-y-0.5 px-3 py-3 text-sm">
            <Link href={`/import/${i.id}`} className="link block font-mono [overflow-wrap:anywhere]">
              {i.dateiname}
            </Link>
            <p className="text-steel">
              <time dateTime={i.erstelltAm} className="font-mono tabular-nums">
                {zeitpunkt(i.erstelltAm)}
              </time>{' '}
              · {i.erstelltVonName}
            </p>
            <p className="text-steel">
              {IMPORT_QUELLE_TEXT[i.quelle]}, <span className="tabular-nums text-ink">{i.angelegt}</span> von{' '}
              <span className="tabular-nums">{i.zeilenGesamt}</span> Zeilen angelegt
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Geräte eines Imports (§8.25): Bezeichnung als Link, Inventarnummer Mono, Bereich. */
export function ImportGeraeteListe({ geraete }: { geraete: ImportProtokoll['geraete'] }) {
  if (geraete.length === 0) {
    return <p className="karte px-4 py-4 text-sm text-steel">Keine der angelegten Geräte liegt in Ihren Bereichen.</p>;
  }
  return (
    <div className="karte overflow-x-clip">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <caption className="sr-only">Angelegte Geräte</caption>
        <thead className="text-left">
          <tr className={KOPF}>
            <th scope="col">Gerät</th>
            <th scope="col" className="hidden sm:table-cell">
              Inventarnummer
            </th>
            <th scope="col">Bereich</th>
          </tr>
        </thead>
        <tbody>
          {geraete.map((g) => (
            <tr key={g.id} className={ZEILE}>
              <td className="min-w-0">
                <Link href={`/geraete/${g.id}`} className="font-semibold text-ink underline decoration-steel-400 underline-offset-2 hover:decoration-steel [overflow-wrap:anywhere]">
                  {g.bezeichnung}
                </Link>
                <span className="block font-mono text-xs text-steel sm:hidden">{g.inventarnummer ?? 'ohne Inventarnummer'}</span>
              </td>
              <td className="hidden font-mono sm:table-cell">{g.inventarnummer ?? <span aria-label="keine Angabe">–</span>}</td>
              <td>{g.bereichName}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Titel des Protokolls (§8.25): „Import vom TT.MM.JJJJ“. */
export function importTitel(i: Pick<GeraetImport, 'erstelltAm'>): string {
  return `Import vom ${tagVon(i.erstelltAm)}`;
}
