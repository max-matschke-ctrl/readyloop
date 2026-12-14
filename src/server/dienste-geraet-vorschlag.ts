// Dienste Geräte-Vorschlag: Mitarbeiter (und VER/ADM) schlagen ein Gerät vor, ADM/VER nehmen an oder lehnen ab.
// Kein Mitarbeiter legt direkt ein Gerät an. Annehmen nutzt die Prüfungen des Anlegen-Pfads (dienste.bereiteGeraetAnlageVor):
// Prüfarten ohne Frist, Fristen nur aus freigegebenen Katalogeinträgen bzw. GBU-Freigabe, nie geraten.
// Sehen: vorschlagen-Berechtigte nur eigene Vorschläge; ADM alle; VER eigene Bereiche (plus eigene Vorschläge).
// Kein Löschen, nur Status. Personennamen gehen nie an die KI (dieser Pfad nutzt keine KI).
import { randomUUID } from 'node:crypto';
import { can, imGeltungsbereich } from '@/domain/rechte';
import type { GeraetVorschlagAnnehmenEingabe, GeraetVorschlagAblehnenEingabe } from '@/domain/schemas';
import { GERAET_VORSCHLAG_TEXTE, type Bereich, type GeraetVorschlag, type Id, type IsoDate, type Sitzung } from '@/domain/types';
import { bildUnversehrt } from './bild';
import { fehler, type DienstErgebnis } from './dienste-basis';
import { bereiteGeraetAnlageVor } from './dienste';
import { belegteDateien, pruefeFotos } from './dienste-mangel-fotos';
import type { HochgeladeneDatei } from './import/datei';
import type { Repository } from './repo/types';

export interface GeraetVorschlagNeu {
  bereichId: Id;
  bezeichnung: string;
  hersteller: string | null;
  typ: string | null;
  seriennummer: string | null;
  inventarnummer: string | null;
  dateien: HochgeladeneDatei[];
}

/** Sichtbarkeit: Mitarbeiter nur eigene; VER eigene Bereiche oder eigene; ADM alle der Organisation. */
export function vorschlagSichtbar(sitzung: Sitzung, v: GeraetVorschlag): boolean {
  if (v.organisationId !== sitzung.organisation.id) return false;
  if (v.vorgeschlagenVon === sitzung.benutzer.id && can(sitzung.rolle, 'geraet.vorschlagen')) return true;
  return can(sitzung.rolle, 'geraet.vorschlag.entscheiden') && imGeltungsbereich(sitzung, { bereichId: v.bereichId, zugewiesenePrueferIds: [] });
}

/** Darf diese Sitzung den Vorschlag entscheiden (Recht + Bereich + offen)? */
export function darfEntscheiden(sitzung: Sitzung, v: GeraetVorschlag): boolean {
  return (
    v.status === 'offen' &&
    v.organisationId === sitzung.organisation.id &&
    can(sitzung.rolle, 'geraet.vorschlag.entscheiden') &&
    imGeltungsbereich(sitzung, { bereichId: v.bereichId, zugewiesenePrueferIds: [] })
  );
}

/** Vorschlag anlegen (Status offen, optional ein Typenschild-Foto, EXIF/GPS entfernt). */
export async function geraetVorschlagen(
  sitzung: Sitzung,
  repo: Repository,
  e: GeraetVorschlagNeu,
  jetzt: Date,
): Promise<DienstErgebnis<{ id: Id }>> {
  if (!can(sitzung.rolle, 'geraet.vorschlagen')) return fehler(GERAET_VORSCHLAG_TEXTE.keinRecht);
  const org = sitzung.organisation.id;
  const bereich = (await repo.listeBereiche(org)).find((b) => b.id === e.bereichId);
  if (!bereich) return fehler('Bereich nicht verfügbar.', 'bereichId');
  const bezeichnung = e.bezeichnung.trim();
  if (bezeichnung.length < 2 || bezeichnung.length > 120) return fehler('Bezeichnung: 2 bis 120 Zeichen.', 'bezeichnung');

  const belegt = belegteDateien(e.dateien);
  if (belegt.length > 1) return fehler(GERAET_VORSCHLAG_TEXTE.einFoto, 'fotos');
  let foto: GeraetVorschlag['foto'] = null;
  let inhalt: Uint8Array | null = null;
  if (belegt.length === 1) {
    const g = await pruefeFotos(belegt, 0);
    if (!g.ok) return g;
    const f = g.fotos[0];
    foto = { mime: f.mime, groesse: f.inhalt.length, sha256: f.sha256, breite: f.breite, hoehe: f.hoehe };
    inhalt = f.inhalt;
  }

  const vorschlag: GeraetVorschlag = {
    id: randomUUID(),
    organisationId: org,
    bereichId: bereich.id,
    bezeichnung,
    hersteller: e.hersteller,
    typ: e.typ,
    seriennummer: e.seriennummer,
    inventarnummer: e.inventarnummer,
    foto,
    vorgeschlagenVon: sitzung.benutzer.id,
    vorgeschlagenVonName: sitzung.benutzer.name,
    vorgeschlagenAm: jetzt.toISOString(),
    status: 'offen',
    geraetId: null,
    entschiedenVon: null,
    entschiedenVonName: null,
    entschiedenAm: null,
    ablehnGrund: null,
  };
  try {
    await repo.speichereGeraetVorschlag(vorschlag, inhalt);
  } catch (err) {
    console.error('geraet-vorschlag speichern fehlgeschlagen', err instanceof Error ? err.message : 'unbekannt');
    return fehler('Der Vorschlag konnte nicht gespeichert werden.');
  }
  return { ok: true, id: vorschlag.id };
}

