'use client';

import { startTransition, useActionState, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  INITIAL_ACTION_STATE,
  type ImportKontext,
  type ImportTabelle,
  type ImportUeberschreibung,
  type ImportVorgaben as Vorgaben,
  type ImportVorschau,
  type ImportVorschauState,
  type ImportZielfeld,
  type ImportZuordnung as Zuordnung,
} from '@/domain/types';
import { importPruefen, importUebernehmen } from '@/server/actions';
import { ImportBestaetigung } from './ImportBestaetigung';
import { ImportUploadForm } from './ImportUploadForm';
import { HERSTELLERFRIST_QUELLE_ID, ImportVorgaben } from './ImportVorgaben';
import { ImportVorschauTabelle } from './ImportVorschauTabelle';
import { ImportZuordnung, zuordnungSelectId } from './ImportZuordnung';
import { KiSpaltenVorschlag, type KiSpaltenErgebnis } from './KiSpaltenVorschlag';
import { Meldung } from './Meldung';
import { AbsendenButton } from './formular';
import {
  auswahlNachPruefung,
  entwurfBauen,
  pruefeSchritt2,
  startVorgaben,
  ueberschreibungSetzen,
  zuordnungSetzen,
  type Schritt2Fehler,
} from './import-hilfen';

type Schritt = 1 | 2 | 3;
type SchrittInfo = { nr: Schritt; label: string; titel: string };

const SCHRITTE: SchrittInfo[] = [
  { nr: 1, label: 'Datei', titel: 'Datei' },
  { nr: 2, label: 'Zuordnen', titel: 'Spalten zuordnen' },
  { nr: 3, label: 'Prüfen und anlegen', titel: 'Prüfen und anlegen' },
];

/** E-13: Bei KI-Dokumenten heißt Schritt 2 „Vorgaben“ (Spalten sind durch den KI-Vorschlag festgelegt). */
const SCHRITTE_KI_DOKUMENT: SchrittInfo[] = [SCHRITTE[0]!, { nr: 2, label: 'Vorgaben', titel: 'Vorgaben' }, SCHRITTE[2]!];

/** „{n} Spalten und {m} Angaben vor dem KI-Aufruf entfernt.“ (wie der Server-Text, §6.38). */
function bereinigungText(t: ImportTabelle): string | null {
  if (!t.ki || t.ki.quelle === 'bild') return null;
  const s = t.ki.bereinigung.spaltenEntfernt.length;
  const a = t.ki.bereinigung.ersetzungen;
  return `${s} ${s === 1 ? 'Spalte' : 'Spalten'} und ${a} ${a === 1 ? 'Angabe' : 'Angaben'} vor dem KI-Aufruf entfernt.`;
}

