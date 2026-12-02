// FE-42 (F-94, DS5 §6.50): Fotos im Browser verkleinern und als JPEG neu kodieren.
// Neu kodieren entfernt EXIF/GPS bereits im Browser (der Server bereinigt trotzdem, BE-62).
// Reine Teile (Zielgröße, Qualitätsstufen, Grenzen, Fehlerzuordnung) sind ohne DOM testbar.
import {
  MANGEL_FOTO_JPEG_QUALITAET,
  MANGEL_FOTO_MAX_ANFRAGE_BYTES,
  MANGEL_FOTO_MAX_KANTE,
  MANGEL_FOTO_MIME,
  MANGEL_FOTO_TEXTE,
  MANGEL_FOTO_ZIEL_BYTES,
} from '@/domain/types';

export interface Abmessung {
  breite: number;
  hoehe: number;
}

/** Lange Kante höchstens `maxKante`, Seitenverhältnis bleibt, nie vergrößern, mindestens 1 px. */
export function zielGroesse(breite: number, hoehe: number, maxKante: number = MANGEL_FOTO_MAX_KANTE): Abmessung {
  if (!(breite > 0) || !(hoehe > 0)) return { breite: 0, hoehe: 0 };
  const lang = Math.max(breite, hoehe);
  if (lang <= maxKante) return { breite: Math.round(breite), hoehe: Math.round(hoehe) };
  const f = maxKante / lang;
  return { breite: Math.max(1, Math.round(breite * f)), hoehe: Math.max(1, Math.round(hoehe * f)) };
}

/** Nächste JPEG-Qualität nach einem Versuch mit `bytes`; null = Ergebnis behalten. */
export function naechsteQualitaet(bisher: number, bytes: number): number | null {
  if (bytes <= MANGEL_FOTO_ZIEL_BYTES) return null;
  const i = MANGEL_FOTO_JPEG_QUALITAET.indexOf(bisher as (typeof MANGEL_FOTO_JPEG_QUALITAET)[number]);
  if (i < 0) return null;
  return MANGEL_FOTO_JPEG_QUALITAET[i + 1] ?? null;
}

/** Summe der Dateigrößen über der Anfragegrenze (4 MB)? */
export function summeZuGross(groessen: readonly number[], grenze: number = MANGEL_FOTO_MAX_ANFRAGE_BYTES): boolean {
  return groessen.reduce((s, g) => s + g, 0) > grenze;
}

/** Wie viele neue Dateien passen noch? Rest wird mit „Höchstens 3 Fotos.“ abgewiesen. */
export function freiePlaetze(vorhanden: number, max: number): number {
  return Math.max(0, max - vorhanden);
}

/** Dateiname des Ergebnisses: foto-{n}.jpg (1-basiert, in der Reihenfolge der Liste). */
export function fotoDateiname(nr: number): string {
  return `foto-${nr}.jpg`;
}

function istHeic(name: string, typ: string): boolean {
  return /^image\/hei[cf](-sequence)?$/i.test(typ) || /\.(heic|heif)$/i.test(name);
}

/** Meldung, wenn der Browser eine Datei nicht dekodieren kann: HEIC, fremdes Format oder beschädigt. */
export function dekodierFehlerText(name: string, typ: string): string {
  if (istHeic(name, typ)) return MANGEL_FOTO_TEXTE.heic;
  const bekannt = (MANGEL_FOTO_MIME as readonly string[]).includes(typ.toLowerCase()) || /\.(jpe?g|png|webp)$/i.test(name);
  return bekannt ? MANGEL_FOTO_TEXTE.beschaedigt : MANGEL_FOTO_TEXTE.format;
}

export type Verkleinert = { ok: true; datei: Blob; breite: number; hoehe: number } | { ok: false; fehler: string };

async function kodiere(bild: ImageBitmap, ziel: Abmessung, qualitaet: number): Promise<Blob | null> {
  if (typeof OffscreenCanvas !== 'undefined') {
    const c = new OffscreenCanvas(ziel.breite, ziel.hoehe);
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    // PNG/WebP mit Transparenz: weißer Grund statt schwarz.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, ziel.breite, ziel.hoehe);
    ctx.drawImage(bild, 0, 0, ziel.breite, ziel.hoehe);
    return c.convertToBlob({ type: 'image/jpeg', quality: qualitaet });
  }
  const c = document.createElement('canvas');
  c.width = ziel.breite;
  c.height = ziel.hoehe;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, ziel.breite, ziel.hoehe);
  ctx.drawImage(bild, 0, 0, ziel.breite, ziel.hoehe);
  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/jpeg', qualitaet));
}

/**
 * Dekodiert die Datei (Ausrichtung aus EXIF angewendet), verkleinert auf MANGEL_FOTO_MAX_KANTE und kodiert als
 * JPEG 0,8, über MANGEL_FOTO_ZIEL_BYTES erneut mit 0,7. HEIC gelingt nur, wo der Browser es dekodieren kann.
 */
export async function verkleinereFoto(datei: File): Promise<Verkleinert> {
  let bild: ImageBitmap;
  try {
    bild = await createImageBitmap(datei, { imageOrientation: 'from-image' });
  } catch {
    return { ok: false, fehler: dekodierFehlerText(datei.name, datei.type) };
  }
  try {
    const ziel = zielGroesse(bild.width, bild.height);
    if (ziel.breite === 0) return { ok: false, fehler: MANGEL_FOTO_TEXTE.beschaedigt };
    let qualitaet: number | null = MANGEL_FOTO_JPEG_QUALITAET[0];
    let blob: Blob | null = null;
    while (qualitaet !== null) {
      blob = await kodiere(bild, ziel, qualitaet);
      if (!blob) return { ok: false, fehler: MANGEL_FOTO_TEXTE.beschaedigt };
      qualitaet = naechsteQualitaet(qualitaet, blob.size);
    }
    return blob ? { ok: true, datei: blob, ...ziel } : { ok: false, fehler: MANGEL_FOTO_TEXTE.beschaedigt };
  } catch {
    return { ok: false, fehler: MANGEL_FOTO_TEXTE.beschaedigt };
  } finally {
    bild.close();
  }
}
