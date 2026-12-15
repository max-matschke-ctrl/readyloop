'use client';

import { Camera } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { MANGEL_FOTO_HINWEIS, MANGEL_FOTO_MAX_JE_MANGEL, MANGEL_FOTO_TEXTE, type ActionState } from '@/domain/types';
import { fotoDateiname, freiePlaetze, summeZuGross, verkleinereFoto } from './bild-verkleinern';
import { FeldFehler, fehlerId } from './formular';
import { PlaketteGlyph } from './PlaketteGlyph';

interface Foto {
  schluessel: number;
  blob: Blob;
  url: string;
}

interface DateiFehler {
  schluessel: number;
  name: string | null;
  text: string;
}

interface Props {
  /** id des Dateifelds (Ziel der Fehlerübersicht). */
  id: string;
  /** Höchstzahl neuer Fotos (Melden/Erfassen 3, Nachreichen 3 − vorhandene). */
  max?: number;
  state: ActionState;
  /** Halle (MA, 48-px-Ziele, Text 16) oder Büro (40 px, Label klein). */
  groesse: 'halle' | 'buero';
  label?: ReactNode;
  /** Pflichtfeld (Nachreichen): ohne JavaScript per `required`, sonst prüft der Server. */
  pflicht?: boolean;
  /** Absenden sperren, solange Fotos vorbereitet werden oder die Summe zu groß ist. */
  onSperre?: (gesperrt: boolean) => void;
  /** Kamera direkt öffnen (`capture="environment"`, `accept="image/*"`); Geräte ohne Unterstützung zeigen die Galerie. */
  kamera?: boolean;
  /** Eigener Hinweis statt MANGEL_FOTO_HINWEIS (Mangel-Wortlaut passt nicht überall). */
  hinweis?: ReactNode;
  /** Eigene Zeile zu Formaten und Größe. */
  grenzen?: ReactNode;
  /** Beschriftung des Knopfs für das erste Foto. */
  knopfText?: string;
  /** Meldet die vorbereiteten (verkleinerten) Fotos, z. B. um das Typenschild auslesen zu lassen. Nur mit JavaScript. */
  onFotos?: (dateien: File[]) => void;
}

/** id der Zählerzeile; der Absende-Knopf verweist während der Verarbeitung per aria-describedby darauf. */
export function fotoStandId(id: string): string {
  return `${id}-stand`;
}

function kannVerarbeiten(): boolean {
  if (typeof window === 'undefined' || typeof createImageBitmap !== 'function' || typeof DataTransfer === 'undefined') return false;
  try {
    new DataTransfer();
    return true;
  } catch {
    return false;
  }
}

/**
 * Fotoauswahl (F-94, DS5 §6.50, E-28). Ohne JavaScript ein natives Dateifeld (`name="fotos"`, mehrfach, ohne capture).
 * Mit JavaScript: Feld `sr-only`, ein Label in Button-Optik öffnet es; jede Datei wird im Browser verkleinert und als
 * JPEG neu kodiert (entfernt EXIF/GPS, HEIC wo der Browser es kann), alle Ergebnisse stehen per DataTransfer als
 * foto-{n}.jpg wieder im Feld. Der Server prüft und bereinigt trotzdem jedes Foto.
 */
