import { Fragment } from 'react';
import { EXPORT_REKONSTRUKTION_HINWEIS, exportHinweise, pruefartZeilen } from '@/domain/export';
import {
  BETRIEBSSTATUS_LABEL,
  DATUMSHERKUNFT,
  DATUMSHERKUNFT_LABEL,
  MANGEL_STATUS_LABEL,
  PRUEF_ERGEBNIS_LABEL,
  STATUS_LABEL,
  STUFEN,
  STUFE_LABEL,
  VOR_NUTZUNG_GRUND_LABEL,
  type ExportStand,
  type FristStatus,
  type MangelSchwere,
  type StichtagGeraet,
  type StichtagMangel,
  type StichtagPruefart,
} from '@/domain/types';
import { berichtFrist, nachBereich, nachStichtagErfasst, tagBerlin } from './bericht-hilfen';
import { datum, zeitpunkt } from './format';
import { C, MONATE, R_INNEN, VIEWBOX, segment } from './plakette-geometrie';
import { Pruefplakette } from './Pruefplakette';
import { STATUS_KURZ, STATUS_REIHENFOLGE, STATUS_SYMBOL } from './status';

/**
 * Prüfbericht zum Stichtag (F-69, US-57, Designsystem-I4 §8.29). Server-Komponente ohne Zustand.
 * Schwarz-weiß am Bildschirm und auf Papier (Leitsatz 13): keine Statusfarben, Status immer als Symbol und Wort,
 * jede Frist mit Quelle und Stufe (fristText), keine Namen von Meldern, Haltern oder Mitarbeitern.
 * Gestaltung über Klassen aus src/app/export/bericht/bericht.css (pt/mm), nicht über Tailwind-Farbklassen.
 */
