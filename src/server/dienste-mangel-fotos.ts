// Dienste I5 (BE-63, F-94, F-95): Fotos zum Mangel – prüfen, speichern, nachreichen, entfernen, ausliefern.
// Sehen: mangel.lesen + Sichtbarkeit des Mangels (nicht MA, nicht öffentlich). Nachreichen: mangel.bearbeiten +
// Geltungsbereich, Mangel nicht behoben. Entfernen: mangel.foto_entfernen (nur ADM). Kein Logging von Bildinhalten.
import { randomUUID } from 'node:crypto';
import { can } from '@/domain/rechte';
import {
  MANGEL_FOTO_MAX_ANFRAGE_BYTES,
  MANGEL_FOTO_MAX_JE_MANGEL,
  MANGEL_FOTO_TEXTE,
  type Id,
  type Mangel,
  type MangelFoto,
  type MangelFotoAnsicht,
  type MangelFotoMime,
  type Sitzung,
} from '@/domain/types';
import { BILD_ENDUNG, bildUnversehrt, erkenneBildTyp, pruefeMangelFoto, type BildPruefung } from './bild';
import { fehler, geraetImBereich, mangelSichtbar, neuesEreignis, type DienstErgebnis } from './dienste-basis';
import type { HochgeladeneDatei } from './import/datei';
import type { Repository } from './repo/types';

export type GepruefteFoto = Extract<BildPruefung, { ok: true }>;

export const FOTO_NICHT_GESPEICHERT = 'Das Foto konnte nicht gespeichert werden.';
export const FOTO_MINDESTENS_EINS = 'Bitte mindestens ein Foto wählen.';

/** Ohne Auswahl (Größe 0) zählen Dateifelder nicht (F-94). */
export function belegteDateien(dateien: readonly HochgeladeneDatei[]): HochgeladeneDatei[] {
  return dateien.filter((d) => d.groesse > 0 && d.inhalt.length > 0);
}

/**
 * F-94: vor jedem Schreiben. Anzahl ≤ 3 (bzw. Rest bis 3 beim Nachreichen), Summe ≤ MANGEL_FOTO_MAX_ANFRAGE_BYTES
 * (gilt auch für die Hosting-Grenze bei VERCEL=1), je Datei pruefeMangelFoto. Erster Fehler → Feldfehler `fotos`.
 */
export async function pruefeFotos(
  dateien: HochgeladeneDatei[],
  bereitsVorhanden: number,
): Promise<{ ok: true; fotos: GepruefteFoto[] } | { ok: false; fehler: string; feld: 'fotos' }> {
  const belegt = belegteDateien(dateien);
  const nein = (text: string) => ({ ok: false as const, fehler: text, feld: 'fotos' as const });
  if (belegt.length + bereitsVorhanden > MANGEL_FOTO_MAX_JE_MANGEL) return nein(MANGEL_FOTO_TEXTE.zuViele);
  const summe = belegt.reduce((s, d) => s + Math.max(d.groesse, d.inhalt.length), 0);
  if (summe > MANGEL_FOTO_MAX_ANFRAGE_BYTES) {
    // Ein einzelnes zu großes Foto bekommt die genauere Meldung.
    return nein(belegt.length === 1 ? MANGEL_FOTO_TEXTE.zuGross : MANGEL_FOTO_TEXTE.anfrageZuGross);
  }
  const fotos: GepruefteFoto[] = [];
  for (const d of belegt) {
    const r = pruefeMangelFoto(d);
    if (!r.ok) return nein(r.fehler);
    fotos.push(r);
  }
  return { ok: true, fotos };
}

/** Speichert geprüfte Fotos nach dem Mangel; ein Speicherfehler bricht nicht ab (Mangel bleibt, F-94). */
export async function fotosSpeichern(
  sitzung: Sitzung,
  repo: Repository,
  mangel: Mangel,
  fotos: GepruefteFoto[],
  jetzt: Date,
): Promise<{ gespeichert: number; fehler: boolean }> {
  let gespeichert = 0;
  let fehlgeschlagen = false;
  for (const f of fotos) {
    const foto: MangelFoto = {
      id: randomUUID(),
      organisationId: mangel.organisationId,
      geraetId: mangel.geraetId,
      mangelId: mangel.id,
      mime: f.mime,
      groesse: f.inhalt.length,
      sha256: f.sha256,
      breite: f.breite,
      hoehe: f.hoehe,
      hochgeladenVon: sitzung.benutzer.id,
      hochgeladenVonName: sitzung.benutzer.name,
      hochgeladenAm: jetzt.toISOString(),
      entferntAm: null,
      entferntVonName: null,
      entferntGrund: null,
      dateiGeloeschtAm: null,
    };
    try {
      await repo.speichereMangelFoto(
        foto,
        f.inhalt,
        neuesEreignis(sitzung, mangel.geraetId, 'mangel_foto_hinzugefuegt', { mangelId: mangel.id, fotoId: foto.id, groesse: foto.groesse }, jetzt),
      );
      gespeichert += 1;
    } catch (e) {
      fehlgeschlagen = true;
      console.error('mangel-foto speichern fehlgeschlagen', e instanceof Error ? e.message : 'unbekannt');
    }
  }
  return { gespeichert, fehler: fehlgeschlagen };
}

