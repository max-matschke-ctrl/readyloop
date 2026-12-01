// Vertrag I4b §15.5 – KiAdapter (F-59). Nur serverseitig. Ein- und Ausgabetypen liegen in src/domain/types.ts,
// damit die reine Domäne (src/domain/ki-import.ts) nichts aus src/server importiert; hier erneut exportiert.
import type { KiAusgabe, KiEingabe, KiGeraetVorschlag, KiKatalogGruppe } from '@/domain/types';

export type { KiAusgabe, KiEingabe, KiGeraetVorschlag, KiKatalogGruppe };

export type KiFehler = 'zeitueberschreitung' | 'rate_limit' | 'anbieter_fehler' | 'konfiguration' | 'ungueltige_antwort';

export type KiAnalyseErgebnis = { ok: true; roh: unknown; tokenEin: number; tokenAus: number } | { ok: false; fehler: KiFehler };

export interface KiAdapter {
  readonly name: 'claude' | 'fake';
  readonly modell: string;
  /** roh = Werkzeug-Eingabe der KI, ungeprüft (Prüfung: pruefeKiAusgabe). Keine Ein- oder Ausgaben in Logs (F-61). */
  analysiere(eingabe: KiEingabe, opt: { signal?: AbortSignal }): Promise<KiAnalyseErgebnis>;
}
