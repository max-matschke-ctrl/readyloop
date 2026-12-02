// Abmelden (F-91, FE-41): Sitzung beenden und Antwort mit Clear-Site-Data. Gemeinsam für die Action `abmelden`
// und den Route Handler POST /api/sitzung/abmelden. Nur serverseitig verwenden.
import { cookies } from 'next/headers';
import * as auth from './auth';
import { DEMO_COOKIE, ORG_COOKIE } from './sitzung';

/** Supabase signOut (Modus supabase), Cookies rl_org und rl_demo_rolle löschen. */
export async function beendeSitzung(): Promise<void> {
  await auth.abmeldenSupabase();
  const jar = await cookies();
  jar.delete({ name: DEMO_COOKIE, path: '/' });
  jar.delete({ name: ORG_COOKIE, path: '/' });
}

/** 303 auf /login; bittet den Browser, Caches und Speicher dieser Origin zu löschen. Ohne Daten, ohne Parameter. */
export function abgemeldetAntwort(): Response {
  return new Response(null, {
    status: 303,
    headers: {
      Location: '/login',
      'Clear-Site-Data': '"cache", "storage"',
      'Cache-Control': 'no-store',
    },
  });
}

/**
 * CSRF-Schutz für POST ohne Token: Sec-Fetch-Site muss 'same-origin' sein oder (falls nicht gesendet) der
 * Origin-Header zur Host-Adresse der Anfrage passen. Fehlen beide, wird abgelehnt.
 */
export function istGleicheOrigin(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite !== null) return fetchSite === 'same-origin';
  const origin = request.headers.get('origin');
  if (origin === null || origin === 'null') return false;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? new URL(request.url).host;
  return originHost === host;
}
