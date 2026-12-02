// Export zum Stichtag (BE-45, §17.10, F-66–F-73). Ohne Next-Abhängigkeit; testbar mit dem Demo-Repository.
// Exporte werden nie gespeichert (P-13); jeder Export erzeugt genau ein Ereignis export_erstellt (F-71).
import { addMonate } from '@/domain/datum';
import {
  EXPORT_BEREICH_FREMD,
  EXPORT_STICHTAG_UNGUELTIG,
  EXPORT_XLSX_ZU_GROSS,
  exportBerichtZuGross,
  pruefartZeilen,
} from '@/domain/export';
import { can, darfExportBereiche, imGeltungsbereich } from '@/domain/rechte';
import { exportAuswahlSchema } from '@/domain/schemas';
import { alsStichtagNachweis, standZumStichtag, stichtagGueltig } from '@/domain/stichtag';
import {
  EXPORT_BERICHT_MAX_ZEILEN,
  EXPORT_MAX_JAHRE_ZURUECK,
  EXPORT_XLSX_MAX_ZEILEN,
  EXPORT_ZIP_MAX_BYTES,
  EXPORT_ZIP_MAX_DATEIEN,
  FRIST_STATUS,
  type ExportAuswahl,
  type ExportErgebnis,
  type ExportFormat,
  type ExportKontext,
  type ExportStand,
  type FristStatus,
  type Id,
  type IsoDate,
  type Sitzung,
  type StichtagGeraet,
  type StichtagNachweis,
} from '@/domain/types';
import { listeBereiche } from './dienste';
import { neuesEreignis, type Zeit } from './dienste-basis';
import type { ExportProtokollDaten, Repository } from './repo/types';

export const EXPORT_KEIN_RECHT = 'Keine Berechtigung für den Export.';
export const EXPORT_PARAMETER_UNGUELTIG = 'Bitte die Auswahl prüfen.';
const VON_ZU_ALT = 'Das Startdatum darf höchstens 10 Jahre vor dem Stichtag liegen.';

/** Fehler des Repositorys bei fehlendem Recht (Supabase: RPC/RLS mit SQLSTATE 42501). */
/** Rechtefehler aus Demo (ExportRechteFehler) oder Supabase (RepositoryFehler mit SQLSTATE 42501). */
function istRechteFehler(e: unknown): boolean {
  if (e instanceof ExportRechteFehler) return true;
  return e instanceof Error && (e as { code?: unknown }).code === '42501';
}

export class ExportRechteFehler extends Error {
  constructor() {
    super('export: keine Berechtigung');
    this.name = 'ExportRechteFehler';
  }
}

type Roh = Record<string, string | string[] | undefined> | URLSearchParams;

function alsObjekt(roh: unknown): Record<string, unknown> {
  if (roh instanceof URLSearchParams) {
    const o: Record<string, unknown> = {};
    for (const schluessel of new Set(roh.keys())) {
      const werte = roh.getAll(schluessel);
      o[schluessel] = schluessel === 'bereich' ? werte : werte[0];
    }
    return o;
  }
  if (typeof roh === 'object' && roh !== null) return { ...(roh as Record<string, unknown>) };
  return {};
}

const fehlschlag = (meldung: string, feldfehler: Record<string, string> = {}): { ok: false; meldung: string; feldfehler: Record<string, string> } => ({
  ok: false,
  meldung,
  feldfehler,
});

