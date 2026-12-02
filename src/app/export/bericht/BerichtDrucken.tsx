'use client';

import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';

/**
 * „Drucken / Als PDF speichern“ (§8.29): ruft den Druckdialog des Browsers. Erscheint erst nach dem Laden,
 * ohne JavaScript bleibt nur der Hinweis in der Leiste.
 */
export function BerichtDrucken() {
  const [bereit, setBereit] = useState(false);
  useEffect(() => setBereit(true), []);
  if (!bereit) return null;
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-primaer">
      <Printer aria-hidden="true" size={16} strokeWidth={1.75} />
      Drucken / Als PDF speichern
    </button>
  );
}
