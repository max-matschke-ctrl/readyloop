// Vertrag §11.2 (I3K) – drei Aussagen für Mitarbeiter-Ansichten und QR-Seite (F-44–F-48).
// Rein und deterministisch, ohne Framework-Abhängigkeit. Keine Fristwerte, keine Quelle/Stufe (F-44).
import { formatDatum } from './datum';
import {
  KOMPAKT_NUTZUNG_GRUND_LABEL,
  KOMPAKT_NUTZUNG_LABEL,
  SICHTKONTROLLE_HINWEIS,
  type GeraetStatusKern,
  type IsoDate,
  type KompaktAussagen,
  type KompaktNutzungGrund,
  type KompaktTexte,
  type MaengelAussage,
  type OeffentlichePruefart,
  type PruefAussage,
} from './types';

/** F-45 Nr. 1: offen = offen + in_bearbeitung (vom Kern so gezählt). */
function maengelAussage(kern: Pick<GeraetStatusKern, 'offeneMaengel' | 'gefaehrlicherMangelOffen'>): MaengelAussage {
  if (kern.gefaehrlicherMangelOffen) return { art: 'gefaehrlich', anzahl: Math.max(1, kern.offeneMaengel) };
  if (kern.offeneMaengel > 0) return { art: 'offen', anzahl: kern.offeneMaengel };
  return { art: 'keine' };
}

/** Frist überschritten: Status ueberfaellig oder vor_nutzung_pruefen wegen „außer Betrieb, Frist abgelaufen“ (F-45 Nr. 3a). */
function fristUeberschritten(p: OeffentlichePruefart): IsoDate | null {
  const s = p.status;
  const ueberschritten = s.status === 'ueberfaellig' || (s.status === 'vor_nutzung_pruefen' && s.grund === 'ausser_betrieb');
  return ueberschritten ? s.faelligAm : null;
}

/** F-45 Nr. 3: erste zutreffende Regel a–e über alle Prüfarten. */
function pruefAussage(kern: Pick<GeraetStatusKern, 'pruefarten' | 'naechsteFaelligkeit'>): PruefAussage {
  const pa = kern.pruefarten;

  // a. frühestes überschrittenes faelligAm
  let seit: IsoDate | null = null;
  for (const p of pa) {
    const d = fristUeberschritten(p);
    if (d !== null && (seit === null || d < seit)) seit = d;
  }
  if (seit !== null) return { art: 'ueberfaellig', seit };

  // b. Anlass / nicht bestanden; nicht_bestanden vor anlass
  const vorNutzung = pa.filter((p) => p.status.status === 'vor_nutzung_pruefen');
  if (vorNutzung.some((p) => p.status.grund === 'nicht_bestanden')) return { art: 'vor_nutzung_pruefen', grund: 'nicht_bestanden' };
  if (vorNutzung.some((p) => p.status.grund === 'anlass')) return { art: 'vor_nutzung_pruefen', grund: 'anlass' };

  // c. Prüfdatum unbekannt
  if (pa.some((p) => p.status.status === 'unbekannt')) return { art: 'unbekannt' };

  // d. keine freigegebene Frist oder keine Prüfart
  if (pa.length === 0 || pa.some((p) => p.status.status === 'gbu')) return { art: 'nicht_festgelegt' };

  // e. alle ok/bald_faellig. Ohne Datum nie raten → nicht festgelegt.
  if (kern.naechsteFaelligkeit === null) return { art: 'nicht_festgelegt' };
  return { art: 'geprueft_bis', datum: kern.naechsteFaelligkeit };
}

/** F-45 Nr. 2: Kurzgrund bei „Nicht verwenden“, erste zutreffende Regel. */
function nutzungGrund(
  kern: Pick<GeraetStatusKern, 'betriebsstatus' | 'gefaehrlicherMangelOffen'>,
  pruefung: PruefAussage,
): KompaktNutzungGrund | null {
  if (kern.betriebsstatus === 'ausgemustert') return 'ausgemustert'; // I4e (F-80): vor „Außer Betrieb“
  if (kern.betriebsstatus !== 'in_betrieb') return 'ausser_betrieb';
  if (kern.gefaehrlicherMangelOffen) return 'gefaehrlicher_mangel';
  if (pruefung.art === 'ueberfaellig') return 'pruefung_ueberfaellig';
  if (pruefung.art === 'vor_nutzung_pruefen') return pruefung.grund;
  return null;
}

/** F-45: drei Aussagen aus dem Status-Kern; nutzt kern.nutzung unverändert (F-21). */
export function kompaktAussagen(kern: GeraetStatusKern): KompaktAussagen {
  const pruefung = pruefAussage(kern);
  return {
    nutzung: kern.nutzung,
    nutzungGrund: kern.nutzung === 'nicht_verwenden' ? nutzungGrund(kern, pruefung) : null,
    pruefung,
    maengel: maengelAussage(kern),
  };
}

function pruefText(p: PruefAussage): string {
  switch (p.art) {
    case 'geprueft_bis':
      return `Geprüft bis ${formatDatum(p.datum)}`;
    case 'ueberfaellig':
      return `Prüfung überfällig seit ${formatDatum(p.seit)}`;
    case 'vor_nutzung_pruefen':
      return p.grund === 'nicht_bestanden' ? 'Letzte Prüfung nicht bestanden' : 'Prüfung vor der Nutzung nötig';
    case 'unbekannt':
      return 'Prüfdatum unbekannt';
    case 'nicht_festgelegt':
      return 'Prüftermin noch nicht festgelegt';
  }
}

function maengelText(m: MaengelAussage): string {
  switch (m.art) {
    case 'keine':
      return 'Keine offenen Mängel';
    case 'offen':
      return m.anzahl === 1 ? '1 Mangel gemeldet' : `${m.anzahl} Mängel gemeldet`;
    case 'gefaehrlich':
      return m.anzahl > 1 ? `Gefährlicher Mangel gemeldet · ${m.anzahl} Mängel offen` : 'Gefährlicher Mangel gemeldet';
  }
}

/** F-45/Q-64: deutsche Sätze, Datum über formatDatum (TT.MM.JJJJ). Keine Fristwerte, keine Quelle/Stufe. */
export function kompaktTexte(a: KompaktAussagen): KompaktTexte {
  const basis = KOMPAKT_NUTZUNG_LABEL[a.nutzung];
  const nutzung =
    a.nutzung === 'nicht_verwenden' && a.nutzungGrund !== null ? `${basis} – ${KOMPAKT_NUTZUNG_GRUND_LABEL[a.nutzungGrund]}` : basis;
  return {
    nutzung,
    nutzungZusatz: a.nutzung === 'verwendbar' ? SICHTKONTROLLE_HINWEIS : null,
    pruefung: pruefText(a.pruefung),
    maengel: maengelText(a.maengel),
  };
}

const NACHFRAGEN = 'Vor der Nutzung beim Verantwortlichen nachfragen.';

/** F-48: Hinweis vor „Gerät übernehmen“ bei Nutzung 'unklar'; sonst null. */
export function unklarHinweis(a: KompaktAussagen): string | null {
  if (a.nutzung !== 'unklar') return null;
  if (a.pruefung.art === 'unbekannt') return `Prüfdatum unbekannt. ${NACHFRAGEN}`;
  if (a.pruefung.art === 'nicht_festgelegt') return `Prüftermin noch nicht festgelegt. ${NACHFRAGEN}`;
  return null;
}
