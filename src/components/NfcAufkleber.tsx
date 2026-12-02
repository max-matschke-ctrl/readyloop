'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Nfc } from 'lucide-react';
import { NFC_OHNE_WEB_NFC, NFC_PRUEF_TEXT, type NfcPruefErgebnis } from '@/domain/types';
import { nfcBeschrieben } from '@/server/actions';
import { Meldung, type MeldungArt } from './Meldung';
import { PlaketteGlyph } from './PlaketteGlyph';
import { Unteraufklapper } from './Unteraufklapper';
import {
  NFC_FEHLER_TEXTE,
  NFC_PRUEFEN_ABGEBROCHEN,
  beschreibenUndPruefen,
  leseNfc,
  pruefeGelesen,
  webNfcVerfuegbar,
  type NfcSchritt,
} from './nfc-web';

interface Props {
  geraetId: string;
  /** Token-URL, zeichengleich mit dem QR-Code (F-86). */
  url: string;
  demo: boolean;
}

type Warten = { aktion: 'beschreiben' | 'pruefen'; schritt: NfcSchritt };
interface Ergebnis {
  art: MeldungArt;
  satz: string;
  text: ReactNode;
}

const WARTE_SATZ: Record<NfcSchritt, string> = {
  warten: 'Aufkleber an die Rückseite des Handys halten.',
  schreibschutz: 'Aufkleber wird beschrieben. Nicht bewegen.',
  pruefen: 'Aufkleber wird geprüft. Nicht bewegen.',
};

const PRUEF_ART: Record<NfcPruefErgebnis, MeldungArt> = { passt: 'erfolg', alte_adresse: 'warnung', fremd: 'warnung', leer: 'hinweis' };

function gekuerzt(url: string): string {
  return url.length > 120 ? `${url.slice(0, 119)}…` : url;
}

function origin(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
}

/**
 * NFC-Aufkleber in der Geräteakte (F-88, DS5 §6.54, E-27). Server-Render und Browser ohne Web NFC zeigen
 * den Hinweissatz; nach dem Mounten mit Web NFC die Aktionen. Rechte prüft die Action nfcBeschrieben.
 */
