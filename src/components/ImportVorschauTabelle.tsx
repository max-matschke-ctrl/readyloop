'use client';

import { useId, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import {
  DATUMSHERKUNFT_LABEL,
  GERAETE_KATEGORIEN,
  IMPORT_ZIELFELD_LABEL,
  KATEGORIE_LABEL,
  type GeraeteKategorie,
  type ImportDublette,
  type ImportKontext,
  type ImportMeldung,
  type ImportPruefartVorschau,
  type ImportUeberschreibung,
  type ImportVorschau,
  type ImportZeilenErgebnis,
  type ImportZeilenStatus,
  type KiZeilenMeta,
  KI_GRUPPE_SCHWELLE,
} from '@/domain/types';
import { KiKonfidenz, Kennzeichen } from './Kennzeichen';
import { Meldung } from './Meldung';
import { datum, monate } from './format';
import { auswahlText, zeilenAnker } from './import-hilfen';

export type ImportFilter = ImportZeilenStatus | 'alle';

const STATUS_STIL: Record<ImportZeilenStatus, { symbol: string; text: string; marke: string; kreis: string; linie: string }> = {
  bereit: { symbol: '✓', text: 'Bereit', marke: 'border-moss bg-moss-50', kreis: 'bg-moss text-white', linie: 'var(--color-moss)' },
  warnung: { symbol: '!', text: 'Warnung', marke: 'border-ochre-600 bg-ochre-50', kreis: 'bg-ochre text-ink', linie: 'var(--color-ochre-600)' },
  fehler: { symbol: '✕', text: 'Fehler', marke: 'border-brick bg-brick-50', kreis: 'bg-brick text-white', linie: 'var(--color-brick)' },
};

const ZAEHLER_TEXT: Record<ImportZeilenStatus, string> = { bereit: 'Bereit', warnung: 'Mit Warnung', fehler: 'Mit Fehler' };

/** Linke Linie der ersten Zelle bzw. Karte (§6.31): Fehler brick, Warnung ochre-600, sonst keine. */
const ZEILEN_LINIE: Record<ImportZeilenStatus, string> = {
  bereit: '',
  warnung: 'shadow-[inset_3px_0_0_var(--color-ochre-600)]',
  fehler: 'shadow-[inset_3px_0_0_var(--color-brick)]',
};

function Symbolkreis({ status }: { status: ImportZeilenStatus }) {
  const s = STATUS_STIL[status];
  return (
    <span aria-hidden="true" className={`inline-flex size-[1.125rem] shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-bold leading-none ${s.kreis}`}>
      {s.symbol}
    </span>
  );
}

/** Zeilenstatus-Marke (Form §6.4, nicht klickbar): Symbol und Text. */
export function ImportStatusMarke({ status }: { status: ImportZeilenStatus }) {
  const s = STATUS_STIL[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium text-ink ${s.marke}`}>
      <Symbolkreis status={status} />
      {s.text}
    </span>
  );
}

export { Kennzeichen } from './Kennzeichen';

const MELDUNG_KREIS: Record<ImportMeldung['art'], { symbol: string; stil: string; sr: string }> = {
  fehler: { symbol: '✕', stil: 'bg-brick-50 text-brick-800 border border-brick', sr: 'Fehler' },
  warnung: { symbol: '!', stil: 'bg-ochre-50 text-ochre-dunkel border border-ochre-600', sr: 'Warnung' },
  hinweis: { symbol: 'i', stil: 'bg-steel-50 text-steel border border-steel-400', sr: 'Hinweis' },
};

function MeldungZeile({ art, children }: { art: ImportMeldung['art']; children: ReactNode }) {
  const k = MELDUNG_KREIS[art];
  return (
    <li className="flex items-start gap-2">
      <span aria-hidden="true" className={`mt-px inline-flex size-[1.125rem] shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-bold leading-none ${k.stil}`}>
        {k.symbol}
      </span>
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <span className="sr-only">{k.sr}: </span>
        {children}
      </span>
    </li>
  );
}

/** Springt zur sichtbaren Darstellung einer Zeile (Tabelle ab lg, sonst Karte). */
function zuZeileSpringen(e: MouseEvent<HTMLAnchorElement>, nr: number) {
  const kandidaten = [zeilenAnker(nr), zeilenAnker(nr, true)].map((id) => document.getElementById(id));
  const ziel = kandidaten.find((el): el is HTMLElement => el !== null && el.getClientRects().length > 0);
  if (!ziel) return;
  e.preventDefault();
  ziel.scrollIntoView({ block: 'center' });
  ziel.focus({ preventScroll: true });
}

/** Nur die Aktion zur Dublette; der Text steht schon in der Backend-Meldung. */
function DublettenAktion({ d }: { d: ImportDublette }) {
  if (d.ort === 'datei' && d.zeileNr !== null) {
    const nr = d.zeileNr;
    return (
      <a href={`#${zeilenAnker(nr)}`} onClick={(e) => zuZeileSpringen(e, nr)} className="link">
        Zu Zeile {nr} springen
      </a>
    );
  }
  if (d.ort === 'bestand' && d.geraetId) {
    return (
      // E-15: einzige Stelle mit neuem Tab, damit der Assistent erhalten bleibt.
      <a href={`/geraete/${d.geraetId}`} target="_blank" rel="noopener" className="link">
        Vorhandenes Gerät öffnen (neuer Tab)
      </a>
    );
  }
  return null;
}

