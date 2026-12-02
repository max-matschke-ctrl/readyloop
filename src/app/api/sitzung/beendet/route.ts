// GET /api/sitzung/beendet (BE-64, F-91, Q-124): Ende des Abmeldens über die Action `abmelden` (Sitzung und Cookies
// sind bereits gelöscht). Antwort wie POST /api/sitzung/abmelden: Clear-Site-Data, 303 auf /login. Keine
// Sitzungsprüfung, keine Parameter (kein offener Redirect), keine Daten im Body.
import { abgemeldetAntwort } from '@/server/sitzung-beenden';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET(): Response {
  return abgemeldetAntwort();
}
