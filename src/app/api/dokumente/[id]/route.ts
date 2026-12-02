// GET /api/dokumente/[id] – Betriebsanleitung (BE-57, F-84). Recht geraet.lesen + Geltungsbereich; sonst 404.
// Wie die Nachweis-Route: privat, nicht cachebar, nosniff, inline. Zusätzlich (Q-104): nur ausliefern, wenn die Datei
// mit `%PDF-` beginnt und ihre SHA-256 der Dokument-Zeile entspricht; Content-Security-Policy: sandbox.
import { holeDokumentPdf } from '@/server/data';
import { dokumentUnversehrt } from '@/server/dienste-dokumente';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SICHER = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': 'sandbox' } as const;

const nichtGefunden = () =>
  new Response('Nicht gefunden', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...SICHER } });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  const pdf = await holeDokumentPdf(id);
  if (!pdf) return nichtGefunden();
  if (!dokumentUnversehrt(pdf)) {
    console.error('dokument: Datei passt nicht zur Zeile (kein PDF oder SHA-256 abweichend)', id);
    return nichtGefunden();
  }

  const ascii = pdf.dateiname.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const body = new Uint8Array(pdf.inhalt).buffer;
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(pdf.dateiname)}`,
      'Content-Length': String(pdf.inhalt.byteLength),
      ...SICHER,
    },
  });
}