export function FotoAuswahl({ id, max = MANGEL_FOTO_MAX_JE_MANGEL, state, groesse, label = 'Fotos (optional, bis 3)', pflicht, onSperre, kamera, hinweis, grenzen, knopfText, onFotos }: Props) {
  const [mitJs, setMitJs] = useState(false);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [inArbeit, setInArbeit] = useState(0);
  const [fehler, setFehler] = useState<DateiFehler[]>([]);
  const [fokusNach, setFokusNach] = useState<number | null>(null);
  const feldRef = useRef<HTMLInputElement>(null);
  const fotosRef = useRef<Foto[]>([]);
  const knoepfe = useRef(new Map<number, HTMLButtonElement>());
  const zaehler = useRef(0);
  const halle = groesse === 'halle';

  useEffect(() => setMitJs(kannVerarbeiten()), []);

  /** Schreibt alle verkleinerten Fotos (neu nummeriert) ins Feld. */
  const insFeld = useCallback((liste: Foto[]) => {
    const feld = feldRef.current;
    if (!feld) return;
    const dt = new DataTransfer();
    liste.forEach((f, i) => dt.items.add(new File([f.blob], fotoDateiname(i + 1), { type: 'image/jpeg' })));
    feld.files = dt.files;
  }, []);

  const onFotosRef = useRef(onFotos);
  useEffect(() => {
    onFotosRef.current = onFotos;
  });

  useEffect(() => {
    fotosRef.current = fotos;
    if (mitJs) {
      insFeld(fotos);
      onFotosRef.current?.(fotos.map((f, i) => new File([f.blob], fotoDateiname(i + 1), { type: 'image/jpeg' })));
    }
  }, [fotos, mitJs, insFeld]);

  // Objekt-URLs beim Verlassen freigeben.
  useEffect(() => () => fotosRef.current.forEach((f) => URL.revokeObjectURL(f.url)), []);

  const zuGross = summeZuGross(fotos.map((f) => f.blob.size));
  const gesperrt = inArbeit > 0 || zuGross;
  useEffect(() => onSperre?.(gesperrt), [gesperrt, onSperre]);

  // Fokus nach „Entfernen“: nächster Entfernen-Knopf, sonst das Feld („Foto hinzufügen“).
  useEffect(() => {
    if (fokusNach === null) return;
    const ziel = fotos[fokusNach];
    const knopf = ziel ? knoepfe.current.get(ziel.schluessel) : undefined;
    (knopf ?? feldRef.current)?.focus();
    setFokusNach(null);
  }, [fokusNach, fotos]);

  const waehlen = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!mitJs) return;
    const neu = Array.from(e.currentTarget.files ?? []);
    // Das Feld hält sofort wieder nur die schon vorbereiteten Fotos (auch bei „Abbrechen“ im Dateidialog).
    insFeld(fotosRef.current);
    if (neu.length === 0) return;
    const frei = freiePlaetze(fotosRef.current.length + inArbeit, max);
    const nehmen = neu.slice(0, frei);
    const neueFehler: DateiFehler[] = [];
    if (neu.length > frei) neueFehler.push({ schluessel: ++zaehler.current, name: null, text: MANGEL_FOTO_TEXTE.zuViele });
    setFehler(neueFehler);
    setInArbeit((n) => n + nehmen.length);
    for (const datei of nehmen) {
      const r = await verkleinereFoto(datei);
      setInArbeit((n) => n - 1);
      if (r.ok) {
        const foto = { schluessel: ++zaehler.current, blob: r.datei, url: URL.createObjectURL(r.datei) };
        setFotos((liste) => [...liste, foto]);
      } else {
        const zeile = { schluessel: ++zaehler.current, name: datei.name, text: r.fehler };
        setFehler((liste) => [...liste, zeile]);
      }
    }
  };

  const entfernen = (index: number) => {
    const foto = fotos[index];
    if (!foto) return;
    URL.revokeObjectURL(foto.url);
    knoepfe.current.delete(foto.schluessel);
    setFotos((liste) => liste.filter((f) => f.schluessel !== foto.schluessel));
    setFokusNach(index);
  };

  const hinweisId = `${id}-hinweis`;
  const grenzenId = `${id}-grenzen`;
  const standId = fotoStandId(id);
  const serverFehler = Boolean(state.feldfehler?.fotos?.length);
  const hatFehler = zuGross || serverFehler;
  const beschrieben = [hinweisId, grenzenId, mitJs ? standId : null, hatFehler ? fehlerId('fotos') : null].filter(Boolean).join(' ');
  const belegt = fotos.length + inArbeit;
  const voll = belegt >= max;

  const standText =
    fotos.length === 0 && inArbeit === 0
      ? ''
      : [`${fotos.length} von ${max}`, voll && inArbeit === 0 ? 'Mehr sind nicht möglich.' : null, inArbeit > 0 ? 'Foto wird vorbereitet …' : null]
          .filter(Boolean)
          .join(' · ');

  const ziel = halle ? 'min-h-12 text-base' : 'min-h-10';
  const kachel = 'size-[72px] shrink-0 rounded-feld border';

  return (
    <div>
      <label htmlFor={id} className={halle ? 'mb-1 block text-base font-medium text-ink' : 'label'}>
        {label}
      </label>
      <p id={hinweisId} className={halle ? 'text-sm text-ink' : '-mt-0.5 text-xs text-ink'}>
        {hinweis ?? MANGEL_FOTO_HINWEIS}
      </p>
      <p id={grenzenId} className="mb-2 text-xs text-steel">
        {grenzen ?? 'JPEG, PNG oder WebP, zusammen höchstens 4 MB.'}
      </p>

      <div className={mitJs ? 'w-full rounded-feld has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-steel sm:w-fit' : ''}>
        <input
          ref={feldRef}
          id={id}
          type="file"
          name="fotos"
          accept={kamera ? 'image/*' : 'image/jpeg,image/png,image/webp'}
          capture={kamera ? 'environment' : undefined}
          multiple={max > 1}
          required={pflicht && !mitJs ? true : undefined}
          tabIndex={mitJs && voll ? -1 : undefined}
          aria-invalid={hatFehler || undefined}
          aria-describedby={beschrieben}
          onChange={waehlen}
          className={mitJs ? 'sr-only' : 'feld py-2'}
        />
        {mitJs && !voll && (
          <label htmlFor={id} className={`btn btn-sekundaer w-full cursor-pointer sm:w-auto ${ziel}`}>
            <Camera aria-hidden="true" size={halle ? 20 : 16} strokeWidth={1.75} />
            {fotos.length > 0 ? 'Weiteres Foto hinzufügen' : (knopfText ?? 'Foto hinzufügen')}
          </label>
        )}
      </div>

      {mitJs && (fotos.length > 0 || inArbeit > 0) && (
        <ul className="mt-3 flex flex-wrap gap-3" aria-label="Gewählte Fotos">
          {fotos.map((f, i) => (
            <li key={f.schluessel} className="flex w-[72px] flex-col gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- lokale blob:-Vorschau, kein Bild-Optimierer */}
              <img src={f.url} alt={`Foto ${i + 1}, Vorschau`} width={72} height={72} className={`${kachel} border-steel-200 bg-steel-50 object-cover`} />
              <button
                type="button"
                ref={(el) => {
                  if (el) knoepfe.current.set(f.schluessel, el);
                }}
                onClick={() => entfernen(i)}
                className={`btn btn-sekundaer w-[72px] px-1 text-sm ${halle ? 'min-h-12' : 'min-h-10'}`}
              >
                Entfernen<span className="sr-only"> Foto {i + 1}</span>
              </button>
            </li>
          ))}
          {Array.from({ length: inArbeit }, (_, i) => (
            <li key={`arbeit-${i}`} aria-hidden="true" className={`${kachel} flex items-center justify-center border-dashed border-steel-400 bg-steel-50`}>
              <PlaketteGlyph groesse={24} className="motion-safe:animate-spin [animation-duration:1.2s]" />
            </li>
          ))}
        </ul>
      )}

      {mitJs && (
        <p id={standId} aria-live="polite" className={`text-sm text-steel ${standText ? 'mt-2' : ''}`}>
          {standText}
        </p>
      )}

      {fehler.length > 0 && (
        <ul className="mt-2 space-y-1">
          {fehler.map((z) => (
            <li key={z.schluessel} className="flex items-start gap-1.5 text-sm text-brick">
              <span aria-hidden="true">✕</span>
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {z.name ? (
                  <>
                    <span className="font-mono">{z.name}</span>: {z.text}
                  </>
                ) : (
                  z.text
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {zuGross ? (
        <p id={fehlerId('fotos')} role="alert" className="mt-1 flex items-start gap-1.5 text-sm font-medium text-brick">
          <span aria-hidden="true">✕</span>
          <span>{MANGEL_FOTO_TEXTE.anfrageZuGross}</span>
        </p>
      ) : (
        <FeldFehler state={state} feld="fotos" />
      )}
    </div>
  );
}
