'use client';

import { RefreshCw, WifiOff } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { heuteBerlin } from '@/domain/datum';
import { offlineAnzeige, offlineStandText } from '@/domain/offline';
import {
  OFFLINE_TEXTE,
  PRUEF_ERGEBNIS_LABEL,
  type MaengelAussage,
  type OfflineAnzeige,
  type OfflineGeraet,
  type OfflineSchnappschuss,
  type PruefAussage,
} from '@/domain/types';
import { Leerzustand } from './Leerzustand';
import { Meldung } from './Meldung';
import { Pruefplakette } from './Pruefplakette';
import { datum } from './format';
import { leseMeineGeraete, leseQr } from './offline-speicher';

// ---------------------------------------------------------------------------
// Zustand
// ---------------------------------------------------------------------------

type Zustand =
  | { art: 'laden' }
  | { art: 'meine'; s: OfflineSchnappschuss | null; jetzt: Date }
  | { art: 'qr'; s: OfflineSchnappschuss | null; jetzt: Date }
  | { art: 'anders' };

function tokenAusPfad(pfad: string): string | null {
  const m = /^\/g\/([A-Za-z0-9_-]+)\/?$/.exec(pfad);
  return m ? m[1]! : null;
}

// ---------------------------------------------------------------------------
// Symbole (gleiche Tabelle wie KompaktAussagen, DS+ §6.34; KompaktAussagen.tsx bleibt unverändert)
// ---------------------------------------------------------------------------

interface Symbol {
  zeichen: string;
  kreis: string;
}

const MOSS_RUHIG = 'border border-moss bg-moss-50 text-moss-800';
const BRICK_RUHIG = 'border border-brick bg-brick-50 text-brick-800';
const BRICK_STARK = 'border-2 border-brick bg-brick-50 text-brick-800';
const OCHRE_RUHIG = 'border border-ochre-600 bg-ochre-50 text-ochre-dunkel';

const NUTZUNG_SYMBOL = {
  unklar: { zeichen: '?', kreis: 'bg-ochre text-ink' },
  verwendbar: { zeichen: '✓', kreis: 'bg-moss text-white' },
} satisfies Record<string, Symbol>;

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

type Groesse = 'karte' | 'seite';

const KREIS_GROESSE: Record<Groesse, string> = { karte: 'size-6 text-[0.8125rem]', seite: 'size-8 text-base' };
const TEXT: Record<Groesse, string> = { karte: 'text-base leading-6 font-medium', seite: 'text-xl leading-7 font-semibold' };
const ZUSATZ: Record<Groesse, string> = { karte: 'text-sm leading-5', seite: 'text-base leading-6' };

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

function Zeile({
  symbol,
  praefix,
  text,
  zusaetze = [],
  groesse,
}: {
  symbol: Symbol;
  praefix: string;
  text: string;
  zusaetze?: (string | null)[];
  groesse: Groesse;
}) {
  return (
    <li className="flex items-start gap-3">
      <span className={groesse === 'seite' ? '-mt-0.5' : ''}>
        <Kreis symbol={symbol} groesse={groesse} />
      </span>
      <div className="min-w-0">
        <p className={`${TEXT[groesse]} text-ink tabular-nums [overflow-wrap:anywhere]`}>
          <span className="sr-only">{praefix}</span>
          {text}
        </p>
        {zusaetze.filter(Boolean).map((z) => (
          <p key={z} className={`${ZUSATZ[groesse]} text-ink`}>
            {z}
          </p>
        ))}
      </div>
    </li>
  );
}

/** Prüfsymbol: ✕ wie „überfällig“, sobald die Fälligkeit nach Gerätedatum überschritten ist (DS5 §6.46 Punkt 2). */
function pruefSymbol(e: OfflineGeraet, a: OfflineAnzeige, jetzt: Date): Symbol {
  const ueberfaellig = a.zeitlichUeberfaellig || (e.naechsteFaelligkeit !== null && e.naechsteFaelligkeit < heuteBerlin(jetzt));
  return ueberfaellig ? PRUEF_SYMBOL.ueberfaellig : PRUEF_SYMBOL[e.aussagen.pruefung.art];
}

