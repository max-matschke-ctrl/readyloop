// Dienste KI-Import I4b (BE-39, §15.9, F-58–F-65). Muster wie die übrigen Dienste: expliziter Kontext (sitzung, repo,
// adapter, heute); Recht, Verfügbarkeit und Limit werden hier geprüft.
// Nicht verhandelbar: KI nur über den KiAdapter, keine Personennamen an die KI (Namensentfernung vor jedem Aufruf),
// die KI erzeugt keine Fristen (Ausgabe wird geprüft, Übernahme läuft über importPruefen/importUebernehmen).
// Die hochgeladene Datei wird nach der Anfrage nicht weiter referenziert (kein Cache, kein globaler Speicher, kein Log, F-64).
import { createHash } from 'node:crypto';
import {
  entferneNamenTabelle,
  entferneNamenText,
  kiGeraeteZuTabelle,
  kiZuordnungFuerTabelle,
  KI_SPALTEN_ZIELFELDER,
  pruefeKiAusgabe,
  tabelleAlsText,
  type Bereinigung,
} from '@/domain/ki-import';
import { can } from '@/domain/rechte';
import {
  KI_BILD_MAX_BYTES,
  KI_GRUPPE_SCHWELLE,
  KI_MAX_AUFRUFE_MA_TAG,
  KI_MAX_AUFRUFE_TAG,
  KI_PDF_MAX_BYTES,
  KI_QUELLEN,
  KI_TEXT_MAX_ZEICHEN,
  KI_ZEITLIMIT_MS,
  KI_ZUSTIMMUNG_VERSION,
  type ActionState,
  type ImportDateiState,
  type ImportEntwurf,
  type ImportZielfeld,
  type ImportZuordnung,
  type IsoDate,
  type KiAusgabe,
  type KiEingabe,
  type KiGeraetVorschlag,
  type KiKontingent,
  type KiKatalogGruppe,
  type KiQuelle,
  type KiStatus,
  type TypenschildState,
  type Sitzung,
} from '@/domain/types';
import { listeGeraetegruppen } from './dienste';
import { bereinigeDateiname, type HochgeladeneDatei } from './import/datei';
import { istPdf, pdfText } from './import/pdf';
import { importSchluessel, signiereTabelle, tabelleGueltig } from './import/signatur';
import { kiModellImModus, kiModus } from './ki/index';
import type { KiAdapter } from './ki/types';
import type { Repository } from './repo/types';

export const KI_MELDUNG = {
  keinRecht: 'Keine Berechtigung für den KI-Import.',
  nichtEingerichtet: 'KI-Import ist nicht eingerichtet.',
  nichtEingeschaltet: 'Der KI-Import ist nicht eingeschaltet.',
  importNichtEingerichtet: 'Import ist nicht eingerichtet.',
  zustimmung: 'Bitte bestätigen Sie den Text.',
  eingeschaltet: 'KI-Import eingeschaltet',
  ausgeschaltet: 'KI-Import ausgeschaltet',
  limit: 'Das Tageslimit für KI-Vorschläge ist erreicht. Morgen wieder verfügbar; ohne KI importieren geht weiter.',
  nichtVerfuegbar: 'Der KI-Vorschlag ist gerade nicht verfügbar. Sie können die Datei ohne KI importieren.',
  veraendert: 'Die Importdaten wurden verändert. Bitte Datei neu hochladen.',
  nurDatei: 'Der Spaltenvorschlag geht nur für Excel- oder CSV-Dateien.',
  keineSpalten: 'Nach dem Entfernen der Spalten mit Personenbezug bleibt keine Spalte übrig.',
  falscherTyp: 'Bitte ein PDF oder ein Foto (JPEG, PNG, WebP) wählen.',
  pdfZuGross: 'Das PDF ist größer als 10 MB. Bitte aufteilen.',
  pdfZuVieleSeiten: 'Das PDF hat mehr als 20 Seiten. Bitte aufteilen.',
  pdfOhneText: 'Dieses PDF enthält keinen lesbaren Text (Scan). Bitte als Excel importieren oder das Typenschild fotografieren.',
  pdfUnlesbar: 'Das PDF lässt sich nicht lesen. Bitte als Excel importieren.',
  textZuLang: 'Der Text des PDFs ist zu lang. Bitte aufteilen.',
  fotoZuGross: 'Das Foto ist nach dem Verkleinern größer als 5 MB. Bitte ein kleineres Foto wählen.',
  fotoBestaetigen: 'Bitte bestätigen Sie, dass nur das Typenschild zu sehen ist.',
  keineGeraete: 'Die KI hat im Dokument keine Geräte gefunden. Sie können die Datei ohne KI importieren.',
} as const;