export function ExportBericht({ stand }: { stand: ExportStand }) {
  const stichtag = datum(stand.auswahl.stichtag);
  const bereichsGruppen = nachBereich(stand.geraete);
  const maengel = stand.geraete.flatMap((g) => g.offeneMaengel.map((m) => ({ geraet: g, mangel: m })));
  const weitereHinweise = exportHinweise(stand).filter((h) => h !== EXPORT_REKONSTRUKTION_HINWEIS);
  const statusSumme = STATUS_REIHENFOLGE.reduce((n, s) => n + stand.zaehler[s], 0);

  return (
    <article className="bericht" aria-labelledby="bericht-titel">
      <header className="bericht-kopf">
        <p className="bericht-marke">
          <MarkeGlyph />
          Readyloop
        </p>
        <h1 id="bericht-titel" className="bericht-titel">
          Prüfbericht
        </h1>
        <p className="bericht-stichtag">Stichtag {stichtag}</p>
        <dl className="bericht-angaben">
          <dt>Betrieb</dt>
          <dd>{stand.organisation.name}</dd>
          {stand.organisation.bg && (
            <>
              <dt>BG</dt>
              <dd>{stand.organisation.bg}</dd>
            </>
          )}
          <dt>Bereiche</dt>
          <dd>{stand.bereiche.map((b) => b.name).join(', ') || '–'}</dd>
          <dt>Ausgemusterte</dt>
          <dd>{stand.auswahl.mitAusgemusterten ? 'eingeschlossen' : 'nicht enthalten'}</dd>
          <dt>Erstellt</dt>
          <dd>
            {zeitpunkt(stand.erstelltAm)} Uhr von {stand.erstelltVonName}
          </dd>
        </dl>
        {stand.rekonstruiert && (
          <Hinweiskasten titel="Rekonstruierter Stand">{EXPORT_REKONSTRUKTION_HINWEIS}</Hinweiskasten>
        )}
        {weitereHinweise.map((h) => (
          <Hinweiskasten key={h}>{h}</Hinweiskasten>
        ))}
      </header>

      <section aria-labelledby="bericht-zusammenfassung">
        <h2 id="bericht-zusammenfassung">Zusammenfassung</h2>
        <table className="bericht-zaehler">
          <caption>Geräte nach Status am Stichtag</caption>
          <thead>
            <tr>
              {STATUS_REIHENFOLGE.map((s) => (
                <th key={s} scope="col">
                  <StatusSymbol status={s} /> {STATUS_KURZ[s]}
                </th>
              ))}
              <th scope="col">Alle</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              {STATUS_REIHENFOLGE.map((s) => (
                <td key={s}>{stand.zaehler[s]}</td>
              ))}
              <td>{statusSumme}</td>
            </tr>
          </tbody>
        </table>
        <p className="bericht-text">
          Offene Mängel {stand.zaehler.offeneMaengel} · davon gefährlich {stand.zaehler.gefaehrlich}
          {stand.auswahl.mitAusgemusterten && <> · Ausgemustert {stand.zaehler.ausgemustert}</>}
        </p>
      </section>

      {bereichsGruppen.map((gruppe) => (
        <section key={gruppe.id} aria-labelledby={`bereich-${gruppe.id}`}>
          <h2 id={`bereich-${gruppe.id}`}>
            Bereich {gruppe.name}
            <span className="bericht-nebenzahl"> · {gruppe.geraete.length === 1 ? '1 Gerät' : `${gruppe.geraete.length} Geräte`}</span>
          </h2>
          <BereichTabelle name={gruppe.name} stichtag={stichtag} stichtagIso={stand.auswahl.stichtag} geraete={gruppe.geraete} />
        </section>
      ))}

      <section aria-labelledby="bericht-maengel">
        <h2 id="bericht-maengel">Offene Mängel am Stichtag</h2>
        {maengel.length === 0 ? (
          <p className="bericht-text">Keine offenen Mängel am Stichtag.</p>
        ) : (
          <MaengelTabelle stichtag={stichtag} eintraege={maengel} />
        )}
      </section>

      <section aria-labelledby="bericht-legende" className="bericht-legende">
        <h2 id="bericht-legende">Legende</h2>
        <div className="bericht-legende-spalten">
          <dl>
            {STUFEN.map((s) => (
              <Fragment key={s}>
                <dt>Stufe {s}</dt>
                <dd>{STUFE_LABEL[s]}</dd>
              </Fragment>
            ))}
          </dl>
          <div>
            <p className="bericht-legende-titel">Herkunft des Prüfdatums</p>
            <ul>
              {DATUMSHERKUNFT.map((h) => (
                <li key={h}>{DATUMSHERKUNFT_LABEL[h]}</li>
              ))}
            </ul>
          </div>
          <ul className="bericht-legende-status">
            {STATUS_REIHENFOLGE.map((s) => (
              <li key={s}>
                <StatusSymbol status={s} /> {STATUS_LABEL[s]}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <p className="bericht-ende">
        Ende des Berichts · {stand.geraete.length === 1 ? '1 Gerät' : `${stand.geraete.length} Geräte`} ·{' '}
        {pruefartZeilen(stand) === 1 ? '1 Prüfung' : `${pruefartZeilen(stand)} Prüfungen`}
      </p>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Tabellen
// ---------------------------------------------------------------------------

/** Spaltenbreiten §8.29 (Summe 186 mm Nutzbreite). */
const SPALTEN_MM = [11, 36, 28, 42, 24, 17, 28] as const;
const KOPF = ['Plakette', 'Gerät', 'Prüfart', 'Frist', 'Letzte Prüfung', 'Fällig am', 'Status'] as const;

function BereichTabelle({
  name,
  stichtag,
  stichtagIso,
  geraete,
}: {
  name: string;
  stichtag: string;
  stichtagIso: string;
  geraete: StichtagGeraet[];
}) {
  return (
    <table className="bericht-tabelle">
      <caption className="sr-only">
        Prüfungen im Bereich {name} am {stichtag}
      </caption>
      <colgroup>
        {SPALTEN_MM.map((mm, i) => (
          <col key={i} style={{ width: `${mm}mm` }} />
        ))}
      </colgroup>
      <thead>
        <tr className="bericht-bereichszeile">
          <th colSpan={KOPF.length} scope="colgroup">
            Bereich {name}
          </th>
        </tr>
        <tr>
          {KOPF.map((k, i) => (
            <th key={k} scope="col">
              {i === 0 ? <span className="sr-only">{k}</span> : k}
            </th>
          ))}
        </tr>
      </thead>
      {geraete.map((g) => (
        <GeraetZeilen key={g.geraetId} geraet={g} stichtagIso={stichtagIso} />
      ))}
    </table>
  );
}

function GeraetZeilen({ geraet: g, stichtagIso }: { geraet: StichtagGeraet; stichtagIso: string }) {
  const ausgemustert = g.betriebsstatus === 'ausgemustert';
  const zeilen: (StichtagPruefart | null)[] = g.pruefarten.length > 0 ? g.pruefarten : [null];
  const gefaehrlich = g.offeneMaengel.filter((m) => m.schwere === 'gefaehrlich').length;

  return (
    <tbody className="bericht-geraet">
      {zeilen.map((p, i) => (
        <tr key={p?.pruefartId ?? 'ohne'}>
          <td className="bericht-plakette">
            <div className="plakette-10">
              {ausgemustert ? (
                <PlaketteLeerDruck />
              ) : (
                <Pruefplakette druck status={p?.status.status ?? 'gbu'} faelligAm={p?.status.faelligAm ?? null} />
              )}
            </div>
          </td>
          {i === 0 && (
            <th scope="rowgroup" rowSpan={zeilen.length} className="bericht-geraetzelle">
              <span className="bericht-fett">{g.bezeichnung}</span>
              {g.inventarnummer && <span className="bericht-neben bericht-mono">{g.inventarnummer}</span>}
              <span className="bericht-neben">{g.geraetegruppeLabel}</span>
              {g.betriebsstatus === 'ausser_betrieb' && <span className="bericht-neben">{BETRIEBSSTATUS_LABEL.ausser_betrieb}</span>}
              {ausgemustert && (
                <span className="bericht-neben">
                  {BETRIEBSSTATUS_LABEL.ausgemustert}
                  {g.ausgemustertAm && <> am {datum(g.ausgemustertAm)}</>}
                </span>
              )}
              {g.bereichAmStichtag && <span className="bericht-neben">Bereich am Stichtag: {g.bereichAmStichtag.name}</span>}
            </th>
          )}
          <td>
            {p ? p.bezeichnung : '–'}
            {p?.katalogEntwurf && <span className="bericht-neben">Prüfkatalog: Entwurf</span>}
          </td>
          <td className="bericht-frist">
            <FristZelle pruefart={p} />
          </td>
          <td>{p ? <LetztePruefung pruefart={p} stichtagIso={stichtagIso} /> : 'Prüfdatum unbekannt'}</td>
          <td className="bericht-mono">{p && !ausgemustert ? datum(p.status.faelligAm) : '–'}</td>
          <td>
            {ausgemustert ? (
              <>
                <span className="bericht-fett">{BETRIEBSSTATUS_LABEL.ausgemustert}</span>
                <span className="bericht-neben">
                  {g.aufbewahrungBis === 'unbegrenzt' || g.aufbewahrungBis === null
                    ? 'Nachweise unbegrenzt aufzubewahren'
                    : `Nachweise aufzubewahren bis ${datum(g.aufbewahrungBis)}`}
                </span>
              </>
            ) : (
              <StatusZelle pruefart={p} />
            )}
            {i === 0 && g.offeneMaengel.length > 0 && (
              <span className="bericht-neben">
                Offene Mängel: {g.offeneMaengel.length}
                {gefaehrlich > 0 && <>, davon gefährlich {gefaehrlich}</>}
              </span>
            )}
          </td>
        </tr>
      ))}
    </tbody>
  );
}

/** Frist nur über fristText (bericht-hilfen.berichtFrist), Herstellerangabe als Nebenzeile. */
function FristZelle({ pruefart: p }: { pruefart: StichtagPruefart | null }) {
  const f = berichtFrist(p);
  return (
    <>
      <span className={f.ohneFrist ? 'bericht-fett' : undefined}>{f.haupt}</span>
      {f.hersteller && <span className="bericht-neben">{f.hersteller}</span>}
    </>
  );
}

function LetztePruefung({ pruefart: p, stichtagIso }: { pruefart: StichtagPruefart; stichtagIso: string }) {
  const n = p.letzterNachweis;
  const erfasstNachher = n !== null && nachStichtagErfasst(n.erfasstAm, stichtagIso);
  return (
    <>
      {p.letztePruefung ? <span className="bericht-mono">{datum(p.letztePruefung)}</span> : 'Prüfdatum unbekannt'}
      {p.letztePruefung && <span className="bericht-neben">{DATUMSHERKUNFT_LABEL[p.letztePruefungHerkunft]}</span>}
      {n && (
        <>
          <span className="bericht-neben">
            Letzter Nachweis {n.pruefdatum !== p.letztePruefung && <span className="bericht-mono">{datum(n.pruefdatum)} </span>}
            {PRUEF_ERGEBNIS_LABEL[n.ergebnis]}
          </span>
          <span className="bericht-neben">Prüfer: {n.prueferName}</span>
          {erfasstNachher && <span className="bericht-neben">erfasst am {datum(tagBerlin(n.erfasstAm))}</span>}
        </>
      )}
    </>
  );
}

const STARK: ReadonlySet<FristStatus> = new Set(['ueberfaellig', 'vor_nutzung_pruefen']);

function StatusZelle({ pruefart: p }: { pruefart: StichtagPruefart | null }) {
  const status: FristStatus = p?.status.status ?? 'gbu';
  return (
    <>
      <span className={`bericht-status${STARK.has(status) ? ' bericht-fett' : ''}`}>
        <StatusSymbol status={status} /> {STATUS_LABEL[status]}
      </span>
      {p?.status.grund && <span className="bericht-neben">{VOR_NUTZUNG_GRUND_LABEL[p.status.grund]}</span>}
      {p && p.offeneAnlaesse > 0 && <span className="bericht-neben">Offene Anlässe: {p.offeneAnlaesse}</span>}
    </>
  );
}

const MANGEL_SPALTEN_MM = [45, 30, 55, 30, 26] as const;
const SCHWERE_TEXT: Record<MangelSchwere, string> = { gefaehrlich: 'Gefährlich', erheblich: 'Erheblich', gering: 'Gering' };
const SCHWERE_SYMBOL: Record<MangelSchwere, string | null> = { gefaehrlich: '✕', erheblich: '!', gering: null };

/** Offene Mängel am Stichtag (§8.29): ohne Melder (F-68), Verantwortlich ist nie der Melder. */
function MaengelTabelle({ stichtag, eintraege }: { stichtag: string; eintraege: { geraet: StichtagGeraet; mangel: StichtagMangel }[] }) {
  return (
    <table className="bericht-tabelle">
      <caption className="sr-only">Offene Mängel am {stichtag}</caption>
      <colgroup>
        {MANGEL_SPALTEN_MM.map((mm, i) => (
          <col key={i} style={{ width: `${mm}mm` }} />
        ))}
      </colgroup>
      <thead>
        <tr>
          <th scope="col">Gerät</th>
          <th scope="col">Schwere / Status</th>
          <th scope="col">Beschreibung</th>
          <th scope="col">Erfasst / Termin</th>
          <th scope="col">Verantwortlich</th>
        </tr>
      </thead>
      {eintraege.map(({ geraet: g, mangel: m }) => (
        <tbody key={m.id} className="bericht-geraet">
          <tr>
            <th scope="row" className="bericht-geraetzelle">
              <span className="bericht-fett">{g.bezeichnung}</span>
              {g.inventarnummer && <span className="bericht-neben bericht-mono">{g.inventarnummer}</span>}
              <span className="bericht-neben">
                {g.bereichName}
                {m.pruefartBezeichnung && <> · {m.pruefartBezeichnung}</>}
              </span>
            </th>
            <td>
              <span className={m.schwere === 'gefaehrlich' ? 'bericht-status bericht-fett' : 'bericht-status'}>
                {SCHWERE_SYMBOL[m.schwere] && <span className="bericht-symbol" aria-hidden="true">{SCHWERE_SYMBOL[m.schwere]}</span>}{' '}
                {SCHWERE_TEXT[m.schwere]}
              </span>
              <span className="bericht-neben">{MANGEL_STATUS_LABEL[m.statusAmStichtag]}</span>
            </td>
            <td className="bericht-umbruch">{m.beschreibung}</td>
            <td>
              <span className="bericht-neben-normal">
                erfasst <span className="bericht-mono">{datum(tagBerlin(m.erfasstAm))}</span>
              </span>
              <span className="bericht-neben-normal">
                Termin <span className="bericht-mono">{datum(m.termin)}</span>
              </span>
              {m.terminUeberschritten && <span className="bericht-fett bericht-block">Termin überschritten</span>}
              {m.ausNachweisVom && (
                <span className="bericht-neben">
                  aus Nachweis vom <span className="bericht-mono">{datum(m.ausNachweisVom)}</span>
                </span>
              )}
            </td>
            <td>{m.verantwortlichName ?? '–'}</td>
          </tr>
        </tbody>
      ))}
    </table>
  );
}

// ---------------------------------------------------------------------------
// Kleine Bausteine (nur black/white)
// ---------------------------------------------------------------------------

function StatusSymbol({ status }: { status: FristStatus }) {
  return (
    <span className="bericht-symbol" aria-hidden="true">
      {STATUS_SYMBOL[status]}
    </span>
  );
}

function Hinweiskasten({ titel, children }: { titel?: string; children: string }) {
  return (
    <div className="bericht-hinweis" role="note">
      <span className="bericht-symbol" aria-hidden="true">
        i
      </span>
      <div>
        {titel && <p className="bericht-fett">{titel}</p>}
        <p>{children}</p>
      </div>
    </div>
  );
}

/** Wortmarken-Glyph schwarz (§8.29): Ring ohne Graustufen, Segment 1 gefüllt. */
function MarkeGlyph() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox={VIEWBOX} className="bericht-glyph">
      {MONATE.map((m) => (
        <path key={m} d={segment(m)} fill={m === 1 ? 'black' : 'white'} stroke="black" strokeWidth={2} />
      ))}
    </svg>
  );
}

/** Leer-Plakette für ausgemusterte Geräte im Druck (§5.3 Ergänzung): gestrichelt, „–“, schwarz, aria-hidden. */
function PlaketteLeerDruck() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox={VIEWBOX} width="100%" height="100%">
      {MONATE.map((m) => (
        <path key={m} d={segment(m)} fill="white" stroke="black" strokeWidth={1.5} strokeDasharray="2 1.5" />
      ))}
      <circle cx={C} cy={C} r={R_INNEN - 1} fill="white" />
      <text
        x={C}
        y={C}
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="var(--font-display)"
        fontWeight={600}
        fontSize={19}
        fill="black"
      >
        –
      </text>
    </svg>
  );
}
