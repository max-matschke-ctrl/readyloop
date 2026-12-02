import Link from 'next/link';
import { uebernahmeHinweis } from '@/domain/nutzung';
import type { TokenSeite } from '@/domain/types';
import { MaAktionen } from './MaAktionen';
import { Meldung } from './Meldung';

/**
 * Aktionen der QR-Seite (§8.12): ohne Sitzung zwei Sekundärbuttons zum Login mit Rücksprung,
 * für Mitarbeiter derselben Organisation die Aktionen der Gerätekarte (§6.19), mit Akte-Recht ein Link
 * „Geräteakte öffnen“, bei fremder Organisation ein Hinweis. Rechte prüft der Server (holeTokenSeite, Actions).
 */
export function TokenAktionen({ seite }: { seite: TokenSeite }) {
  // I4e (F-80, DS4 §8.4a): Ausgemustert – keine Aktionen; das Band „Nicht verwenden – Ausgemustert“ genügt.
  if (seite.ansicht.betriebsstatus === 'ausgemustert') return null;
  const rueck = `/g/${seite.token}`;

  if (!seite.angemeldet) {
    const login = `/login?next=${encodeURIComponent(rueck)}`;
    // FE-17: Übernahme nur anbieten, wenn sie möglich wäre (wechselnd, in Betrieb, nicht „nicht verwenden“).
    const uebernehmbar = uebernahmeHinweis(seite.ansicht, seite.ansicht.nutzung) === null;
    return (
      <div className="aktionen-halle">
        {uebernehmbar && (
          <Link href={login} className="btn btn-sekundaer btn-halle">
            Anmelden und übernehmen
          </Link>
        )}
        <Link href={login} className="btn btn-sekundaer btn-halle">
          Anmelden und Mangel melden
        </Link>
      </div>
    );
  }

  if (seite.andereOrganisation) {
    return (
      <Meldung art="hinweis" className="text-base!">
        Dieses Gerät gehört zu einem anderen Betrieb.
        <span className="font-normal"> Sie sehen die öffentliche Ansicht.</span>
      </Meldung>
    );
  }

  if (seite.kurz) return <MaAktionen key={seite.kurz.geraetId} kurz={seite.kurz} zurueck={rueck} />;

  if (seite.akteUrl) {
    return (
      <div className="aktionen-halle">
        <Link href={seite.akteUrl} className="btn btn-sekundaer btn-halle">
          Geräteakte öffnen
        </Link>
      </div>
    );
  }
  return null;
}
