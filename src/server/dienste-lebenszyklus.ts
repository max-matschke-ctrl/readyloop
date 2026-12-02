// Dienste I4e (BE-54, BE-55): Ausmustern, Rücknahme, Stammdaten/Kategorie, Aufbewahrungs-Nachfrist (F-79–F-83).
// Jede Funktion prüft Rolle (can), Geltungsbereich und Sperre (F-80) selbst; testbar mit dem Demo-Repository.
import { anlassErledigtDurch } from '@/domain/anlass';
import { normalisiereNummer } from '@/domain/import';
import { ausgemustertSperre, folgenBrauchenBestaetigung, lebenszyklusFolgen, stammdatenAenderungen } from '@/domain/lebenszyklus';
import { istMangelOffen } from '@/domain/maengel';
import { can } from '@/domain/rechte';
import type { AusmusternEingabe, ReaktivierenEingabe, StammdatenEingabe } from '@/domain/schemas';
import {
  AUFBEWAHRUNG_MAX_JAHRE,
  type AufbewahrungEinstellung,
  type Ereignis,
  type Geraet,
  type Id,
  type LebenszyklusFolgen,
  type Sitzung,
  type StammdatenFeld,
} from '@/domain/types';
import { fehler, geraetImBereich, neuesEreignis, type DienstErgebnis } from './dienste-basis';
import { RepositoryFehler } from './repo/supabase/mapping';
import type { Repository } from './repo/types';

export const INVENTARNUMMER_VERGEBEN = 'Diese Inventarnummer gibt es schon.';
export const KEINE_AENDERUNG = 'Keine Änderung.';
export const NICHT_AUSGEMUSTERT = 'Das Gerät ist nicht ausgemustert.';
export const FOLGE_ZUORDNUNG = 'Die Zuordnung zu einer Person wird gelöst.';
export const FOLGE_UEBERNAHME = 'Die Übernahme durch eine Person wird beendet.';
export const AUFBEWAHRUNG_JAHRE_FEHLER = 'Bitte 1 bis 30 Jahre angeben.';

async function ladeGeraetImBereich(sitzung: Sitzung, repo: Repository, geraetId: Id): Promise<Geraet | null> {
  const geraet = await repo.holeGeraet(geraetId);
  return geraet && geraetImBereich(sitzung, geraet) ? geraet : null;
}

async function hatOffeneUebernahme(sitzung: Sitzung, repo: Repository, geraetId: Id): Promise<boolean> {
  return (await repo.listeOffeneUebernahmen(sitzung.organisation.id, geraetId)).some((u) => u.geraetId === geraetId && u.bis === null);
}

/** Folgen des Ausmusterns für den Dialog (F-79), ohne Namen. */
export async function ausmusterungsFolgen(sitzung: Sitzung, repo: Repository, geraet: Geraet): Promise<LebenszyklusFolgen> {
  const org = sitzung.organisation.id;
  const [offen, maengel, anlaesse, nachweise] = await Promise.all([
    hatOffeneUebernahme(sitzung, repo, geraet.id),
    repo.listeMaengel(org),
    repo.listeAnlaesse(org),
    repo.listeNachweise(org),
  ]);
  return lebenszyklusFolgen(geraet, offen, { art: 'ausmustern' }, {
    offeneMaengel: maengel.filter((m) => m.geraetId === geraet.id && istMangelOffen(m)).length,
    offeneAnlaesse: anlaesse.filter((a) => a.geraetId === geraet.id && anlassErledigtDurch(a, nachweise).offen).length,
  });
}

/**
 * F-79: geraet.bearbeiten + Geltungsbereich, aus in_betrieb/ausser_betrieb. Eine Transaktion: Status, Zeitpunkt, Grund,
 * Zuordnung lösen (zuordnung_geaendert), offene Übernahme 'beendet_verwaltung', betriebsstatus_geaendert mit Booleans.
 * Nichts wird gelöscht; offene Mängel und Anlässe bleiben (Q-99).
 */
