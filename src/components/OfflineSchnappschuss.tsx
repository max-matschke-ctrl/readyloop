'use client';

import { useEffect } from 'react';
import type { OfflineSchnappschuss as Schnappschuss } from '@/domain/types';
import { schreibeSchnappschuss } from './offline-speicher';

/**
 * Schreibt den Offline-Schnappschuss nach dem Online-Laden (FE-41, F-91). Berechnet wird er serverseitig in der
 * Seite (offlineMeineGeraete / offlineQr), ohne Personennamen. null → nichts schreiben. Rendert nichts.
 */
export function OfflineSchnappschuss({ schnappschuss }: { schnappschuss: Schnappschuss | null }) {
  useEffect(() => {
    if (!schnappschuss) return;
    schreibeSchnappschuss(schnappschuss).catch(() => undefined);
  }, [schnappschuss]);
  return null;
}