/** „Nicht verwenden – Grund“ an „ – “ geteilt; der Trenner bleibt für Screenreader und textContent. */
function NichtVerwendenBand({ text, groesse }: { text: string; groesse: Groesse }) {
  const i = text.indexOf(' – ');
  const titel = i < 0 ? text : text.slice(0, i);
  const grund = i < 0 ? null : text.slice(i + 3);
  const seite = groesse === 'seite';
  return (
    <section
      aria-label="Nutzung"
      className={`band-nicht-verwenden flex items-start gap-3 ${seite ? 'min-h-20 rounded-flaeche px-5 py-4' : 'px-4 py-3'}`}
    >
      <Kreis symbol={{ zeichen: '✕', kreis: 'bg-white text-brick' }} groesse={groesse} />
      <div className="min-w-0">
        <p className={seite ? 'text-nutzung' : 'text-nutzung-kompakt'}>
          {titel}
          {grund && <span className="sr-only"> – </span>}
        </p>
        {grund && <p className="text-base leading-6">{grund}</p>}
      </div>
    </section>
  );
}

/** Plakette nur mit Termin (DS5 §5.7, E-22): Druckvariante, kein Statuswort, keine Statusfarbe. */
function TerminPlakette({ e, groesse }: { e: OfflineGeraet; groesse: 56 | 96 }) {
  return (
    <span className="block shrink-0" style={{ width: groesse, height: groesse }}>
      <Pruefplakette status={e.naechsteFaelligkeit ? 'ok' : 'unbekannt'} faelligAm={e.naechsteFaelligkeit} druck />
    </span>
  );
}

/** Prüfnachweis offline (DS5 §6.46): eingeklappt, ohne Prüfername, mit OFFLINE_TEXTE.ohneName. */
function NachweisOffline({ e, ebene }: { e: OfflineGeraet; ebene: 'h2' | 'h4' }) {
  const H = ebene;
  return (
    <details className="group karte overflow-hidden">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-base font-medium text-ink hover:bg-steel-50 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="text-steel transition-transform duration-[var(--dauer-mittel)] group-open:rotate-90">
          ▸
        </span>
        Nachweis der letzten Prüfung
      </summary>
      <div className="divide-y divide-steel-200 border-t border-steel-200 px-4">
        {e.nachweise.length === 0 ? (
          <p className="py-4 text-base text-ink">Keine Prüfung in Readyloop erfasst</p>
        ) : (
          e.nachweise.map((n, i) => (
            <section key={`${n.pruefart}-${i}`} className="space-y-1 py-4">
              <H className="font-sans text-[1.0625rem] font-semibold leading-6 tracking-normal text-ink [overflow-wrap:anywhere]">
                {n.pruefart}
              </H>
              {n.pruefdatum ? (
                <p className="text-base text-ink">
                  Letzte Prüfung <span className="font-mono tabular-nums">{datum(n.pruefdatum)}</span>
                  {n.ergebnis && (
                    <>
                      {' · '}
                      {PRUEF_ERGEBNIS_LABEL[n.ergebnis]}
                    </>
                  )}
                </p>
              ) : (
                <p className="text-base text-ink">Keine Prüfung in Readyloop erfasst</p>
              )}
            </section>
          ))
        )}
        <p className="py-3 text-sm text-steel">{OFFLINE_TEXTE.ohneName}</p>
      </div>
    </details>
  );
}

// ---------------------------------------------------------------------------
// Offline-Band (DS5 §6.45, E-23): neutral steel, nie Statusfarbe
// ---------------------------------------------------------------------------

