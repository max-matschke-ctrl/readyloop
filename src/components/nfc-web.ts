// FE-44 (F-88, DS5 §6.54): Web NFC als Komfort in der Geräteakte. Nur Chrome auf Android im sicheren Kontext.
// Die Typen von Web NFC stehen nicht in lib.dom und sind deshalb hier lokal (nur der genutzte Teil) deklariert.
import { nfcPruefen } from '@/domain/nfc';
import type { ActionState, NfcPruefErgebnis } from '@/domain/types';

export interface NdefDatensatz {
  recordType: string;
  encoding?: string;
  data?: DataView;
}
export interface NdefNachricht {
  records: readonly NdefDatensatz[];
}
export interface NdefLeseEreignis extends Event {
  message: NdefNachricht;
}
export interface NdefLeser extends EventTarget {
  write(nachricht: { records: { recordType: 'url'; data: string }[] }, optionen?: { overwrite?: boolean; signal?: AbortSignal }): Promise<void>;
  makeReadOnly(optionen?: { signal?: AbortSignal }): Promise<void>;
  scan(optionen?: { signal?: AbortSignal }): Promise<void>;
}
export type NdefLeserKlasse = new () => NdefLeser;

/** F-88: Zeitgrenze je Schritt (Warten auf den Aufkleber). */
export const NFC_ZEITGRENZE_MS = 30_000;

export type NfcFehler = 'abgebrochen' | 'zeit' | 'berechtigung' | 'schreiben' | 'lesen' | 'adresse';

/** UI-Texte DS5 §6.54 (nicht im Vertrag). */
export const NFC_FEHLER_TEXTE: Record<NfcFehler, { art: 'hinweis' | 'fehler'; satz: string; text: string | null }> = {
  abgebrochen: { art: 'hinweis', satz: 'Abgebrochen. Der Aufkleber wurde nicht beschrieben.', text: null },
  zeit: { art: 'fehler', satz: 'Kein Aufkleber erkannt.', text: 'Bitte erneut versuchen und den Aufkleber ruhig an die Rückseite halten.' },
  berechtigung: {
    art: 'fehler',
    satz: 'NFC ist nicht erlaubt oder ausgeschaltet.',
    text: 'Bitte NFC in den Handy-Einstellungen einschalten und für diese Seite erlauben.',
  },
  schreiben: {
    art: 'fehler',
    satz: 'Der Aufkleber konnte nicht beschrieben werden.',
    text: 'Er ist vielleicht schreibgeschützt oder zu klein. Mit „Aufkleber prüfen“ sehen Sie, was darauf steht.',
  },
  lesen: {
    art: 'fehler',
    satz: 'Der Aufkleber konnte nicht gelesen werden.',
    text: 'Bitte erneut versuchen und den Aufkleber ruhig an die Rückseite halten.',
  },
  adresse: {
    art: 'fehler',
    satz: 'Der Aufkleber zeigt nicht die richtige Adresse.',
    text: 'Bitte erneut beschreiben oder den Aufkleber ersetzen.',
  },
};

/** Beim Prüfen ist „Abgebrochen“ neutral formuliert (es wurde nichts beschrieben). */
export const NFC_PRUEFEN_ABGEBROCHEN = 'Abgebrochen. Der Aufkleber wurde nicht gelesen.';

function leserKlasse(g: object = globalThis): NdefLeserKlasse | null {
  const k = (g as { NDEFReader?: unknown }).NDEFReader;
  return typeof k === 'function' ? (k as NdefLeserKlasse) : null;
}

/** F-88: nur wenn `'NDEFReader' in window` (heute Chrome auf Android, sicherer Kontext). */
export function webNfcVerfuegbar(g: object = typeof window === 'undefined' ? {} : window): boolean {
  return 'NDEFReader' in g && leserKlasse(g) !== null;
}

