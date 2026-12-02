// Vertrag §20.4 (I5, BE-61) – Offline-Schnappschuss und Offline-Anzeige (F-91, F-92).
// Rein und deterministisch: kein Date.now(), kein window. Zeitzone Europe/Berlin über datum.ts.
// Der Schnappschuss enthält keine Personennamen (auch keinen Prüfernamen, Q-122), keine IDs, keinen Bereich,
// keine Mängelbeschreibung und keinen Fristwert/Quelle/Stufe (F-44, F-91).
import { addTage, formatDatum, heuteBerlin } from './datum';
import { kompaktAussagen, kompaktTexte } from './kompakt';
import {
  OFFLINE_ABLAUF_TAGE,
  OFFLINE_FRISCH_STUNDEN,
  OFFLINE_TEXTE,
  type GeraetStatusKern,
  type IsoDateTime,
  type KompaktAussagen,
  type MeinGeraet,
  type OfflineAnzeige,
  type OfflineGeraet,
  type OfflineSchnappschuss,
  type Sitzung,
  type TokenSeite,
} from './types';

const STUNDE_MS = 60 * 60 * 1000;

/** F-91: `v1:{benutzerId}:{organisationId}:{rolle}`; bleibt auf dem Gerät. */
export function offlineSchluessel(s: Pick<Sitzung, 'benutzer' | 'organisation' | 'rolle'>): string {
  return `v1:${s.benutzer.id}:${s.organisation.id}:${s.rolle}`;
}

/** F-91: nur die erlaubten Felder; Nachweise ohne Prüfername. Felder werden einzeln kopiert (keine IDs). */
export function offlineEintrag(kern: GeraetStatusKern, bezug: OfflineGeraet['bezug']): OfflineGeraet {
  const a = kompaktAussagen(kern);
  const aussagen: KompaktAussagen = {
    nutzung: a.nutzung,
    nutzungGrund: a.nutzungGrund,
    pruefung: { ...a.pruefung },
    maengel: { ...a.maengel },
  };
  return {
    bezeichnung: kern.bezeichnung,
    inventarnummer: kern.inventarnummer,
    kategorie: kern.kategorie,
    betriebsstatus: kern.betriebsstatus,
    aussagen,
    naechsteFaelligkeit: kern.naechsteFaelligkeit,
    nachweise: kern.pruefarten.map((p) => ({
      pruefart: p.bezeichnung,
      pruefdatum: p.letzterNachweis?.pruefdatum ?? p.letztePruefung ?? null,
      ergebnis: p.letzterNachweis?.ergebnis ?? null,
    })),
    bezug,
  };
}

/** F-91 (a): „Meine Geräte“ – ersetzt bei jedem Laden den vorigen Schnappschuss vollständig. */
export function offlineMeineGeraete(s: Sitzung, geraete: MeinGeraet[], jetzt: Date): OfflineSchnappschuss {
  return {
    version: 1,
    art: 'meine_geraete',
    schluessel: offlineSchluessel(s),
    token: null,
    stand: jetzt.toISOString(),
    organisationName: s.organisation.name,
    eintraege: geraete.map((g) => offlineEintrag(g, g.bezug)),
  };
}

/** F-91 (b): nur angemeldet und dieselbe Organisation (Q-109); sonst null. */
export function offlineQr(s: Sitzung | null, seite: TokenSeite, jetzt: Date): OfflineSchnappschuss | null {
  if (!s || !seite.angemeldet || seite.andereOrganisation) return null;
  return {
    version: 1,
    art: 'qr',
    schluessel: offlineSchluessel(s),
    token: seite.token,
    stand: jetzt.toISOString(),
    organisationName: seite.ansicht.organisationName,
    eintraege: [offlineEintrag(seite.ansicht, null)],
  };
}

function alterMs(stand: IsoDateTime, jetzt: Date): number {
  const t = Date.parse(stand);
  return Number.isNaN(t) ? Number.POSITIVE_INFINITY : jetzt.getTime() - t;
}

/** Regel 1: älter als OFFLINE_ABLAUF_TAGE (genau 7 Tage gilt noch). Ungültiger Stand → abgelaufen. */
export function offlineAbgelaufen(stand: IsoDateTime, jetzt: Date): boolean {
  return alterMs(stand, jetzt) > OFFLINE_ABLAUF_TAGE * 24 * STUNDE_MS;
}

/** Toleranz für Uhrabweichung: Ein Stand bis 5 min in der Zukunft gilt noch als frisch. */
export const OFFLINE_ZUKUNFT_TOLERANZ_MS = 5 * 60 * 1000;

/**
 * Regel 4: älter als OFFLINE_FRISCH_STUNDEN (genau 12 h gilt noch als frisch). Ein Stand mehr als 5 min in der
 * Zukunft (Gerätezeit zurückgestellt) ist ebenfalls veraltet – das Alter ist dann nicht verlässlich.
 */
