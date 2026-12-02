// GET /api/dokumente/[id] – Betriebsanleitung (BE-57, F-84). Recht geraet.lesen + Geltungsbereich; sonst 404.
// Wie die Nachweis-Route: privat, nicht cachebar, nosniff, inline.
import { holeDokumentPdf } from '@/server/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  const pdf = await holeDokumentPdf(id);
  if (!pdf) {
    return new Response('Nicht gefunden', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  }

  const ascii = pdf.dateiname.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const body = new Uint8Array(pdf.inhalt).buffer;
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(pdf.dateiname)}`,
      'Content-Length': String(pdf.inhalt.byteLength),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
