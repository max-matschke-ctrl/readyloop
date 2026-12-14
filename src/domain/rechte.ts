// Vertrag Inkrement 1 + 2 + I3M + I3 + I4a + I4c + I4e – siehe docs/backlog.md §3.3, §5.3, §7.3, §9.3, §13.3 und §17.3
import {
  ABBESTELLBARE_MAIL_ARTEN,
  EINLADBARE_ROLLEN,
  MAIL_ART_FUER_ROLLE,
  type Aktion,
  type MailArt,
  type Geraet,
  type GeraetImport,
  type Id,
  type Rolle,
  type Sitzung,
  type Uebernahme,
} from './types';

export const RECHTE: Record<Aktion, readonly Rolle[]> = {
  'geraet.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'geraet.anlegen': ['admin', 'verantwortlicher'],
  'geraet.bearbeiten': ['admin', 'verantwortlicher'],
  'frist.freigeben': ['sifa', 'verantwortlicher'],
  'nachweis.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'nachweis.erfassen': ['verantwortlicher', 'pruefer'],
  'pruefaufgaben.lesen': ['pruefer'],
  'pruefer.zuweisen': ['admin', 'verantwortlicher'],
  'anlass.erfassen': ['sifa', 'verantwortlicher'],
  'mangel.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer'],
  'mangel.erfassen': ['sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'],
  'mangel.bearbeiten': ['admin', 'sifa', 'verantwortlicher'],
  'verlauf.lesen': ['admin', 'sifa', 'verantwortlicher'],
  'katalog.lesen': ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'],
  'katalog.freigeben': [],
  'bereich.verwalten': ['admin'],
  'mitglied.verwalten': ['admin'],
  'meine_geraete.lesen': ['mitarbeiter'],
  'geraet.suchen': ['mitarbeiter'],
  'geraet.uebernehmen': ['mitarbeiter'],
  'geraet.zuordnen': ['admin', 'verantwortlicher'],
  'uebernahmen.lesen': ['admin'],
  'etikett.verwalten': ['admin', 'verantwortlicher'],
  'mitarbeiter.einladen': ['admin', 'verantwortlicher'],
  'erinnerung.einstellen': ['admin'],
  'erinnerung.protokoll': ['admin', 'sifa'],
  'mail.vorschau': ['admin'],
  'benachrichtigung.eigene': ['admin', 'sifa', 'verantwortlicher', 'pruefer', 'mitarbeiter'],
  'geraet.importieren': ['admin', 'verantwortlicher'],
  'ki.einstellen': ['admin'], // I4b (F-58); KI nutzen = geraet.importieren + KiStatus.verfuegbar
  'export.erstellen': ['admin', 'sifa', 'verantwortlicher'], // I4c (F-66); VER nur eigene Bereiche (darfExportBereiche)
  // I4e: Ausmustern, Stammdaten, Dokument hochladen = 'geraet.bearbeiten' + Geltungsbereich + nicht ausgemustert;
  // Dokument lesen = 'geraet.lesen' + Geltungsbereich (PRF: Gerät mit zugewiesener Prüfart)
  'geraet.reaktivieren': ['admin'], // I4e (F-81)
  'aufbewahrung.einstellen': ['admin'], // I4e (F-82)
  'mangel.foto_entfernen': ['admin'], // I5 (F-95)
  'geraet.vorschlagen': ['mitarbeiter', 'verantwortlicher', 'admin'], // Geräte-Vorschlag; Vorschläge sieht jeder nur eigene
  'geraet.vorschlag.entscheiden': ['admin', 'verantwortlicher'], // VER nur Vorschläge für eigene Bereiche
};

export function can(rolle: Rolle, aktion: Aktion): boolean {
  return RECHTE[aktion].includes(rolle);
}

