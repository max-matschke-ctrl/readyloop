'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { FileArchive, X } from 'lucide-react';
import { Zip, ZipDeflate, ZipPassThrough, strToU8 } from 'fflate';
import { EXPORT_LIESMICH_FEHLEND_TITEL } from '@/domain/export';
import type { ExportManifest, ExportManifestDatei } from '@/domain/types';
import { EXPORT_FEHLGESCHLAGEN, feldfehlerAusAntwort, type Feldfehler } from './export-hilfen';
import { Meldung } from './Meldung';
import { PlaketteGlyph } from './PlaketteGlyph';

export const MANIFEST_URL = '/api/export/manifest';
export const ZIP_ABGEBROCHEN = 'Abgebrochen. Es wurde nichts heruntergeladen.';
export const ZIP_ZU_GROSS_BYTES = 'Die Nachweise sind größer als 300 MB. Bitte Zeitraum oder Bereiche verkleinern.';
const GLEICHZEITIG = 4;
const ANSAGE_SCHRITT = 10;
const MAX_LISTE = 10;

type Grund = 'nicht geladen' | 'Prüfsumme weicht ab';
interface Abweichung {
  pfad: string;
  grund: Grund;
}

type Zustand =
  | { art: 'bereit' }
  | { art: 'manifest' }
  | { art: 'laden'; n: number; m: number; bytes: number }
  | { art: 'fertig'; enthalten: number; m: number; dateiname: string; abweichungen: Abweichung[] }
  | { art: 'abgebrochen' }
  | { art: 'fehler'; meldung: string };

interface Props {
  /** Prüft das Formular und liefert die Abfrage (gleiche Felder wie exportAuswahlSchema) oder null bei Feldfehlern. */
  auswahl: () => string | null;
  /** true während Manifest und Dateien laden: das Formular sperrt seine Felder und die beiden anderen Knöpfe. */
  onAktiv: (aktiv: boolean) => void;
  /** 400 mit Feldfehlern: an den Feldern anzeigen wie beim Excel. */
  onFeldfehler: (ff: Feldfehler) => void;
  /** EXPORT_ZIP_MAX_BYTES aus kontext.grenzen. */
  maxBytes: number;
  /** Erklärsatz und Grenze (vom Formular, damit er mit und ohne JavaScript gleich ist). */
  erklaerung: ReactNode;
}

class Abbruch extends Error {}
class ZuGross extends Error {}

function mbText(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (bytes > 0 && mb < 0.1) return 'unter 0,1 MB';
  return `${mb.toLocaleString('de-DE', { maximumFractionDigits: mb < 10 ? 1 : 0 })} MB`;
}

function nachweisWort(n: number): string {
  return n === 1 ? 'Nachweis' : 'Nachweisen';
}