const darfKiNutzen = (sitzung: Sitzung) => can(sitzung.rolle, 'geraet.importieren');

/** F-58: null, wenn kiModus() === null oder die Rolle weder importieren noch einstellen darf (SIF, PRF, MA). */
export async function holeKiStatus(sitzung: Sitzung, repo: Repository, heute: IsoDate): Promise<KiStatus | null> {
  const modus = kiModus();
  const modell = kiModellImModus();
  if (modus === null || modell === null) return null;
  if (!darfKiNutzen(sitzung) && !can(sitzung.rolle, 'ki.einstellen')) return null;
  const org = sitzung.organisation.id;
  const [einstellung, aufrufeHeute] = await Promise.all([repo.holeKiEinstellung(org), repo.kiAufrufeHeute(org, heute)]);
  return { modus, modell, einstellung, verfuegbar: einstellung.aktiv, aufrufeHeute, maxAufrufe: KI_MAX_AUFRUFE_TAG };
}

/** F-58: nur ADM; einschalten nur mit Zustimmung; speichert Version und Modell; Ereignis ki_import_eingestellt (Repository). */
export async function setzeKiEinstellung(sitzung: Sitzung, repo: Repository, aktiv: boolean, zustimmung: boolean): Promise<ActionState> {
  if (!can(sitzung.rolle, 'ki.einstellen')) return { status: 'fehler', meldung: KI_MELDUNG.keinRecht };
  const modell = kiModellImModus();
  if (kiModus() === null || modell === null) return { status: 'fehler', meldung: KI_MELDUNG.nichtEingerichtet };
  if (aktiv && !zustimmung) return { status: 'fehler', meldung: KI_MELDUNG.zustimmung, feldfehler: { zustimmung: [KI_MELDUNG.zustimmung] } };
  await repo.speichereKiEinstellung(
    sitzung.organisation.id,
    aktiv,
    aktiv ? KI_ZUSTIMMUNG_VERSION : null,
    aktiv ? modell : null,
    { id: sitzung.benutzer.id, name: sitzung.benutzer.name },
  );
  return { status: 'ok', meldung: aktiv ? KI_MELDUNG.eingeschaltet : KI_MELDUNG.ausgeschaltet };
}

/** Recht, Modus, Einstellung und Signatur-Schlüssel. */
async function kiZugang(sitzung: Sitzung, repo: Repository): Promise<ImportDateiState | null> {
  if (!darfKiNutzen(sitzung)) return { status: 'fehler', meldung: KI_MELDUNG.keinRecht };
  if (kiModus() === null) return { status: 'fehler', meldung: KI_MELDUNG.nichtEingerichtet };
  if (importSchluessel() === null) return { status: 'fehler', meldung: KI_MELDUNG.importNichtEingerichtet };
  const einstellung = await repo.holeKiEinstellung(sitzung.organisation.id);
  if (!einstellung.aktiv) return { status: 'fehler', meldung: KI_MELDUNG.nichtEingeschaltet };
  return null;
}

type Aufruf<T> = { ok: true; wert: T } | { ok: false; state: ImportDateiState };

/** F-63: reservieren (null → Limit, kein Aufruf), Adapter, Prüfung, abschließen – auch bei Fehlern (zählt fürs Limit).
 *  `kontingent`/`limitMeldung`: Mitarbeiter-Aufrufe zählen in ihr Teilkontingent (KI_MAX_AUFRUFE_MA_TAG). */
