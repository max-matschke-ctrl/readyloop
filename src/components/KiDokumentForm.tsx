'use client';

import { startTransition, useActionState, useEffect, useId, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, FileText } from 'lucide-react';
import {
  INITIAL_ACTION_STATE,
  KI_BILD_MAX_KANTE,
  KI_FOTO_BESTAETIGUNG,
  type ImportDateiState,
  type ImportTabelle,
  type ImportZuordnung,
} from '@/domain/types';
import { kiDokumentLesen } from '@/server/actions';
import { Meldung } from './Meldung';
import { AbsendenButton, FeldFehler, fehlerId } from './formular';

/** Grenze vor dem Verkleinern im Browser (§6.37). */
const FOTO_ROH_MAX_BYTES = 20 * 1024 * 1024;
const FOTO_ZU_GROSS = 'Das Foto ist größer als 20 MB. Bitte ein kleineres Foto wählen.';
const FOTO_UNLESBAR = 'Das Foto lässt sich nicht öffnen. Bitte ein JPEG-, PNG- oder WebP-Foto wählen.';
const JPEG_QUALITAET = 0.85;

/** Verkleinert ein Foto per canvas auf KI_BILD_MAX_KANTE (längste Kante) und speichert es als JPEG 0,85. */
async function verkleinereFoto(datei: File): Promise<File> {
  const bitmap = await createImageBitmap(datei, { imageOrientation: 'from-image' });
  try {
    const faktor = Math.min(1, KI_BILD_MAX_KANTE / Math.max(bitmap.width, bitmap.height));
    const breite = Math.max(1, Math.round(bitmap.width * faktor));
    const hoehe = Math.max(1, Math.round(bitmap.height * faktor));
    const canvas = document.createElement('canvas');
    canvas.width = breite;
    canvas.height = hoehe;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    // Weißer Grund, damit transparente PNGs nicht schwarz werden.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, breite, hoehe);
    ctx.drawImage(bitmap, 0, 0, breite, hoehe);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', JPEG_QUALITAET));
    if (!blob) throw new Error('blob');
    const name = `${datei.name.replace(/\.[^.]+$/, '') || 'typenschild'}.jpg`;
    return new File([blob], name, { type: 'image/jpeg' });
  } finally {
    bitmap.close();
  }
}

interface Props {
  art: 'pdf' | 'bild';
  /** Server-Texte, die als Warnung statt als Fehler erscheinen (Weg ohne KI bleibt, §6.39). */
  warnTexte: readonly string[];
  onPending: (pending: boolean) => void;
  onGelesen: (tabelle: ImportTabelle, zuordnung: ImportZuordnung, meldung: string | undefined) => void;
  /** Nach jedem Versuch: Zähler „Heute noch …“ neu laden. */
  onVersucht: () => void;
}

/**
 * Zweite Quelle in Schritt 1 (§6.37, FE-30): PDF-Liste oder Typenschild-Foto mit KI lesen.
 * Fotos werden vor dem Senden im Browser verkleinert und als Vorschau gezeigt. Recht, Limit, Typ und
 * Bestätigung prüft der Server (kiDokumentLesen).
 */
