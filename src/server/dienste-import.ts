// Dienste Import I4a (BE-33, §13.9, F-49–F-57): Datei lesen, Vorschau prüfen, atomar übernehmen, Protokoll.
// Muster wie die übrigen Dienste: expliziter Kontext (sitzung, repo, heute), Recht und Geltungsbereich werden hier geprüft.
// Die Originaldatei wird nie gespeichert oder geloggt (F-50); nur Name, Typ, Größe und SHA-256 gehen ins Protokoll.
import { randomUUID } from 'node:crypto';
import { dublettenWerte, importAnlagen, pruefeImport, spaltenVorschlag, type ImportBestand } from '@/domain/import';
import { can, darfImportSehen, imGeltungsbereich } from '@/domain/rechte';
import type {
  Bereich,
  GeraetImport,
  Id,
  ImportDateiState,
  ImportEntwurf,
  ImportKontext,
  ImportProtokoll,
  ImportVorschau,
  ImportVorschauState,
  IsoDate,
  Sitzung,
} from '@/domain/types';
import { heuteBerlin } from '@/domain/datum';
import { listeGeraetegruppen } from './dienste';
import { holeKiStatus } from './dienste-ki';
import { BEISPIEL_CSV, BEISPIEL_DATEINAME } from './import/beispiel';
import { leseImportDatei, type HochgeladeneDatei } from './import/datei';
import { importSchluessel, signiereTabelle, tabelleGueltig } from './import/signatur';
import { RepositoryFehler } from './repo/supabase/mapping';
import type { Repository } from './repo/types';

export const IMPORT_MELDUNG = {
  keinRecht: 'Keine Berechtigung für den Import.',
  nichtEingerichtet: 'Import ist nicht eingerichtet.',
  veraendert: 'Die Importdaten wurden verändert. Bitte Datei neu hochladen.',
  ohneBezeichnung: 'Bitte die Spalte für „Bezeichnung“ zuordnen.',
  nurDemo: 'Die Beispieldatei gibt es nur im Demo-Modus.',
} as const;

const ziel = (bereichId: Id) => ({ bereichId, zugewiesenePrueferIds: [] as Id[] });