async function rufeKi<T>(
  repo: Repository,
  adapter: KiAdapter,
  org: string,
  quelle: KiQuelle,
  heute: IsoDate,
  eingabe: KiEingabe,
  pruefe: (roh: unknown) => { ok: true; wert: T } | { ok: false },
  { kontingent, limitMeldung }: { kontingent: KiKontingent; limitMeldung: string } = { kontingent: 'buero', limitMeldung: KI_MELDUNG.limit },
): Promise<Aufruf<T>> {
  const id = await repo.kiAufrufReservieren(org, quelle, adapter.modell, heute, kontingent);
  if (id === null) return { ok: false, state: { status: 'fehler', meldung: limitMeldung } };
  let status: 'ok' | 'fehler' = 'fehler';
  let tokenEin: number | null = null;
  let tokenAus: number | null = null;
  try {
    const antwort = await adapter.analysiere(eingabe, { signal: AbortSignal.timeout(KI_ZEITLIMIT_MS) });
    if (!antwort.ok) return { ok: false, state: { status: 'fehler', meldung: KI_MELDUNG.nichtVerfuegbar } };
    tokenEin = antwort.tokenEin;
    tokenAus = antwort.tokenAus;
    const geprueft = pruefe(antwort.roh);
    if (!geprueft.ok) return { ok: false, state: { status: 'fehler', meldung: KI_MELDUNG.nichtVerfuegbar } };
    status = 'ok';
    return { ok: true, wert: geprueft.wert };
  } catch {
    // Keine Ein- oder Ausgaben ins Log (F-61).
    return { ok: false, state: { status: 'fehler', meldung: KI_MELDUNG.nichtVerfuegbar } };
  } finally {
    // Abschluss darf das fachliche Ergebnis nicht überschreiben; nur ein Fehlercode ins Log (F-61).
    try {
      await repo.kiAufrufAbschliessen(id, status, tokenEin, tokenAus);
    } catch (e) {
      console.error('kiAufrufAbschliessen', fehlerCode(e));
    }
  }
}

/** Nur Name/Code eines Fehlers, nie die Meldung (könnte Daten enthalten). */
function fehlerCode(e: unknown): string {
  if (e && typeof e === 'object' && 'code' in e && typeof (e as { code: unknown }).code === 'string') return (e as { code: string }).code;
  return e instanceof Error ? e.name : 'Fehler';
}

function bereinigungsText(b: Bereinigung): string {
  const s = b.spaltenEntfernt.length;
  const a = b.ersetzungen;
  return `${s} ${s === 1 ? 'Spalte' : 'Spalten'} und ${a} ${a === 1 ? 'Angabe' : 'Angaben'} vor dem KI-Aufruf entfernt.`;
}

/** F-60 (1): Spaltenköpfe + ≤ 5 Beispielzeilen nach Namensentfernung an die KI; Werte bleiben aus der Datei.
 *  Ergebnis: neue Zuordnung + Konfidenz, Tabelle neu signiert mit quelle 'ki_tabelle'. */