/** Geltungsbereich: admin/sifa alles; verantwortlicher eigene Bereiche; pruefer nur zugewiesen; mitarbeiter nichts (keine Geräteakte). */
export function imGeltungsbereich(
  sitzung: Pick<Sitzung, 'rolle' | 'bereichIds' | 'benutzer'>,
  ziel: { bereichId: Id; zugewiesenePrueferIds: readonly Id[] },
): boolean {
  switch (sitzung.rolle) {
    case 'admin':
    case 'sifa':
      return true;
    case 'verantwortlicher':
      return sitzung.bereichIds.includes(ziel.bereichId);
    case 'pruefer':
      return ziel.zugewiesenePrueferIds.includes(sitzung.benutzer.id);
    case 'mitarbeiter':
      return false;
  }
}

/** F-16: admin immer (Ziel in eigener Organisation – prüft der Aufrufer); verantwortlicher nur, wenn Quelle und Ziel
 *  eigene Bereiche sind; sonst false. Prüft nicht can(…, 'geraet.bearbeiten') – das tut der Aufrufer zusätzlich. */
export function darfVerschieben(
  sitzung: Pick<Sitzung, 'rolle' | 'bereichIds'>,
  vonBereichId: Id,
  nachBereichId: Id,
): boolean {
  switch (sitzung.rolle) {
    case 'admin':
      return true;
    case 'verantwortlicher':
      return sitzung.bereichIds.includes(vonBereichId) && sitzung.bereichIds.includes(nachBereichId);
    default:
      return false;
  }
}

/** F-20: admin darf jede EINLADBARE_ROLLE einladen; verantwortlicher nur 'mitarbeiter'; sonst false. */
export function darfEinladen(rolle: Rolle, zielRolle: Rolle): boolean {
  if (rolle === 'admin') return (EINLADBARE_ROLLEN as readonly Rolle[]).includes(zielRolle);
  if (rolle === 'verantwortlicher') return zielRolle === 'mitarbeiter';
  return false;
}

/** F-22/F-23: Gerät gehört zu „Meine Geräte“ (zugeordnet oder offene eigene Übernahme). */
export function istMeinGeraet(
  benutzerId: Id,
  geraet: Pick<Geraet, 'zugeordnetAn'>,
  offeneUebernahme: Pick<Uebernahme, 'benutzerId'> | null,
): boolean {
  return geraet.zugeordnetAn === benutzerId || (offeneUebernahme !== null && offeneUebernahme.benutzerId === benutzerId);
}

/** F-40: nur die eigene, abbestellbare Mailart der Rolle. */
export function darfAbbestellen(rolle: Rolle, art: MailArt): boolean {
  return MAIL_ART_FUER_ROLLE[rolle] === art && (ABBESTELLBARE_MAIL_ARTEN as readonly MailArt[]).includes(art);
}

/** F-56: Import-Protokoll sehen – admin alle der Organisation (prüft der Aufrufer); verantwortlicher nur eigene
 *  Importe; sonst false. */
export function darfImportSehen(
  sitzung: Pick<Sitzung, 'rolle' | 'benutzer'>,
  imp: Pick<GeraetImport, 'erstelltVon'>,
): boolean {
  switch (sitzung.rolle) {
    case 'admin':
      return true;
    case 'verantwortlicher':
      return imp.erstelltVon === sitzung.benutzer.id;
    default:
      return false;
  }
}

/** F-66: VER nur eigene Bereiche; ADM/SIF alle Bereiche der Organisation (prüft der Aufrufer); sonst false.
 *  Leere Auswahl = „alle im Geltungsbereich“ und ist für ADM/SIF/VER zulässig. */
export function darfExportBereiche(sitzung: Pick<Sitzung, 'rolle' | 'bereichIds'>, bereichIds: readonly Id[]): boolean {
  switch (sitzung.rolle) {
    case 'admin':
    case 'sifa':
      return true;
    case 'verantwortlicher':
      return bereichIds.every((id) => sitzung.bereichIds.includes(id));
    default:
      return false;
  }
}
