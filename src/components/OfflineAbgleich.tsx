'use client';

import { useEffect } from 'react';
import { abgleichen, anServiceWorker } from './offline-speicher';

/**
 * Abgleich der Offline-Daten (FE-41, F-90/F-91): auf jeder online geladenen Seite.
 * - schluessel null (ohne Sitzung: Login, öffentliche QR-Seite, Abmeldeseite) → alle Schnappschüsse löschen,
 *   dem Service Worker 'alles-loeschen' schicken, keinen Service Worker registrieren.
 * - anderer gespeicherter Schlüssel (Rollen-, Organisations-, Benutzerwechsel, Demo-Rolle) → alles löschen.
 * - mit Sitzung im Produktionsbuild: Service Worker registrieren und die Offline-Seite aktualisieren (≤ 1×/h).
 * Rendert nichts.
 */
export function OfflineAbgleich({ schluessel }: { schluessel: string | null }) {
  useEffect(() => {
    let aktiv = true;
    void (async () => {
      try {
        await abgleichen(schluessel);
      } catch {
        /* Cache Storage nicht verfügbar (z. B. privater Modus) */
      }
      if (schluessel === null) {
        anServiceWorker('alles-loeschen');
        return;
      }
      if (!aktiv || process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        (reg.active ?? reg.waiting ?? reg.installing)?.postMessage({ typ: 'shell-aktualisieren' });
      } catch {
        /* ohne Service Worker gibt es nur kein Offline-Lesen */
      }
    })();
    return () => {
      aktiv = false;
    };
  }, [schluessel]);
  return null;
}
