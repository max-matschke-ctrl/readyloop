'use client';

import { LogOut } from 'lucide-react';
import type { FormEvent } from 'react';
import { abmelden } from '@/server/actions';
import { anServiceWorker, loescheAlles } from './offline-speicher';

/**
 * Abmelden im Menü der Kopfleiste (FE-41, F-91 (1)): vor dem Absenden alle readyloop-*-Caches löschen
 * (höchstens 1 s warten, dann trotzdem absenden). Danach löscht /api/sitzung/beendet per Clear-Site-Data.
 * Danach wird nativ abgeschickt (form.submit(), ohne Router): Der Browser folgt den Weiterleitungen
 * Action → /api/sitzung/beendet → /login als echte Navigation, sodass Clear-Site-Data greift und die Adresse
 * /login ist (ein Router-Übergang bliebe auf /api/sitzung/beendet stehen).
 * Ohne JavaScript geht das Formular direkt an die Server Action.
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
    <form action={abmelden} onSubmit={onSubmit}>
      <button type="submit" className="flex min-h-12 w-full items-center gap-2 rounded-feld px-3 text-left hover:bg-steel-50">
        <LogOut aria-hidden="true" size={16} strokeWidth={1.75} />
        Abmelden
      </button>
    </form>
  );
}