export async function kiSpaltenVorschlagen(
  sitzung: Sitzung,
  repo: Repository,
  adapter: KiAdapter,
  entwurf: ImportEntwurf,
  heute: IsoDate,
): Promise<ImportDateiState> {
  const zugang = await kiZugang(sitzung, repo);
  if (zugang) return zugang;
  const t = entwurf.tabelle;
  if (!tabelleGueltig(t, sitzung.organisation.id)) return { status: 'fehler', meldung: KI_MELDUNG.veraendert };
  if (t.quelle === 'ki_dokument' || (t.dateiTyp !== 'xlsx' && t.dateiTyp !== 'csv')) return { status: 'fehler', meldung: KI_MELDUNG.nurDatei };

  const org = sitzung.organisation.id;
  const namen = await repo.bekannteNamen(org);
  const bereinigt = entferneNamenTabelle(t.spalten, t.zeilen.map((z) => z.zellen), namen);
  if (bereinigt.spalten.length === 0) return { status: 'fehler', meldung: KI_MELDUNG.keineSpalten };

  const ergebnis = await rufeKi<Extract<KiAusgabe, { art: 'spalten' }>>(
    repo,
    adapter,
    org,
    'tabelle',
    heute,
    { art: 'spalten', spalten: bereinigt.spalten, beispiele: bereinigt.zeilen, zielfelder: [...KI_SPALTEN_ZIELFELDER] },
    (roh) => {
      const p = pruefeKiAusgabe(roh, {
        art: 'spalten',
        gruppen: [],
        quelltext: tabelleAlsText(bereinigt.spalten, bereinigt.zeilen),
        bekannteNamen: namen,
        heute,
        spaltenAnzahl: bereinigt.spalten.length,
      });
      return p.ok && p.ausgabe.art === 'spalten' ? { ok: true, wert: p.ausgabe } : { ok: false };
    },
  );
  if (!ergebnis.ok) return ergebnis.state;

  // Spaltenindex der bereinigten Liste → Index in der Datei
  const zuordnung: ImportZuordnung = {};
  const zuordnungKonfidenz: Partial<Record<ImportZielfeld, number>> = {};
  for (const z of ergebnis.wert.zuordnung) {
    const index = bereinigt.spaltenIndex[z.spalte];
    if (index === undefined) continue;
    zuordnung[z.zielfeld] = index;
    zuordnungKonfidenz[z.zielfeld] = z.konfidenz;
  }
  // Signatur gilt für die ganze Tabelle; nur quelle und ki ändern sich, die Werte bleiben aus der Datei (F-60).
  const { signatur, ...ohneSignatur } = t;
  void signatur;
  const tabelle = signiereTabelle({
    ...ohneSignatur,
    quelle: 'ki_tabelle',
    ki: { modell: adapter.modell, quelle: 'tabelle', bereinigung: bereinigt.bereinigung, zeilen: [] },
  }, org);
  const kopf = ergebnis.wert.kopfzeile;
  const kopfHinweis = kopf !== null && kopf !== t.kopfzeile ? ` Die KI vermutet die Kopfzeile in Zeile ${kopf}; dafür die Datei mit dieser Kopfzeile neu lesen.` : '';
  return {
    status: 'ok',
    meldung: `KI-Vorschlag übernommen. ${bereinigungsText(bereinigt.bereinigung)} Bitte jede Zuordnung prüfen.${kopfHinweis}`,
    tabelle,
    zuordnung,
    zuordnungKonfidenz,
  };
}

type BildMime = 'image/jpeg' | 'image/png' | 'image/webp';