/** Alle Bereiche der Organisation als Auswahl für den Vorschlag (MA kennt seinen Bereich evtl. nicht), alphabetisch. */
export async function listeBereicheFuerVorschlag(sitzung: Sitzung, repo: Repository): Promise<Bereich[]> {
  if (!can(sitzung.rolle, 'geraet.vorschlagen')) return [];
  return (await repo.listeBereiche(sitzung.organisation.id)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** Eigene Vorschläge bzw. (VER/ADM) alle im Geltungsbereich, neueste zuerst. Ohne Recht: []. */
export async function listeGeraetVorschlaege(
  sitzung: Sitzung,
  repo: Repository,
  filter: { status?: GeraetVorschlag['status'] } = {},
): Promise<GeraetVorschlag[]> {
  if (!can(sitzung.rolle, 'geraet.vorschlagen') && !can(sitzung.rolle, 'geraet.vorschlag.entscheiden')) return [];
  const alle = await repo.listeGeraetVorschlaege(sitzung.organisation.id);
  return alle.filter((v) => vorschlagSichtbar(sitzung, v) && (filter.status === undefined || v.status === filter.status));
}

/** Einzelner sichtbarer Vorschlag mit Rechten für die Oberfläche; sonst null. */
export async function holeGeraetVorschlag(
  sitzung: Sitzung,
  repo: Repository,
  id: Id,
): Promise<{ vorschlag: GeraetVorschlag; darfEntscheiden: boolean } | null> {
  const v = await repo.holeGeraetVorschlag(id);
  if (!v || !vorschlagSichtbar(sitzung, v)) return null;
  return { vorschlag: v, darfEntscheiden: darfEntscheiden(sitzung, v) };
}

/** Anzahl offener Vorschläge, die diese Sitzung entscheiden darf (Hinweis-Zähler im Büro). Nur Zähl-Abfrage. */
export async function zaehleOffeneGeraetVorschlaege(sitzung: Sitzung, repo: Repository): Promise<number> {
  if (!can(sitzung.rolle, 'geraet.vorschlag.entscheiden')) return 0;
  const bereiche = sitzung.rolle === 'admin' ? null : sitzung.bereichIds;
  return repo.zaehleOffeneGeraetVorschlaege(sitzung.organisation.id, bereiche);
}

/**
 * Annehmen: Recht + Bereich des Vorschlags im Geltungsbereich + offen; die Eingabe wird wie bei dienste.geraetAnlegen
 * geprüft (Bereich der Eingabe ebenfalls im Geltungsbereich; Prüfarten ohne Frist). Gerät anlegen und Status setzen
 * geschehen atomar im Repository (Supabase: RPC geraet_vorschlag_annehmen, eine Transaktion mit Zeilensperre):
 * eine zweite Annahme desselben Vorschlags scheitert, ohne ein zweites Gerät zu erzeugen.
 */
export async function geraetVorschlagAnnehmen(
  sitzung: Sitzung,
  repo: Repository,
  e: GeraetVorschlagAnnehmenEingabe,
  zeit: { heute: IsoDate; jetzt: Date },
): Promise<DienstErgebnis<{ id: Id; vorschlagId: Id }>> {
  if (!can(sitzung.rolle, 'geraet.vorschlag.entscheiden') || !can(sitzung.rolle, 'geraet.anlegen')) {
    return fehler(GERAET_VORSCHLAG_TEXTE.keinRechtEntscheiden);
  }
  const v = await repo.holeGeraetVorschlag(e.vorschlagId);
  if (!v || v.organisationId !== sitzung.organisation.id || !vorschlagSichtbar(sitzung, v)) return fehler(GERAET_VORSCHLAG_TEXTE.nichtGefunden);
  if (v.status !== 'offen') return fehler(GERAET_VORSCHLAG_TEXTE.bereitsEntschieden);
  if (!darfEntscheiden(sitzung, v)) return fehler(GERAET_VORSCHLAG_TEXTE.keinRechtEntscheiden);

  const { vorschlagId, ...anlegen } = e;
  const vorbereitet = await bereiteGeraetAnlageVor(sitzung, repo, anlegen, zeit);
  if (!vorbereitet.ok) return vorbereitet;
  try {
    await repo.nimmGeraetVorschlagAn({
      vorschlagId,
      anlage: vorbereitet.anlage,
      jetzt: zeit.jetzt,
      akteurId: sitzung.benutzer.id,
      akteurName: sitzung.benutzer.name,
    });
  } catch (err) {
    console.error('geraet-vorschlag annehmen fehlgeschlagen', err instanceof Error ? err.message : 'unbekannt');
    const aktuell = await repo.holeGeraetVorschlag(vorschlagId).catch(() => null);
    if (aktuell && aktuell.status !== 'offen') return fehler(GERAET_VORSCHLAG_TEXTE.bereitsEntschieden);
    return fehler('Der Vorschlag konnte nicht angenommen werden; es wurde kein Gerät angelegt. Bitte Seite neu laden.');
  }
  return { ok: true, id: vorbereitet.anlage.geraet.id, vorschlagId };
}

/** Ablehnen (Grund optional): Recht + Bereich + offen. Kein Löschen. */
export async function geraetVorschlagAblehnen(
  sitzung: Sitzung,
  repo: Repository,
  e: GeraetVorschlagAblehnenEingabe,
  jetzt: Date,
): Promise<DienstErgebnis<{ vorschlagId: Id }>> {
  if (!can(sitzung.rolle, 'geraet.vorschlag.entscheiden')) return fehler(GERAET_VORSCHLAG_TEXTE.keinRechtEntscheiden);
  const v = await repo.holeGeraetVorschlag(e.vorschlagId);
  if (!v || !vorschlagSichtbar(sitzung, v)) return fehler(GERAET_VORSCHLAG_TEXTE.nichtGefunden);
  if (v.status !== 'offen') return fehler(GERAET_VORSCHLAG_TEXTE.bereitsEntschieden);
  if (!darfEntscheiden(sitzung, v)) return fehler(GERAET_VORSCHLAG_TEXTE.keinRechtEntscheiden);
  const grund = e.grund?.trim() ? e.grund.trim() : null;
  if (grund !== null && grund.length > 500) return fehler('Grund: höchstens 500 Zeichen.', 'grund');
  try {
    await repo.lehneGeraetVorschlagAb({
      id: v.id,
      grund,
      jetzt,
      akteurId: sitzung.benutzer.id,
      akteurName: sitzung.benutzer.name,
    });
  } catch (err) {
    console.error('geraet-vorschlag ablehnen fehlgeschlagen', err instanceof Error ? err.message : 'unbekannt');
    return fehler('Der Vorschlag konnte nicht abgelehnt werden. Bitte Seite neu laden.');
  }
  return { ok: true, vorschlagId: v.id };
}

/** Foto zum Vorschlag (Typenschild): nur bei Sichtbarkeit, Signatur und SHA-256 müssen passen; sonst null. */
export async function holeGeraetVorschlagFoto(
  sitzung: Sitzung,
  repo: Repository,
  id: Id,
): Promise<{ mime: string; dateiname: string; inhalt: Uint8Array } | null> {
  const geladen = await repo.holeGeraetVorschlagFotoInhalt(id);
  if (!geladen || !geladen.vorschlag.foto || !vorschlagSichtbar(sitzung, geladen.vorschlag)) return null;
  const { foto } = geladen.vorschlag;
  if (!bildUnversehrt(geladen.inhalt, foto.mime, foto.sha256)) return null;
  const endung = foto.mime === 'image/jpeg' ? 'jpg' : foto.mime === 'image/png' ? 'png' : 'webp';
  return { mime: foto.mime, dateiname: `typenschild.${endung}`, inhalt: geladen.inhalt };
}