/** F-66, F-67, F-72: Auswahl aus GET-Parametern (Seite/Routen). Stichtag Default heute; VER nur eigene Bereiche. */
export async function pruefeExportAuswahl(
  sitzung: Sitzung,
  repo: Repository,
  roh: unknown,
  heute: IsoDate,
): Promise<ExportErgebnis<ExportAuswahl>> {
  if (!can(sitzung.rolle, 'export.erstellen')) return fehlschlag(EXPORT_KEIN_RECHT);
  const objekt = alsObjekt(roh as Roh);
  const stichtagRoh = objekt.stichtag;
  if (stichtagRoh === undefined || (typeof stichtagRoh === 'string' && stichtagRoh.trim() === '')) objekt.stichtag = heute;
  if (Array.isArray(objekt.stichtag)) objekt.stichtag = objekt.stichtag[0];

  const geparst = exportAuswahlSchema.safeParse(objekt);
  if (!geparst.success) {
    const feldfehler: Record<string, string> = {};
    for (const issue of geparst.error.issues) {
      const feld = String(issue.path[0] ?? 'auswahl');
      const ziel = feld === 'bereich' ? 'bereichIds' : feld;
      feldfehler[ziel] ??= feld === 'stichtag' || feld === 'von' ? (feld === 'von' && issue.message.startsWith('Bitte') ? issue.message : EXPORT_STICHTAG_UNGUELTIG) : issue.message;
    }
    return fehlschlag(EXPORT_PARAMETER_UNGUELTIG, feldfehler);
  }
  const e = geparst.data;
  const gueltig = stichtagGueltig(e.stichtag, heute);
  if (!gueltig.ok) return fehlschlag(gueltig.fehler, { stichtag: gueltig.fehler });
  if (e.nachweise === 'zeitraum' && e.von !== undefined && e.von < addMonate(e.stichtag, -12 * EXPORT_MAX_JAHRE_ZURUECK)) {
    return fehlschlag(VON_ZU_ALT, { von: VON_ZU_ALT });
  }

  const bereichIds = [...new Set(e.bereich)];
  if (bereichIds.length > 0) {
    const eigene = new Set((await repo.listeBereiche(sitzung.organisation.id)).map((b) => b.id));
    if (!darfExportBereiche(sitzung, bereichIds) || bereichIds.some((id) => !eigene.has(id))) {
      return fehlschlag(EXPORT_BEREICH_FREMD, { bereichIds: EXPORT_BEREICH_FREMD });
    }
  }
  return {
    ok: true,
    wert: {
      stichtag: e.stichtag,
      bereichIds,
      mitAusgemusterten: e.ausgemustert === '1',
      nachweise: e.nachweise === 'zeitraum' ? { umfang: 'zeitraum', von: e.von as IsoDate } : { umfang: 'letzte' },
    },
  };
}

/** Kontext der Export-Seite: Grenzen, Stichtag-Bereich, Bereiche im Geltungsbereich. */
export async function holeExportKontext(sitzung: Sitzung, repo: Repository, heute: IsoDate): Promise<ExportKontext> {
  return {
    heute,
    minStichtag: addMonate(heute, -12 * EXPORT_MAX_JAHRE_ZURUECK),
    bereiche: can(sitzung.rolle, 'export.erstellen') ? await listeBereiche(sitzung, repo) : [],
    grenzen: {
      xlsxZeilen: EXPORT_XLSX_MAX_ZEILEN,
      berichtZeilen: EXPORT_BERICHT_MAX_ZEILEN,
      zipDateien: EXPORT_ZIP_MAX_DATEIEN,
      zipBytes: EXPORT_ZIP_MAX_BYTES,
    },
  };
}

function vergleicheGeraete(a: StichtagGeraet, b: StichtagGeraet): number {
  const inv = (g: StichtagGeraet) => g.inventarnummer ?? '￿';
  return (
    a.bereichName.localeCompare(b.bereichName, 'de') ||
    inv(a).localeCompare(inv(b), 'de', { numeric: true }) ||
    a.bezeichnung.localeCompare(b.bezeichnung, 'de') ||
    a.geraetId.localeCompare(b.geraetId)
  );
}

/**
 * F-66/F-67: Rohdaten → je Gerät standZumStichtag → Filter (angelegt, ausgemustert) → Zähler.
 * Grenzen (F-69, F-72): xlsx/zip > EXPORT_XLSX_MAX_ZEILEN, bericht > EXPORT_BERICHT_MAX_ZEILEN Prüfart-Zeilen.
 */