/** Magic Bytes: JPEG, PNG, WebP. */
export function bildTyp(b: Uint8Array): BildMime | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return 'image/png';
  if (b.length >= 12 && String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...b.subarray(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

const feldfehler = (feld: string, meldung: string): ImportDateiState => ({ status: 'fehler', meldung, feldfehler: { [feld]: [meldung] } });

/** KI-Gruppenliste aus dem Katalog (ohne „Sonstiges“). */
async function kiGruppen(repo: Repository): Promise<KiKatalogGruppe[]> {
  return (await listeGeraetegruppen(repo)).filter((g) => g.schluessel !== 'sonstiges').map((g) => ({ schluessel: g.schluessel, label: g.label }));
}

/** F-60 (2, 3): PDF (nur Text, nie die Datei) oder Typenschild-Foto → Vorschläge → signierte Tabelle mit festen Spalten. */
export async function kiDokumentLesen(
  sitzung: Sitzung,
  repo: Repository,
  adapter: KiAdapter,
  datei: HochgeladeneDatei,
  keineNamenBestaetigt: boolean,
  heute: IsoDate,
): Promise<ImportDateiState> {
  const zugang = await kiZugang(sitzung, repo);
  if (zugang) return zugang;
  const inhalt = datei.inhalt;
  const pdf = istPdf(inhalt);
  const mime = pdf ? null : bildTyp(inhalt);
  const quelle: KiQuelle | null = pdf ? 'pdf' : mime ? 'bild' : null;
  if (quelle === null || !KI_QUELLEN.includes(quelle)) return feldfehler('datei', KI_MELDUNG.falscherTyp);

  const org = sitzung.organisation.id;
  let eingabe: KiEingabe;
  let quelltext: string | null = null;
  let bereinigung: Bereinigung = { spaltenEntfernt: [], ersetzungen: 0 };
  const [namen, gruppen] = await Promise.all([repo.bekannteNamen(org), kiGruppen(repo)]);

  if (quelle === 'bild') {
    if (inhalt.byteLength > KI_BILD_MAX_BYTES) return feldfehler('datei', KI_MELDUNG.fotoZuGross);
    if (!keineNamenBestaetigt) return feldfehler('keineNamenBestaetigt', KI_MELDUNG.fotoBestaetigen);
    eingabe = { art: 'bild', daten: inhalt, mime: mime!, gruppen };
  } else {
    if (inhalt.byteLength > KI_PDF_MAX_BYTES) return feldfehler('datei', KI_MELDUNG.pdfZuGross);
    const text = await pdfText(inhalt);
    if (!text.ok) {
      switch (text.fehler) {
        case 'zu_gross':
          return feldfehler('datei', KI_MELDUNG.pdfZuGross);
        case 'zu_viele_seiten':
          return feldfehler('datei', KI_MELDUNG.pdfZuVieleSeiten);
        case 'zu_viel_text':
          return feldfehler('datei', KI_MELDUNG.textZuLang);
        case 'ohne_text':
          return { status: 'fehler', meldung: KI_MELDUNG.pdfOhneText }; // kein Aufruf, kein Zähler
        default:
          return feldfehler('datei', KI_MELDUNG.pdfUnlesbar);
      }
    }
    const sauber = entferneNamenText(text.text, namen);
    if (sauber.text.length > KI_TEXT_MAX_ZEICHEN) return feldfehler('datei', KI_MELDUNG.textZuLang);
    quelltext = sauber.text;
    bereinigung = sauber.bereinigung;
    eingabe = { art: 'text', text: sauber.text, gruppen };
  }

  const ergebnis = await rufeKi<{ geraete: KiGeraetVorschlag[]; entfernt: ImportZielfeld[][] }>(repo, adapter, org, quelle, heute, eingabe, (roh) => {
    const p = pruefeKiAusgabe(roh, { art: eingabe.art, gruppen, quelltext, bekannteNamen: namen, heute, spaltenAnzahl: 0 });
    return p.ok && p.ausgabe.art === 'geraete' ? { ok: true, wert: { geraete: p.ausgabe.geraete, entfernt: p.entfernt } } : { ok: false };
  });
  if (!ergebnis.ok) return ergebnis.state;
  const { geraete, entfernt } = ergebnis.wert;
  if (geraete.length === 0) return { status: 'fehler', meldung: KI_MELDUNG.keineGeraete };

  const tabelle = signiereTabelle(
    kiGeraeteZuTabelle(
      geraete,
      { name: bereinigeDateiname(datei.name), groesse: inhalt.byteLength, sha256: createHash('sha256').update(inhalt).digest('hex'), typ: quelle },
      { modell: adapter.modell, quelle, bereinigung, gruppen, entfernt, schwelle: KI_GRUPPE_SCHWELLE },
    ),
    org,
  );
  const n = geraete.length;
  const gelesen = n === 1 ? '1 Vorschlag gelesen.' : `${n} Vorschläge gelesen.`;
  return {
    status: 'ok',
    meldung: quelle === 'pdf' ? `${gelesen} ${bereinigungsText(bereinigung)}` : gelesen,
    tabelle,
    zuordnung: kiZuordnungFuerTabelle(tabelle),
  };
}

export const TYPENSCHILD_MELDUNG = {
  aus: 'Automatisches Ausfüllen ist nicht eingeschaltet. Bitte Felder von Hand ausfüllen.',
  keinRecht: 'Keine Berechtigung für diese Aktion.',
  nichtsGelesen: 'Auf dem Foto war kein Typenschild lesbar. Bitte Felder von Hand ausfüllen.',
  gelesen: 'Aus dem Foto ausgefüllt. Bitte jedes Feld prüfen.',
  limit: 'Für heute sind keine Foto-Auslesungen mehr frei. Bitte die Felder von Hand ausfüllen; morgen geht es wieder.',
  limitMitarbeiter: `Das Tageskontingent für Typenschild-Fotos von Mitarbeitern (${KI_MAX_AUFRUFE_MA_TAG} je Tag) ist erreicht. Bitte die Felder von Hand ausfüllen; morgen geht es wieder.`,
} as const;

/**
 * Typenschild-Foto → genau ein Gerät (bezeichnung, hersteller, typ, seriennummer, baujahr). Recht: geraet.vorschlagen
 * ODER geraet.anlegen (Mitarbeiter haben geraet.importieren nicht; es wird nichts importiert oder gespeichert).
 * Keine Frist, kein Prüfdatum. Ohne Adapter oder ohne Admin-Einwilligung: kiAus (Handmeldung, kein Aufruf, kein Zähler).
 * Namensentfernung: das Bild enthält nur das Typenschild (Bestätigung Pflicht); bekannte Namen filtern die Ausgabe,
 * für Rollen ohne Zugriff auf die Namensliste (Mitarbeiter) entfällt nur diese Ausgabeprüfung.
 */
export async function typenschildLesen(
  sitzung: Sitzung,
  repo: Repository,
  adapter: KiAdapter | null,
  datei: Pick<HochgeladeneDatei, 'inhalt'>,
  keineNamenBestaetigt: boolean,
  heute: IsoDate,
): Promise<TypenschildState> {
  if (!can(sitzung.rolle, 'geraet.vorschlagen') && !can(sitzung.rolle, 'geraet.anlegen')) {
    return { status: 'fehler', meldung: TYPENSCHILD_MELDUNG.keinRecht };
  }
  const org = sitzung.organisation.id;
  if (adapter === null || !(await repo.kiImportAktiv(org))) return { status: 'fehler', meldung: TYPENSCHILD_MELDUNG.aus, kiAus: true };

  const inhalt = datei.inhalt;
  const mime = bildTyp(inhalt);
  if (mime === null) return feldfehler('datei', KI_MELDUNG.falscherTyp);
  if (inhalt.byteLength > KI_BILD_MAX_BYTES) return feldfehler('datei', KI_MELDUNG.fotoZuGross);
  if (!keineNamenBestaetigt) return feldfehler('keineNamenBestaetigt', KI_MELDUNG.fotoBestaetigen);

  const namen = can(sitzung.rolle, 'geraet.importieren') ? await repo.bekannteNamen(org) : [];
  const gruppen = await kiGruppen(repo);
  // Kontingent nach Rollenart (keine Person); die Datenbank bestimmt es unabhängig davon selbst aus der Rolle.
  const kontingent: KiKontingent = sitzung.rolle === 'admin' || sitzung.rolle === 'verantwortlicher' ? 'buero' : 'mitarbeiter';
  const limitMeldung = kontingent === 'mitarbeiter' ? TYPENSCHILD_MELDUNG.limitMitarbeiter : TYPENSCHILD_MELDUNG.limit;
  const ergebnis = await rufeKi<KiGeraetVorschlag[]>(
    repo,
    adapter,
    org,
    'bild',
    heute,
    { art: 'bild', daten: inhalt, mime, gruppen },
    (roh) => {
      const p = pruefeKiAusgabe(roh, { art: 'bild', gruppen, quelltext: null, bekannteNamen: namen, heute, spaltenAnzahl: 0 });
      return p.ok && p.ausgabe.art === 'geraete' ? { ok: true, wert: p.ausgabe.geraete } : { ok: false };
    },
    { kontingent, limitMeldung },
  );
  if (!ergebnis.ok) return ergebnis.state;
  const g = ergebnis.wert[0];
  if (!g || (g.bezeichnung === null && g.hersteller === null && g.typ === null && g.seriennummer === null && g.baujahr === null)) {
    return { status: 'fehler', meldung: TYPENSCHILD_MELDUNG.nichtsGelesen };
  }
  return {
    status: 'ok',
    meldung: TYPENSCHILD_MELDUNG.gelesen,
    felder: { bezeichnung: g.bezeichnung, hersteller: g.hersteller, typ: g.typ, seriennummer: g.seriennummer, baujahr: g.baujahr },
  };
}