async function sha256Hex(daten: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', daten as BufferSource);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** LIESMICH.txt = Manifest-Text + Abschnitt „Nicht enthalten / Abweichung“ (F-70, vom Browser ergänzt). */
export function liesmichMitAbweichungen(liesmich: string, abweichungen: readonly Abweichung[]): string {
  const zeilen = abweichungen.length
    ? [...abweichungen].sort((a, b) => a.pfad.localeCompare(b.pfad)).map((a) => `- ${a.pfad}: ${a.grund}`)
    : ['- keine'];
  const basis = liesmich.endsWith('\n') ? liesmich : `${liesmich}\n`;
  return `${basis}${EXPORT_LIESMICH_FEHLEND_TITEL}\n${zeilen.join('\n')}\n`;
}

function herunterladen(blob: Blob, dateiname: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = dateiname;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * ZIP im Browser (FE-34, §6.41, E-21): Manifest laden, Excel und Nachweis-PDFs holen (höchstens 4 gleichzeitig),
 * SHA-256 prüfen, mit fflate packen und herunterladen. Nichts verlässt den Browser. Rechte und Grenzen (Anzahl)
 * prüft der Server beim Manifest und bei jeder Datei; die Byte-Grenze prüft der Browser beim Laden.
 * Ohne JavaScript rendert der Server nur die Zeile „ZIP … (benötigt JavaScript)“.
 */
export function ExportZip({ auswahl, onAktiv, onFeldfehler, maxBytes, erklaerung }: Props) {
  const [hydriert, setHydriert] = useState(false);
  const [zustand, setZustand] = useState<Zustand>({ art: 'bereit' });
  const [ansage, setAnsage] = useState('');
  const steuerung = useRef<AbortController | null>(null);
  const meldungRef = useRef<HTMLDivElement>(null);
  const zeileId = useId();
  useEffect(() => setHydriert(true), []);
  useEffect(() => () => steuerung.current?.abort(), []);

  const endzustand = zustand.art === 'fertig' || zustand.art === 'abgebrochen' || zustand.art === 'fehler';
  useEffect(() => {
    if (endzustand) meldungRef.current?.focus();
  }, [endzustand, zustand]);

  const starte = async () => {
    const query = auswahl();
    if (query === null) return;
    const ctrl = new AbortController();
    steuerung.current = ctrl;
    const { signal } = ctrl;
    setAnsage('');
    setZustand({ art: 'manifest' });
    onAktiv(true);

    const holen = async (url: string) => {
      const antwort = await fetch(url, { credentials: 'same-origin', cache: 'no-store', signal });
      if (!antwort.ok) return null;
      return new Uint8Array(await antwort.arrayBuffer());
    };

    try {
      const antwort = await fetch(`${MANIFEST_URL}?${query}`, { credentials: 'same-origin', cache: 'no-store', signal });
      if (!antwort.ok) {
        const json: unknown = await antwort.json().catch(() => null);
        const meldung = (json as { meldung?: unknown } | null)?.meldung;
        if (antwort.status === 400 && typeof meldung !== 'string') {
          const ff = feldfehlerAusAntwort(json);
          if (Object.keys(ff).length > 0) {
            onFeldfehler(ff);
            setZustand({ art: 'bereit' });
            return;
          }
        }
        setZustand({ art: 'fehler', meldung: typeof meldung === 'string' && meldung ? meldung : EXPORT_FEHLGESCHLAGEN });
        return;
      }
      const manifest = (await antwort.json()) as ExportManifest;
      const m = manifest.dateien.length;
      let bytes = 0;
      let n = 0;
      setZustand({ art: 'laden', n, m, bytes });
      setAnsage(`0 von ${m} ${nachweisWort(m)}`);

      // ZIP als Strom in Blöcke; PDFs ungepackt (bereits komprimiert), Texte und Excel mit Deflate.
      const bloecke: Uint8Array[] = [];
      let zipFehler: Error | null = null;
      const zip = new Zip((err, daten) => {
        if (err) zipFehler = err;
        else bloecke.push(daten);
      });
      const hinzufuegen = (pfad: string, daten: Uint8Array, packen: boolean) => {
        const eintrag = packen ? new ZipDeflate(pfad, { level: 6 }) : new ZipPassThrough(pfad);
        zip.add(eintrag);
        eintrag.push(daten, true);
      };
      const zaehle = (groesse: number) => {
        bytes += groesse;
        if (bytes > maxBytes) throw new ZuGross();
      };

      const xlsx = await holen(manifest.xlsxUrl);
      if (!xlsx) throw new Error('xlsx');
      zaehle(xlsx.byteLength);
      hinzufuegen(manifest.xlsxPfad, xlsx, true);

      const abweichungen: Abweichung[] = [];
      const warteschlange = [...manifest.dateien];
      const arbeiter = async () => {
        for (let d: ExportManifestDatei | undefined; (d = warteschlange.shift()); ) {
          if (signal.aborted) throw new Abbruch();
          let daten: Uint8Array | null = null;
          try {
            daten = await holen(d.url);
          } catch (e) {
            if (signal.aborted) throw new Abbruch();
            void e;
          }
          if (!daten) abweichungen.push({ pfad: d.pfad, grund: 'nicht geladen' });
          else {
            zaehle(daten.byteLength);
            if ((await sha256Hex(daten)) !== d.sha256.toLowerCase()) abweichungen.push({ pfad: d.pfad, grund: 'Prüfsumme weicht ab' });
            else hinzufuegen(d.pfad, daten, false);
          }
          n += 1;
          setZustand({ art: 'laden', n, m, bytes });
          if (n % ANSAGE_SCHRITT === 0 || n === m) setAnsage(`${n} von ${m} ${nachweisWort(m)}`);
        }
      };
      await Promise.all(Array.from({ length: Math.min(GLEICHZEITIG, Math.max(m, 1)) }, arbeiter));
      if (signal.aborted) throw new Abbruch();

      hinzufuegen('LIESMICH.txt', strToU8(liesmichMitAbweichungen(manifest.liesmich, abweichungen)), true);
      hinzufuegen('pruefsummen.txt', strToU8(manifest.pruefsummen), true);
      zip.end();
      if (zipFehler) throw zipFehler;

      herunterladen(new Blob(bloecke as BlobPart[], { type: 'application/zip' }), manifest.zipDateiname);
      abweichungen.sort((a, b) => a.pfad.localeCompare(b.pfad));
      setZustand({ art: 'fertig', enthalten: m - abweichungen.length, m, dateiname: manifest.zipDateiname, abweichungen });
    } catch (e) {
      if (signal.aborted || e instanceof Abbruch) setZustand({ art: 'abgebrochen' });
      else if (e instanceof ZuGross) {
        ctrl.abort();
        setZustand({ art: 'fehler', meldung: ZIP_ZU_GROSS_BYTES });
      } else setZustand({ art: 'fehler', meldung: EXPORT_FEHLGESCHLAGEN });
    } finally {
      if (steuerung.current === ctrl) steuerung.current = null;
      setAnsage('');
      onAktiv(false);
    }
  };

  const abbrechen = () => steuerung.current?.abort();

  if (!hydriert) {
    return (
      <>
        <p className="flex items-center gap-1.5 text-sm text-steel">
          <FileArchive aria-hidden="true" size={16} strokeWidth={1.75} />
          ZIP mit Nachweisen erstellen (benötigt JavaScript)
        </p>
        {erklaerung}
      </>
    );
  }

  const manifestLaedt = zustand.art === 'manifest';

  return (
    <>
      {zustand.art !== 'laden' && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void starte()}
            disabled={manifestLaedt}
            aria-busy={manifestLaedt || undefined}
            className="btn btn-sekundaer"
          >
            {manifestLaedt ? (
              <PlaketteGlyph groesse={20} className="animate-spin [animation-duration:1.2s]" />
            ) : (
              <FileArchive aria-hidden="true" size={16} strokeWidth={1.75} />
            )}
            ZIP mit Nachweisen erstellen
          </button>
          <span role="status" className="text-sm text-steel">
            {manifestLaedt ? 'Nachweise werden zusammengestellt …' : ''}
          </span>
        </div>
      )}
      {erklaerung}

      {zustand.art === 'laden' && (
        <div className="space-y-2">
          <progress
            max={Math.max(zustand.m, 1)}
            value={zustand.n}
            aria-labelledby={zeileId}
            className="block h-2 w-full max-w-[32rem] appearance-none overflow-hidden rounded-[4px] bg-steel-100 [&::-moz-progress-bar]:bg-steel [&::-webkit-progress-bar]:bg-steel-100 [&::-webkit-progress-value]:bg-steel"
          />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p id={zeileId} className="text-sm tabular-nums text-ink">
              {zustand.n} von {zustand.m} {nachweisWort(zustand.m)} · {mbText(zustand.bytes)}
            </p>
            <button type="button" onClick={abbrechen} className="btn btn-sekundaer">
              <X aria-hidden="true" size={16} strokeWidth={1.75} />
              Abbrechen
            </button>
          </div>
        </div>
      )}
      {/* Ansage nur bei jedem 10. Nachweis und am Ende (§6.41), nicht bei jedem Schritt der sichtbaren Zeile. */}
      <p aria-live="polite" className="sr-only">
        {ansage}
      </p>

      <div ref={meldungRef} tabIndex={-1} aria-live="polite" className="focus-visible:outline-2">
        {zustand.art === 'fertig' && zustand.abweichungen.length === 0 && (
          <Meldung
            art="erfolg"
            live={false}
            text={
              <>
                Der Download wurde gestartet:{' '}
                <span className="font-mono [overflow-wrap:anywhere]">{zustand.dateiname}</span>
              </>
            }
          >
            ZIP erstellt: {zustand.enthalten} von {zustand.m} {nachweisWort(zustand.m)}.
          </Meldung>
        )}
        {zustand.art === 'fertig' && zustand.abweichungen.length > 0 && (
          <Meldung
            art="warnung"
            live={false}
            text={
              <div className="space-y-2">
                <p>
                  {zustand.abweichungen.length === 1
                    ? '1 Nachweis fehlt oder weicht ab. Er steht'
                    : `${zustand.abweichungen.length} Nachweise fehlen oder weichen ab. Sie stehen`}{' '}
                  in LIESMICH.txt unter „{EXPORT_LIESMICH_FEHLEND_TITEL}“.
                </p>
                <ul className="space-y-1">
                  {zustand.abweichungen.slice(0, MAX_LISTE).map((a) => (
                    <li key={a.pfad}>
                      <span className="font-mono text-xs [overflow-wrap:anywhere]">{a.pfad}</span> · {a.grund}
                    </li>
                  ))}
                  {zustand.abweichungen.length > MAX_LISTE && (
                    <li>und {zustand.abweichungen.length - MAX_LISTE} weitere</li>
                  )}
                </ul>
                <p>
                  Der Download wurde gestartet:{' '}
                  <span className="font-mono [overflow-wrap:anywhere]">{zustand.dateiname}</span>
                </p>
              </div>
            }
          >
            ZIP erstellt: {zustand.enthalten} von {zustand.m} {nachweisWort(zustand.m)}.
          </Meldung>
        )}
        {zustand.art === 'abgebrochen' && (
          <Meldung art="hinweis" live={false}>
            {ZIP_ABGEBROCHEN}
          </Meldung>
        )}
        {zustand.art === 'fehler' && (
          <Meldung art="fehler" live={false}>
            {zustand.meldung}
          </Meldung>
        )}
      </div>
    </>
  );
}
