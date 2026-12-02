'use client';

import { LogOut } from 'lucide-react';
import type { FormEvent } from 'react';
import { anServiceWorker, loescheAlles } from './offline-speicher';

/**
 * Abmelden im Menü der Kopfleiste (FE-41, F-91 (1)): normales Formular-POST an den Route Handler
 * /api/sitzung/abmelden (Action als String, keine Server Action – ein form.submit() an eine Server Action scheitert
 * in React 19 nach client-seitigem Mount). Vor dem Absenden alle readyloop-*-Caches löschen (höchstens 1 s warten,
 * dann trotzdem absenden). Die Antwort (303 → /login) löscht per Clear-Site-Data zusätzlich Cache und Speicher.
 * Ohne JavaScript geht das Formular direkt an den Route Handler.
 */
export function AbmeldenKnopf() {
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    anServiceWorker('alles-loeschen');
    const warten = new Promise<void>((fertig) => setTimeout(fertig, 1000));
    void Promise.race([loescheAlles().catch(() => undefined), warten]).then(() => {
      form.submit();
    });
  };

  return (
    <form action="/api/sitzung/abmelden" method="post" onSubmit={onSubmit}>
      <button type="submit" className="flex min-h-12 w-full items-center gap-2 rounded-feld px-3 text-left hover:bg-steel-50">
        <LogOut aria-hidden="true" size={16} strokeWidth={1.75} />
        Abmelden
      </button>
    </form>
  );
}