export function NfcAufkleber({ geraetId, url, demo }: Props) {
  const [verfuegbar, setVerfuegbar] = useState(false);
  const [schreibschutz, setSchreibschutz] = useState(true);
  const [warten, setWarten] = useState<Warten | null>(null);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const abbruch = useRef<AbortController | null>(null);
  const warteRef = useRef<HTMLDivElement>(null);
  const meldungRef = useRef<HTMLDivElement>(null);
  const fokusMeldung = useRef(false);
  const id = useId();
  const disclosureId = `nfc-beschreiben-${geraetId}`;
  const warnId = `${id}-warnung`;

  useEffect(() => {
    // Erkennung erst im Browser (DS5 §6.54: kurzes Springen in Kauf genommen).
    setVerfuegbar(webNfcVerfuegbar());
    return () => abbruch.current?.abort();
  }, []);

  useEffect(() => {
    if (warten) warteRef.current?.focus();
  }, [warten]);

  useEffect(() => {
    if (!warten && ergebnis && fokusMeldung.current) {
      fokusMeldung.current = false;
      meldungRef.current?.focus();
    }
  }, [warten, ergebnis]);

  if (!verfuegbar) {
    return (
      <div className="space-y-1">
        <h4 className="text-sm font-semibold text-ink">NFC-Aufkleber</h4>
        <p className="text-sm text-steel">{NFC_OHNE_WEB_NFC}</p>
        <Link href={`/etiketten?geraet=${geraetId}`} className="btn btn-still">
          Zur URL-Liste
        </Link>
      </div>
    );
  }

  const fertig = (e: Ergebnis) => {
    fokusMeldung.current = true;
    setErgebnis(e);
    setWarten(null);
    abbruch.current = null;
  };

  const fehlerErgebnis = (f: keyof typeof NFC_FEHLER_TEXTE, aktion: Warten['aktion']): Ergebnis => {
    if (f === 'abgebrochen' && aktion === 'pruefen') return { art: 'hinweis', satz: NFC_PRUEFEN_ABGEBROCHEN, text: null };
    const t = NFC_FEHLER_TEXTE[f];
    return { art: t.art, satz: t.satz, text: t.text };
  };

  async function beschreiben() {
    const c = new AbortController();
    abbruch.current = c;
    setErgebnis(null);
    setWarten({ aktion: 'beschreiben', schritt: 'warten' });
    const r = await beschreibenUndPruefen({
      url,
      geraetId,
      schreibschutz,
      signal: c.signal,
      onSchritt: (schritt) => setWarten({ aktion: 'beschreiben', schritt }),
      melden: nfcBeschrieben,
    });
    if (r.art === 'ok') fertig({ art: 'erfolg', satz: r.meldung, text: null });
    else if (r.art === 'nicht_eingetragen')
      fertig({ art: 'warnung', satz: r.meldung, text: 'Der Aufkleber ist beschrieben, aber nicht im Verlauf eingetragen.' });
    else fertig(fehlerErgebnis(r.fehler, 'beschreiben'));
  }

  async function pruefen() {
    const c = new AbortController();
    abbruch.current = c;
    setErgebnis(null);
    setWarten({ aktion: 'pruefen', schritt: 'warten' });
    const r = await leseNfc(c.signal);
    if (!r.ok) {
      fertig(fehlerErgebnis(r.fehler, 'pruefen'));
      return;
    }
    const e = pruefeGelesen(r, url);
    let text: ReactNode = null;
    if ((e === 'alte_adresse' || e === 'fremd') && r.url) {
      text = (
        <>
          Gelesen: <span className="font-mono [overflow-wrap:anywhere]">{gekuerzt(r.url)}</span>
        </>
      );
    }
    if (e === 'leer') {
      text = 'Sie können ihn jetzt beschreiben.';
      const d = document.getElementById(disclosureId);
      if (d instanceof HTMLDetailsElement) d.open = true;
    }
    fertig({ art: PRUEF_ART[e], satz: NFC_PRUEF_TEXT[e], text });
  }

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold text-ink">NFC-Aufkleber</h4>

      {warten && (
        <div
          ref={warteRef}
          tabIndex={-1}
          role="status"
          className="flex items-start gap-3 rounded-flaeche border border-steel bg-steel-50 p-4 outline-none focus-visible:ring-2 focus-visible:ring-steel"
        >
          <PlaketteGlyph groesse={24} className="mt-0.5 motion-safe:animate-spin motion-safe:[animation-duration:1.2s]" />
          <div className="min-w-0 space-y-2">
            <p className="text-base font-semibold text-ink">{WARTE_SATZ[warten.schritt]}</p>
            <p className="text-sm text-ink">Bis zu 30 Sekunden.</p>
            <button type="button" className="btn btn-sekundaer btn-halle w-full sm:w-auto" onClick={() => abbruch.current?.abort()}>
              Abbrechen
            </button>
          </div>
        </div>
      )}

      <div hidden={warten !== null} className="space-y-3">
        <Unteraufklapper id={disclosureId} titel="NFC-Aufkleber beschreiben">
          <div className="space-y-3">
            {demo && (
              <Meldung art="hinweis" live={false}>
                Demo: Die Adresse zeigt auf {origin(url)}; echte Aufkleber erst mit der Produktions-URL beschreiben.
              </Meldung>
            )}
            <div>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base text-ink">
                <input
                  type="checkbox"
                  checked={schreibschutz}
                  onChange={(e) => setSchreibschutz(e.target.checked)}
                  aria-describedby={warnId}
                  className="size-5 shrink-0 accent-steel"
                />
                <span>Danach schreibschützen (nicht mehr änderbar)</span>
              </label>
              <p id={warnId} className="text-sm text-ink">
                Ein schreibgeschützter Aufkleber muss nach ‚Aufkleber erneuern‘ ersetzt werden.
              </p>
            </div>
            <button type="button" className="btn btn-primaer btn-halle w-full sm:w-auto" onClick={beschreiben}>
              Aufkleber beschreiben
            </button>
          </div>
        </Unteraufklapper>
        <button type="button" className="btn btn-sekundaer btn-halle w-full sm:w-auto" onClick={pruefen}>
          <Nfc aria-hidden="true" size={20} strokeWidth={1.75} />
          Aufkleber prüfen
        </button>
      </div>

      {ergebnis && !warten && (
        <div ref={meldungRef} tabIndex={-1} className="outline-none focus-visible:ring-2 focus-visible:ring-steel">
          <Meldung art={ergebnis.art} text={ergebnis.text}>
            {ergebnis.satz}
          </Meldung>
        </div>
      )}
    </div>
  );
}
