// F-93 (Review I5): mitVerbindung – offline vor dem Senden „Nichts wurde gespeichert“, Netzfehler beim Senden
// „Möglicherweise nicht gespeichert – bitte prüfen“ (die Anfrage kann den Server erreicht haben).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { istOffline, KEINE_VERBINDUNG_STATE, mitVerbindung, VERBINDUNG_UNTERBROCHEN_STATE } from '@/components/verbindung';
import { INITIAL_ACTION_STATE, OFFLINE_TEXTE, type ActionState } from '@/domain/types';

const fd = () => new FormData();

describe('mitVerbindung', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('navigator.onLine === false → nicht senden, „Nichts wurde gespeichert“', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    const action = vi.fn(async (): Promise<ActionState> => ({ status: 'ok' }));
    expect(await mitVerbindung(action)(INITIAL_ACTION_STATE, fd())).toBe(KEINE_VERBINDUNG_STATE);
    expect(action).not.toHaveBeenCalled();
    expect(OFFLINE_TEXTE.keineVerbindung).toContain('Nichts wurde gespeichert');
  });

  it('TypeError beim Senden → „Möglicherweise nicht gespeichert – bitte prüfen“, nie „Nichts wurde gespeichert“', async () => {
    vi.stubGlobal('navigator', { onLine: true });
    const r = await mitVerbindung(async () => {
      throw new TypeError('Failed to fetch');
    })(INITIAL_ACTION_STATE, fd());
    expect(r).toBe(VERBINDUNG_UNTERBROCHEN_STATE);
    expect(r).toMatchObject({ status: 'fehler', offline: true });
    expect(r.meldung).toBe('Verbindung unterbrochen. Möglicherweise nicht gespeichert – bitte prüfen, bevor Sie erneut senden.');
    expect(r.meldung).not.toContain('Nichts wurde gespeichert');
    expect(istOffline(r)).toBe(true);
    expect(istOffline({ status: 'fehler', meldung: OFFLINE_TEXTE.verbindungUnterbrochen })).toBe(true);
  });

  it('andere Fehler werden weitergereicht, Ergebnis unverändert', async () => {
    vi.stubGlobal('navigator', { onLine: true });
    await expect(mitVerbindung(async () => { throw new Error('NEXT_REDIRECT'); })(INITIAL_ACTION_STATE, fd())).rejects.toThrow('NEXT_REDIRECT');
    const ok: ActionState = { status: 'ok', meldung: 'Gespeichert' };
    expect(await mitVerbindung(async () => ok)(INITIAL_ACTION_STATE, fd())).toBe(ok);
  });
});
