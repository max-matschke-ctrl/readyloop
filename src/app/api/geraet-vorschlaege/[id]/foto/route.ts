// GET /api/geraet-vorschlaege/[id]/foto – Typenschild-Foto zum Geräte-Vorschlag. Sichtbar nur für den Vorschlagenden
// und ADM/VER im Geltungsbereich; sonst 404. Ausgeliefert nur, wenn Signatur und SHA-256 zur Zeile passen. Privat, nicht cachebar, nosniff, sandbox, inline.
import { holeGeraetVorschlagFoto } from '@/server/data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SICHER = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': 'sandbox' } as const;

const nichtGefunden = () =>
  new Response('Nicht gefunden', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...SICHER } });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  const foto = await holeGeraetVorschlagFoto(id);
  if (!foto) return nichtGefunden();
  const body = new Uint8Array(foto.inhalt).buffer;
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': foto.mime,
      'Content-Disposition': `inline; filename="${foto.dateiname}"`,
      'Content-Length': String(foto.inhalt.byteLength),
      ...SICHER,
    },
  });
}