/**
 * Ordnet jeder Meldung ihre Dublette zu. Die Domäne prüft Dubletten zuletzt und schreibt je
 * Dublette genau eine Meldung zum selben Feld, in derselben Reihenfolge. Daher gehören die
 * letzten n Meldungen eines Feldes zu den n Dubletten dieses Feldes.
 */
function dublettenJeMeldung(z: ImportZeilenErgebnis): (ImportDublette | null)[] {
  const zuordnung: (ImportDublette | null)[] = z.meldungen.map(() => null);
  for (const feld of ['inventarnummer', 'seriennummer'] as const) {
    const dubletten = z.dubletten.filter((d) => d.feld === feld);
    const indizes = z.meldungen.flatMap((m, i) => (m.feld === feld ? [i] : []));
    const passend = indizes.slice(Math.max(0, indizes.length - dubletten.length));
    const versatz = dubletten.length - passend.length;
    passend.forEach((mi, k) => {
      zuordnung[mi] = dubletten[k + versatz] ?? null;
    });
  }
  return zuordnung;
}

/** Herkunft in der Vorschau: KI-Daten sind hier noch nicht bestätigt (§6.36). */
function herkunftText(h: ImportPruefartVorschau['letztePruefungHerkunft']): string {
  return h === 'ki_vorschlag' ? 'KI-Vorschlag aus Dokument' : DATUMSHERKUNFT_LABEL[h];
}

