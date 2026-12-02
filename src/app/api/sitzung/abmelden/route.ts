// POST /api/sitzung/abmelden (F-91, FE-41): Abmelden per normalem Formular-POST (kein Server-Action-Aufruf, damit es
// auch nach client-seitiger Navigation und ohne JavaScript funktioniert). Origin-Prüfung, Sitzung beenden, 303 auf
// /login mit Clear-Site-Data. GET ändert nichts (405).
import { abgemeldetAntwort, beendeSitzung, istGleicheOrigin } from '@/server/sitzung-beenden';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  if (!istGleicheOrigin(request)) return new Response('Forbidden', { status: 403, headers: { 'Cache-Control': 'no-store' } });
  await beendeSitzung();
  return abgemeldetAntwort();
}

export function GET(): Response {
  return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
}
