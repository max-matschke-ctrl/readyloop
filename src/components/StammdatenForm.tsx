'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { folgenBrauchenBestaetigung, lebenszyklusFolgen } from '@/domain/lebenszyklus';
import {
  EINSATZORT_LABEL,
  EINSATZORTE,
  GERAETE_KATEGORIEN,
  KATEGORIE_LABEL,
  type Einsatzort,
  type Geraet,
  type GeraeteKategorie,
} from '@/domain/types';
import { stammdatenSpeichern } from '@/server/actions';
import { Meldung } from './Meldung';
import {
  AbsendenButton,
  ActionMeldung,
  Aktionsleiste,
  FeldFehler,
  FeldGruppe,
  Fehleruebersicht,
  feldProps,
  useGeprueftesFormular,
} from './formular';

/** Sätze der Folgen eines Kategoriewechsels (F-83, DS4 §6.43). */
const FOLGE_ZUORDNUNG = 'Die Zuordnung zu einer Person wird gelöst.';
const FOLGE_UEBERNAHME = 'Die Übernahme durch eine Person wird beendet.';

const LEGENDE = 'mb-4 font-sans text-[1.0625rem] font-semibold leading-6 text-ink';

interface Props {
  geraet: Pick<
    Geraet,
    'id' | 'bezeichnung' | 'inventarnummer' | 'hersteller' | 'typ' | 'seriennummer' | 'baujahr' | 'einsatzort' | 'kategorie' | 'zugeordnetAn'
  >;
  bereichEinsatzort: Einsatzort;
  /** Offene Übernahme durch eine Person (nur für den Hinweis; der Server prüft erneut). */
  offeneUebernahme: boolean;
  aktuellesJahr: number;
}

/**
 * Stammdaten bearbeiten (F-83, DS4 §6.43): Felder nach stammdatenSchema, Labels und Reihenfolge wie „Gerät anlegen“,
 * ohne Bereich und Prüfarten. Folgen eines Kategoriewechsels erscheinen mit JavaScript sofort, ohne JavaScript als
 * Feldfehler des Servers an folgenBestaetigt. Erfolg: Redirect in die Akte (Action).
 */
