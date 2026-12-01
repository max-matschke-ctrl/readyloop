'use client';

import { IMPORT_ZIELFELDER, IMPORT_ZIELFELD_LABEL, type ImportTabelle, type ImportZielfeld, type ImportZuordnung } from '@/domain/types';
import { KiKonfidenz } from './Kennzeichen';
import { Meldung } from './Meldung';
import { HERSTELLERFRIST_FELDER, beispielWerte, belegtVon, nichtUebernommen, spaltenOption } from './import-hilfen';

const PFLICHT: readonly ImportZielfeld[] = ['bezeichnung'];
const FELDER = IMPORT_ZIELFELDER.filter((f) => !HERSTELLERFRIST_FELDER.includes(f));

export function zuordnungSelectId(feld: ImportZielfeld): string {
  return `import-zuordnung-${feld}`;
}

function fehlerIdFuer(feld: ImportZielfeld): string {
  return `${zuordnungSelectId(feld)}-fehler`;
}

interface SpaltenSelectProps {
  feld: ImportZielfeld;
  tabelle: ImportTabelle;
  zuordnung: ImportZuordnung;
  onChange: (feld: ImportZielfeld, spalte: number | null) => void;
  leerText?: string;
  fehler?: string;
  beschreibung?: string;
  className?: string;
}

/**
 * Auswahl der Spalte für ein Zielfeld (§6.29): „B · Bezeichnung“; anderweitig belegte Spalten bleiben sichtbar,
 * sind aber disabled mit „(bei Hersteller)“.
 */
export function SpaltenSelect({ feld, tabelle, zuordnung, onChange, leerText = '– nicht übernehmen –', fehler, beschreibung, className = '' }: SpaltenSelectProps) {
  const wert = zuordnung[feld];
  const beschrieben = [beschreibung, fehler ? fehlerIdFuer(feld) : null].filter(Boolean).join(' ');
  return (
    <>
      <select
        id={zuordnungSelectId(feld)}
        value={wert === undefined ? '' : String(wert)}
        onChange={(e) => onChange(feld, e.target.value === '' ? null : Number(e.target.value))}
        aria-invalid={fehler ? true : undefined}
        aria-describedby={beschrieben || undefined}
        className={`feld ${className}`}
      >
        <option value="">{leerText}</option>
        {tabelle.spalten.map((_, i) => {
          const belegt = belegtVon(zuordnung, i);
          const fremd = belegt !== null && belegt !== feld;
          return (
            <option key={i} value={i} disabled={fremd}>
              {spaltenOption(tabelle.spalten, i)}
              {fremd ? ` (bei ${IMPORT_ZIELFELD_LABEL[belegt]})` : ''}
            </option>
          );
        })}
      </select>
      {fehler && (
        <p id={fehlerIdFuer(feld)} className="mt-1 flex items-start gap-1.5 text-sm font-medium text-brick">
          <span aria-hidden="true">✕</span>
          <span>{fehler}</span>
        </p>
      )}
    </>
  );
}

interface Props {
  tabelle: ImportTabelle;
  /** Vorschlag vom Server (F-51), für „automatisch erkannt“. */
  vorschlag: ImportZuordnung;
  zuordnung: ImportZuordnung;
  onChange: (feld: ImportZielfeld, spalte: number | null) => void;
  fehler: Partial<Record<ImportZielfeld, string>>;
  /** I4b: KI-Spaltenvorschlag mit Konfidenz je Zielfeld (§6.38); Kennzeichen nur, solange die Auswahl gleich bleibt. */
  ki?: { zuordnung: ImportZuordnung; konfidenz: Partial<Record<ImportZielfeld, number>> } | null;
}

/**
 * Spalten zuordnen (§6.29): je Zielfeld eine Zeile mit Select, Beispielwerten und „automatisch erkannt“.
 * Ab md Tabelle, darunter Blöcke (dieselben Elemente, nur anders angeordnet).
 */
export function ImportZuordnung({ tabelle, vorschlag, zuordnung, onChange, fehler, ki = null }: Props) {
  const ignoriert = nichtUebernommen(tabelle.spalten, zuordnung);
  return (
    <div className="space-y-3">
      <table className="block w-full text-sm md:table md:border-separate md:border-spacing-0 md:rounded-flaeche md:border md:border-steel-200 md:bg-white">
        <caption className="sr-only">Zuordnung der Spalten zu den Feldern in Readyloop</caption>
        <thead className="hidden md:table-header-group">
          <tr className="text-left [&>th]:h-10 [&>th]:bg-steel-50 [&>th]:px-3 [&>th]:font-medium [&>th]:shadow-[inset_0_-1px_0_var(--color-steel-200)]">
            <th scope="col" className="rounded-tl-flaeche">
              Feld in Readyloop
            </th>
            <th scope="col">Spalte in der Datei</th>
            <th scope="col">Beispielwerte</th>
            <th scope="col" className="rounded-tr-flaeche">
              <span className="sr-only">Hinweis</span>
            </th>
          </tr>
        </thead>
        <tbody className="block space-y-3 md:table-row-group md:space-y-0">
          {FELDER.map((feld) => {
            const spalte = zuordnung[feld];
            const kiKonfidenz = ki && spalte !== undefined && ki.zuordnung[feld] === spalte ? (ki.konfidenz[feld] ?? null) : null;
            const auto = kiKonfidenz === null && spalte !== undefined && vorschlag[feld] === spalte;
            const beispiele = spalte === undefined ? [] : beispielWerte(tabelle, spalte);
            const pflicht = PFLICHT.includes(feld);
            const beispielId = `${zuordnungSelectId(feld)}-beispiele`;
            return (
              <tr
                key={feld}
                className="karte block space-y-1.5 p-3 md:table-row md:rounded-none md:border-0 md:bg-transparent md:p-0 md:[&>td]:border-b md:[&>td]:border-steel-200 md:last:[&>td]:border-b-0 md:[&>td]:px-3 md:[&>td]:py-2 md:[&>td]:align-top"
              >
                <td className="block md:table-cell md:pt-4!">
                  <label htmlFor={zuordnungSelectId(feld)} className="text-sm font-medium text-ink">
                    {IMPORT_ZIELFELD_LABEL[feld]}
                    {pflicht && <span className="font-normal text-steel"> · Pflicht</span>}
                  </label>
                </td>
                <td className="block md:table-cell">
                  <SpaltenSelect
                    feld={feld}
                    tabelle={tabelle}
                    zuordnung={zuordnung}
                    onChange={onChange}
                    fehler={fehler[feld]}
                    beschreibung={beispiele.length > 0 ? beispielId : undefined}
                    className="w-full md:w-64"
                  />
                </td>
                <td className="block md:table-cell md:pt-4!">
                  {beispiele.length > 0 && (
                    <span id={beispielId} className="block font-mono text-xs text-steel [overflow-wrap:anywhere]">
                      <span className="sr-only">Beispielwerte: </span>
                      {beispiele.join(' · ')}
                    </span>
                  )}
                </td>
                <td className={`block text-xs text-steel md:table-cell ${kiKonfidenz !== null ? 'md:pt-3!' : 'md:pt-4!'}`}>
                  {kiKonfidenz !== null ? <KiKonfidenz konfidenz={kiKonfidenz} /> : auto && 'automatisch erkannt'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {ignoriert.length > 0 && <Meldung art="hinweis">Nicht übernommen: {ignoriert.join(', ')}.</Meldung>}
    </div>
  );
}
