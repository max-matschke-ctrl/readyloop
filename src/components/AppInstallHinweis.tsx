'use client';

import { ChevronDown, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';

/**
 * Install-Hinweis (FE-41, F-89, DS5 §6.48): eingeklappt, kein Banner, kein beforeinstallprompt (Q-123).
 * Mit JavaScript ausgeblendet, wenn die Seite schon als App läuft; ohne JavaScript sichtbar.
 */
export function AppInstallHinweis() {
  const [alsApp, setAlsApp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setAlsApp(Boolean(standalone));
  }, []);

  if (alsApp) return null;

  return (
    <details className="group karte overflow-hidden">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-base font-medium text-ink hover:bg-steel-50 [&::-webkit-details-marker]:hidden">
        <Smartphone aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0 text-steel" />
        <span className="flex-1">Als App auf dem Startbildschirm</span>
        <ChevronDown
          aria-hidden="true"
          size={20}
          strokeWidth={1.75}
          className="shrink-0 text-steel transition-transform duration-[var(--dauer-kurz)] group-open:rotate-180"
        />
      </summary>
      <div className="space-y-4 border-t border-steel-200 px-4 py-4 text-base text-ink">
        <p>Readyloop lässt sich wie eine App öffnen. Im Browser funktioniert alles genauso.</p>
        <section className="space-y-1">
          <h3 className="font-sans text-[1.0625rem] font-semibold leading-6 tracking-normal">Android (Chrome)</h3>
          <ol className="list-decimal space-y-1 pl-6">
            <li>Menü ⋮ oben rechts öffnen.</li>
            <li>„App installieren“ oder „Zum Startbildschirm hinzufügen“ tippen.</li>
          </ol>
        </section>
        <section className="space-y-1">
          <h3 className="font-sans text-[1.0625rem] font-semibold leading-6 tracking-normal">iPhone (Safari)</h3>
          <ol className="list-decimal space-y-1 pl-6">
            <li>Teilen-Symbol unten tippen.</li>
            <li>„Zum Home-Bildschirm“ wählen.</li>
          </ol>
        </section>
        <p className="text-sm text-steel">Auf dem iPhone melden Sie sich in der App einmal neu an.</p>
      </div>
    </details>
  );
}
