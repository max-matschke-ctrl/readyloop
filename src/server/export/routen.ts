// Routen-Logik Export (BE-45, §17.10/§17.11): GET /api/export/xlsx und GET /api/export/manifest.
// Ohne Sitzung/Recht oder mit fremdem Bereich → 404; ungültige Parameter → 400 { feldfehler } ohne interne Details;
// Grenzen → 422 { meldung, feldfehler }. Jede ausgelieferte Datei ist protokolliert (F-71), außer xlsx mit zip=1 und
// gültigem Token aus dem Manifest (zip-token.ts: Organisation, Benutzer, Auswahl, 15 Minuten) – das ZIP ist dort protokolliert.
import { heuteBerlin } from '@/domain/datum';
import { dateinameXlsx, dateinameZip, EXPORT_BEREICH_FREMD, EXPORT_ZIP_ZU_GROSS, liesmichText, nachweiseFuerZip, pruefsummenText, zipPfade } from '@/domain/export';
import { can } from '@/domain/rechte';
import { EXPORT_ZIP_MAX_DATEIEN, type ExportAuswahl, type ExportManifest, type Sitzung } from '@/domain/types';
import { erstelleExportStand, EXPORT_KEIN_RECHT, protokolliereExport, pruefeExportAuswahl } from '../dienste-export';
import { holeRepository, leseSitzung } from '../sitzung';
import type { Repository } from '../repo/types';
import { erzeugeExportXlsx } from './xlsx';
import { erzeugeZipToken, zipTokenGueltig, type ZipTokenBezug } from './zip-token';

const KEIN_CACHE = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } as const;
export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const nichtGefunden = () =>
  new Response('Nicht gefunden', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...KEIN_CACHE } });
const json = (status: number, wert: unknown) =>
  new Response(JSON.stringify(wert), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...KEIN_CACHE } });

type Vorbereitet =
  | { ok: true; sitzung: Sitzung; repo: Repository; auswahl: ExportAuswahl; heute: string; jetzt: Date; zip: boolean; token: string | null }
  | { ok: false; antwort: Response };

async function vorbereiten(request: Request): Promise<Vorbereitet> {
  const sitzung = await leseSitzung();
  if (!sitzung || !can(sitzung.rolle, 'export.erstellen')) return { ok: false, antwort: nichtGefunden() };
  const repo = await holeRepository(sitzung);
  const jetzt = new Date();
  const heute = heuteBerlin(jetzt);
  const params = new URL(request.url).searchParams;
  const auswahl = await pruefeExportAuswahl(sitzung, repo, params, heute);
  if (!auswahl.ok) {
    if (auswahl.feldfehler.bereichIds === EXPORT_BEREICH_FREMD || Object.keys(auswahl.feldfehler).length === 0) {
      return { ok: false, antwort: nichtGefunden() };
    }
    return { ok: false, antwort: json(400, { feldfehler: auswahl.feldfehler }) };
  }
  return { ok: true, sitzung, repo, auswahl: auswahl.wert, heute, jetzt, zip: params.get('zip') === '1', token: params.get('token') };
}

/** Suchparameter einer Auswahl (für xlsxUrl im Manifest). */
export function auswahlParameter(auswahl: ExportAuswahl, zusatz: Record<string, string> = {}): URLSearchParams {
  const p = new URLSearchParams();
  p.set('stichtag', auswahl.stichtag);
  for (const id of auswahl.bereichIds) p.append('bereich', id);
  if (auswahl.mitAusgemusterten) p.set('ausgemustert', '1');
  p.set('nachweise', auswahl.nachweise.umfang);
  if (auswahl.nachweise.umfang === 'zeitraum') p.set('von', auswahl.nachweise.von);
  for (const [k, v] of Object.entries(zusatz)) p.set(k, v);
  return p;
}

const zipBezug = (sitzung: Sitzung, auswahl: ExportAuswahl): ZipTokenBezug => ({
  organisationId: sitzung.organisation.id,
  benutzerId: sitzung.benutzer.id,
  auswahl: auswahlParameter(auswahl).toString(),
});

