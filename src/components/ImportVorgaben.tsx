'use client';

import {
  GERAETE_KATEGORIEN,
  IMPORT_PRUEFART_STANDARD,
  KATEGORIE_LABEL,
  type GeraeteKategorie,
  type ImportKontext,
  type ImportTabelle,
  type ImportVorgaben as Vorgaben,
  type ImportZielfeld,
  type ImportZuordnung,
} from '@/domain/types';
import { Meldung } from './Meldung';
import { SpaltenSelect } from './ImportZuordnung';

export const HERSTELLERFRIST_QUELLE_ID = 'import-herstellerfrist-quelle';

const LEGEND = 'font-display text-[1.0625rem] font-semibold leading-6 text-ink';

interface Props {
  kontext: Pick<ImportKontext, 'bereiche' | 'gruppen'>;
  tabelle: ImportTabelle;
  zuordnung: ImportZuordnung;
  onZuordnung: (feld: ImportZielfeld, spalte: number | null) => void;
  vorgaben: Vorgaben;
  onVorgaben: (v: Vorgaben) => void;
  fehler: { herstellerfristQuelle?: string };
  /** I4b (E-13, Q-82): bei KI-Dokumenten keine Herstellerfrist; der Fristen-Hinweis bleibt. */
  ohneHerstellerfrist?: boolean;
}

/**
 * Herstellerfrist und Vorgaben (§6.30). Der Fristen-Hinweis steht immer da; die Herstellerfrist-Spalten sind
 * erst nach dem Haken wählbar (F-55), eine Spalte „Prüfintervall“ wird nie vorbelegt (F-51).
 */