export function StammdatenForm({ geraet, bereichEinsatzort, offeneUebernahme, aktuellesJahr }: Props) {
  const { state, formAction, pending, onSubmit, noValidate } = useGeprueftesFormular(stammdatenSpeichern);
  const uid = useId();
  const f = (n: string) => `${uid}-${n}`;
  const [kategorie, setKategorie] = useState<GeraeteKategorie>(geraet.kategorie);

  const folgen = lebenszyklusFolgen(geraet, offeneUebernahme, { art: 'kategorie', neu: kategorie }, { offeneMaengel: 0, offeneAnlaesse: 0 });
  const saetze = [folgen.zuordnungLoesen ? FOLGE_ZUORDNUNG : null, folgen.uebernahmeBeenden ? FOLGE_UEBERNAHME : null].filter(
    (x): x is string => x !== null,
  );
  // Ohne JavaScript kennt der Client die neue Kategorie erst nach dem Absenden: dann trägt der Server-Feldfehler die Folge.
  const serverFolge = state.feldfehler?.folgenBestaetigt?.length ? state.feldfehler.folgenBestaetigt : null;
  const zeigeFolgen = folgenBrauchenBestaetigung(folgen) || serverFolge !== null;

  const felder: Record<string, { id: string; label: string }> = {
    bezeichnung: { id: f('bezeichnung'), label: 'Bezeichnung' },
    kategorie: { id: f('kategorie'), label: 'Kategorie' },
    folgenBestaetigt: { id: f('folgen'), label: 'Folgen bestätigt' },
    einsatzort: { id: f('einsatzort'), label: 'Einsatzort' },
    inventarnummer: { id: f('inventarnummer'), label: 'Inventarnummer' },
    seriennummer: { id: f('seriennummer'), label: 'Seriennummer' },
    hersteller: { id: f('hersteller'), label: 'Hersteller' },
    typ: { id: f('typ'), label: 'Typ' },
    baujahr: { id: f('baujahr'), label: 'Baujahr' },
  };

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate={noValidate} className="space-y-8">
      <input type="hidden" name="geraetId" value={geraet.id} />
      <Fehleruebersicht state={state} felder={felder} />

      <fieldset>
        <legend className={LEGENDE}>Gerät</legend>
        <div className="space-y-4">
          <FeldGruppe id={f('bezeichnung')} feld="bezeichnung" label="Bezeichnung" state={state}>
            {(p) => (
              <input {...p} name="bezeichnung" required minLength={2} maxLength={120} defaultValue={geraet.bezeichnung} className="feld" />
            )}
          </FeldGruppe>
          <div className="space-y-3">
            <FeldGruppe id={f('kategorie')} feld="kategorie" label="Kategorie" state={state}>
              {(p) => (
                <select
                  {...p}
                  name="kategorie"
                  required
                  value={kategorie}
                  onChange={(e) => setKategorie(e.target.value as GeraeteKategorie)}
                  className="feld"
                >
                  {GERAETE_KATEGORIEN.map((k) => (
                    <option key={k} value={k}>
                      {KATEGORIE_LABEL[k]}
                    </option>
                  ))}
                </select>
              )}
            </FeldGruppe>
            {zeigeFolgen && (
              <>
                <Meldung art="warnung" live={false}>
                  {saetze.length > 0 ? saetze.join(' ') : serverFolge?.join(' ')}
                </Meldung>
                <div>
                  <label htmlFor={f('folgen')} className="flex min-h-10 cursor-pointer items-start gap-2 text-sm text-ink">
                    <input
                      id={f('folgen')}
                      type="checkbox"
                      name="folgenBestaetigt"
                      required
                      {...feldProps(state, 'folgenBestaetigt')}
                      className="mt-0.5 size-5 shrink-0 accent-steel"
                    />
                    <span>Folgen bestätigt</span>
                  </label>
                  <FeldFehler state={state} feld="folgenBestaetigt" />
                </div>
              </>
            )}
          </div>
          <FeldGruppe
            id={f('einsatzort')}
            feld="einsatzort"
            label="Einsatzort"
            state={state}
            hilfe="Ein anderer Einsatzort kann eine kürzere Frist vorschlagen. Die Frist ändert sich nie von selbst."
          >
            {(p) => (
              <select {...p} name="einsatzort" defaultValue={geraet.einsatzort ?? ''} className="feld">
                <option value="">Wie Bereich ({EINSATZORT_LABEL[bereichEinsatzort]})</option>
                {EINSATZORTE.map((o) => (
                  <option key={o} value={o}>
                    {EINSATZORT_LABEL[o]}
                  </option>
                ))}
              </select>
            )}
          </FeldGruppe>
        </div>
      </fieldset>

      <fieldset>
        <legend className={LEGENDE}>Kennung</legend>
        <div className="space-y-4">
          <FeldGruppe id={f('inventarnummer')} feld="inventarnummer" label="Inventarnummer" optional state={state} hilfe="Muss im Betrieb eindeutig sein.">
            {(p) => (
              <input {...p} name="inventarnummer" maxLength={40} defaultValue={geraet.inventarnummer ?? ''} className="feld max-w-xs font-mono" />
            )}
          </FeldGruppe>
          <FeldGruppe id={f('seriennummer')} feld="seriennummer" label="Seriennummer" optional state={state}>
            {(p) => (
              <input {...p} name="seriennummer" maxLength={120} defaultValue={geraet.seriennummer ?? ''} className="feld max-w-xs font-mono" />
            )}
          </FeldGruppe>
          <FeldGruppe id={f('hersteller')} feld="hersteller" label="Hersteller" optional state={state}>
            {(p) => <input {...p} name="hersteller" maxLength={120} defaultValue={geraet.hersteller ?? ''} className="feld" />}
          </FeldGruppe>
          <FeldGruppe id={f('typ')} feld="typ" label="Typ" optional state={state}>
            {(p) => <input {...p} name="typ" maxLength={120} defaultValue={geraet.typ ?? ''} className="feld" />}
          </FeldGruppe>
          <FeldGruppe id={f('baujahr')} feld="baujahr" label="Baujahr" optional state={state}>
            {(p) => (
              <input
                {...p}
                name="baujahr"
                type="number"
                inputMode="numeric"
                min={1900}
                max={aktuellesJahr}
                defaultValue={geraet.baujahr ?? ''}
                className="feld w-36 font-mono"
              />
            )}
          </FeldGruppe>
        </div>
      </fieldset>

      <ActionMeldung state={state} />
      <Aktionsleiste fest>
        <AbsendenButton pending={pending}>Stammdaten speichern</AbsendenButton>
        <Link href={`/geraete/${geraet.id}`} className="btn btn-still">
          Abbrechen
        </Link>
      </Aktionsleiste>
    </form>
  );
}