function OfflineBand({ standText, wiederDa }: { standText: string | null; wiederDa: boolean }) {
  return (
    <section
      aria-label="Verbindung"
      role={wiederDa ? 'status' : undefined}
      className="flex items-start gap-3 rounded-flaeche border-2 border-steel bg-steel-50 p-4 text-ink"
    >
      <WifiOff aria-hidden="true" size={24} strokeWidth={1.75} className="mt-0.5 shrink-0 text-steel" />
      <div className="min-w-0 flex-1 space-y-3">
        <div className="space-y-1">
          <p className="font-display text-xl font-semibold leading-7 tracking-[-0.01em]">
            {wiederDa ? 'Verbindung wieder da' : standText ? `${OFFLINE_TEXTE.band} – ${standText}` : OFFLINE_TEXTE.band}
          </p>
          <p className="text-base leading-6">
            {wiederDa ? 'Seite neu laden, um den aktuellen Stand zu sehen.' : OFFLINE_TEXTE.keineAktionen}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={`btn ${wiederDa ? 'btn-primaer' : 'btn-sekundaer'} btn-halle w-full sm:w-auto sm:min-w-48`}
        >
          <RefreshCw aria-hidden="true" size={20} strokeWidth={1.75} />
          {wiederDa ? 'Neu laden' : 'Erneut laden'}
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Meine Geräte offline (DS5 §8.31)
// ---------------------------------------------------------------------------

function Karte({ e, a, jetzt }: { e: OfflineGeraet; a: OfflineAnzeige; jetzt: Date }) {
  const nichtVerwenden = a.nutzung === 'nicht_verwenden';
  const bezug = e.bezug === 'uebernommen' ? 'Von Ihnen übernommen' : e.bezug === 'zugeordnet' ? 'Ihnen zugeordnet' : null;
  return (
    <li className="karte overflow-hidden">
      {nichtVerwenden && <NichtVerwendenBand text={a.texte.nutzung} groesse="karte" />}
      <div className="grid grid-cols-[56px_1fr] gap-x-3 gap-y-4 p-4">
        <TerminPlakette e={e} groesse={56} />
        <div className="min-w-0">
          <div className="space-y-1">
            <h3 className="font-sans text-[1.0625rem] font-semibold leading-6 tracking-normal text-ink [overflow-wrap:anywhere]">
              {e.bezeichnung}
            </h3>
            {e.inventarnummer && (
              <p className="font-mono text-base tabular-nums text-ink">
                <span className="sr-only">Inventarnummer </span>
                {e.inventarnummer}
              </p>
            )}
            {bezug && <p className="text-sm text-ink">{bezug}</p>}
          </div>
          <ul aria-label="Zustand des Geräts" className="mt-2 space-y-2">
            {!nichtVerwenden && (
              <Zeile
                symbol={NUTZUNG_SYMBOL[a.nutzung as keyof typeof NUTZUNG_SYMBOL]}
                praefix="Nutzung: "
                text={a.texte.nutzung}
                zusaetze={[a.texte.nutzungZusatz, a.zusatz]}
                groesse="karte"
              />
            )}
            <Zeile symbol={pruefSymbol(e, a, jetzt)} praefix="Prüfung: " text={a.texte.pruefung} groesse="karte" />
            <Zeile symbol={MAENGEL_SYMBOL[e.aussagen.maengel.art]} praefix="Mängel: " text={a.texte.maengel} groesse="karte" />
          </ul>
        </div>
        <div className="col-span-2">
          <NachweisOffline e={e} ebene="h4" />
        </div>
      </div>
    </li>
  );
}

function Fuss({ standText, children }: { standText: string; children?: ReactNode }) {
  return (
    <footer className="space-y-0.5 border-t border-steel-200 pt-3 text-xs text-steel">
      {children}
      <p>{standText}</p>
    </footer>
  );
}

function MeineGeraeteOffline({ s, jetzt }: { s: OfflineSchnappschuss; jetzt: Date }) {
  const liste = s.eintraege
    .map((e) => ({ e, a: offlineAnzeige(e, s.stand, jetzt) }))
    .filter((x): x is { e: OfflineGeraet; a: OfflineAnzeige } => x.a !== null);
  const uebernommen = liste.filter((x) => x.e.bezug === 'uebernommen');
  const zugeordnet = liste.filter((x) => x.e.bezug === 'zugeordnet');
  const nv = liste.filter((x) => x.a.nutzung === 'nicht_verwenden').length;
  const standText = offlineStandText(s.stand);

  const abschnitt = (id: string, titel: string, eintraege: typeof liste) =>
    eintraege.length === 0 ? null : (
      <section aria-labelledby={id} className="space-y-3">
        <h2 id={id} className="text-xl font-semibold leading-7 text-ink">
          {titel} ({eintraege.length})
        </h2>
        <ul className="space-y-3">
          {eintraege.map((x, i) => (
            <Karte key={`${x.e.bezeichnung}-${i}`} e={x.e} a={x.a} jetzt={jetzt} />
          ))}
        </ul>
      </section>
    );

  return (
    <>
      <div>
        <h1 className="text-[1.75rem] font-semibold leading-[2.125rem] tracking-[-0.015em] text-ink [overflow-wrap:break-word]">
          Meine Geräte
        </h1>
        <p className="mt-1 text-sm text-steel">bei {s.organisationName}</p>
      </div>
      {nv > 0 && (
        <Meldung art="fehler" live={false} className="text-base!">
          {nv === 1 ? '1 Gerät nicht verwenden.' : `${nv} Geräte nicht verwenden.`}
        </Meldung>
      )}
      {liste.length === 0 ? (
        <Leerzustand
          art="leer"
          titel="Ihnen sind keine Geräte zugeordnet."
          text={<p className="text-base text-ink">Geräte, die Sie übernehmen oder die Ihnen zugeordnet werden, erscheinen hier.</p>}
        />
      ) : (
        <div className="space-y-8">
          {abschnitt('offline-uebernommen', 'Von mir übernommen', uebernommen)}
          {abschnitt('offline-zugeordnet', 'Mir zugeordnet', zugeordnet)}
        </div>
      )}
      <Fuss standText={standText} />
    </>
  );
}

// ---------------------------------------------------------------------------
// QR-Seite offline (DS5 §8.31)
// ---------------------------------------------------------------------------

function NutzungSeite({ a }: { a: OfflineAnzeige }) {
  if (a.nutzung === 'nicht_verwenden') return <NichtVerwendenBand text={a.texte.nutzung} groesse="seite" />;
  const symbol = NUTZUNG_SYMBOL[a.nutzung];
  return (
    <section
      aria-label="Nutzung"
      className={`${a.nutzung === 'unklar' ? 'band-unklar' : 'band-verwendbar'} flex min-h-20 items-start gap-3 rounded-flaeche px-5 py-4`}
    >
      <Kreis symbol={symbol} groesse="seite" />
      <div className="min-w-0">
        <p className="text-nutzung">{a.texte.nutzung}</p>
        {a.texte.nutzungZusatz && <p className="text-base leading-6">{a.texte.nutzungZusatz}</p>}
        {a.zusatz && <p className="text-base leading-6">{a.zusatz}</p>}
      </div>
    </section>
  );
}

function QrOffline({ s, jetzt }: { s: OfflineSchnappschuss; jetzt: Date }) {
  const e = s.eintraege[0];
  const a = e ? offlineAnzeige(e, s.stand, jetzt) : null;
  if (!e || !a) return <QrOhneDaten />;
  return (
    <div>
      <NutzungSeite a={a} />
      <header className="mt-6 flex items-start gap-4">
        <figure className="flex shrink-0 flex-col items-center gap-1">
          <TerminPlakette e={e} groesse={96} />
          <figcaption className="text-xs text-steel">Termin laut Stand</figcaption>
        </figure>
        <div className="min-w-0 space-y-1 pt-1">
          <h1 className="text-[1.75rem] font-semibold leading-[2.125rem] tracking-[-0.015em] text-ink hyphens-auto [overflow-wrap:break-word]">
            {e.bezeichnung}
          </h1>
          {e.inventarnummer && (
            <p className="font-mono text-base tabular-nums text-ink">
              <span className="sr-only">Inventarnummer </span>
              {e.inventarnummer}
            </p>
          )}
          <p className="text-sm text-steel">{s.organisationName}</p>
        </div>
      </header>
      <ul aria-label="Zustand des Geräts" className="mt-4 space-y-3">
        <Zeile symbol={pruefSymbol(e, a, jetzt)} praefix="Prüfung: " text={a.texte.pruefung} groesse="seite" />
        <Zeile symbol={MAENGEL_SYMBOL[e.aussagen.maengel.art]} praefix="Mängel: " text={a.texte.maengel} groesse="seite" />
      </ul>
      <div className="mt-8">
        <NachweisOffline e={e} ebene="h2" />
      </div>
      <div className="mt-8">
        <Fuss standText={a.standText} />
      </div>
    </div>
  );
}

/** QR ohne Eintrag (DS5 §6.47): band-unklar, keine Plakette, kein Gerätename. */
function QrOhneDaten() {
  const text = OFFLINE_TEXTE.keineDatenQr;
  const ende = text.indexOf('. ');
  const erster = ende < 0 ? text : text.slice(0, ende + 1);
  const rest = ende < 0 ? null : text.slice(ende + 2);
  return (
    <>
      <h1 className="sr-only">Gerät ohne gespeicherte Daten</h1>
      <section aria-label="Nutzung" className="band-unklar flex items-start gap-3 rounded-flaeche px-5 py-4">
        <Kreis symbol={NUTZUNG_SYMBOL.unklar} groesse="seite" />
        <div className="min-w-0">
          <p className="text-xl font-semibold leading-7">
            {erster}
            {rest && ' '}
          </p>
          {rest && <p className="text-base leading-6">{rest}</p>}
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------
// Seite
// ---------------------------------------------------------------------------

/**
 * Offline-Ansicht (FE-40, F-92, DS5 §6.45–§6.47, §8.31). Der Service Worker liefert /offline unter der
 * ursprünglichen Adresse aus; die Ansicht liest location.pathname (/meine-geraete bzw. /g/{token}) und zeigt den
 * gespeicherten Schnappschuss. Keine Formulare, einziger Knopf ist „Erneut laden“. Keine Personennamen.
 */
export function OfflineAnsicht() {
  const [zustand, setZustand] = useState<Zustand>({ art: 'laden' });
  const [wiederDa, setWiederDa] = useState(false);

  useEffect(() => {
    let aktiv = true;
    const pfad = window.location.pathname;
    const jetzt = new Date();
    const token = tokenAusPfad(pfad);
    const laden = async (): Promise<Zustand> => {
      try {
        if (pfad === '/meine-geraete' || pfad === '/meine-geraete/') return { art: 'meine', s: await leseMeineGeraete(jetzt), jetzt };
        if (token) return { art: 'qr', s: await leseQr(token, jetzt), jetzt };
      } catch {
        if (pfad.startsWith('/meine-geraete')) return { art: 'meine', s: null, jetzt };
        if (token) return { art: 'qr', s: null, jetzt };
      }
      return { art: 'anders' };
    };
    void laden().then((z) => aktiv && setZustand(z));
    const online = () => setWiederDa(true);
    window.addEventListener('online', online);
    return () => {
      aktiv = false;
      window.removeEventListener('online', online);
    };
  }, []);

  const s = zustand.art === 'meine' || zustand.art === 'qr' ? zustand.s : null;
  const standText = s ? offlineStandText(s.stand) : null;

  return (
    <main className="mx-auto max-w-[40rem] space-y-6 px-4 py-4 sm:py-6 md:px-6">
      <OfflineBand standText={standText} wiederDa={wiederDa} />
      {zustand.art === 'meine' &&
        (zustand.s ? (
          <MeineGeraeteOffline s={zustand.s} jetzt={zustand.jetzt} />
        ) : (
          <Leerzustand art="leer" ebene="h1" titel={OFFLINE_TEXTE.keineDatenMeine} />
        ))}
      {zustand.art === 'qr' && (zustand.s ? <QrOffline s={zustand.s} jetzt={zustand.jetzt} /> : <QrOhneDaten />)}
      {zustand.art === 'anders' && (
        <Leerzustand art="fehler" ebene="h1" titel="Diese Seite ist ohne Verbindung nicht verfügbar." />
      )}
    </main>
  );
}