export async function erstelleExportStand(
  sitzung: Sitzung,
  repo: Repository,
  auswahl: ExportAuswahl,
  format: ExportFormat,
  zeit: Zeit,
): Promise<ExportErgebnis<{ stand: ExportStand; alleNachweise: StichtagNachweis[] }>> {
  if (!can(sitzung.rolle, 'export.erstellen') || !darfExportBereiche(sitzung, auswahl.bereichIds)) return fehlschlag(EXPORT_KEIN_RECHT);
  const org = sitzung.organisation.id;
  const auswahlIds: Id[] | null =
    auswahl.bereichIds.length > 0 ? auswahl.bereichIds : sitzung.rolle === 'verantwortlicher' ? [...sitzung.bereichIds] : null;
  let roh: Awaited<ReturnType<Repository['holeExportRohdaten']>>;
  try {
    roh = await repo.holeExportRohdaten(org, auswahlIds);
  } catch (e) {
    if (istRechteFehler(e)) return fehlschlag(EXPORT_KEIN_RECHT);
    throw e;
  }

  const imGeltungsbereichUndAuswahl = (bereichId: Id) =>
    imGeltungsbereich(sitzung, { bereichId, zugewiesenePrueferIds: [] }) && (auswahlIds === null || auswahlIds.includes(bereichId));
  const gruppen = [...new Map(roh.katalog.map((k) => [k.geraetegruppe, { schluessel: k.geraetegruppe, label: k.geraetegruppeLabel }])).values()];

  const geraete: StichtagGeraet[] = [];
  const pruefartIds = new Set<Id>();
  for (const g of roh.geraete) {
    if (g.organisationId !== org || !imGeltungsbereichUndAuswahl(g.bereichId)) continue;
    const s = standZumStichtag(
      {
        geraet: g,
        pruefarten: roh.pruefarten.filter((p) => p.geraetId === g.id),
        nachweise: roh.nachweise.filter((n) => n.geraetId === g.id),
        anlaesse: roh.anlaesse.filter((a) => a.geraetId === g.id),
        maengel: roh.maengel.filter((m) => m.geraetId === g.id),
        ereignisse: roh.ereignisse.filter((x) => x.geraetId === g.id),
        bereiche: roh.bereiche,
        katalog: roh.katalog,
        gruppen,
        namen: roh.namen,
        aufbewahrungJahre: roh.aufbewahrungJahre,
      },
      auswahl.stichtag,
    );
    if (s === null) continue;
    if (s.betriebsstatus === 'ausgemustert' && !auswahl.mitAusgemusterten) continue;
    geraete.push(s);
    for (const p of s.pruefarten) pruefartIds.add(p.pruefartId);
  }
  geraete.sort(vergleicheGeraete);

  const zeilen = pruefartZeilen({ geraete });
  if (format === 'bericht' && zeilen > EXPORT_BERICHT_MAX_ZEILEN) {
    const meldung = exportBerichtZuGross(zeilen);
    return fehlschlag(meldung, { bereichIds: meldung });
  }
  if (format !== 'bericht' && zeilen > EXPORT_XLSX_MAX_ZEILEN) {
    const meldung = `${EXPORT_XLSX_ZU_GROSS} (${zeilen} Zeilen, höchstens ${EXPORT_XLSX_MAX_ZEILEN})`;
    return fehlschlag(meldung, { bereichIds: EXPORT_XLSX_ZU_GROSS });
  }

  const zaehler = Object.fromEntries(FRIST_STATUS.map((s) => [s, 0])) as Record<FristStatus, number>;
  for (const g of geraete) zaehler[g.gesamtStatus] += 1;
  const bereichIds = auswahlIds ?? roh.bereiche.filter((b) => imGeltungsbereich(sitzung, { bereichId: b.id, zugewiesenePrueferIds: [] })).map((b) => b.id);
  const bereiche = roh.bereiche
    .filter((b) => b.organisationId === org && bereichIds.includes(b.id))
    .map((b) => ({ id: b.id, name: b.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));

  const stand: ExportStand = {
    organisation: { name: roh.organisation.name, bg: roh.organisation.bg },
    auswahl,
    heute: zeit.heute,
    erstelltAm: zeit.jetzt.toISOString(),
    erstelltVonName: sitzung.benutzer.name,
    bereiche,
    rekonstruiert: auswahl.stichtag < zeit.heute,
    geraete,
    zaehler: {
      ...zaehler,
      ausgemustert: geraete.filter((g) => g.betriebsstatus === 'ausgemustert').length,
      offeneMaengel: geraete.reduce((n, g) => n + g.offeneMaengel.length, 0),
      gefaehrlich: geraete.reduce((n, g) => n + g.offeneMaengel.filter((m) => m.schwere === 'gefaehrlich').length, 0),
    },
    katalogEntwuerfe: geraete.reduce((n, g) => n + g.pruefarten.filter((p) => p.katalogEntwurf).length, 0),
    aufbewahrungJahre: roh.aufbewahrungJahre,
  };
  const alleNachweise = roh.nachweise.filter((n) => pruefartIds.has(n.geraetPruefartId)).map(alsStichtagNachweis);
  return { ok: true, wert: { stand, alleNachweise } };
}

/** F-71: Ereignis export_erstellt (geraetId null). Supabase: RPC export_protokollieren; 42501 → Rechtefehler. */
export async function protokolliereExport(
  sitzung: Sitzung,
  repo: Repository,
  stand: ExportStand,
  format: ExportFormat,
  nachweise: number,
  jetzt: Date,
): Promise<ExportErgebnis<null>> {
  const daten: ExportProtokollDaten = {
    format,
    stichtag: stand.auswahl.stichtag,
    bereichIds: [...stand.auswahl.bereichIds],
    geraete: stand.geraete.length,
    pruefarten: stand.geraete.reduce((n, g) => n + g.pruefarten.length, 0),
    nachweise: format === 'zip' ? nachweise : 0,
    mitAusgemusterten: stand.auswahl.mitAusgemusterten,
  };
  try {
    await repo.protokolliereExport(sitzung.organisation.id, daten, neuesEreignis(sitzung, null, 'export_erstellt', { ...daten }, jetzt));
  } catch (e) {
    if (istRechteFehler(e)) return fehlschlag(EXPORT_KEIN_RECHT);
    throw e;
  }
  return { ok: true, wert: null };
}
