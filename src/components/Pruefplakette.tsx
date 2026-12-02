import { STATUS_KURZ, STATUS_FARBE, STATUS_RAND } from './status';
import { C, MONATE, R_INNEN, VIEWBOX, segment } from './plakette-geometrie';
import type { FristStatus, IsoDate } from '@/domain/types';

interface Props {
  status: FristStatus;
  faelligAm: IsoDate | null;
  /** Varianten nach Designsystem §5.3: Zeile 40, Karte mobil 56, Leer 64, Akte 96. */
  groesse?: 40 | 56 | 64 | 96;
  /**
   * §10 E-1: Vorschlag liegt vor, Frist aber nicht freigegeben. Nur bei status 'gbu' wirksam:
   * Mitte „§“, Ring gestrichelt wie GBU.
   */
  ohneFreigabe?: boolean;
  /**
   * Variante Druck (§5.3, §5.5, §9.7, FE-15a): einfarbig schwarz auf weiß, nur Termin, kein Status.
   * Größe setzt der Container (width/height 100 %, `groesse` wird ignoriert). Kein color-mix.
   */
  druck?: boolean;
}

/**
 * Prüfplakette (§5): Ring mit 12 Monatssegmenten, Fälligkeitsmonat gefüllt, Jahr in der Mitte.
 * Ring und Rahmen über STATUS_RAND (ochre → ochre-600 für 3:1), Füllung über STATUS_FARBE.
 */
export function Pruefplakette({ status, faelligAm, groesse = 40, ohneFreigabe = false, druck = false }: Props) {
  const farbe = druck ? 'black' : STATUS_FARBE[status];
  const rand = druck ? 'black' : STATUS_RAND[status];
  const teile = faelligAm?.split('-');
  const jahr = teile?.[0]?.slice(2) ?? null;
  const monat = teile?.[1] ? Number(teile[1]) : null;
  const mitDatum = status !== 'unbekannt' && status !== 'gbu' && jahr !== null && monat !== null;

  const vorNutzung = status === 'vor_nutzung_pruefen';
  const nichtFreigegeben = ohneFreigabe && status === 'gbu';
  const mitte = nichtFreigegeben
    ? '§'
    : status === 'gbu'
      ? 'GBU'
      : vorNutzung && !mitDatum ? '!' : status === 'unbekannt' || !mitDatum ? '?' : jahr;
  const label = druck && !mitDatum
    ? // Auf Papier ohne Termin kein Statuswort (FE-15a/FE-33): der Status steht als Text daneben.
      'Nächste Prüfung: kein Termin'
    : nichtFreigegeben
    ? 'Keine freigegebene Frist: Vorschlag liegt zur Freigabe vor'
    : mitDatum
      ? // Auf Papier nur der Termin (§5.5): ein gedrucktes Statuswort wäre nach kurzer Zeit falsch.
        `Nächste Prüfung ${String(monat).padStart(2, '0')}/${teile![0]}${druck ? '' : `, ${STATUS_KURZ[status].toLowerCase()}`}`
      : status === 'gbu'
        ? 'Keine Frist: Frist über GBU festlegen'
        : vorNutzung
          ? 'Vor Nutzung prüfen – nicht verwenden'
          : 'Nächste Prüfung unbekannt: Prüfdatum unbekannt';

  return (
    <svg
      role="img"
      aria-label={label}
      width={druck ? '100%' : groesse}
      height={druck ? '100%' : groesse}
      viewBox={VIEWBOX}
      className="shrink-0"
    >
      <title>{label}</title>
      <circle cx={C} cy={C} r={R_INNEN - 1} fill={druck ? 'white' : '#fff'} />
      {MONATE.map((m) => {
        const aktiv = mitDatum && m === monat;
        return (
          <path
            key={m}
            d={segment(m)}
            fill={aktiv ? farbe : druck ? 'white' : `color-mix(in srgb, ${farbe} 14%, white)`}
            stroke={rand}
            strokeWidth={druck ? 1.5 : status === 'gbu' ? 1 : 0.6}
            strokeDasharray={status === 'gbu' ? '2 1.5' : undefined}
          />
        );
      })}
      <text
        x={C}
        y={C}
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="var(--font-display)"
        fontWeight={600}
        fontSize={mitte === 'GBU' ? 13 : 19}
        letterSpacing="-0.02em"
        fill={druck ? 'black' : mitte === '!' ? farbe : 'var(--color-ink)'}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {mitte}
      </text>
    </svg>
  );
}