export function ImportVorgaben({ kontext, tabelle, zuordnung, onZuordnung, vorgaben, onVorgaben, fehler, ohneHerstellerfrist = false }: Props) {
  const setze = (teil: Partial<Vorgaben>) => onVorgaben({ ...vorgaben, ...teil });
  const ohneQuellSpalte = zuordnung.herstellerfristMonate !== undefined && zuordnung.herstellerfristQuelle === undefined;
  const quelleFehlerId = `${HERSTELLERFRIST_QUELLE_ID}-fehler`;

  return (
    <div className="max-w-3xl space-y-6">
      {ohneHerstellerfrist ? (
        <Meldung art="hinweis">
          Fristen werden nicht aus dem Dokument übernommen. Readyloop schlägt sie nach dem Anlegen vor; Sifa oder
          Verantwortliche geben sie frei.
        </Meldung>
      ) : (
      <fieldset className="space-y-3">
        <legend className={`${LEGEND} mb-2`}>Herstellerfrist aus der Datei (optional)</legend>
        <Meldung art="hinweis">
          Fristen werden nicht aus der Datei übernommen. Readyloop schlägt sie nach dem Anlegen vor; Sifa oder
          Verantwortliche geben sie frei.
        </Meldung>
        <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={vorgaben.herstellerfristBestaetigt}
            onChange={(e) => setze({ herstellerfristBestaetigt: e.target.checked })}
            className="mt-0.5 size-5 shrink-0 accent-steel"
          />
          <span>Diese Spalte enthält Angaben des Herstellers (z. B. aus der Betriebsanleitung).</span>
        </label>

        {vorgaben.herstellerfristBestaetigt && (
          <div className="space-y-4 border-l-2 border-steel-200 pl-4">
            <div>
              <label htmlFor="import-zuordnung-herstellerfristMonate" className="label">
                Herstellerfrist (Monate)
              </label>
              <SpaltenSelect feld="herstellerfristMonate" tabelle={tabelle} zuordnung={zuordnung} onChange={onZuordnung} className="w-full sm:w-64" />
            </div>
            <div>
              <label htmlFor="import-zuordnung-herstellerfristQuelle" className="label">
                Quelle der Herstellerfrist
              </label>
              <SpaltenSelect
                feld="herstellerfristQuelle"
                tabelle={tabelle}
                zuordnung={zuordnung}
                onChange={onZuordnung}
                leerText="– keine Spalte –"
                className="w-full sm:w-64"
              />
            </div>
            {ohneQuellSpalte && (
              <div>
                <label htmlFor={HERSTELLERFRIST_QUELLE_ID} className="label">
                  Quelle
                </label>
                <p id={`${HERSTELLERFRIST_QUELLE_ID}-hilfe`} className="-mt-0.5 mb-1.5 text-xs text-steel">
                  Gilt für alle Zeilen, mindestens 3 Zeichen, z. B. „Betriebsanleitung“.
                </p>
                <input
                  id={HERSTELLERFRIST_QUELLE_ID}
                  type="text"
                  required
                  minLength={3}
                  maxLength={200}
                  value={vorgaben.herstellerfristQuelle ?? ''}
                  onChange={(e) => setze({ herstellerfristQuelle: e.target.value })}
                  aria-invalid={fehler.herstellerfristQuelle ? true : undefined}
                  aria-describedby={[`${HERSTELLERFRIST_QUELLE_ID}-hilfe`, fehler.herstellerfristQuelle ? quelleFehlerId : null].filter(Boolean).join(' ')}
                  className="feld sm:w-80"
                />
                {fehler.herstellerfristQuelle && (
                  <p id={quelleFehlerId} className="mt-1 flex items-start gap-1.5 text-sm font-medium text-brick">
                    <span aria-hidden="true">✕</span>
                    <span>{fehler.herstellerfristQuelle}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </fieldset>
      )}

      <fieldset>
        <legend className={LEGEND}>Vorgaben für leere Zellen</legend>
        <p className="mb-3 text-sm text-steel">Gilt für Zeilen ohne eigenen Wert. Werte aus der Datei haben Vorrang.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="import-vorgabe-bereich" className="label">
              Bereich
            </label>
            <select
              id="import-vorgabe-bereich"
              value={vorgaben.bereichId ?? ''}
              onChange={(e) => setze({ bereichId: e.target.value || null })}
              className="feld"
            >
              <option value="">– keine Vorgabe –</option>
              {kontext.bereiche.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="import-vorgabe-kategorie" className="label">
              Kategorie
            </label>
            <select
              id="import-vorgabe-kategorie"
              value={vorgaben.kategorie ?? ''}
              onChange={(e) => setze({ kategorie: (e.target.value || null) as GeraeteKategorie | null })}
              className="feld"
            >
              <option value="">– keine Vorgabe –</option>
              {GERAETE_KATEGORIEN.map((k) => (
                <option key={k} value={k}>
                  {KATEGORIE_LABEL[k]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="import-vorgabe-gruppe" className="label">
              Gerätegruppe
            </label>
            <select
              id="import-vorgabe-gruppe"
              value={vorgaben.geraetegruppe ?? ''}
              onChange={(e) => setze({ geraetegruppe: e.target.value || null })}
              className="feld"
            >
              <option value="">– keine Vorgabe –</option>
              {kontext.gruppen.map((g) => (
                <option key={g.schluessel} value={g.schluessel}>
                  {g.label}
                </option>
              ))}
              <option value="sonstiges">Sonstiges (ohne Katalogeintrag)</option>
            </select>
          </div>
          <div>
            <label htmlFor="import-vorgabe-pruefart" className="label">
              Bezeichnung der Prüfart
            </label>
            <p id="import-vorgabe-pruefart-hilfe" className="-mt-0.5 mb-1.5 text-xs text-steel">
              Nur für Geräte ohne Katalog-Gerätegruppe.
            </p>
            <input
              id="import-vorgabe-pruefart"
              type="text"
              maxLength={120}
              value={vorgaben.pruefartBezeichnung ?? IMPORT_PRUEFART_STANDARD}
              onChange={(e) => setze({ pruefartBezeichnung: e.target.value })}
              aria-describedby="import-vorgabe-pruefart-hilfe"
              className="feld"
            />
          </div>
        </div>
      </fieldset>
    </div>
  );
}