export async function geraetAusmustern(
  sitzung: Sitzung,
  repo: Repository,
  e: AusmusternEingabe,
  jetzt: Date,
): Promise<DienstErgebnis<{ geraetId: Id }>> {
  if (!can(sitzung.rolle, 'geraet.bearbeiten')) return fehler('Keine Berechtigung, Geräte auszumustern.');
  const geraet = await ladeGeraetImBereich(sitzung, repo, e.geraetId);
  if (!geraet) return fehler('Gerät nicht gefunden.');
  const gesperrt = ausgemustertSperre(geraet);
  if (gesperrt) return fehler(gesperrt);
  if (e.bestaetigt !== true) return fehler('Bitte bestätigen.', 'bestaetigt');
  const begruendung = e.begruendung.trim();
  if (begruendung.length < 10) return fehler('Mindestens 10 Zeichen', 'begruendung');
  if (begruendung.length > 500) return fehler('Höchstens 500 Zeichen', 'begruendung');

  const uebernahmeBeendet = await hatOffeneUebernahme(sitzung, repo, geraet.id);
  const zuordnungGeloest = geraet.zugeordnetAn !== null;
  const ereignisse: Ereignis[] = [];
  if (zuordnungGeloest) ereignisse.push(neuesEreignis(sitzung, geraet.id, 'zuordnung_geaendert', { zugeordnet: false }, jetzt));
  ereignisse.push(
    neuesEreignis(
      sitzung,
      geraet.id,
      'betriebsstatus_geaendert',
      { alt: geraet.betriebsstatus, neu: 'ausgemustert', begruendung, zuordnungGeloest, uebernahmeBeendet },
      jetzt,
    ),
  );
  await repo.ausmustern({ geraetId: geraet.id, grund: begruendung, jetzt: jetzt.toISOString(), ereignisse });
  return { ok: true, geraetId: geraet.id };
}

/** F-81 (Q-98): nur ADM; Ergebnis immer 'ausser_betrieb'; Zuordnung/Übernahme werden nicht wiederhergestellt. */
export async function geraetReaktivieren(
  sitzung: Sitzung,
  repo: Repository,
  e: ReaktivierenEingabe,
  jetzt: Date,
): Promise<DienstErgebnis<{ geraetId: Id }>> {
  if (!can(sitzung.rolle, 'geraet.reaktivieren')) return fehler('Keine Berechtigung, Ausmusterungen zurückzunehmen.');
  const geraet = await ladeGeraetImBereich(sitzung, repo, e.geraetId);
  if (!geraet) return fehler('Gerät nicht gefunden.');
  if (geraet.betriebsstatus !== 'ausgemustert') return fehler(NICHT_AUSGEMUSTERT);
  const begruendung = e.begruendung.trim();
  if (begruendung.length < 10) return fehler('Mindestens 10 Zeichen', 'begruendung');
  await repo.reaktivieren({
    geraetId: geraet.id,
    grund: begruendung,
    ereignis: neuesEreignis(
      sitzung,
      geraet.id,
      'betriebsstatus_geaendert',
      { alt: 'ausgemustert', neu: 'ausser_betrieb', begruendung, zuordnungGeloest: false, uebernahmeBeendet: false },
      jetzt,
    ),
  });
  return { ok: true, geraetId: geraet.id };
}

/**
 * F-83: geraet.bearbeiten + Geltungsbereich, nicht ausgemustert. Nur geänderte Felder; Inventarnummer eindeutig
 * (normalisiert, ohne Daten des anderen Geräts); Folgen eines Kategoriewechsels nur mit folgenBestaetigt.
 * etikettHinweis bei geänderter Bezeichnung oder Inventarnummer.
 */