/** Verbindet den Abbruch durch die Person mit der Zeitgrenze; `grund()` sagt, wer abgebrochen hat. */
function mitZeitgrenze(signal: AbortSignal | undefined, ms: number) {
  const c = new AbortController();
  let grund: 'abgebrochen' | 'zeit' | null = null;
  const abbrechen = () => {
    if (grund === null) grund = 'abgebrochen';
    c.abort();
  };
  const abbruch = new Promise<never>((_, ablehnen) => {
    c.signal.addEventListener('abort', () => ablehnen(new DOMException('Abgebrochen', 'AbortError')), { once: true });
  });
  abbruch.catch(() => undefined); // Ablehnung nach Erfolg (aufraeumen) ist erwartet
  if (signal?.aborted) abbrechen();
  signal?.addEventListener('abort', abbrechen, { once: true });
  const timer = setTimeout(() => {
    if (grund === null) grund = 'zeit';
    c.abort();
  }, ms);
  return {
    signal: c.signal,
    grund: () => grund,
    /** Wartet zusätzlich auf den Abbruch, falls die Browser-Promise ihn nicht von selbst beendet. */
    abbruch,
    /** Beendet auch ein laufendes scan(), sonst liest das Handy weiter. */
    aufraeumen: () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abbrechen);
      c.abort();
    },
  };
}

function fehlerName(e: unknown): string {
  return e && typeof e === 'object' && 'name' in e && typeof e.name === 'string' ? e.name : '';
}

/** NotAllowedError: Erlaubnis verweigert; NotReadableError/NotSupportedError: NFC aus oder nicht vorhanden. */
function istBerechtigung(e: unknown): boolean {
  return ['NotAllowedError', 'NotReadableError', 'NotSupportedError', 'SecurityError'].includes(fehlerName(e));
}

export type NfcErgebnis<T = object> = ({ ok: true } & T) | { ok: false; fehler: NfcFehler };

export type NfcSchritt = 'warten' | 'schreibschutz' | 'pruefen';

/**
 * F-88: genau ein URI-Datensatz mit der Token-URL, `overwrite: true`; `makeReadOnly()` nur bei Schreibschutz.
 * Ohne Kontroll-Lesen (siehe beschreibenUndPruefen). Wirft nie.
 */
export async function schreibeNfc(
  url: string,
  schreibschutz: boolean,
  signal?: AbortSignal,
  onSchritt?: (s: NfcSchritt) => void,
  g: object = globalThis,
): Promise<NfcErgebnis> {
  const Klasse = leserKlasse(g);
  if (!Klasse) return { ok: false, fehler: 'berechtigung' };
  const z = mitZeitgrenze(signal, NFC_ZEITGRENZE_MS);
  try {
    const leser = new Klasse();
    await Promise.race([leser.write({ records: [{ recordType: 'url', data: url }] }, { overwrite: true, signal: z.signal }), z.abbruch]);
    if (schreibschutz) {
      onSchritt?.('schreibschutz');
      await Promise.race([leser.makeReadOnly({ signal: z.signal }), z.abbruch]);
    }
    return { ok: true };
  } catch (e) {
    const grund = z.grund();
    if (grund) return { ok: false, fehler: grund };
    return { ok: false, fehler: istBerechtigung(e) ? 'berechtigung' : 'schreiben' };
  } finally {
    z.aufraeumen();
  }
}

function text(d: NdefDatensatz): string | null {
  if (!d.data) return null;
  try {
    return new TextDecoder(d.encoding ?? 'utf-8').decode(d.data);
  } catch {
    return null;
  }
}

/** Erster URL-Datensatz (`url` oder `absolute-url`); `leer` = Nachricht ohne Datensätze. */
export function ersteUrl(nachricht: NdefNachricht): { leer: boolean; url: string | null } {
  if (nachricht.records.length === 0) return { leer: true, url: null };
  const d = nachricht.records.find((r) => r.recordType === 'url' || r.recordType === 'absolute-url');
  return { leer: false, url: d ? text(d) : null };
}