/** Schrittleiste (§6.27): Linie je Schritt, Nummer ohne Kreis, erledigte Schritte als stille Buttons. */
function ImportSchritte({ schritte, aktuell, onGeheZu }: { schritte: SchrittInfo[]; aktuell: Schritt; onGeheZu: (s: Schritt) => void }) {
  const titel = schritte[aktuell - 1]!;
  return (
    <nav aria-label="Importschritte">
      <ol className="grid grid-cols-3 gap-2">
        {schritte.map((s) => {
          const erledigt = s.nr < aktuell;
          const ist = s.nr === aktuell;
          const linie = erledigt || ist ? 'border-t-[3px] border-steel' : 'border-t border-steel-200 pt-[2px]';
          return (
            <li key={s.nr} aria-current={ist ? 'step' : undefined} className={`${linie} pt-1.5 text-sm`}>
              <span className="hidden sm:inline">
                {erledigt ? (
                  <button type="button" onClick={() => onGeheZu(s.nr)} className="btn btn-still min-h-10 px-0 text-ink">
                    {s.nr} {s.label}
                    <span aria-hidden="true"> ✓</span>
                    <span className="sr-only"> (erledigt)</span>
                  </button>
                ) : (
                  <span className={`inline-flex min-h-10 items-center ${ist ? 'font-semibold text-ink' : 'text-steel'}`}>
                    {s.nr} {s.label}
                  </span>
                )}
              </span>
              <span className="sr-only sm:hidden">
                {s.nr} {s.label}
                {erledigt ? ' (erledigt)' : ''}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-1.5 text-sm font-semibold text-ink sm:hidden" aria-hidden="true">
        Schritt {aktuell} von 3: {titel.label}
      </p>
    </nav>
  );
}

interface Props {
  kontext: ImportKontext;
  /** I4b: Server-Texte (KI_MELDUNG), die als Warnung statt als Fehler erscheinen – es gibt einen Weg ohne KI. */
  kiWarnTexte?: readonly string[];
}

/**
 * Import-Assistent (§8.24, FE-25–FE-27). Zustand nur im Browser: Tabelle (signiert vom Server), Zuordnung,
 * Vorgaben, Überschreibungen, Vorschau und Auswahl. Gespeichert wird erst mit „{n} Geräte anlegen“.
 */
export function ImportAssistent({ kontext, kiWarnTexte = [] }: Props) {
  const router = useRouter();
  const [schritt, setSchritt] = useState<Schritt>(1);
  const [tabelle, setTabelle] = useState<ImportTabelle | null>(null);
  const [herkunft, setHerkunft] = useState<'datei' | 'beispiel' | 'ki' | null>(null);
  /** I4b: KI-Spaltenvorschlag (Zuordnung + Konfidenz) und Server-Meldung nach einem KI-Aufruf. */
  const [kiSpalten, setKiSpalten] = useState<{ zuordnung: Zuordnung; konfidenz: Partial<Record<ImportZielfeld, number>> } | null>(null);
  const [kiMeldung, setKiMeldung] = useState<string | null>(null);
  const [vorschlag, setVorschlag] = useState<Zuordnung>({});
  const [zuordnung, setZuordnung] = useState<Zuordnung>({});
  const [vorgaben, setVorgaben] = useState<Vorgaben>(() => startVorgaben(kontext.bereiche.map((b) => b.id)));
  const [ueberschreibungen, setUeberschreibungen] = useState<ImportUeberschreibung[]>([]);
  const [vorschau, setVorschau] = useState<ImportVorschau | null>(null);
  const [auswahl, setAuswahl] = useState<number[]>([]);
  const [schritt2Fehler, setSchritt2Fehler] = useState<Schritt2Fehler>({});
  /** Meldung nach gescheiterter Übernahme (§6.31). */
  const [uebernahmeFehler, setUebernahmeFehler] = useState<string | null>(null);

  const ueberschriftRef = useRef<HTMLHeadingElement>(null);
  const uebernahmeFehlerRef = useRef<HTMLDivElement>(null);
  const ersterRender = useRef(true);

  // Schrittwechsel: Fokus auf die h2 des Schritts, Seite nach oben (§8.24).
  useEffect(() => {
    if (ersterRender.current) {
      ersterRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    ueberschriftRef.current?.focus({ preventScroll: true });
  }, [schritt]);

  useEffect(() => {
    if (uebernahmeFehler) uebernahmeFehlerRef.current?.focus();
  }, [uebernahmeFehler]);

  // Vorschau-Prüfung (Schritt 2 → 3 und Neuprüfung nach Überschreiben).
  const vorschauRef = useRef<{ vorschau: ImportVorschau | null; auswahl: number[] | null }>({ vorschau: null, auswahl: null });
  vorschauRef.current = { vorschau, auswahl: vorschau ? auswahl : null };

  const [pruefState, pruefAction, pruefPending] = useActionState(
    async (prev: ImportVorschauState, fd: FormData): Promise<ImportVorschauState> => {
      const r = await importPruefen(prev, fd);
      if (r.status === 'ok' && r.vorschau) {
        const alt = vorschauRef.current;
        setAuswahl(auswahlNachPruefung(alt.auswahl, alt.vorschau, r.vorschau));
        setVorschau(r.vorschau);
        setUebernahmeFehler(null);
        setSchritt(3);
      }
      return r;
    },
    INITIAL_ACTION_STATE,
  );

  const [, uebernehmenAction, uebernehmenPending] = useActionState(
    async (prev: ImportVorschauState, fd: FormData): Promise<ImportVorschauState> => {
      // Erfolg: redirect('/import/{id}') durch den Server.
      const r = await importUebernehmen(prev, fd);
      if (r.status === 'fehler') {
        if (r.vorschau) {
          const alt = vorschauRef.current;
          setAuswahl(auswahlNachPruefung(alt.auswahl, alt.vorschau, r.vorschau));
          setVorschau(r.vorschau);
        }
        const feld = Object.values(r.feldfehler ?? {}).flat().filter(Boolean).join(' ');
        setUebernahmeFehler([r.meldung, feld].filter(Boolean).join(' ') || 'Die Übernahme ist gescheitert.');
      }
      return r;
    },
    INITIAL_ACTION_STATE,
  );

  const entwurfJson = useMemo(
    () => (tabelle ? JSON.stringify(entwurfBauen(tabelle, zuordnung, vorgaben, ueberschreibungen)) : ''),
    [tabelle, zuordnung, vorgaben, ueberschreibungen],
  );

  const gelesen = (t: ImportTabelle, v: Zuordnung, h: 'datei' | 'beispiel' | 'ki') => {
    setTabelle(t);
    setKiSpalten(null);
    setKiMeldung(null);
    setHerkunft(h);
    setVorschlag(v);
    setZuordnung(v);
    setUeberschreibungen([]);
    setVorschau(null);
    setAuswahl([]);
    setSchritt2Fehler({});
    setUebernahmeFehler(null);
  };

  // E-13: Nach PDF/Foto direkt zu Schritt 2 „Vorgaben“.
  const kiGelesen = (t: ImportTabelle, v: Zuordnung, meldung: string | undefined) => {
    gelesen(t, v, 'ki');
    setKiMeldung(meldung ?? null);
    setSchritt(2);
  };

  // Nach jedem KI-Versuch den Zähler „Heute noch …“ neu laden; der Zustand des Assistenten bleibt erhalten.
  const kiVersucht = useCallback(() => router.refresh(), [router]);

  const kiSpaltenUebernehmen = (r: KiSpaltenErgebnis) => {
    setTabelle(r.tabelle);
    setZuordnung(r.zuordnung);
    setKiSpalten({ zuordnung: r.zuordnung, konfidenz: r.konfidenz });
    setKiMeldung(r.meldung ?? null);
    setVorschau(null);
    setSchritt2Fehler({});
  };

  const verwerfen = () => {
    setTabelle(null);
    setKiSpalten(null);
    setKiMeldung(null);
    setHerkunft(null);
    setVorschau(null);
    setAuswahl([]);
    setUeberschreibungen([]);
  };

  const zuordnungAendern = (feld: ImportZielfeld, spalte: number | null) => {
    setZuordnung((z) => zuordnungSetzen(z, feld, spalte));
    if (feld === 'bezeichnung' && spalte !== null) setSchritt2Fehler((f) => ({ ...f, bezeichnung: undefined }));
  };

  const zurVorschau = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fehler = pruefeSchritt2(zuordnung, vorgaben);
    setSchritt2Fehler(fehler);
    if (fehler.bezeichnung) {
      document.getElementById(zuordnungSelectId('bezeichnung'))?.focus();
      return;
    }
    if (fehler.herstellerfristQuelle) {
      document.getElementById(HERSTELLERFRIST_QUELLE_ID)?.focus();
      return;
    }
    const fd = new FormData(e.currentTarget);
    startTransition(() => pruefAction(fd));
  };

  const ueberschreiben = (u: ImportUeberschreibung) => {
    if (!tabelle) return;
    const neu = ueberschreibungSetzen(ueberschreibungen, u);
    setUeberschreibungen(neu);
    const fd = new FormData();
    fd.set('entwurfJson', JSON.stringify(entwurfBauen(tabelle, zuordnung, vorgaben, neu)));
    startTransition(() => pruefAction(fd));
  };

  const kiDokument = tabelle?.quelle === 'ki_dokument';
  const schritte = kiDokument ? SCHRITTE_KI_DOKUMENT : SCHRITTE;
  const titel = schritte[schritt - 1]!.titel;
  const kiAn = kontext.ki?.verfuegbar === true;
  const pruefFehler = pruefState.status === 'fehler' ? pruefState.meldung : undefined;

  return (
    <div className="space-y-6">
      <ImportSchritte schritte={schritte} aktuell={schritt} onGeheZu={setSchritt} />

      <section aria-labelledby="import-schritt-titel" className="space-y-4">
        <h2 id="import-schritt-titel" ref={ueberschriftRef} tabIndex={-1} className="text-xl font-semibold leading-7 tracking-[-0.01em] text-ink focus:outline-none focus-visible:outline-2">
          {titel}
        </h2>

        {/* Schritt 1 bleibt eingehängt, damit die gewählte Datei für „Neu lesen“ im Formular bleibt. */}
        <div hidden={schritt !== 1}>
          <ImportUploadForm
            tabelle={tabelle}
            herkunft={herkunft}
            beispielVerfuegbar={kontext.beispielVerfuegbar}
            onGelesen={gelesen}
            onVerwerfen={verwerfen}
            onWeiter={() => setSchritt(2)}
            ki={kontext.ki}
            kiWarnTexte={kiWarnTexte}
            onKiGelesen={kiGelesen}
            onKiVersucht={kiVersucht}
          />
        </div>

        {schritt === 2 && tabelle && (
          <form onSubmit={zurVorschau} className="space-y-6" noValidate>
            <input type="hidden" name="entwurfJson" value={entwurfJson} />
            {pruefFehler && <Meldung art="fehler">{pruefFehler}</Meldung>}
            {kiDokument ? (
              <Meldung art="hinweis" text={kiMeldung ? <p>{kiMeldung}</p> : undefined}>
                Die Spalten sind durch den KI-Vorschlag festgelegt.
              </Meldung>
            ) : (
              <>
                {kiAn && tabelle.quelle === 'datei' && (
                  <KiSpaltenVorschlag
                    entwurfJson={entwurfJson}
                    warnTexte={kiWarnTexte}
                    onVorschlag={kiSpaltenUebernehmen}
                    onVersucht={kiVersucht}
                  />
                )}
                {tabelle.quelle === 'ki_tabelle' && kiMeldung && (
                  <Meldung art="hinweis" className="max-w-3xl">
                    {kiMeldung}
                  </Meldung>
                )}
                <ImportZuordnung
                  tabelle={tabelle}
                  vorschlag={vorschlag}
                  zuordnung={zuordnung}
                  onChange={zuordnungAendern}
                  fehler={{ bezeichnung: schritt2Fehler.bezeichnung }}
                  ki={kiSpalten}
                />
              </>
            )}
            <ImportVorgaben
              ohneHerstellerfrist={kiDokument}
              kontext={kontext}
              tabelle={tabelle}
              zuordnung={zuordnung}
              onZuordnung={zuordnungAendern}
              vorgaben={vorgaben}
              onVorgaben={setVorgaben}
              fehler={{ herstellerfristQuelle: schritt2Fehler.herstellerfristQuelle }}
            />
            <div className="flex flex-wrap items-center gap-3">
              <AbsendenButton pending={pruefPending}>Weiter zur Vorschau</AbsendenButton>
              <button type="button" className="btn btn-still" onClick={() => setSchritt(1)}>
                Zurück
              </button>
            </div>
          </form>
        )}

        {schritt === 3 && tabelle && vorschau && (
          <>
            {uebernahmeFehler && (
              <div ref={uebernahmeFehlerRef} tabIndex={-1} role="alert" className="focus:outline-none focus-visible:outline-2">
                <Meldung art="fehler" live={false} text={<p>{uebernahmeFehler} Die Vorschau ist neu geprüft.</p>}>
                  Nichts wurde angelegt.
                </Meldung>
              </div>
            )}
            {pruefFehler && <Meldung art="fehler">{pruefFehler}</Meldung>}
            <div aria-busy={pruefPending || undefined}>
              <ImportVorschauTabelle
                vorschau={vorschau}
                kontext={kontext}
                auswahl={auswahl}
                onAuswahl={setAuswahl}
                ueberschreibungen={ueberschreibungen}
                onUeberschreiben={ueberschreiben}
                pending={pruefPending}
                kiBereinigung={bereinigungText(tabelle)}
              />
            </div>
            <button type="button" className="btn btn-still" onClick={() => setSchritt(2)}>
              {kiDokument ? 'Zurück zu den Vorgaben' : 'Zurück zur Zuordnung'}
            </button>
            <ImportBestaetigung
              entwurfJson={entwurfJson}
              auswahl={auswahl}
              gesamt={vorschau.zaehler.gesamt}
              pending={uebernehmenPending}
              onAbsenden={(fd) => startTransition(() => uebernehmenAction(fd))}
            />
          </>
        )}
      </section>
    </div>
  );
}