/** Lädt Mangel und Gerät für mangel.bearbeiten im Geltungsbereich; sonst null. */
async function ladeZumBearbeiten(sitzung: Sitzung, repo: Repository, mangelId: Id) {
  if (!can(sitzung.rolle, 'mangel.bearbeiten')) return null;
  const mangel = await repo.holeMangel(mangelId);
  if (!mangel || mangel.organisationId !== sitzung.organisation.id) return null;
  const geraet = await repo.holeGeraet(mangel.geraetId);
  return geraet && geraetImBereich(sitzung, geraet) ? { mangel, geraet } : null;
}

const nichtEntfernt = (fotos: MangelFoto[]) => fotos.filter((f) => f.entferntAm === null);

/** F-94: Foto nachreichen – mangel.bearbeiten + Geltungsbereich, nicht behoben (auch an ausgemusterten Geräten). */
export async function mangelFotoNachreichen(
  sitzung: Sitzung,
  repo: Repository,
  e: { mangelId: Id; dateien: HochgeladeneDatei[] },
  jetzt: Date,
): Promise<DienstErgebnis<{ mangelId: Id; anzahl: number }>> {
  if (!can(sitzung.rolle, 'mangel.bearbeiten')) return fehler('Keine Berechtigung, Fotos nachzureichen.');
  const geladen = await ladeZumBearbeiten(sitzung, repo, e.mangelId);
  if (!geladen) return fehler('Mangel nicht gefunden.');
  const { mangel } = geladen;
  if (mangel.status === 'behoben') return fehler('Zu einem behobenen Mangel können keine Fotos nachgereicht werden.');
  if (belegteDateien(e.dateien).length === 0) return fehler(FOTO_MINDESTENS_EINS, 'fotos');
  const vorhanden = nichtEntfernt(await repo.listeMangelFotos(mangel.id)).length;
  const geprueft = await pruefeFotos(e.dateien, vorhanden);
  if (!geprueft.ok) return geprueft;
  const r = await fotosSpeichern(sitzung, repo, mangel, geprueft.fotos, jetzt);
  if (r.gespeichert === 0) return fehler(FOTO_NICHT_GESPEICHERT, 'fotos');
  return { ok: true, mangelId: mangel.id, anzahl: r.gespeichert };
}

/**
 * F-95: Foto entfernen – nur ADM (mangel.foto_entfernen), Grund 10–500; Datei weg, Zeile bleibt. Lädt nur die
 * Metadaten (nicht den Inhalt). dateiGeloescht = false: Zeile ist entfernt, die Datei liegt noch im Speicher –
 * die Action meldet das dem ADM, die Mangelakte bietet den erneuten Versuch (mangelFotoDateiLoeschen).
 */
export async function mangelFotoEntfernen(
  sitzung: Sitzung,
  repo: Repository,
  e: { fotoId: Id; grund: string },
  jetzt: Date,
): Promise<DienstErgebnis<{ mangelId: Id; dateiGeloescht: boolean }>> {
  if (!can(sitzung.rolle, 'mangel.foto_entfernen')) return fehler('Keine Berechtigung, Fotos zu entfernen.');
  const grund = e.grund.trim();
  if (grund.length < 10 || grund.length > 500) return fehler(MANGEL_FOTO_TEXTE.entfernenGrund, 'grund');
  const foto = await repo.holeMangelFoto(e.fotoId);
  if (!foto || foto.organisationId !== sitzung.organisation.id || foto.entferntAm !== null) {
    return fehler('Foto nicht gefunden oder bereits entfernt.');
  }
  const r = await repo.entferneMangelFoto({
    fotoId: foto.id,
    grund,
    jetzt,
    ereignis: neuesEreignis(sitzung, foto.geraetId, 'mangel_foto_entfernt', { mangelId: foto.mangelId, fotoId: foto.id, grund }, jetzt),
  });
  return { ok: true, mangelId: foto.mangelId, dateiGeloescht: r.dateiGeloescht };
}