export async function stammdatenSpeichern(
  sitzung: Sitzung,
  repo: Repository,
  e: StammdatenEingabe,
  jetzt: Date,
): Promise<DienstErgebnis<{ geraetId: Id; etikettHinweis: boolean }>> {
  if (!can(sitzung.rolle, 'geraet.bearbeiten')) return fehler('Keine Berechtigung, Geräte zu bearbeiten.');
  const geraet = await ladeGeraetImBereich(sitzung, repo, e.geraetId);
  if (!geraet) return fehler('Gerät nicht gefunden.');
  const gesperrt = ausgemustertSperre(geraet);
  if (gesperrt) return fehler(gesperrt);

  const werte: Record<StammdatenFeld, string | number | null> = {
    bezeichnung: e.bezeichnung,
    inventarnummer: e.inventarnummer,
    hersteller: e.hersteller,
    typ: e.typ,
    seriennummer: e.seriennummer,
    baujahr: e.baujahr,
    einsatzort: e.einsatzort === '' ? null : e.einsatzort,
    kategorie: e.kategorie,
  };
  let aenderungen;
  try {
    aenderungen = stammdatenAenderungen(geraet, werte);
  } catch (f) {
    return fehler(f instanceof Error ? f.message : 'Ungültiges Baujahr.', 'baujahr');
  }
  if (aenderungen.length === 0) return fehler(KEINE_AENDERUNG);
  // Normalisierte Werte speichern (getrimmt, leer = null), unveränderte Felder wie bisher
  for (const a of aenderungen) werte[a.feld] = a.neu;
  for (const f of Object.keys(werte) as StammdatenFeld[]) {
    if (!aenderungen.some((a) => a.feld === f)) werte[f] = geraet[f];
  }

  const inventar = aenderungen.find((a) => a.feld === 'inventarnummer');
  if (inventar && typeof inventar.neu === 'string') {
    const neu = normalisiereNummer(inventar.neu);
    const alt = geraet.inventarnummer === null ? '' : normalisiereNummer(geraet.inventarnummer);
    if (neu !== '' && neu !== alt) {
      const bestand = await repo.importDubletten(sitzung.organisation.id, [inventar.neu], []);
      if (bestand.inventarnummern.some((t) => t.wert === neu && t.geraetId !== geraet.id)) {
        return fehler(INVENTARNUMMER_VERGEBEN, 'inventarnummer');
      }
    }
  }

  const kategorie = aenderungen.find((a) => a.feld === 'kategorie');
  const offen = kategorie ? await hatOffeneUebernahme(sitzung, repo, geraet.id) : false;
  const folgen = kategorie
    ? lebenszyklusFolgen(geraet, offen, { art: 'kategorie', neu: e.kategorie }, { offeneMaengel: 0, offeneAnlaesse: 0 })
    : { zuordnungLoesen: false, uebernahmeBeenden: false, offeneMaengel: 0, offeneAnlaesse: 0 };
  if (folgenBrauchenBestaetigung(folgen) && e.folgenBestaetigt !== true) {
    const saetze = [folgen.zuordnungLoesen ? FOLGE_ZUORDNUNG : null, folgen.uebernahmeBeenden ? FOLGE_UEBERNAHME : null].filter(
      (x): x is string => x !== null,
    );
    return fehler(saetze.join(' '), 'folgenBestaetigt');
  }

  const ereignisse: Ereignis[] = [];
  if (folgen.zuordnungLoesen) ereignisse.push(neuesEreignis(sitzung, geraet.id, 'zuordnung_geaendert', { zugeordnet: false }, jetzt));
  ereignisse.push(
    neuesEreignis(
      sitzung,
      geraet.id,
      'stammdaten_geaendert',
      { aenderungen, zuordnungGeloest: folgen.zuordnungLoesen, uebernahmeBeendet: folgen.uebernahmeBeenden },
      jetzt,
    ),
  );
  try {
    await repo.speichereStammdaten({
      geraetId: geraet.id,
      werte,
      folgenBestaetigt: e.folgenBestaetigt === true,
      jetzt: jetzt.toISOString(),
      ereignisse,
    });
  } catch (f) {
    // Supabase: die RPC prüft Dublette und Folgen erneut (Rennen mit parallelen Änderungen) → Feldfehler wie oben
    if (f instanceof RepositoryFehler && f.code === '23505') return fehler(INVENTARNUMMER_VERGEBEN, 'inventarnummer');
    if (f instanceof RepositoryFehler && f.code === '22023') return fehler('Bitte die Folgen bestätigen.', 'folgenBestaetigt');
    throw f;
  }
  return {
    ok: true,
    geraetId: geraet.id,
    etikettHinweis: aenderungen.some((a) => a.feld === 'bezeichnung' || a.feld === 'inventarnummer'),
  };
}

/** F-82: aufbewahrung.einstellen; fehlt die Zeile → unbegrenzt. Ohne Recht: Fehler (data.ts prüft vorher mit notFound()). */
export async function holeAufbewahrung(sitzung: Sitzung, repo: Repository): Promise<AufbewahrungEinstellung> {
  if (!can(sitzung.rolle, 'aufbewahrung.einstellen')) throw new Error('Keine Berechtigung.');
  return repo.holeAufbewahrung(sitzung.organisation.id);
}

/** F-82: nur ADM; null = unbegrenzt, sonst 1–30 Jahre. Jede Änderung erzeugt aufbewahrung_eingestellt (alt, neu);
 *  unveränderter Wert → ok ohne Ereignis. */
export async function aufbewahrungSetzen(
  sitzung: Sitzung,
  repo: Repository,
  jahre: number | null,
  jetzt: Date,
): Promise<DienstErgebnis<AufbewahrungEinstellung>> {
  if (!can(sitzung.rolle, 'aufbewahrung.einstellen')) return fehler('Keine Berechtigung, die Aufbewahrung einzustellen.');
  if (jahre !== null && (!Number.isInteger(jahre) || jahre < 1 || jahre > AUFBEWAHRUNG_MAX_JAHRE)) {
    return fehler(AUFBEWAHRUNG_JAHRE_FEHLER, 'jahre');
  }
  const org = sitzung.organisation.id;
  const alt = await repo.holeAufbewahrung(org);
  if (alt.jahre === jahre) return { ok: true, ...alt };
  const neu = await repo.speichereAufbewahrung(
    org,
    jahre,
    neuesEreignis(sitzung, null, 'aufbewahrung_eingestellt', { alt: alt.jahre, neu: jahre }, jetzt),
  );
  return { ok: true, ...neu };
}