export function offlineVeraltet(stand: IsoDateTime, jetzt: Date): boolean {
  const alter = alterMs(stand, jetzt);
  return alter > OFFLINE_FRISCH_STUNDEN * STUNDE_MS || alter < -OFFLINE_ZUKUNFT_TOLERANZ_MS;
}

function uhrzeitBerlin(zeitpunkt: Date): string {
  const teile = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(zeitpunkt);
  const wert = (typ: string) => teile.find((p) => p.type === typ)?.value ?? '00';
  return `${wert('hour')}:${wert('minute')}`;
}

function standTeile(stand: IsoDateTime): { datum: string; uhrzeit: string } {
  const d = new Date(stand);
  if (Number.isNaN(d.getTime())) return { datum: '–', uhrzeit: '–' };
  return { datum: formatDatum(heuteBerlin(d)), uhrzeit: uhrzeitBerlin(d) };
}

/** „Stand von 02.12.2026, 08:00 Uhr“ (Europe/Berlin). */
export function offlineStandText(stand: IsoDateTime): string {
  const { datum, uhrzeit } = standTeile(stand);
  return `Stand von ${datum}, ${uhrzeit} Uhr`;
}

/** null = abgelaufen (Regel 1). Regeln 2–5 aus F-92 in dieser Reihenfolge. */
export function offlineAnzeige(e: OfflineGeraet, stand: IsoDateTime, jetzt: Date): OfflineAnzeige | null {
  if (offlineAbgelaufen(stand, jetzt)) return null; // Regel 1
  const { datum, uhrzeit } = standTeile(stand);
  const standText = `Stand von ${datum}, ${uhrzeit} Uhr`;
  const mitStand = (t: string) => `${t} (Stand ${datum}, ${uhrzeit} Uhr)`;
  const veraltet = offlineVeraltet(stand, jetzt);
  const heute = heuteBerlin(jetzt);

  // Die Zeit allein kann eine Prüfung überfällig machen (F-21); gilt für jede Regel.
  const zeitlichUeberfaellig = e.naechsteFaelligkeit !== null && e.naechsteFaelligkeit < heute;
  const aussagen: KompaktAussagen = { ...e.aussagen };
  if (zeitlichUeberfaellig && e.aussagen.pruefung.art !== 'ueberfaellig') {
    aussagen.pruefung = { art: 'ueberfaellig', seit: addTage(e.naechsteFaelligkeit as string, 1) };
  }

  const fertig = (
    a: KompaktAussagen,
    nutzungGrund: OfflineAnzeige['nutzungGrund'],
    ueberschreiben: { nutzung?: string; nutzungZusatz?: string | null },
    zusatz: string | null,
    regel3: boolean,
  ): OfflineAnzeige => {
    const t = kompaktTexte(a);
    return {
      nutzung: a.nutzung,
      nutzungGrund,
      texte: {
        nutzung: ueberschreiben.nutzung ?? t.nutzung,
        nutzungZusatz: ueberschreiben.nutzungZusatz !== undefined ? ueberschreiben.nutzungZusatz : t.nutzungZusatz,
        pruefung: mitStand(t.pruefung),
        maengel: mitStand(t.maengel),
      },
      zusatz,
      standText,
      veraltet,
      zeitlichUeberfaellig: regel3,
    };
  };

  // Regel 2: „Nicht verwenden“ bleibt gültig.
  if (e.aussagen.nutzung === 'nicht_verwenden') {
    return fertig(aussagen, e.aussagen.nutzungGrund, {}, null, false);
  }
  // Regel 3: Fälligkeit inzwischen überschritten.
  if (zeitlichUeberfaellig) {
    return fertig({ ...aussagen, nutzung: 'nicht_verwenden', nutzungGrund: 'pruefung_ueberfaellig' }, 'pruefung_ueberfaellig', {}, null, true);
  }
  // Regel 4: veraltet → nie „Verwendbar“.
  if (veraltet) {
    return fertig(
      { ...aussagen, nutzung: 'unklar', nutzungGrund: null },
      'veraltet',
      { nutzung: OFFLINE_TEXTE.veraltet, nutzungZusatz: null },
      null,
      false,
    );
  }
  // Regel 5: wie im Schnappschuss; „Verwendbar“ nur mit Stand und Zusatz.
  if (aussagen.nutzung === 'verwendbar') {
    return fertig(aussagen, null, { nutzung: `Verwendbar laut Stand ${uhrzeit} Uhr` }, OFFLINE_TEXTE.seitdem, false);
  }
  return fertig(aussagen, aussagen.nutzungGrund, {}, OFFLINE_TEXTE.seitdem, false);
}