/** F-95: erneuter Versuch, die Datei eines bereits entfernten Fotos zu löschen – nur ADM. Ohne Ereignis. */
export async function mangelFotoDateiLoeschen(
  sitzung: Sitzung,
  repo: Repository,
  e: { fotoId: Id },
  jetzt: Date,
): Promise<DienstErgebnis<{ mangelId: Id; dateiGeloescht: boolean }>> {
  if (!can(sitzung.rolle, 'mangel.foto_entfernen')) return fehler('Keine Berechtigung, Fotos zu entfernen.');
  const foto = await repo.holeMangelFoto(e.fotoId);
  if (!foto || foto.organisationId !== sitzung.organisation.id || foto.entferntAm === null) return fehler('Foto nicht gefunden.');
  if (foto.dateiGeloeschtAm !== null) return { ok: true, mangelId: foto.mangelId, dateiGeloescht: true };
  return { ok: true, mangelId: foto.mangelId, dateiGeloescht: await repo.loescheEntfernteMangelFotoDatei(foto.id, jetzt) };
}

/** F-95: mangel.lesen + Sichtbarkeit des Mangels, nicht entfernt, Signatur und SHA-256 passen; sonst null. */
export async function holeMangelFoto(
  sitzung: Sitzung,
  repo: Repository,
  id: Id,
): Promise<{ mime: MangelFotoMime; dateiname: string; inhalt: Uint8Array } | null> {
  if (!can(sitzung.rolle, 'mangel.lesen')) return null;
  const geladen = await repo.holeMangelFotoInhalt(id);
  if (!geladen || geladen.foto.organisationId !== sitzung.organisation.id || geladen.foto.entferntAm !== null) return null;
  const { foto, inhalt } = geladen;
  const mangel = await repo.holeMangel(foto.mangelId);
  if (!mangel) return null;
  const [geraet, pruefarten] = await Promise.all([repo.holeGeraet(mangel.geraetId), repo.listePruefarten(sitzung.organisation.id)]);
  if (!geraet || !mangelSichtbar(sitzung, mangel, geraet, pruefarten)) return null;
  if (!bildUnversehrt(inhalt, foto.mime, foto.sha256)) return null;
  const typ = erkenneBildTyp(inhalt);
  if (typ === null || typ === 'heic') return null;
  const nr = fotoAnsichten(await repo.listeMangelFotos(mangel.id)).find((f) => f.id === foto.id)?.nr ?? 1;
  return { mime: foto.mime, dateiname: `mangel-foto-${nr}.${BILD_ENDUNG[typ]}`, inhalt };
}

/**
 * Nummer nach hochgeladenAm (1..n, entfernte zählen mit), URL nur für nicht entfernte. ohneNamen (PRF, F-95): keine
 * Namen. mitDateiHinweis (nur ADM): entfernt, aber Datei noch nicht gelöscht → dateiNichtGeloescht.
 */
export function fotoAnsichten(fotos: MangelFoto[], o: { ohneNamen?: boolean; mitDateiHinweis?: boolean } = {}): MangelFotoAnsicht[] {
  return [...fotos]
    .sort((a, b) => a.hochgeladenAm.localeCompare(b.hochgeladenAm) || a.id.localeCompare(b.id))
    .map((f, i) => ({
      id: f.id,
      nr: i + 1,
      url: f.entferntAm === null ? `/api/maengel/fotos/${f.id}` : null,
      breite: f.breite,
      hoehe: f.hoehe,
      hochgeladenAm: f.hochgeladenAm,
      hochgeladenVonName: o.ohneNamen ? null : f.hochgeladenVonName,
      entfernt:
        f.entferntAm === null
          ? null
          : {
              am: f.entferntAm,
              vonName: o.ohneNamen ? null : (f.entferntVonName ?? ''),
              grund: f.entferntGrund ?? '',
              dateiNichtGeloescht: o.mitDateiHinweis === true && f.dateiGeloeschtAm === null,
            },
    }));
}

/** Rechte und Fotos für die Mangelakte (MangelAnsicht, §20.1). */
export async function fotoTeilFuerAnsicht(
  sitzung: Sitzung,
  repo: Repository,
  mangel: Mangel,
  imBereich: boolean,
): Promise<{ fotos: MangelFotoAnsicht[]; darfFotoNachreichen: boolean; darfFotoEntfernen: boolean }> {
  const fotos = await repo.listeMangelFotos(mangel.id);
  return {
    fotos: fotoAnsichten(fotos, {
      ohneNamen: sitzung.rolle === 'pruefer',
      mitDateiHinweis: can(sitzung.rolle, 'mangel.foto_entfernen'),
    }),
    darfFotoNachreichen:
      can(sitzung.rolle, 'mangel.bearbeiten') &&
      imBereich &&
      mangel.status !== 'behoben' &&
      nichtEntfernt(fotos).length < MANGEL_FOTO_MAX_JE_MANGEL,
    darfFotoEntfernen: can(sitzung.rolle, 'mangel.foto_entfernen'),
  };
}