export function KiDokumentForm({ art, warnTexte, onPending, onGelesen, onVersucht }: Props) {
  const id = useId();
  const f = (s: string) => `${id}-${s}`;
  const [foto, setFoto] = useState<{ datei: File; url: string } | null>(null);
  const [verkleinert, setVerkleinert] = useState(false);
  const [fotoFehler, setFotoFehler] = useState<string | null>(null);
  const [dateiName, setDateiName] = useState<string | null>(null);

  const [state, formAction, pending] = useActionState(async (prev: ImportDateiState, fd: FormData): Promise<ImportDateiState> => {
    const r = await kiDokumentLesen(prev, fd);
    onVersucht();
    if (r.status === 'ok' && r.tabelle) onGelesen(r.tabelle, r.zuordnung ?? {}, r.meldung);
    return r;
  }, INITIAL_ACTION_STATE);

  useEffect(() => onPending(pending), [pending, onPending]);

  // Objekt-URL der Vorschau freigeben.
  const fotoUrl = foto?.url;
  useEffect(() => () => {
    if (fotoUrl) URL.revokeObjectURL(fotoUrl);
  }, [fotoUrl]);

  const fotoGewaehlt = async (e: ChangeEvent<HTMLInputElement>) => {
    const datei = e.target.files?.[0];
    setDateiName(datei?.name ?? null);
    setFoto(null);
    setFotoFehler(null);
    if (!datei) return;
    if (datei.size > FOTO_ROH_MAX_BYTES) {
      setFotoFehler(FOTO_ZU_GROSS);
      e.target.value = '';
      return;
    }
    setVerkleinert(true);
    try {
      const klein = await verkleinereFoto(datei);
      setFoto({ datei: klein, url: URL.createObjectURL(klein) });
    } catch {
      setFotoFehler(FOTO_UNLESBAR);
      e.target.value = '';
    } finally {
      setVerkleinert(false);
    }
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (verkleinert) return;
    const fd = new FormData(e.currentTarget);
    if (art === 'bild') {
      // Gesendet wird nur das verkleinerte Foto, das die Person in der Vorschau sieht.
      if (foto) fd.set('datei', foto.datei);
      else fd.delete('datei');
    }
    startTransition(() => formAction(fd));
  };

  const serverDateiFehler = Boolean(state.feldfehler?.datei?.length);
  const dateiFehler = fotoFehler !== null || serverDateiFehler;
  const haekchenFehler = Boolean(state.feldfehler?.keineNamenBestaetigt?.length);
  const hatFeldfehler = serverDateiFehler || haekchenFehler;
  const meldungArt = state.meldung && warnTexte.includes(state.meldung) ? 'warnung' : 'fehler';
  const zeigeMeldung = state.status === 'fehler' && state.meldung && !hatFeldfehler;

  const pdf = art === 'pdf';
  const Symbol = pdf ? FileText : Camera;

  return (
    <form onSubmit={onSubmit} encType="multipart/form-data" className="space-y-4" noValidate aria-busy={pending || undefined}>
      {zeigeMeldung && <Meldung art={meldungArt}>{state.meldung}</Meldung>}

      <fieldset disabled={pending} className="space-y-4">
        <legend className="sr-only">{pdf ? 'PDF-Liste mit KI lesen' : 'Foto eines Typenschilds mit KI lesen'}</legend>
        {pdf ? (
          <Meldung art="hinweis">Nur PDFs mit Text, keine Scans. Höchstens 10 MB und 20 Seiten. Namen werden vor dem Senden entfernt.</Meldung>
        ) : (
          <Meldung art="warnung">Fotografieren Sie nur das Typenschild, nicht das ganze Gerät oder Papiere daneben.</Meldung>
        )}

        <div>
          <label htmlFor={f('datei')} className="label">
            {pdf ? 'PDF' : 'Foto'}
          </label>
          <div
            className={`relative flex min-h-24 items-center gap-3 rounded-flaeche border-2 border-dashed bg-white px-4 focus-within:border-steel focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-steel ${
              dateiFehler ? 'border-brick' : 'border-steel-400'
            }`}
          >
            <input
              id={f('datei')}
              name="datei"
              type="file"
              accept={pdf ? 'application/pdf' : 'image/jpeg,image/png,image/webp'}
              onChange={pdf ? (e) => setDateiName(e.target.files?.[0]?.name ?? null) : fotoGewaehlt}
              aria-invalid={dateiFehler || undefined}
              aria-describedby={dateiFehler ? (fotoFehler ? f('foto-fehler') : fehlerId('datei')) : undefined}
              className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
            <Symbol aria-hidden="true" size={24} strokeWidth={1.75} className="shrink-0 text-steel" />
            <span className="min-w-0">
              <span className="block font-semibold text-ink">{pdf ? 'PDF auswählen' : 'Foto auswählen oder aufnehmen'}</span>
              {dateiName ? (
                <span className="block font-mono text-sm text-ink [overflow-wrap:anywhere]">
                  <span className="sr-only">Gewählt: </span>
                  {dateiName}
                </span>
              ) : (
                <span className="block text-sm text-steel">{pdf ? 'oder hierher ziehen' : 'JPEG, PNG oder WebP'}</span>
              )}
            </span>
          </div>
          {fotoFehler && (
            <p id={f('foto-fehler')} className="mt-1 flex items-start gap-1.5 text-sm font-medium text-brick">
              <span aria-hidden="true">✕</span>
              <span>{fotoFehler}</span>
            </p>
          )}
          {!fotoFehler && <FeldFehler state={state} feld="datei" />}
          {!pdf && (
            <p className="mt-1 text-xs text-steel" aria-live="polite">
              {verkleinert ? 'Foto wird verkleinert …' : ''}
            </p>
          )}
        </div>

        {!pdf && foto && (
          <figure className="space-y-1">
            {/* Objekt-URL im Browser, daher kein next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto.url} alt="Gewähltes Foto" className="block max-h-64 w-auto max-w-[16rem] rounded-feld border border-steel-200" />
            <figcaption className="text-xs text-steel">So wird das Foto gesendet.</figcaption>
          </figure>
        )}

        {!pdf && (
          <div>
            <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2 text-sm text-ink">
              <input
                type="checkbox"
                name="keineNamenBestaetigt"
                aria-invalid={haekchenFehler || undefined}
                aria-describedby={haekchenFehler ? fehlerId('keineNamenBestaetigt') : undefined}
                className="mt-0.5 size-5 shrink-0 accent-steel"
              />
              <span>{KI_FOTO_BESTAETIGUNG}</span>
            </label>
            <FeldFehler state={state} feld="keineNamenBestaetigt" />
          </div>
        )}

        <AbsendenButton pending={pending} disabled={verkleinert}>
          {pdf ? 'PDF mit KI lesen' : 'Foto mit KI lesen'}
        </AbsendenButton>
      </fieldset>

      {/* Warten bis 60 s (§6.37): kein Fortschrittsbalken, weil die Dauer unbekannt ist. */}
      <div role="status">
        {pending && (
          <p className="rounded-flaeche border border-steel-200 bg-white px-3 py-2.5 text-sm text-ink">
            <span className="font-semibold">KI liest das Dokument …</span> Das kann bis zu einer Minute dauern.
          </p>
        )}
      </div>
    </form>
  );
}