function PruefartenText({ pruefarten, zitat = null }: { pruefarten: ImportPruefartVorschau[]; zitat?: string | null }) {
  if (pruefarten.length === 0) return <span className="text-steel">–</span>;
  return (
    <ul className="space-y-1.5">
      {pruefarten.map((p, i) => (
        <li key={`${p.bezeichnung}-${i}`}>
          <span className="flex flex-wrap items-center gap-1.5">
            <span>{p.bezeichnung}</span>
            {p.katalogEntwurf && <Kennzeichen>Entwurf</Kennzeichen>}
          </span>
          <span className="block text-xs text-steel">
            {p.letztePruefung ? (
              <>
                Letzte Prüfung <span className="font-mono text-ink">{datum(p.letztePruefung)}</span> · {herkunftText(p.letztePruefungHerkunft)}
              </>
            ) : (
              'Prüfdatum unbekannt'
            )}
          </span>
          {p.letztePruefung && p.letztePruefungHerkunft === 'ki_vorschlag' && zitat && (
            <span className="block text-xs text-steel [overflow-wrap:anywhere]">
              Fundstelle im Dokument: <q className="text-ink">{zitat}</q>
            </span>
          )}
          {p.herstellerfristMonate !== null && (
            <span className="block text-xs text-steel">
              Herstellerangabe {monate(p.herstellerfristMonate)}
              {p.herstellerfristQuelle && <> · Quelle: {p.herstellerfristQuelle}</>} – wird nach dem Anlegen zur Freigabe vorgeschlagen
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Gerätegruppe mit KI-Kennzeichen, wenn die Zelle den KI-Vorschlag ab der Schwelle zeigt (§6.36). */
function GruppeWert({ z, geaendert }: { z: ImportZeilenErgebnis; geaendert: boolean }) {
  const v = z.ki?.gruppeVorschlag ?? null;
  const vonKi = !geaendert && v !== null && v.konfidenz >= KI_GRUPPE_SCHWELLE && z.geraetegruppe === v.schluessel;
  return (
    <>
      <Wert text={z.geraetegruppeLabel} />
      <Geaendert an={geaendert} />
      {vonKi && (
        <span className="mt-1 block">
          <KiKonfidenz konfidenz={v.konfidenz} />
        </span>
      )}
    </>
  );
}

/** Kennzeichen „KI-Vorschlag“ je Zeile aus einem KI-Dokument. */
function KiZeile({ ki }: { ki: KiZeilenMeta | null }) {
  return ki ? <Kennzeichen>KI-Vorschlag</Kennzeichen> : null;
}

function Geaendert({ an }: { an: boolean }) {
  return an ? <span className="text-xs text-steel"> (geändert)</span> : null;
}

function Wert({ text }: { text: string | null }) {
  return text ? <>{text}</> : <span aria-label="keine Angabe">–</span>;
}

interface ZeileProps {
  z: ImportZeilenErgebnis;
  kontext: Pick<ImportKontext, 'bereiche' | 'gruppen'>;
  ueberschreibung: ImportUeberschreibung | undefined;
  onUeberschreiben: (u: ImportUeberschreibung) => void;
  pending: boolean;
  karte: boolean;
}

const UEBERSCHREIB_FELDER = new Set(['bereich', 'kategorie', 'geraetegruppe']);

/** Disclosure „Bereich, Kategorie oder Gruppe ändern“ (E-14) mit eigenem Formular. */
function Ueberschreiben({ z, kontext, ueberschreibung, onUeberschreiben, pending, karte }: ZeileProps) {
  const id = useId();
  const offen = z.meldungen.some((m) => m.feld !== null && UEBERSCHREIB_FELDER.has(m.feld));
  const absenden = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const wert = (k: string) => {
      const v = fd.get(k);
      return typeof v === 'string' && v !== '' ? v : undefined;
    };
    const bereichId = wert('bereichId');
    const kategorie = wert('kategorie') as GeraeteKategorie | undefined;
    const geraetegruppe = wert('geraetegruppe');
    // Nur, was sich gegenüber der Zeile ändert oder schon überschrieben war.
    onUeberschreiben({
      nr: z.nr,
      ...(bereichId && (bereichId !== z.bereichId || ueberschreibung?.bereichId) ? { bereichId } : {}),
      ...(kategorie && (kategorie !== z.kategorie || ueberschreibung?.kategorie) ? { kategorie } : {}),
      ...(geraetegruppe && (geraetegruppe !== z.geraetegruppe || ueberschreibung?.geraetegruppe) ? { geraetegruppe } : {}),
    });
  };
  const f = (s: string) => `${id}-${s}`;
  return (
    <details open={offen} className="group">
      <summary className="inline-flex min-h-10 cursor-pointer list-none items-center text-sm font-medium text-steel underline decoration-steel-400 underline-offset-2 hover:decoration-steel [&::-webkit-details-marker]:hidden">
        Bereich, Kategorie oder Gruppe ändern
      </summary>
      <form onSubmit={absenden} className={`mt-2 grid gap-3 ${karte ? '' : 'sm:grid-cols-[repeat(3,minmax(0,14rem))_auto] sm:items-end'}`}>
        <div>
          <label htmlFor={f('bereich')} className="label">
            Bereich
          </label>
          <select id={f('bereich')} name="bereichId" defaultValue={z.bereichId ?? ''} className="feld">
            <option value="">– bitte wählen –</option>
            {kontext.bereiche.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={f('kategorie')} className="label">
            Kategorie
          </label>
          <select id={f('kategorie')} name="kategorie" defaultValue={z.kategorie ?? ''} className="feld">
            <option value="">– bitte wählen –</option>
            {GERAETE_KATEGORIEN.map((k) => (
              <option key={k} value={k}>
                {KATEGORIE_LABEL[k]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={f('gruppe')} className="label">
            Gerätegruppe
          </label>
          <select id={f('gruppe')} name="geraetegruppe" defaultValue={z.geraetegruppe ?? ''} className="feld">
            <option value="">– bitte wählen –</option>
            {kontext.gruppen.map((g) => (
              <option key={g.schluessel} value={g.schluessel}>
                {g.label}
              </option>
            ))}
            <option value="sonstiges">Sonstiges (ohne Katalogeintrag)</option>
          </select>
        </div>
        <div>
          <button type="submit" className="btn btn-sekundaer" disabled={pending} aria-busy={pending || undefined}>
            Ändern und neu prüfen
          </button>
        </div>
      </form>
    </details>
  );
}

function hatZusatz(z: ImportZeilenErgebnis, u: ImportUeberschreibung | undefined): boolean {
  return z.meldungen.length > 0 || z.status !== 'bereit' || u !== undefined;
}

/** Meldungen, Dubletten und Disclosure einer Zeile (Tabelle: zweite Zeile, Karte: unten). */
function Zusatz(props: ZeileProps) {
  const { z } = props;
  const dubletten = dublettenJeMeldung(z);
  return (
    <div className="space-y-2 text-sm">
      {z.meldungen.length > 0 && (
        <ul className="space-y-1">
          {z.meldungen.map((m, i) => {
            const d = dubletten[i];
            return (
              <MeldungZeile key={`m${i}`} art={m.art}>
                {m.feld && !m.text.startsWith(IMPORT_ZIELFELD_LABEL[m.feld]) && (
                  <strong className="font-semibold">{IMPORT_ZIELFELD_LABEL[m.feld]}: </strong>
                )}
                {m.text}
                {d && (
                  <>
                    {' '}
                    <DublettenAktion d={d} />
                  </>
                )}
              </MeldungZeile>
            );
          })}
        </ul>
      )}
      <Ueberschreiben {...props} />
    </div>
  );
}

interface AuswahlProps {
  z: ImportZeilenErgebnis;
  gewaehlt: boolean;
  onWechsel: (nr: number, an: boolean) => void;
}

/** Checkbox 20 px im 48-px-Ziel; Fehlerzeilen ohne Checkbox. */
function Auswahl({ z, gewaehlt, onWechsel }: AuswahlProps) {
  if (!z.waehlbar) {
    return (
      <span className="inline-flex size-12 items-center justify-center text-steel">
        <span aria-hidden="true">–</span>
        <span className="sr-only">Zeile {z.nr} nicht wählbar</span>
      </span>
    );
  }
  return (
    <label className="inline-flex size-12 cursor-pointer items-center justify-center">
      <input type="checkbox" checked={gewaehlt} onChange={(e) => onWechsel(z.nr, e.target.checked)} className="size-5 accent-steel" />
      <span className="sr-only">
        Zeile {z.nr} auswählen{z.bezeichnung ? `: ${z.bezeichnung}` : ''}
      </span>
    </label>
  );
}

function GeraetZelle({ z }: { z: ImportZeilenErgebnis }) {
  const meta = [z.hersteller, z.typ, z.baujahr !== null ? String(z.baujahr) : null].filter(Boolean).join(' · ');
  return (
    <>
      <span className="block font-semibold text-ink [overflow-wrap:anywhere]">{z.bezeichnung ?? <span className="font-normal text-steel">ohne Bezeichnung</span>}</span>
      {z.inventarnummer && <span className="block font-mono text-xs text-ink">{z.inventarnummer}</span>}
      {z.seriennummer && (
        <span className="block text-xs text-steel">
          SN <span className="font-mono">{z.seriennummer}</span>
        </span>
      )}
      {meta && <span className="block text-xs text-steel [overflow-wrap:anywhere]">{meta}</span>}
    </>
  );
}

interface Props {
  vorschau: ImportVorschau;
  kontext: Pick<ImportKontext, 'bereiche' | 'gruppen'>;
  auswahl: readonly number[];
  onAuswahl: (auswahl: number[]) => void;
  ueberschreibungen: readonly ImportUeberschreibung[];
  onUeberschreiben: (u: ImportUeberschreibung) => void;
  pending: boolean;
  /** I4b: Hinweis zur Namensentfernung vor dem KI-Aufruf („{n} Spalten und {m} Angaben … entfernt.“). */
  kiBereinigung?: string | null;
}

/**
 * Vorschau (§6.31): Zählerfilter, Hinweise, Auswahl; Tabelle ab lg mit Meldungszeile als zweitem tbody-Eintrag,
 * darunter Karten. Fehlerzeilen ohne Checkbox, linke Linie statt Fläche.
 */
export function ImportVorschauTabelle({ vorschau, kontext, auswahl, onAuswahl, ueberschreibungen, onUeberschreiben, pending, kiBereinigung = null }: Props) {
  const [filter, setFilter] = useState<ImportFilter>('alle');
  const gewaehlt = new Set(auswahl);
  const sichtbar = filter === 'alle' ? vorschau.zeilen : vorschau.zeilen.filter((z) => z.status === filter);
  const sichtbarNr = new Set(sichtbar.map((z) => z.nr));
  const ausgeblendet = auswahl.filter((nr) => !sichtbarNr.has(nr)).length;
  const ueber = new Map(ueberschreibungen.map((u) => [u.nr, u]));

  const wechsel = (nr: number, an: boolean) => {
    const neu = new Set(auswahl);
    if (an) neu.add(nr);
    else neu.delete(nr);
    onAuswahl([...neu].sort((a, b) => a - b));
  };
  const alleBereiten = () => {
    const neu = new Set(auswahl);
    for (const z of vorschau.zeilen) if (z.status === 'bereit') neu.add(z.nr);
    onAuswahl([...neu].sort((a, b) => a - b));
  };

  const felder: { key: ImportFilter; zahl: number }[] = [
    { key: 'bereit', zahl: vorschau.zaehler.bereit },
    { key: 'warnung', zahl: vorschau.zaehler.warnung },
    { key: 'fehler', zahl: vorschau.zaehler.fehler },
  ];

  const zeileProps = (z: ImportZeilenErgebnis, karte: boolean): ZeileProps => ({
    z,
    kontext,
    ueberschreibung: ueber.get(z.nr),
    onUeberschreiben,
    pending,
    karte,
  });

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Zeilen nach Status filtern">
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-flaeche border border-steel-200 bg-steel-200 sm:grid-cols-4">
          {felder.map(({ key, zahl }) => {
            const status = key as ImportZeilenStatus;
            const aktiv = filter === key;
            const leer = zahl === 0;
            return (
              <li key={key}>
                <button
                  type="button"
                  aria-pressed={aktiv}
                  onClick={() => setFilter(aktiv ? 'alle' : key)}
                  className={`relative flex h-full min-h-[4.5rem] w-full flex-col justify-between gap-1 px-3 pb-2.5 pt-2 text-left focus-visible:z-10 focus-visible:-outline-offset-2 ${
                    aktiv ? 'bg-steel-50 shadow-[inset_0_0_0_2px_var(--color-steel)]' : 'bg-white hover:bg-steel-50'
                  }`}
                  style={{ borderTop: `3px solid ${leer ? 'var(--color-steel-200)' : STATUS_STIL[status].linie}` }}
                >
                  <span className={`font-display text-[1.75rem] font-semibold leading-8 tabular-nums ${leer ? 'text-steel' : 'text-ink'}`}>{zahl}</span>
                  <span className="flex items-center gap-1.5 text-xs leading-tight text-ink">
                    {!leer && <Symbolkreis status={status} />}
                    {ZAEHLER_TEXT[status]}
                  </span>
                </button>
              </li>
            );
          })}
          <li className="col-span-2 sm:col-span-1">
            <button
              type="button"
              aria-pressed={filter === 'alle'}
              onClick={() => setFilter('alle')}
              className={`relative flex h-full min-h-[4.5rem] w-full flex-col justify-between gap-1 border-t-[3px] border-steel-200 px-3 pb-2.5 pt-2 text-left focus-visible:z-10 focus-visible:-outline-offset-2 ${
                filter === 'alle' ? 'bg-steel-50 shadow-[inset_0_0_0_2px_var(--color-steel)]' : 'bg-white hover:bg-steel-50'
              }`}
            >
              <span className="font-display text-[1.75rem] font-semibold leading-8 tabular-nums text-ink">{vorschau.zaehler.gesamt}</span>
              <span className="text-xs leading-tight text-ink">Alle</span>
            </button>
          </li>
        </ul>
      </div>

      {vorschau.hinweise.map((h) => (
        <Meldung key={h} art="hinweis">
          {h}
        </Meldung>
      ))}
      {vorschau.ignorierteSpalten.length > 0 && <Meldung art="hinweis">Nicht übernommen: {vorschau.ignorierteSpalten.join(', ')}.</Meldung>}
      {kiBereinigung && <Meldung art="hinweis">{kiBereinigung}</Meldung>}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-sekundaer" onClick={alleBereiten}>
          Alle bereiten auswählen
        </button>
        <button type="button" className="btn btn-sekundaer" onClick={() => onAuswahl([])}>
          Auswahl aufheben
        </button>
        <p className="text-sm text-steel" aria-live="polite">
          {auswahlText(auswahl.length, ausgeblendet)}
        </p>
      </div>

      {sichtbar.length === 0 ? (
        <div className="karte flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-4 text-sm">
          <p className="text-ink">Keine Zeilen mit Status „{filter === 'alle' ? 'Alle' : STATUS_STIL[filter].text}“.</p>
          <button type="button" className="btn btn-still" onClick={() => setFilter('alle')}>
            Alle Zeilen anzeigen
          </button>
        </div>
      ) : (
        <>
          {/* Ab lg: Tabelle (§6.7 ohne Plakettenspalte). Je Gerät ein tbody mit Daten- und Meldungszeile. */}
          <div className="karte hidden overflow-x-clip lg:block">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <caption className="sr-only">Vorschau der Importzeilen, so wie sie angelegt würden</caption>
              <thead className="text-left">
                <tr className="[&>th]:sticky [&>th]:top-0 [&>th]:z-10 [&>th]:h-12 [&>th]:bg-steel-50 [&>th]:px-3 [&>th]:font-medium [&>th]:text-ink [&>th]:shadow-[inset_0_-1px_0_var(--color-steel-200)]">
                  <th scope="col" className="w-12 px-0!">
                    <span className="sr-only">Auswahl</span>
                  </th>
                  <th scope="col" className="text-right">
                    Zeile
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col">Gerät</th>
                  <th scope="col">Bereich</th>
                  <th scope="col">Kategorie</th>
                  <th scope="col">Gerätegruppe</th>
                  <th scope="col">Prüfarten</th>
                </tr>
              </thead>
              {sichtbar.map((z) => {
                const u = ueber.get(z.nr);
                const zusatz = hatZusatz(z, u);
                return (
                  <tbody key={z.nr} className="[&:not(:last-child)>tr:last-child>td]:border-b [&>tr:last-child>td]:border-steel-200">
                    <tr id={zeilenAnker(z.nr)} tabIndex={-1} className="align-top focus-visible:outline-2 focus-visible:-outline-offset-2 [&>td]:px-3 [&>td]:py-2">
                      <td className={`px-0! py-0! ${ZEILEN_LINIE[z.status]}`}>
                        <Auswahl z={z} gewaehlt={gewaehlt.has(z.nr)} onWechsel={wechsel} />
                      </td>
                      <td className="pt-3.5! text-right font-mono tabular-nums">{z.nr}</td>
                      <td className="pt-3! whitespace-nowrap">
                        <span className="flex flex-col items-start gap-1.5">
                          <ImportStatusMarke status={z.status} />
                          <KiZeile ki={z.ki} />
                        </span>
                      </td>
                      <td className="pt-3! min-w-48">
                        <GeraetZelle z={z} />
                      </td>
                      <td className="pt-3!">
                        <Wert text={z.bereichName} />
                        <Geaendert an={u?.bereichId !== undefined} />
                      </td>
                      <td className="pt-3!">
                        <Wert text={z.kategorie ? KATEGORIE_LABEL[z.kategorie] : null} />
                        <Geaendert an={u?.kategorie !== undefined} />
                      </td>
                      <td className="pt-3!">
                        <GruppeWert z={z} geaendert={u?.geraetegruppe !== undefined} />
                      </td>
                      <td className="pt-3! min-w-56">
                        <PruefartenText pruefarten={z.pruefarten} zitat={z.ki?.datumZitat ?? null} />
                      </td>
                    </tr>
                    {zusatz && (
                      <tr className="[&>td]:px-3 [&>td]:pb-3">
                        <td className={`px-0! ${ZEILEN_LINIE[z.status]}`} />
                        <td colSpan={7}>
                          <Zusatz {...zeileProps(z, false)} />
                        </td>
                      </tr>
                    )}
                  </tbody>
                );
              })}
            </table>
          </div>

          {/* Unter lg: Karten, kein horizontales Scrollen. */}
          <ul aria-label="Vorschau der Importzeilen" className="space-y-3 lg:hidden">
            {sichtbar.map((z) => {
              const u = ueber.get(z.nr);
              return (
                <li key={z.nr} id={zeilenAnker(z.nr, true)} tabIndex={-1} className={`karte space-y-2 p-3 pl-1 ${ZEILEN_LINIE[z.status]}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <Auswahl z={z} gewaehlt={gewaehlt.has(z.nr)} onWechsel={wechsel} />
                    <span className="text-sm text-steel">
                      Zeile <span className="font-mono tabular-nums text-ink">{z.nr}</span>
                    </span>
                    <ImportStatusMarke status={z.status} />
                    <KiZeile ki={z.ki} />
                  </div>
                  <div className="space-y-2 pl-3 text-sm">
                    <GeraetZelle z={z} />
                    <dl className="grid grid-cols-[minmax(0,7.5rem)_1fr] gap-x-3 gap-y-1">
                      <dt className="text-steel">Bereich</dt>
                      <dd className="min-w-0">
                        <Wert text={z.bereichName} />
                        <Geaendert an={u?.bereichId !== undefined} />
                      </dd>
                      <dt className="text-steel">Kategorie</dt>
                      <dd className="min-w-0">
                        <Wert text={z.kategorie ? KATEGORIE_LABEL[z.kategorie] : null} />
                        <Geaendert an={u?.kategorie !== undefined} />
                      </dd>
                      <dt className="text-steel">Gerätegruppe</dt>
                      <dd className="min-w-0">
                        <GruppeWert z={z} geaendert={u?.geraetegruppe !== undefined} />
                      </dd>
                      <dt className="text-steel">Prüfarten</dt>
                      <dd className="min-w-0">
                        <PruefartenText pruefarten={z.pruefarten} zitat={z.ki?.datumZitat ?? null} />
                      </dd>
                    </dl>
                    {hatZusatz(z, u) && <Zusatz {...zeileProps(z, true)} />}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
