import { kompaktTexte } from '@/domain/kompakt';
import {
  KOMPAKT_NUTZUNG_GRUND_LABEL,
  KOMPAKT_NUTZUNG_LABEL,
  type FristStatus,
  type IsoDate,
  type KompaktAussagen as Aussagen,
  type MaengelAussage,
  type Nutzung,
  type PruefAussage,
} from '@/domain/types';

type Groesse = 'karte' | 'seite';

interface Props {
  aussagen: Aussagen;
  groesse: Groesse;
  /** true: die Aussage „Verwendbar“ fehlt, weil Karte oder Seite sie schon oben zeigen (§6.34). */
  ohneNutzungsband?: boolean;
}

// ---------------------------------------------------------------------------
// Symboltabelle (DS+ §6.34): ✓ in Ordnung · ✕/⚠ nicht benutzen bzw. Gefahr · ! Handlung nötig · ? unklar
// ---------------------------------------------------------------------------

interface Symbol {
  zeichen: string;
  /** Fläche, Rahmen, Glyphe des Symbolkreises. */
  kreis: string;
}

const MOSS_RUHIG = 'border border-moss bg-moss-50 text-moss-800';
const BRICK_RUHIG = 'border border-brick bg-brick-50 text-brick-800';
const BRICK_STARK = 'border-2 border-brick bg-brick-50 text-brick-800';
const OCHRE_RUHIG = 'border border-ochre-600 bg-ochre-50 text-ochre-dunkel';

const NUTZUNG_SYMBOL: Record<Exclude<Nutzung, 'nicht_verwenden'>, Symbol> = {
  unklar: { zeichen: '?', kreis: 'bg-ochre text-ink' },
  verwendbar: { zeichen: '✓', kreis: 'bg-moss text-white' },
};

const PRUEF_SYMBOL: Record<PruefAussage['art'], Symbol> = {
  geprueft_bis: { zeichen: '✓', kreis: MOSS_RUHIG },
  ueberfaellig: { zeichen: '✕', kreis: BRICK_RUHIG },
  vor_nutzung_pruefen: { zeichen: '!', kreis: BRICK_STARK },
  unbekannt: { zeichen: '?', kreis: OCHRE_RUHIG },
  nicht_festgelegt: { zeichen: '?', kreis: 'border border-dashed border-ochre-600 bg-ochre-50 text-ochre-dunkel' },
};

const MAENGEL_SYMBOL: Record<MaengelAussage['art'], Symbol> = {
  keine: { zeichen: '✓', kreis: MOSS_RUHIG },
  offen: { zeichen: '!', kreis: OCHRE_RUHIG },
  gefaehrlich: { zeichen: '⚠', kreis: BRICK_STARK },
};

const KREIS_GROESSE: Record<Groesse, string> = {
  karte: 'size-6 text-[0.8125rem]',
  seite: 'size-8 text-base',
};

