// Aufgaben nach der Antwort (F-74, P-14): die Meldung wartet nicht auf den Mailversand.
// Im Request-Kontext über after() aus next/server; außerhalb (Tests, Skripte) wirft after() – dann direkt starten, ohne zu warten.
// Fehler werden ohne Inhalte geloggt (nur Code/Name), damit keine Adressen oder Texte ins Log gelangen.
import { after } from 'next/server';

function fehlerCode(e: unknown): string {
  if (e && typeof e === 'object') {
    const code = (e as { code?: unknown }).code;
    if (typeof code === 'string' && code.length <= 40) return code;
    if (e instanceof Error) return e.name;
  }
  return 'unbekannt';
}

export function nachDerAntwort(aufgabe: () => Promise<unknown>): void {
  const sicher = async () => {
    try {
      await aufgabe();
    } catch (e) {
      console.warn(`[nach-antwort] Aufgabe fehlgeschlagen (${fehlerCode(e)})`);
    }
  };
  try {
    after(sicher);
  } catch {
    void sicher();
  }
}