function ascii(dateiname: string): string {
  return dateiname.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
}

/** GET /api/export/xlsx?stichtag&bereich*&ausgemustert&nachweise&von&zip&token */
export async function exportXlsxAntwort(request: Request): Promise<Response> {
  const v = await vorbereiten(request);
  if (!v.ok) return v.antwort;
  const r = await erstelleExportStand(v.sitzung, v.repo, v.auswahl, v.zip ? 'zip' : 'xlsx', { heute: v.heute, jetzt: v.jetzt });
  if (!r.ok) return r.meldung === EXPORT_KEIN_RECHT ? nichtGefunden() : json(422, { meldung: r.meldung, feldfehler: r.feldfehler });
  const { stand, alleNachweise } = r.wert;

  const nachweise = nachweiseFuerZip(stand, v.zip ? v.auswahl.nachweise : { umfang: 'letzte' }, alleNachweise);
  const pfade = v.zip ? zipPfade(stand, nachweise) : [];
  // zip=1 ohne gültigen Manifest-Token: Datei wie angefragt, aber protokolliert (kein Weg am Protokoll vorbei).
  if (!v.zip || !zipTokenGueltig(v.token, zipBezug(v.sitzung, v.auswahl), v.jetzt.getTime())) {
    const p = await protokolliereExport(v.sitzung, v.repo, stand, 'xlsx', 0, v.jetzt);
    if (!p.ok) return nichtGefunden();
  }
  const datei = await erzeugeExportXlsx(stand, nachweise, pfade);
  const name = v.zip ? `pruefstand_${stand.auswahl.stichtag}.xlsx` : dateinameXlsx(stand);
  return new Response(new Uint8Array(datei).buffer, {
    status: 200,
    headers: {
      'Content-Type': XLSX_MIME,
      'Content-Disposition': `attachment; filename="${ascii(name)}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Content-Length': String(datei.byteLength),
      ...KEIN_CACHE,
    },
  });
}

const zipZusatz = (token: string | null): Record<string, string> => (token ? { zip: '1', token } : { zip: '1' });

/** GET /api/export/manifest?stichtag&bereich*&ausgemustert&nachweise&von → ExportManifest (F-70). */
export async function exportManifestAntwort(request: Request): Promise<Response> {
  const v = await vorbereiten(request);
  if (!v.ok) return v.antwort;
  const r = await erstelleExportStand(v.sitzung, v.repo, v.auswahl, 'zip', { heute: v.heute, jetzt: v.jetzt });
  if (!r.ok) return r.meldung === EXPORT_KEIN_RECHT ? nichtGefunden() : json(422, { meldung: r.meldung, feldfehler: r.feldfehler });
  const { stand, alleNachweise } = r.wert;

  const nachweise = nachweiseFuerZip(stand, v.auswahl.nachweise, alleNachweise);
  if (nachweise.length > EXPORT_ZIP_MAX_DATEIEN) {
    return json(422, {
      meldung: `${EXPORT_ZIP_ZU_GROSS} (${nachweise.length} Nachweise, höchstens ${EXPORT_ZIP_MAX_DATEIEN})`,
      feldfehler: { nachweise: EXPORT_ZIP_ZU_GROSS },
    });
  }
  const dateien = zipPfade(stand, nachweise);
  const p = await protokolliereExport(v.sitzung, v.repo, stand, 'zip', dateien.length, v.jetzt);
  if (!p.ok) return nichtGefunden();
  const manifest: ExportManifest = {
    zipDateiname: dateinameZip(stand),
    xlsxPfad: `pruefstand_${stand.auswahl.stichtag}.xlsx`,
    xlsxUrl: `/api/export/xlsx?${auswahlParameter(v.auswahl, zipZusatz(erzeugeZipToken(zipBezug(v.sitzung, v.auswahl), v.jetzt.getTime()))).toString()}`,
    dateien,
    liesmich: liesmichText(stand, dateien.length),
    pruefsummen: pruefsummenText(dateien),
  };
  return json(200, manifest);
}