function Kreis({ symbol, groesse }: { symbol: Symbol; groesse: Groesse }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold leading-none ${KREIS_GROESSE[groesse]} ${symbol.kreis}`}
    >
      {symbol.zeichen}
    </span>
  );
}

/** Trenner nur für Screenreader und textContent: „Nicht verwenden – Prüfung überfällig“ (§6.34). */
function Trenner() {
  return <span className="sr-only"> – </span>;
}

// ---------------------------------------------------------------------------
// Zeile der Liste
// ---------------------------------------------------------------------------

const TEXT: Record<Groesse, string> = {
  karte: 'text-base leading-6 font-medium',
  seite: 'text-xl leading-7 font-semibold',
};
const ZUSATZ: Record<Groesse, string> = {
  karte: 'text-sm leading-5',
  seite: 'text-base leading-6',
};
/** Kreis optisch auf die erste Textzeile setzen (Kreis 24 bzw. 32 px, Zeile 24 bzw. 28 px). */
const KREIS_VERSATZ: Record<Groesse, string> = {
  karte: '',
  seite: '-mt-0.5',
};

function ZeilenInhalt({
  symbol,
  praefix,
  text,
  zusatz,
  groesse,
}: {
  symbol: Symbol;
  praefix: string;
  text: string;
  zusatz?: string | null;
  groesse: Groesse;
}) {
  return (
    <>
      <span className={KREIS_VERSATZ[groesse]}>
        <Kreis symbol={symbol} groesse={groesse} />
      </span>
      <div className="min-w-0">
        <p className={`${TEXT[groesse]} text-ink tabular-nums [overflow-wrap:anywhere]`}>
          <span className="sr-only">{praefix}</span>
          {text}
        </p>
        {zusatz && <p className={`${ZUSATZ[groesse]} text-ink`}>{zusatz}</p>}
      </div>
    </>
  );
}

const ZEILE = 'flex items-start gap-3';

// ---------------------------------------------------------------------------
// Exporte
// ---------------------------------------------------------------------------

/**
 * Aussage „Verwendbar“ allein (§6.34): „Nicht verwenden“ immer als volles brick-Band (E-4).
 * karte: unklar/verwendbar als Zeile (E-12). seite: alle drei Werte als Band (band-unklar, band-verwendbar).
 * Texte nur aus dem Vertrag (KOMPAKT_NUTZUNG_LABEL, KOMPAKT_NUTZUNG_GRUND_LABEL, kompaktTexte).
 */
export function KompaktNutzung({ aussagen, groesse }: Omit<Props, 'ohneNutzungsband'>) {
  const seite = groesse === 'seite';

  if (aussagen.nutzung === 'nicht_verwenden') {
    return (
      <section
        aria-label="Nutzung"
        className={`band-nicht-verwenden flex items-start gap-3 ${seite ? 'min-h-20 rounded-flaeche px-5 py-4' : 'px-4 py-3'}`}
      >
        <Kreis symbol={{ zeichen: '✕', kreis: 'bg-white text-brick' }} groesse={groesse} />
        <div className="min-w-0">
          <p className={seite ? 'text-nutzung' : 'text-nutzung-kompakt'}>
            {KOMPAKT_NUTZUNG_LABEL.nicht_verwenden}
            {aussagen.nutzungGrund && <Trenner />}
          </p>
          {aussagen.nutzungGrund && <p className="text-base leading-6">{KOMPAKT_NUTZUNG_GRUND_LABEL[aussagen.nutzungGrund]}</p>}
        </div>
      </section>
    );
  }

  const texte = kompaktTexte(aussagen);
  const symbol = NUTZUNG_SYMBOL[aussagen.nutzung];

  if (seite) {
    return (
      <section
        aria-label="Nutzung"
        className={`${aussagen.nutzung === 'unklar' ? 'band-unklar' : 'band-verwendbar'} flex min-h-20 items-start gap-3 rounded-flaeche px-5 py-4`}
      >
        <Kreis symbol={symbol} groesse="seite" />
        <div className="min-w-0">
          <p className="text-nutzung">{texte.nutzung}</p>
          {texte.nutzungZusatz && <p className="text-base leading-6">{texte.nutzungZusatz}</p>}
        </div>
      </section>
    );
  }

  return (
    <div className={ZEILE}>
      <ZeilenInhalt symbol={symbol} praefix="Nutzung: " text={texte.nutzung} zusatz={texte.nutzungZusatz} groesse="karte" />
    </div>
  );
}

/**
 * Drei Aussagen (DS+ §6.34, F-45): Verwendbar · Geprüft · Mängel, je Symbol und Text, nie nur Farbe.
 * „Nicht verwenden“ steht als Band vor der Liste; mit ohneNutzungsband fehlt die erste Aussage ganz.
 * Keine Fristwerte, keine Quelle, keine Stufe (F-44).
 */
export function KompaktAussagen({ aussagen, groesse, ohneNutzungsband = false }: Props) {
  const texte = kompaktTexte(aussagen);
  const nutzungAlsBand = aussagen.nutzung === 'nicht_verwenden' || groesse === 'seite';
  const nutzungZeile = !ohneNutzungsband && !nutzungAlsBand;

  return (
    <>
      {!ohneNutzungsband && nutzungAlsBand && <KompaktNutzung aussagen={aussagen} groesse={groesse} />}
      <ul aria-label="Zustand des Geräts" className={groesse === 'seite' ? 'space-y-3' : 'space-y-2'}>
        {nutzungZeile && (
          <li className={ZEILE}>
            <ZeilenInhalt
              symbol={NUTZUNG_SYMBOL[aussagen.nutzung as Exclude<Nutzung, 'nicht_verwenden'>]}
              praefix="Nutzung: "
              text={texte.nutzung}
              zusatz={texte.nutzungZusatz}
              groesse={groesse}
            />
          </li>
        )}
        <li className={ZEILE}>
          <ZeilenInhalt symbol={PRUEF_SYMBOL[aussagen.pruefung.art]} praefix="Prüfung: " text={texte.pruefung} groesse={groesse} />
        </li>
        <li className={ZEILE}>
          <ZeilenInhalt symbol={MAENGEL_SYMBOL[aussagen.maengel.art]} praefix="Mängel: " text={texte.maengel} groesse={groesse} />
        </li>
      </ul>
    </>
  );
}

/**
 * Plakette in Mitarbeiter-Ansichten (E-11): zeigt die Prüfaussage, nicht gesamtStatus.
 * Kein ochre bei „bald fällig“, kein „GBU“, kein „!“ wegen eines Mangels.
 */
export function kompaktPlakette(
  aussagen: Aussagen,
  naechsteFaelligkeit: IsoDate | null,
): { status: FristStatus; faelligAm: IsoDate | null } {
  const p = aussagen.pruefung;
  switch (p.art) {
    case 'geprueft_bis':
      return { status: 'ok', faelligAm: p.datum };
    case 'ueberfaellig':
      return { status: 'ueberfaellig', faelligAm: p.seit };
    case 'vor_nutzung_pruefen':
      return { status: 'vor_nutzung_pruefen', faelligAm: naechsteFaelligkeit };
    case 'unbekannt':
    case 'nicht_festgelegt':
      return { status: 'unbekannt', faelligAm: null };
  }
}
