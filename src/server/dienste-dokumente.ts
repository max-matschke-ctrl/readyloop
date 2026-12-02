// Dienste I4e (BE-57): Betriebsanleitung je Gerät (F-84). Nur PDF (Magic Bytes), ≤ 10 MB, ≤ 10 je Gerät, unveränderlich.
// Hochladen: geraet.bearbeiten + Geltungsbereich, nicht ausgemustert. Lesen: geraet.lesen + Geltungsbereich
// (PRF nur Geräte mit zugewiesener Prüfart). Nicht MA, nicht öffentlich (Q-103).
import { randomUUID } from 'node:crypto';
import { ausgemustertSperre } from '@/domain/lebenszyklus';
import { can } from '@/domain/rechte';
import { DOKUMENT_FEHLT, DOKUMENT_ZU_GROSS } from '@/domain/schemas';
import { DOKUMENT_MAX_BYTES, DOKUMENT_MAX_JE_GERAET, type GeraetDokument, type Id, type Sitzung } from '@/domain/types';
import { fehler, geraetImBereich, geraetSichtbar, neuesEreignis, type DienstErgebnis } from './dienste-basis';
import type { HochgeladeneDatei } from './import/datei';
import { sha256Hex } from './pdf';
import type { Repository } from './repo/types';

export const KEIN_PDF = 'Die Datei ist kein PDF.';
export const DOKUMENT_GRENZE_ERREICHT = 'Höchstens 10 Dokumente je Gerät. Die Grenze ist erreicht.';
export const TITEL_LAENGE = 'Der Titel muss 3 bis 200 Zeichen haben.';

const PDF_SIGNATUR = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

export function istPdf(inhalt: Uint8Array): boolean {
  return inhalt.length >= PDF_SIGNATUR.length && PDF_SIGNATUR.every((b, i) => inhalt[i] === b);
}

/** Dateiname ohne Pfad, sichere Zeichen, 1–200 Zeichen. */
function sichererDateiname(name: string, id: Id): string {
  const ohnePfad = name.split(/[\\/]/).pop() ?? '';
  const sauber = ohnePfad.replace(/[^\p{L}\p{N}._\- ]+/gu, '_').trim().slice(0, 200);
  return sauber || `${id}.pdf`;
}

function ohneEndung(dateiname: string): string {
  return dateiname.replace(/\.[^.]{1,10}$/, '').trim();
}

/** F-84: Upload einer Betriebsanleitung. Titel leer → Dateiname ohne Endung; Titel 3–200. Ereignis dokument_hochgeladen. */
export async function dokumentHochladen(
  sitzung: Sitzung,
  repo: Repository,
  e: { geraetId: Id; titel: string | null; datei: HochgeladeneDatei },
  jetzt: Date,
): Promise<DienstErgebnis<{ id: Id; geraetId: Id }>> {
  if (!can(sitzung.rolle, 'geraet.bearbeiten')) return fehler('Keine Berechtigung, Dokumente hochzuladen.');
  const geraet = await repo.holeGeraet(e.geraetId);
  if (!geraet || !geraetImBereich(sitzung, geraet)) return fehler('Gerät nicht gefunden.');
  const gesperrt = ausgemustertSperre(geraet);
  if (gesperrt) return fehler(gesperrt);

  const { datei } = e;
  if (datei.groesse <= 0 || datei.inhalt.length === 0) return fehler(DOKUMENT_FEHLT, 'datei');
  if (datei.groesse > DOKUMENT_MAX_BYTES || datei.inhalt.length > DOKUMENT_MAX_BYTES) return fehler(DOKUMENT_ZU_GROSS, 'datei');
  if (!istPdf(datei.inhalt)) return fehler(KEIN_PDF, 'datei');

  const vorhanden = (await repo.listeDokumente(geraet.id)).filter((d) => d.geraetId === geraet.id);
  if (vorhanden.length >= DOKUMENT_MAX_JE_GERAET) return fehler(DOKUMENT_GRENZE_ERREICHT, 'datei');

  const id = randomUUID();
  const dateiname = sichererDateiname(datei.name, id);
  const titel = (e.titel?.trim() || ohneEndung(datei.name.split(/[\\/]/).pop() ?? '')).trim();
  if (titel.length < 3 || titel.length > 200) return fehler(TITEL_LAENGE, 'titel');

  const dokument: GeraetDokument = {
    id,
    organisationId: sitzung.organisation.id,
    geraetId: geraet.id,
    art: 'betriebsanleitung',
    titel,
    dateiname,
    groesse: datei.inhalt.length,
    sha256: sha256Hex(datei.inhalt),
    hochgeladenVon: sitzung.benutzer.id,
    hochgeladenVonName: sitzung.benutzer.name,
    hochgeladenAm: jetzt.toISOString(),
  };
  await repo.speichereDokument(
    dokument,
    datei.inhalt,
    neuesEreignis(sitzung, geraet.id, 'dokument_hochgeladen', { dokumentId: id, art: dokument.art, titel, dateiname }, jetzt),
  );
  return { ok: true, id, geraetId: geraet.id };
}

/** Q-104: Auslieferung nur, wenn die Datei mit `%PDF-` beginnt und ihre SHA-256 der Zeile entspricht. */
export function dokumentUnversehrt(pdf: { inhalt: Uint8Array; sha256: string }): boolean {
  return istPdf(pdf.inhalt) && sha256Hex(pdf.inhalt) === pdf.sha256;
}

/** F-84: geraet.lesen + Geltungsbereich (auch bei ausgemustertem Gerät); sonst null. */
export async function holeDokumentPdf(
  sitzung: Sitzung,
  repo: Repository,
  id: Id,
): Promise<{ dateiname: string; inhalt: Uint8Array; sha256: string } | null> {
  if (!can(sitzung.rolle, 'geraet.lesen')) return null;
  const geladen = await repo.holeDokumentInhalt(id);
  if (!geladen || geladen.dokument.organisationId !== sitzung.organisation.id) return null;
  const [geraet, pruefarten] = await Promise.all([repo.holeGeraet(geladen.dokument.geraetId), repo.listePruefarten(sitzung.organisation.id)]);
  if (!geraet || !geraetSichtbar(sitzung, geraet, pruefarten)) return null;
  return { dateiname: geladen.dokument.dateiname, inhalt: geladen.inhalt, sha256: geladen.dokument.sha256 };
}
