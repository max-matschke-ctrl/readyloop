'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { nfcCsv, nfcCsvDateiname } from '@/domain/nfc';
import type { Etikett } from '@/domain/types';

interface Props {
  etiketten: Pick<Etikett, 'inventarnummer' | 'bezeichnung' | 'url'>[];
}

/** Heutiges Datum in Europe/Berlin als JJJJ-MM-TT. */
function heuteBerlin(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

/**
 * URL-Liste für NFC (F-87, DS5 §6.55): CSV entsteht im Browser aus den angezeigten Etiketten,
 * keine Route, kein Ereignis. Vor der Hydrierung steht statt des Knopfs ein Hinweis.
 */
export function NfcListe({ etiketten }: Props) {
  const [bereit, setBereit] = useState(false);
  const [heruntergeladen, setHeruntergeladen] = useState<string | null>(null);

  useEffect(() => setBereit(true), []);

  const n = etiketten.length;
  const anzahl = `${n === 1 ? '1 Adresse' : `${n} Adressen`} in Druckreihenfolge. Die Datei entsteht in Ihrem Browser.`;

  function laden() {
    const dateiname = nfcCsvDateiname(heuteBerlin());
    const blob = new Blob([nfcCsv(etiketten)], { type: 'text/csv;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = dateiname;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    setHeruntergeladen(dateiname);
  }

  return (
    <div className="space-y-1.5">
      {bereit ? (
        <button type="button" className="btn btn-sekundaer" onClick={laden}>
          <Download aria-hidden="true" size={16} strokeWidth={1.75} />
          URL-Liste für NFC herunterladen (CSV)
        </button>
      ) : (
        <p className="text-sm text-steel">URL-Liste für NFC herunterladen (benötigt JavaScript)</p>
      )}
      <p className="text-xs text-steel">{anzahl}</p>
      <p role="status" className="text-sm text-ink">
        {heruntergeladen && (
          <>
            Heruntergeladen: <span className="font-mono">{heruntergeladen}</span>
          </>
        )}
      </p>
    </div>
  );
}
