// GET /api/sitzung/beendet (BE-64, F-91, Q-124): Ende des Abmeldens. Die Action `abmelden` hat Sitzung und Cookies
// bereits gelöscht und leitet hierher. Die Antwort bittet den Browser, Caches und Speicher dieser Origin zu löschen
// (Offline-Schnappschüsse, Service Worker – wo unterstützt) und leitet auf /login. Keine Sitzungsprüfung, keine
// Parameter (kein offener Redirect), keine Daten im Body.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET(): Response {
  return new Response(null, {
    status: 303,
    headers: {
      Location: '/login',
      'Clear-Site-Data': '"cache", "storage"',
      'Cache-Control': 'no-store',
    },
  });
}
