'use client';

import { AUSMUSTERUNG_BESTAETIGUNG, type LebenszyklusFolgen } from '@/domain/types';
import { geraetAusmustern } from '@/server/actions';
import { useAkteAktion } from './AkteMeldung';
import { Meldung } from './Meldung';
import { AbsendenButton, ActionMeldung, FeldFehler, FeldGruppe, Fehleruebersicht, feldProps } from './formular';

/** Folgenzeilen (F-79, DS4 §6.42): nur zutreffende, ohne Namen. */
export function folgenZeilen(f: LebenszyklusFolgen): string[] {
  const zeilen: string[] = [];
  if (f.offeneMaengel === 1) zeilen.push('1 offener Mangel bleibt offen');
  else if (f.offeneMaengel > 1) zeilen.push(`${f.offeneMaengel} offene Mängel bleiben offen`);
  if (f.offeneAnlaesse === 1) zeilen.push('1 offener Anlass bleibt bestehen');
  else if (f.offeneAnlaesse > 1) zeilen.push(`${f.offeneAnlaesse} offene Anlässe bleiben bestehen`);
  if (f.uebernahmeBeenden) zeilen.push('Übernahme durch eine Person wird beendet');
  if (f.zuordnungLoesen) zeilen.push('Zuordnung zu einer Person wird gelöst');
  return zeilen;
}

/**
 * Gerät ausmustern (F-79, DS4 §6.42, Muster E-5): Folgen als Warnung, Begründung, Pflicht-Checkbox als Bestätigung,
 * gefährlicher Button. Kein Dialog. noValidate: Pflicht und Länge prüft der Server mit den Schema-Texten.
 */
export function AusmusternForm({ geraetId, folgen }: { geraetId: string; folgen: LebenszyklusFolgen }) {
  const { state, formAction, pending, onSubmit } = useAkteAktion(geraetAusmustern);
  const zeilen = folgenZeilen(folgen);
  const idBegruendung = `ausmustern-begruendung-${geraetId}`;
  const idBestaetigt = `ausmustern-bestaetigt-${geraetId}`;

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="space-y-4">
      <input type="hidden" name="geraetId" value={geraetId} />
      <Fehleruebersicht
        state={state}
        felder={{ begruendung: { id: idBegruendung, label: 'Begründung' }, bestaetigt: { id: idBestaetigt, label: 'Bestätigung' } }}
      />
      <p className="text-sm text-ink">
        Das Gerät verschwindet aus Geräteliste, Prüfaufgaben, Erinnerungen, Etiketten und „Meine Geräte“. Nachweise,
        Mängel und Verlauf bleiben erhalten.
      </p>
      {zeilen.length > 0 && (
        <Meldung
          art="warnung"
          live={false}
          text={
            <ul className="mt-1 space-y-0.5">
              {zeilen.map((z) => (
                <li key={z} className="flex gap-1.5">
                  <span aria-hidden="true">–</span>
                  {z}
                </li>
              ))}
            </ul>
          }
        >
          Das passiert beim Ausmustern:
        </Meldung>
      )}
      <FeldGruppe id={idBegruendung} feld="begruendung" label="Begründung" state={state} hilfe="Mindestens 10 Zeichen, z. B. „Leiter irreparabel beschädigt“.">
        {(p) => <textarea {...p} name="begruendung" rows={3} required minLength={10} maxLength={500} className="feld" />}
      </FeldGruppe>
      <div>
        <label htmlFor={idBestaetigt} className="flex min-h-10 cursor-pointer items-start gap-2 text-sm text-ink">
          <input
            id={idBestaetigt}
            type="checkbox"
            name="bestaetigt"
            required
            {...feldProps(state, 'bestaetigt')}
            className="mt-0.5 size-5 shrink-0 accent-steel"
          />
          <span>{AUSMUSTERUNG_BESTAETIGUNG}</span>
        </label>
        <FeldFehler state={state} feld="bestaetigt" />
      </div>
      <ActionMeldung state={state} />
      <AbsendenButton pending={pending} art="gefaehrlich">
        Gerät ausmustern
      </AbsendenButton>
    </form>
  );
}
