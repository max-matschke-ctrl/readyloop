import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActionState } from '@/domain/types';
import {
  NFC_ZEITGRENZE_MS,
  beschreibenUndPruefen,
  ersteUrl,
  leseNfc,
  pruefeGelesen,
  schreibeNfc,
  webNfcVerfuegbar,
  type NdefDatensatz,
} from './nfc-web';

const URL_AKTUELL = 'http://localhost:3000/g/AbCdEfGhIjKlMnOpQrStUv';
const URL_ALT = 'http://localhost:3000/g/ZZZZZZZZZZZZZZZZZZZZZZ';

function urlDatensatz(url: string): NdefDatensatz {
  return { recordType: 'url', data: new DataView(new TextEncoder().encode(url).buffer) };
}

interface Verhalten {
  /** Was der Aufkleber beim Lesen liefert; 'nie' = kein Aufkleber gehalten. */
  lesen?: NdefDatensatz[] | 'nie' | 'fehler';
  /** 'nie' = write wartet bis zum Abbruch. */
  schreiben?: 'ok' | 'nie' | 'NotAllowedError' | 'NetworkError';
}

/** Attrappe NDEFReader: zeichnet Aufrufe auf; write/scan reagieren auf signal wie im Browser. */
function attrappe(v: Verhalten = {}) {
  const aufrufe = { write: [] as unknown[][], makeReadOnly: 0, scan: 0 };
  let gespeichert: NdefDatensatz[] | null = null;
  class NDEFReader extends EventTarget {
    write(nachricht: { records: { recordType: string; data: string }[] }, optionen?: { signal?: AbortSignal }) {
      aufrufe.write.push([nachricht, optionen]);
      const art = v.schreiben ?? 'ok';
      if (art === 'ok') {
        gespeichert = nachricht.records.map((r) => urlDatensatz(r.data));
        return Promise.resolve();
      }
      if (art === 'nie') {
        return new Promise<void>((_, ablehnen) =>
          optionen?.signal?.addEventListener('abort', () => ablehnen(new DOMException('a', 'AbortError'))),
        );
      }
      return Promise.reject(new DOMException('x', art));
    }
    makeReadOnly() {
      aufrufe.makeReadOnly += 1;
      return Promise.resolve();
    }
    scan() {
      aufrufe.scan += 1;
      const lesen = v.lesen ?? gespeichert ?? [];
      queueMicrotask(() => {
        if (lesen === 'nie') return;
        if (lesen === 'fehler') {
          this.dispatchEvent(new Event('readingerror'));
          return;
        }
        const ev = Object.assign(new Event('reading'), { message: { records: lesen } });
        this.dispatchEvent(ev);
      });
      return Promise.resolve();
    }
  }
  return { g: { NDEFReader }, aufrufe };
}

function melder(antwort: ActionState = { status: 'ok', meldung: 'NFC-Aufkleber beschrieben und schreibgeschützt.' }) {
  return vi.fn<(prev: ActionState, fd: FormData) => Promise<ActionState>>(async () => antwort);
}

describe('webNfcVerfuegbar', () => {
  it('nur mit NDEFReader', () => {
    expect(webNfcVerfuegbar(attrappe().g)).toBe(true);
    expect(webNfcVerfuegbar({})).toBe(false);
    expect(webNfcVerfuegbar()).toBe(false); // Node/Server-Render: kein window
  });
});

describe('schreibeNfc', () => {
  it('schreibt genau einen URL-Datensatz mit overwrite; makeReadOnly nur bei Schreibschutz', async () => {
    const a = attrappe();
    expect(await schreibeNfc(URL_AKTUELL, true, undefined, undefined, a.g)).toEqual({ ok: true });
    expect(a.aufrufe.write).toHaveLength(1);
    const [nachricht, optionen] = a.aufrufe.write[0] as [{ records: unknown[] }, { overwrite: boolean }];
    expect(nachricht.records).toEqual([{ recordType: 'url', data: URL_AKTUELL }]);
    expect(optionen.overwrite).toBe(true);
    expect(a.aufrufe.makeReadOnly).toBe(1);

    const b = attrappe();
    await schreibeNfc(URL_AKTUELL, false, undefined, undefined, b.g);
    expect(b.aufrufe.makeReadOnly).toBe(0);
  });

  it('Berechtigung verweigert und Schreibfehler', async () => {
    expect(await schreibeNfc(URL_AKTUELL, true, undefined, undefined, attrappe({ schreiben: 'NotAllowedError' }).g)).toEqual({
      ok: false,
      fehler: 'berechtigung',
    });
    expect(await schreibeNfc(URL_AKTUELL, true, undefined, undefined, attrappe({ schreiben: 'NetworkError' }).g)).toEqual({
      ok: false,
      fehler: 'schreiben',
    });
  });

  it('Abbrechen durch die Person', async () => {
    const c = new AbortController();
    const p = schreibeNfc(URL_AKTUELL, true, c.signal, undefined, attrappe({ schreiben: 'nie' }).g);
    c.abort();
    expect(await p).toEqual({ ok: false, fehler: 'abgebrochen' });
  });

  describe('Zeitgrenze', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    it('30 s ohne Aufkleber → zeit', async () => {
      const p = schreibeNfc(URL_AKTUELL, true, undefined, undefined, attrappe({ schreiben: 'nie' }).g);
      await vi.advanceTimersByTimeAsync(NFC_ZEITGRENZE_MS);
      expect(await p).toEqual({ ok: false, fehler: 'zeit' });
    });
  });
});