/** F-88: liest einen Aufkleber (30 s, Abbrechen). Wirft nie. Kein Serveraufruf. */
export async function leseNfc(
  signal?: AbortSignal,
  g: object = globalThis,
): Promise<NfcErgebnis<{ leer: boolean; url: string | null }>> {
  const Klasse = leserKlasse(g);
  if (!Klasse) return { ok: false, fehler: 'berechtigung' };
  const z = mitZeitgrenze(signal, NFC_ZEITGRENZE_MS);
  try {
    const leser = new Klasse();
    const gelesen = new Promise<{ leer: boolean; url: string | null }>((aufloesen, ablehnen) => {
      leser.addEventListener('reading', (ev) => aufloesen(ersteUrl((ev as NdefLeseEreignis).message)), { once: true, signal: z.signal });
      leser.addEventListener('readingerror', () => ablehnen(new DOMException('Lesefehler', 'NetworkError')), { once: true, signal: z.signal });
    });
    await Promise.race([leser.scan({ signal: z.signal }), z.abbruch]);
    const ergebnis = await Promise.race([gelesen, z.abbruch]);
    return { ok: true, ...ergebnis };
  } catch (e) {
    const grund = z.grund();
    if (grund) return { ok: false, fehler: grund };
    return { ok: false, fehler: istBerechtigung(e) ? 'berechtigung' : 'lesen' };
  } finally {
    z.aufraeumen();
  }
}

/** Gelesenes Ergebnis gegen die aktuelle Token-URL (F-88): leer → 'leer', kein URL-Datensatz → 'fremd'. */
export function pruefeGelesen(gelesen: { leer: boolean; url: string | null }, aktuelleUrl: string): NfcPruefErgebnis {
  if (gelesen.leer) return 'leer';
  if (gelesen.url === null) return 'fremd';
  return nfcPruefen(gelesen.url, aktuelleUrl);
}

export type BeschreibenErgebnis =
  | { art: 'ok'; meldung: string }
  | { art: 'nicht_eingetragen'; meldung: string }
  | { art: 'fehler'; fehler: NfcFehler };

/**
 * Ablauf „NFC-Aufkleber beschreiben“ (F-88): schreiben, ggf. schreibschützen, Kontroll-Lesen.
 * Erst wenn das Kontroll-Lesen die URL bestätigt, wird `melden` (Action nfcBeschrieben) genau einmal gerufen.
 */
export async function beschreibenUndPruefen(e: {
  url: string;
  geraetId: string;
  schreibschutz: boolean;
  signal?: AbortSignal;
  onSchritt?: (s: NfcSchritt) => void;
  melden: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  g?: object;
}): Promise<BeschreibenErgebnis> {
  e.onSchritt?.('warten');
  const geschrieben = await schreibeNfc(e.url, e.schreibschutz, e.signal, e.onSchritt, e.g);
  if (!geschrieben.ok) return { art: 'fehler', fehler: geschrieben.fehler };
  e.onSchritt?.('pruefen');
  const gelesen = await leseNfc(e.signal, e.g);
  if (!gelesen.ok) return { art: 'fehler', fehler: gelesen.fehler === 'lesen' ? 'adresse' : gelesen.fehler };
  if (pruefeGelesen(gelesen, e.url) !== 'passt') return { art: 'fehler', fehler: 'adresse' };

  const fd = new FormData();
  fd.set('geraetId', e.geraetId);
  fd.set('schreibgeschuetzt', e.schreibschutz ? '1' : '0');
  try {
    const state = await e.melden({ status: 'idle' }, fd);
    if (state.status === 'ok') return { art: 'ok', meldung: state.meldung ?? 'NFC-Aufkleber beschrieben.' };
    return { art: 'nicht_eingetragen', meldung: state.meldung ?? 'Der Eintrag ist fehlgeschlagen.' };
  } catch {
    return { art: 'nicht_eingetragen', meldung: 'Keine Verbindung zum Server.' };
  }
}
