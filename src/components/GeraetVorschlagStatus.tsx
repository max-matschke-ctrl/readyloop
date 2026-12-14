import type { GeraetVorschlagStatus as Status } from '@/domain/types';

const STIL: Record<Status, { text: string; symbol: string; klasse: string }> = {
  offen: { text: 'Wird geprüft', symbol: '…', klasse: 'border-steel-400 bg-steel-50' },
  angenommen: { text: 'Angenommen', symbol: '✓', klasse: 'border-moss bg-moss-50' },
  abgelehnt: { text: 'Abgelehnt', symbol: '✕', klasse: 'border-brick bg-brick-50' },
};

export const VORSCHLAG_STATUS_TEXT: Record<Status, string> = { offen: STIL.offen.text, angenommen: STIL.angenommen.text, abgelehnt: STIL.abgelehnt.text };

/** Statusmarke eines Geräte-Vorschlags: Symbol und Text, nie nur Farbe. Keine Fristen. */
export function GeraetVorschlagStatus({ status, text }: { status: Status; text?: string }) {
  const s = STIL[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-medium text-ink ${s.klasse}`}>
      <span aria-hidden="true">{s.symbol}</span>
      {text ?? s.text}
    </span>
  );
}