describe('leseNfc und pruefeGelesen', () => {
  it('vier Ergebnisse', async () => {
    const fall = async (lesen: NdefDatensatz[]) => {
      const r = await leseNfc(undefined, attrappe({ lesen }).g);
      if (!r.ok) throw new Error(r.fehler);
      return pruefeGelesen(r, URL_AKTUELL);
    };
    expect(await fall([urlDatensatz(URL_AKTUELL)])).toBe('passt');
    expect(await fall([urlDatensatz(URL_ALT)])).toBe('alte_adresse');
    expect(await fall([urlDatensatz('https://example.org/x')])).toBe('fremd');
    expect(await fall([{ recordType: 'text', data: new DataView(new ArrayBuffer(1)) }])).toBe('fremd');
    expect(await fall([])).toBe('leer');
  });

  it('erster URL-Datensatz zählt', () => {
    expect(ersteUrl({ records: [{ recordType: 'text' }, urlDatensatz(URL_ALT), urlDatensatz(URL_AKTUELL)] })).toEqual({
      leer: false,
      url: URL_ALT,
    });
  });

  it('Lesefehler', async () => {
    expect(await leseNfc(undefined, attrappe({ lesen: 'fehler' }).g)).toEqual({ ok: false, fehler: 'lesen' });
  });

  describe('Zeitgrenze', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    it('30 s ohne Aufkleber → zeit', async () => {
      const p = leseNfc(undefined, attrappe({ lesen: 'nie' }).g);
      await vi.advanceTimersByTimeAsync(NFC_ZEITGRENZE_MS - 1);
      let fertig = false;
      void p.then(() => (fertig = true));
      await Promise.resolve();
      expect(fertig).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(await p).toEqual({ ok: false, fehler: 'zeit' });
    });
  });
});

describe('beschreibenUndPruefen', () => {
  it('Erfolg mit Schreibschutz: ein Aufruf nfcBeschrieben mit schreibgeschuetzt=1', async () => {
    const melden = melder();
    const schritte: string[] = [];
    const r = await beschreibenUndPruefen({
      url: URL_AKTUELL,
      geraetId: 'g-1',
      schreibschutz: true,
      melden,
      onSchritt: (s) => schritte.push(s),
      g: attrappe().g,
    });
    expect(r).toEqual({ art: 'ok', meldung: 'NFC-Aufkleber beschrieben und schreibgeschützt.' });
    expect(melden).toHaveBeenCalledTimes(1);
    const fd = melden.mock.calls[0][1];
    expect(fd.get('geraetId')).toBe('g-1');
    expect(fd.get('schreibgeschuetzt')).toBe('1');
    expect(schritte).toEqual(['warten', 'schreibschutz', 'pruefen']);
  });

  it('ohne Schreibschutz → schreibgeschuetzt=0, kein makeReadOnly', async () => {
    const melden = melder({ status: 'ok', meldung: 'NFC-Aufkleber beschrieben.' });
    const a = attrappe();
    const r = await beschreibenUndPruefen({ url: URL_AKTUELL, geraetId: 'g-1', schreibschutz: false, melden, g: a.g });
    expect(r).toEqual({ art: 'ok', meldung: 'NFC-Aufkleber beschrieben.' });
    expect(melden.mock.calls[0][1].get('schreibgeschuetzt')).toBe('0');
    expect(a.aufrufe.makeReadOnly).toBe(0);
  });

  it('Kontroll-Lesen mit anderer URL → Fehler adresse, kein Action-Aufruf', async () => {
    const melden = melder();
    const r = await beschreibenUndPruefen({
      url: URL_AKTUELL,
      geraetId: 'g-1',
      schreibschutz: true,
      melden,
      g: attrappe({ lesen: [urlDatensatz(URL_ALT)] }).g,
    });
    expect(r).toEqual({ art: 'fehler', fehler: 'adresse' });
    expect(melden).not.toHaveBeenCalled();
  });

  it('Abbruch → kein Action-Aufruf', async () => {
    const melden = melder();
    const c = new AbortController();
    const p = beschreibenUndPruefen({
      url: URL_AKTUELL,
      geraetId: 'g-1',
      schreibschutz: true,
      signal: c.signal,
      melden,
      g: attrappe({ schreiben: 'nie' }).g,
    });
    c.abort();
    expect(await p).toEqual({ art: 'fehler', fehler: 'abgebrochen' });
    expect(melden).not.toHaveBeenCalled();
  });

  it('Action-Fehler nach Erfolg → nicht eingetragen mit Meldung der Action', async () => {
    const melden = melder({ status: 'fehler', meldung: 'Das Gerät ist ausgemustert.' });
    const r = await beschreibenUndPruefen({ url: URL_AKTUELL, geraetId: 'g-1', schreibschutz: true, melden, g: attrappe().g });
    expect(r).toEqual({ art: 'nicht_eingetragen', meldung: 'Das Gerät ist ausgemustert.' });
  });

  describe('Zeitgrenze', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    it('30 s ohne Aufkleber → zeit, kein Action-Aufruf', async () => {
      const melden = melder();
      const p = beschreibenUndPruefen({
        url: URL_AKTUELL,
        geraetId: 'g-1',
        schreibschutz: true,
        melden,
        g: attrappe({ schreiben: 'nie' }).g,
      });
      await vi.advanceTimersByTimeAsync(NFC_ZEITGRENZE_MS);
      expect(await p).toEqual({ art: 'fehler', fehler: 'zeit' });
      expect(melden).not.toHaveBeenCalled();
    });
  });
});
