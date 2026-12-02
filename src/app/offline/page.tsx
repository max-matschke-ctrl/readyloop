import type { Metadata } from 'next';
import { OfflineAnsicht } from '@/components/OfflineAnsicht';
import { PlaketteGlyph } from '@/components/PlaketteGlyph';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: { absolute: 'Offline – Readyloop' },
  robots: { index: false, follow: false },
};

/**
 * Offline-Seite (FE-40, F-90/F-92, DS5 §8.31): statisch, ohne Sitzung und ohne Serverdaten. Der Service Worker
 * liefert sie bei Netzfehler für /meine-geraete und /g/{token} aus. Eigene Kopfleiste ohne Link und ohne Abgleich
 * (E-25), denn OeffentlicheKopfleiste würde die Schnappschüsse löschen, die diese Seite zeigt.
 */
export default function OfflineSeite() {
  return (
    <>
      <header className="bg-steel text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center px-4 md:px-6 xl:px-8">
          <p className="flex items-center gap-2 font-display text-lg font-semibold tracking-[-0.01em]">
            <PlaketteGlyph ton="weiss" groesse={24} />
            Readyloop
          </p>
        </div>
      </header>
      <OfflineAnsicht />
    </>
  );
}
