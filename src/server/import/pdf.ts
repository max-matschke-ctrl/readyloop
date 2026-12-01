// BE-38 (I4b, F-60, Q-77): Text aus PDFs mit Textebene (unpdf, nur Text, kein Rendern). PDFs ohne verwertbaren
// Text (Scans) gehen nicht an die KI. Die Datei bleibt im Arbeitsspeicher der Anfrage (F-64).
import { extractText, getDocumentProxy } from 'unpdf';
import { KI_PDF_MAX_BYTES, KI_PDF_MAX_SEITEN } from '@/domain/types';

/** Mittlere Zeichenzahl je Seite, ab der ein PDF als „mit Text“ gilt (F-60). */
export const PDF_MIN_ZEICHEN_JE_SEITE = 50;

export type PdfTextErgebnis =
  | { ok: true; text: string; seiten: number }
  | { ok: false; fehler: 'zu_gross' | 'zu_viele_seiten' | 'ohne_text' | 'unlesbar' };

export function istPdf(inhalt: Uint8Array): boolean {
  return inhalt.length >= 5 && inhalt[0] === 0x25 && inhalt[1] === 0x50 && inhalt[2] === 0x44 && inhalt[3] === 0x46 && inhalt[4] === 0x2d; // %PDF-
}

export async function pdfText(inhalt: Uint8Array): Promise<PdfTextErgebnis> {
  if (inhalt.byteLength > KI_PDF_MAX_BYTES) return { ok: false, fehler: 'zu_gross' };
  if (!istPdf(inhalt)) return { ok: false, fehler: 'unlesbar' };
  let dokument: Awaited<ReturnType<typeof getDocumentProxy>> | null = null;
  try {
    // Kopie: pdf.js darf den Puffer übernehmen, ohne die Eingabe zu verändern.
    dokument = await getDocumentProxy(new Uint8Array(inhalt), { disableFontFace: true });
    const seiten = dokument.numPages;
    if (seiten > KI_PDF_MAX_SEITEN) return { ok: false, fehler: 'zu_viele_seiten' };
    const { text } = await extractText(dokument, { mergePages: false });
    const seitenText = text.map((t) => t.replace(/[ \t]+\n/g, '\n').trim());
    const zeichen = seitenText.reduce((n, t) => n + t.replace(/\s/g, '').length, 0);
    if (seiten === 0 || zeichen / seiten < PDF_MIN_ZEICHEN_JE_SEITE) return { ok: false, fehler: 'ohne_text' };
    return { ok: true, text: seitenText.map((t, i) => `--- Seite ${i + 1} ---\n${t}`).join('\n\n'), seiten };
  } catch {
    return { ok: false, fehler: 'unlesbar' };
  } finally {
    await dokument?.cleanup().catch(() => undefined);
  }
}
