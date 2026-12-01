// BE-38 (I4b, F-58, F-59): KI-Modus und Adapterwahl. Nur serverseitig; ANTHROPIC_API_KEY wird nur hier gelesen.
// Schlüssel erst nach Gate G-7 in Umgebungen mit echten Daten setzen (Q-79).
import { KI_MODELL_STANDARD, type KiModus } from '@/domain/types';
import { betriebsmodus } from '../betriebsmodus';
import { claudeAdapter } from './claude';
import { fakeKiAdapter, FAKE_MODELL, type FakeKiAdapter } from './fake';
import type { KiAdapter } from './types';

/** F-58: Demo-Modus → 'fake' (immer, ohne Schlüssel); Supabase-Modus mit ANTHROPIC_API_KEY → 'claude'; sonst null. */
export function kiModus(): KiModus {
  const modus = betriebsmodus();
  if (modus === 'demo') return 'fake';
  if (modus === 'supabase' && process.env.ANTHROPIC_API_KEY?.trim()) return 'claude';
  return null;
}

/** Q-83: KI_MODELL oder KI_MODELL_STANDARD. */
export function kiModell(): string {
  return process.env.KI_MODELL?.trim() || KI_MODELL_STANDARD;
}

/** Modell, das im aktuellen Modus tatsächlich antwortet (Demo: simuliertes Modell); null ohne KI. */
export function kiModellImModus(): string | null {
  switch (kiModus()) {
    case 'claude':
      return kiModell();
    case 'fake':
      return FAKE_MODELL;
    default:
      return null;
  }
}

// Ein Fake je Server-Prozess (deterministisch, ohne Zustand außer der letzten Eingabe für Tests).
let fake: FakeKiAdapter | null = null;

/** Nur für Tests: der Fake des Prozesses. */
export function demoKiAdapter(): FakeKiAdapter {
  fake ??= fakeKiAdapter();
  return fake;
}

export function holeKiAdapter(): KiAdapter | null {
  switch (kiModus()) {
    case 'fake':
      return demoKiAdapter();
    case 'claude':
      return claudeAdapter({ apiKey: (process.env.ANTHROPIC_API_KEY as string).trim(), modell: kiModell() });
    default:
      return null;
  }
}