/** Bereiche, in denen die Sitzung Geräte anlegen darf (ADM alle, VER eigene), alphabetisch. */
function erlaubteBereiche(sitzung: Sitzung, alle: readonly Bereich[]): Bereich[] {
  if (!can(sitzung.rolle, 'geraet.importieren')) return [];
  return alle.filter((b) => imGeltungsbereich(sitzung, ziel(b.id))).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** I4b: ki = Status der Organisation (null, wenn kiModus() === null); KI-Elemente nur bei ki.verfuegbar (F-58). */
export async function holeImportKontext(
  sitzung: Sitzung,
  repo: Repository,
  demo: boolean,
  heute: IsoDate = heuteBerlin(),
): Promise<ImportKontext> {
  if (!can(sitzung.rolle, 'geraet.importieren')) return { eingerichtet: false, bereiche: [], gruppen: [], beispielVerfuegbar: false, ki: null };
  const [bereiche, gruppen, ki] = await Promise.all([
    repo.listeBereiche(sitzung.organisation.id),
    listeGeraetegruppen(repo),
    holeKiStatus(sitzung, repo, heute),
  ]);
  return {
    eingerichtet: importSchluessel() !== null,
    bereiche: erlaubteBereiche(sitzung, bereiche),
    gruppen,
    beispielVerfuegbar: demo,
    ki,
  };
}

/** F-50/F-51: Datei lesen, signieren, Spaltenvorschlag. Fehler beim Lesen stehen am Feld „datei“. */
export async function liesImportDatei(
  sitzung: Sitzung,
  datei: HochgeladeneDatei,
  opt: { blatt: string | null; kopfzeile: number | null },
): Promise<ImportDateiState> {
  if (!can(sitzung.rolle, 'geraet.importieren')) return { status: 'fehler', meldung: IMPORT_MELDUNG.keinRecht };
  if (importSchluessel() === null) return { status: 'fehler', meldung: IMPORT_MELDUNG.nichtEingerichtet };
  const ergebnis = await leseImportDatei(datei, opt);
  if (!ergebnis.ok) return { status: 'fehler', meldung: ergebnis.fehler, feldfehler: { datei: [ergebnis.fehler] } };
  const tabelle = signiereTabelle(ergebnis.tabelle, sitzung.organisation.id);
  return { status: 'ok', tabelle, zuordnung: spaltenVorschlag(tabelle.spalten) };
}

/** F-57: eingebaute Beispieldatei wie eine hochgeladene Datei (nur Demo-Modus). */
export async function liesBeispielDatei(
  sitzung: Sitzung,
  demo: boolean,
  opt: { blatt: string | null; kopfzeile: number | null } = { blatt: null, kopfzeile: null },
): Promise<ImportDateiState> {
  if (!can(sitzung.rolle, 'geraet.importieren')) return { status: 'fehler', meldung: IMPORT_MELDUNG.keinRecht };
  if (!demo) return { status: 'fehler', meldung: IMPORT_MELDUNG.nurDemo };
  const inhalt = new TextEncoder().encode(BEISPIEL_CSV);
  return liesImportDatei(sitzung, { name: BEISPIEL_DATEINAME, groesse: inhalt.byteLength, inhalt }, opt);
}

/** Bestand für die Dublettenprüfung; geraetId nur im Geltungsbereich der Sitzung (F-53), sonst null. */
async function ladeBestand(sitzung: Sitzung, repo: Repository, entwurf: ImportEntwurf): Promise<ImportBestand> {
  const werte = dublettenWerte(entwurf);
  if (werte.inventarnummern.length === 0 && werte.seriennummern.length === 0) return { inventarnummern: [], seriennummern: [] };
  const bestand = await repo.importDubletten(sitzung.organisation.id, werte.inventarnummern, werte.seriennummern);
  const mitId = [...bestand.inventarnummern, ...bestand.seriennummern].some((d) => d.geraetId !== null);
  const sichtbar = new Set<Id>();
  if (mitId) {
    for (const g of await repo.listeGeraete(sitzung.organisation.id)) {
      if (imGeltungsbereich(sitzung, ziel(g.bereichId))) sichtbar.add(g.id);
    }
  }
  const maske = (d: { wert: string; geraetId: Id | null }) => ({ wert: d.wert, geraetId: d.geraetId !== null && sichtbar.has(d.geraetId) ? d.geraetId : null });
  return { inventarnummern: bestand.inventarnummern.map(maske), seriennummern: bestand.seriennummern.map(maske) };
}

type Vorpruefung = { ok: true; vorschau: ImportVorschau } | { ok: false; state: ImportVorschauState };

async function erstelleVorschau(sitzung: Sitzung, repo: Repository, entwurf: ImportEntwurf, heute: IsoDate): Promise<Vorpruefung> {
  if (!can(sitzung.rolle, 'geraet.importieren')) return { ok: false, state: { status: 'fehler', meldung: IMPORT_MELDUNG.keinRecht } };
  if (importSchluessel() === null) return { ok: false, state: { status: 'fehler', meldung: IMPORT_MELDUNG.nichtEingerichtet } };
  if (!tabelleGueltig(entwurf.tabelle, sitzung.organisation.id)) return { ok: false, state: { status: 'fehler', meldung: IMPORT_MELDUNG.veraendert } };
  if (entwurf.zuordnung.bezeichnung === undefined) {
    return { ok: false, state: { status: 'fehler', meldung: IMPORT_MELDUNG.ohneBezeichnung, feldfehler: { bezeichnung: [IMPORT_MELDUNG.ohneBezeichnung] } } };
  }
  const org = sitzung.organisation.id;
  const [alleBereiche, gruppen, bestand] = await Promise.all([
    repo.listeBereiche(org),
    listeGeraetegruppen(repo),
    ladeBestand(sitzung, repo, entwurf),
  ]);
  const vorschau = pruefeImport(entwurf, {
    heute,
    alleBereiche,
    erlaubteBereichIds: erlaubteBereiche(sitzung, alleBereiche).map((b) => b.id),
    gruppen,
    bestand,
  });
  return { ok: true, vorschau };
}

/** F-52/F-53: Signatur prüfen, Kontext laden, deterministisch prüfen. Speichert nichts. */
export async function pruefeImportEntwurf(
  sitzung: Sitzung,
  repo: Repository,
  entwurf: ImportEntwurf,
  heute: IsoDate,
): Promise<ImportVorschauState> {
  const v = await erstelleVorschau(sitzung, repo, entwurf, heute);
  return v.ok ? { status: 'ok', vorschau: v.vorschau } : v.state;
}

/** Fehler aus der atomaren Übernahme, die eine Zeile nennen (RPC „Zeile n: …“ bzw. Demo-Repository). */
function uebernahmeFehlerText(e: unknown): string | null {
  if (e instanceof RepositoryFehler) return e.meldung;
  if (e instanceof Error && /^Zeile \d+: /.test(e.message)) return e.message;
  return null;
}

/** F-54: neu prüfen, nur gewählte fehlerfreie Zeilen, atomar anlegen. Bei Fehler nichts gespeichert, neue Vorschau. */
export async function uebernimmImport(
  sitzung: Sitzung,
  repo: Repository,
  entwurf: ImportEntwurf,
  zeilen: number[],
  heute: IsoDate,
): Promise<ImportVorschauState & { importId?: Id }> {
  const v = await erstelleVorschau(sitzung, repo, entwurf, heute);
  if (!v.ok) return v.state;
  const auswahl = importAnlagen(v.vorschau, zeilen);
  if (!auswahl.ok) {
    return { status: 'fehler', meldung: `Nichts angelegt. ${auswahl.fehler}`, vorschau: v.vorschau };
  }
  const t = entwurf.tabelle;
  const imp: Omit<GeraetImport, 'erstelltVonName' | 'erstelltAm'> = {
    id: randomUUID(),
    organisationId: sitzung.organisation.id,
    quelle: t.quelle,
    dateiname: t.dateiname,
    dateiTyp: t.dateiTyp,
    dateiGroesse: t.dateiGroesse,
    dateiSha256: t.dateiSha256,
    zeilenGesamt: t.zeilen.length,
    angelegt: auswahl.anlagen.length,
    erstelltVon: sitzung.benutzer.id,
    kiModell: t.quelle === 'datei' ? null : (t.ki?.modell ?? null), // I4b (F-65): Modell bei KI-Quelle
  };
  try {
    const importId = await repo.geraeteImportieren(imp, auswahl.anlagen);
    const n = auswahl.anlagen.length;
    return { status: 'ok', meldung: n === 1 ? '1 Gerät angelegt.' : `${n} Geräte angelegt.`, importId, id: importId };
  } catch (e) {
    const text = uebernahmeFehlerText(e);
    if (text === null) throw e;
    // Bestand kann sich geändert haben: neue Vorschau mitgeben (F-53, F-54)
    const neu = await erstelleVorschau(sitzung, repo, entwurf, heute);
    return { status: 'fehler', meldung: `Nichts angelegt. ${text}`, ...(neu.ok ? { vorschau: neu.vorschau } : {}) };
  }
}

/** F-56: ADM alle der Organisation, VER nur eigene; neueste zuerst. Andere Rollen: []. */
export async function listeImporte(sitzung: Sitzung, repo: Repository): Promise<GeraetImport[]> {
  if (!can(sitzung.rolle, 'geraet.importieren')) return [];
  const nurVon = sitzung.rolle === 'admin' ? null : sitzung.benutzer.id;
  const importe = await repo.listeImporte(sitzung.organisation.id, nurVon);
  return importe.filter((i) => i.organisationId === sitzung.organisation.id && darfImportSehen(sitzung, i));
}

/** null, wenn nicht vorhanden, andere Organisation oder !darfImportSehen. Geräte nur im Geltungsbereich. */
export async function holeImportProtokoll(sitzung: Sitzung, repo: Repository, id: Id): Promise<ImportProtokoll | null> {
  if (!can(sitzung.rolle, 'geraet.importieren')) return null;
  const imp = await repo.holeImport(id);
  if (!imp || imp.organisationId !== sitzung.organisation.id || !darfImportSehen(sitzung, imp)) return null;
  const [geraete, bereiche] = await Promise.all([repo.listeGeraeteVonImport(id), repo.listeBereiche(sitzung.organisation.id)]);
  const bereichName = new Map(bereiche.map((b) => [b.id, b.name] as const));
  return {
    import: imp,
    geraete: geraete
      .filter((g) => g.organisationId === sitzung.organisation.id && imGeltungsbereich(sitzung, ziel(g.bereichId)))
      .sort((a, b) => (a.inventarnummer ?? '').localeCompare(b.inventarnummer ?? '', 'de') || a.bezeichnung.localeCompare(b.bezeichnung, 'de'))
      .map((g) => ({ id: g.id, bezeichnung: g.bezeichnung, inventarnummer: g.inventarnummer, bereichName: bereichName.get(g.bereichId) ?? '' })),
  };
}
