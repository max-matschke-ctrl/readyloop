// Vertrag §17.4 – Stand zum Stichtag (F-67). Rein und deterministisch, ohne Framework-Abhängigkeit, ohne Date.now().
// Nutzt dieselben Statusfunktionen wie die App (berechneStatusImKontext, anlassErledigtDurch, gesamtMitGrund) –
// keine zweite Statuslogik.
import { anlassErledigtDurch } from './anlass';
import { addMonate, istIsoDate } from './datum';
import { EXPORT_STICHTAG_UNGUELTIG, EXPORT_STICHTAG_ZU_ALT, EXPORT_STICHTAG_ZUKUNFT } from './export';
import { berechneStatusImKontext, gesamtMitGrund, naechsteFaelligkeit } from './status';
import { EXPORT_MAX_JAHRE_ZURUECK } from './types';
import type {
  Anlass,
  Bereich,
  Betriebsstatus,
  Datumsherkunft,
  Ereignis,
  FestgelegteFrist,
  Geraet,
  GeraetPruefart,
  Id,
  IsoDate,
  IsoDateTime,
  KatalogEintrag,
  Mangel,
  Nachweis,
  StichtagGeraet,
  StichtagMangel,
  StichtagNachweis,
  StichtagPruefart,
} from './types';

export interface StichtagEingabe {
  geraet: Geraet;
  pruefarten: GeraetPruefart[];
  nachweise: Nachweis[]; // des Geräts
  anlaesse: Anlass[];
  maengel: Mangel[];
  /** des Geräts: frist_freigegeben, betriebsstatus_geaendert, geraet_verschoben (stammdaten_geaendert ignoriert) */
  ereignisse: Ereignis[];
  bereiche: Bereich[];
  katalog: KatalogEintrag[];
  gruppen: { schluessel: string; label: string }[];
  namen: Record<Id, string>; // Benutzer-ID → Name (nur für Verantwortliche von Mängeln)
  aufbewahrungJahre: number | null;
}

// ---------------------------------------------------------------------------
// Zeit
// ---------------------------------------------------------------------------

const BERLIN = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Berlin',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Abstand Europe/Berlin − UTC in Millisekunden zum Zeitpunkt t. */
function berlinVersatz(t: number): number {
  const teile = BERLIN.formatToParts(new Date(t));
  const w = (typ: string) => Number(teile.find((p) => p.type === typ)?.value ?? '0');
  const alsUtc = Date.UTC(w('year'), w('month') - 1, w('day'), w('hour'), w('minute'), w('second'));
  return alsUtc - Math.floor(t / 1000) * 1000;
}

/** Ende des Kalendertags in Europe/Berlin als UTC-Zeitpunkt (für Vergleiche mit IsoDateTime). */
export function endeDesTages(s: IsoDate): IsoDateTime {
  if (!istIsoDate(s)) throw new Error(`Ungültiges Datum: ${s}`);
  const [j, m, t] = s.split('-').map(Number);
  const mitternachtUtc = Date.UTC(j, m - 1, t + 1); // Folgetag 00:00 als „Ortszeit“
  const versatz = berlinVersatz(mitternachtUtc - berlinVersatz(mitternachtUtc));
  return new Date(mitternachtUtc - versatz - 1).toISOString();
}

function zeitwert(iso: IsoDateTime): number {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? Number.POSITIVE_INFINITY : t;
}

/** F-67: heute − 10 Jahre ≤ s ≤ heute und gültiges Datum. */
export function stichtagGueltig(s: string, heute: IsoDate): { ok: true } | { ok: false; fehler: string } {
  if (typeof s !== 'string' || !istIsoDate(s)) return { ok: false, fehler: EXPORT_STICHTAG_UNGUELTIG };
  if (s > heute) return { ok: false, fehler: EXPORT_STICHTAG_ZUKUNFT };
  if (s < addMonate(heute, -12 * EXPORT_MAX_JAHRE_ZURUECK)) return { ok: false, fehler: EXPORT_STICHTAG_ZU_ALT };
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Rekonstruktion
// ---------------------------------------------------------------------------

/** Neueste zuerst: Prüfdatum, dann Erfassung, dann ID (deterministisch). */
function nachNeuestem(a: Nachweis, b: Nachweis): number {
  return b.pruefdatum.localeCompare(a.pruefdatum) || b.erfasstAm.localeCompare(a.erfasstAm) || b.id.localeCompare(a.id);
}

function nachZeitAbsteigend(a: Ereignis, b: Ereignis): number {
  return zeitwert(b.zeitpunkt) - zeitwert(a.zeitpunkt) || b.id.localeCompare(a.id);
}

function alsText(w: unknown): string | null {
  return typeof w === 'string' && w !== '' ? w : null;
}

function istFrist(w: unknown): w is FestgelegteFrist {
  if (typeof w !== 'object' || w === null) return false;
  const f = w as Partial<FestgelegteFrist>;
  return typeof f.monate === 'number' && typeof f.freigegebenAm === 'string' && typeof f.stufe === 'string' && typeof f.quelle === 'string';
}

/** F-67 Nr. 1: Wert am Stichtag durch Zurückrechnen der Ereignisse nach dem Stichtag (neueste zuerst). */
function zurueckgerechnet(
  aktuell: string,
  ereignisse: readonly Ereignis[],
  typ: 'geraet_verschoben' | 'betriebsstatus_geaendert',
  feld: 'vonBereichId' | 'alt',
  ende: number,
): string {
  let wert = aktuell;
  for (const e of ereignisse.filter((x) => x.typ === typ && zeitwert(x.zeitpunkt) > ende).sort(nachZeitAbsteigend)) {
    wert = alsText(e.daten[feld]) ?? wert;
  }
  return wert;
}

/** F-67 Nr. 2: unter aktueller Frist und allen Snapshots `neu` die mit dem spätesten freigegebenAm ≤ Ende S. */
function fristAmStichtag(p: GeraetPruefart, ereignisse: readonly Ereignis[], ende: number): FestgelegteFrist | null {
  const kandidaten: FestgelegteFrist[] = [];
  if (p.frist) kandidaten.push(p.frist);
  for (const e of ereignisse) {
    if (e.typ !== 'frist_freigegeben' || e.daten.pruefartId !== p.id) continue;
    if (istFrist(e.daten.neu)) kandidaten.push(e.daten.neu);
  }
  let beste: FestgelegteFrist | null = null;
  for (const f of kandidaten) {
    const t = zeitwert(f.freigegebenAm);
    if (t > ende) continue;
    if (beste === null || t > zeitwert(beste.freigegebenAm)) beste = f;
  }
  return beste;
}

/** F-67 Nr. 3: spätestes Datum aus bestandenen Nachweisen ≤ S und gespeichertem Datum fremder Herkunft ≤ S. */
function letztePruefungAmStichtag(
  p: GeraetPruefart,
  nachweise: readonly Nachweis[],
  s: IsoDate,
): { datum: IsoDate | null; herkunft: Datumsherkunft } {
  const ausNachweis = nachweise.filter((n) => n.ergebnis !== 'nicht_bestanden' && n.pruefdatum <= s).sort(nachNeuestem)[0];
  const gespeichert =
    p.letztePruefung !== null && p.letztePruefungHerkunft !== 'nachweis' && p.letztePruefungHerkunft !== 'unbekannt' && p.letztePruefung <= s
      ? p.letztePruefung
      : null;
  if (gespeichert !== null && (ausNachweis === undefined || gespeichert >= ausNachweis.pruefdatum)) {
    return { datum: gespeichert, herkunft: p.letztePruefungHerkunft };
  }
  if (ausNachweis !== undefined) return { datum: ausNachweis.pruefdatum, herkunft: 'nachweis' };
  return { datum: null, herkunft: 'unbekannt' };
}

function stichtagNachweis(n: Nachweis): StichtagNachweis {
  return {
    id: n.id,
    pruefartId: n.geraetPruefartId,
    pruefdatum: n.pruefdatum,
    ergebnis: n.ergebnis,
    pruefumfang: n.pruefumfang,
    prueferName: n.prueferName,
    fristEmpfehlungMonate: n.fristEmpfehlungMonate,
    erfasstAm: n.erfasstAm,
    pdfDateiname: n.pdfDateiname,
    pdfSha256: n.pdfSha256,
  };
}

/** Metadaten eines Nachweises für den Export (Dienst, ZIP). */
export function alsStichtagNachweis(n: Nachweis): StichtagNachweis {
  return stichtagNachweis(n);
}

/** F-67 Nr. 4: Anlass am Stichtag offen. */
function anlassOffenAm(a: Anlass, nachweise: readonly Nachweis[], s: IsoDate, ende: number): boolean {
  if (a.datum > s || zeitwert(a.erfasstAm) > ende) return false;
  const aufgehobenAm = a.aufgehobenAm !== null && zeitwert(a.aufgehobenAm) <= ende ? a.aufgehobenAm : null;
  const bis = nachweise.filter((n) => n.pruefdatum <= s);
  return anlassErledigtDurch({ ...a, aufgehobenAm }, bis).offen;
}

/** F-67 Nr. 5: Mangel am Stichtag offen. */
function mangelOffenAm(m: Mangel, s: IsoDate, ende: number): boolean {
  if (zeitwert(m.erfasstAm) > ende) return false;
  if (m.status === 'behoben') return m.behobenAm !== null && m.behobenAm > s;
  return true;
}

function mangelStatusAm(m: Mangel, ende: number): 'offen' | 'in_bearbeitung' {
  if (m.kenntnisAm !== null) return zeitwert(m.kenntnisAm) <= ende ? 'in_bearbeitung' : 'offen';
  // ohne Kenntnis-Zeitpunkt: aktueller Status (z. B. Altdaten) – nie 'behoben'
  return m.status === 'in_bearbeitung' ? 'in_bearbeitung' : 'offen';
}

const SCHWERE_RANG = { gefaehrlich: 0, erheblich: 1, gering: 2 } as const;

/** Nachfrist (F-82): ausgemustert am + Jahre bzw. unbegrenzt. */
function aufbewahrungBisAus(ausgemustertAm: IsoDate, jahre: number | null): IsoDate | 'unbegrenzt' {
  return jahre === null ? 'unbegrenzt' : addMonate(ausgemustertAm, 12 * jahre);
}

/** Kalendertag (Europe/Berlin) eines UTC-Zeitpunkts. */
function datumBerlin(iso: IsoDateTime): IsoDate {
  const t = zeitwert(iso);
  const d = new Date(t + berlinVersatz(t));
  return d.toISOString().slice(0, 10);
}

/** F-67: Stand am Ende von `stichtag` (Europe/Berlin); null, wenn das Gerät am Stichtag nicht existierte. */
export function standZumStichtag(e: StichtagEingabe, stichtag: IsoDate): StichtagGeraet | null {
  const s = stichtag;
  const ende = zeitwert(endeDesTages(s));
  const g = e.geraet;
  if (zeitwert(g.angelegtAm) > ende) return null;

  const ereignisse = e.ereignisse.filter((x) => x.geraetId === null || x.geraetId === g.id);
  const bereichName = (id: Id) => e.bereiche.find((b) => b.id === id)?.name ?? '';

  // Nr. 1: Bereich und Betriebsstatus
  const bereichIdAmS = zurueckgerechnet(g.bereichId, ereignisse, 'geraet_verschoben', 'vonBereichId', ende);
  const betriebsstatus = zurueckgerechnet(g.betriebsstatus, ereignisse, 'betriebsstatus_geaendert', 'alt', ende) as Betriebsstatus;
  let ausgemustertAm: IsoDate | null = null;
  if (betriebsstatus === 'ausgemustert') {
    const aus = ereignisse
      .filter((x) => x.typ === 'betriebsstatus_geaendert' && x.daten.neu === 'ausgemustert' && zeitwert(x.zeitpunkt) <= ende)
      .sort(nachZeitAbsteigend)[0];
    // Ohne Ereignis (z. B. Altdaten): Zeitpunkt aus dem Gerät, falls bekannt und nicht nach dem Stichtag.
    const ausGeraet = g.betriebsstatus === 'ausgemustert' && g.ausgemustertAm && zeitwert(g.ausgemustertAm) <= ende ? g.ausgemustertAm : null;
    ausgemustertAm = aus ? datumBerlin(aus.zeitpunkt) : ausGeraet ? datumBerlin(ausGeraet) : null;
  }

  const freigegeben = new Set(e.katalog.filter((k) => k.freigabestatus === 'freigegeben').map((k) => k.schluessel));
  const eigeneNachweise = e.nachweise.filter((n) => n.geraetId === g.id);

  // Nr. 2–4, 6: je Prüfart
  const pruefarten: StichtagPruefart[] = e.pruefarten
    .filter((p) => p.geraetId === g.id)
    .map((p) => {
      const nachweise = eigeneNachweise.filter((n) => n.geraetPruefartId === p.id);
      const frist = fristAmStichtag(p, ereignisse, ende);
      const letzte = letztePruefungAmStichtag(p, nachweise, s);
      const letzterNachweis = nachweise.filter((n) => n.pruefdatum <= s).sort(nachNeuestem)[0] ?? null;
      const offeneAnlaesse = e.anlaesse.filter((a) => a.geraetPruefartId === p.id && anlassOffenAm(a, nachweise, s, ende)).length;
      const status = berechneStatusImKontext({ frist, letztePruefung: letzte.datum }, s, {
        betriebsstatus,
        anlassOffen: offeneAnlaesse > 0,
        nichtBestanden: letzterNachweis?.ergebnis === 'nicht_bestanden',
      });
      return {
        pruefartId: p.id,
        bezeichnung: p.bezeichnung,
        katalogSchluessel: p.katalogSchluessel,
        katalogEntwurf: p.katalogSchluessel !== null && !freigegeben.has(p.katalogSchluessel),
        frist,
        herstellerfrist:
          p.herstellerfristMonate !== null ? { monate: p.herstellerfristMonate, quelle: p.herstellerfristQuelle ?? '' } : null,
        gbuDokument: p.gbuDokument,
        letztePruefung: letzte.datum,
        letztePruefungHerkunft: letzte.herkunft,
        status,
        letzterNachweis: letzterNachweis ? stichtagNachweis(letzterNachweis) : null,
        offeneAnlaesse,
      };
    })
    .sort((a, b) => a.bezeichnung.localeCompare(b.bezeichnung, 'de') || a.pruefartId.localeCompare(b.pruefartId));

  // Nr. 5: Mängel
  const offen = e.maengel.filter((m) => m.geraetId === g.id && mangelOffenAm(m, s, ende));
  const offeneMaengel: StichtagMangel[] = offen
    .map((m) => ({
      id: m.id,
      pruefartBezeichnung: m.geraetPruefartId ? (e.pruefarten.find((p) => p.id === m.geraetPruefartId)?.bezeichnung ?? null) : null,
      schwere: m.schwere,
      beschreibung: m.beschreibung,
      erfasstAm: m.erfasstAm,
      termin: m.termin,
      terminUeberschritten: m.termin < s,
      statusAmStichtag: mangelStatusAm(m, ende),
      verantwortlichName: m.verantwortlichId ? (e.namen[m.verantwortlichId] ?? null) : null,
      ausNachweisVom: m.nachweisId ? (e.nachweise.find((n) => n.id === m.nachweisId)?.pruefdatum ?? null) : null,
    }))
    .sort(
      (a, b) =>
        SCHWERE_RANG[a.schwere] - SCHWERE_RANG[b.schwere] ||
        a.termin.localeCompare(b.termin) ||
        a.erfasstAm.localeCompare(b.erfasstAm) ||
        a.id.localeCompare(b.id),
    );

  // Nr. 6: Gesamtstatus
  const gesamt = gesamtMitGrund(
    pruefarten.map((p) => p.status),
    offen.some((m) => m.schwere === 'gefaehrlich'),
  );

  return {
    geraetId: g.id,
    bezeichnung: g.bezeichnung,
    inventarnummer: g.inventarnummer,
    geraetegruppe: g.geraetegruppe,
    geraetegruppeLabel: e.gruppen.find((x) => x.schluessel === g.geraetegruppe)?.label ?? (g.geraetegruppe === 'sonstiges' ? 'Sonstiges' : g.geraetegruppe),
    kategorie: g.kategorie,
    hersteller: g.hersteller,
    typ: g.typ,
    seriennummer: g.seriennummer,
    baujahr: g.baujahr,
    bereichId: g.bereichId,
    bereichName: bereichName(g.bereichId),
    bereichAmStichtag: bereichIdAmS !== g.bereichId ? { id: bereichIdAmS, name: bereichName(bereichIdAmS) } : null,
    betriebsstatus,
    ausgemustertAm,
    // ausgemustert ohne bekannten Zeitpunkt (Bestand vor I4e): unbegrenzt, keine Schätzung
    aufbewahrungBis:
      betriebsstatus !== 'ausgemustert' ? null : ausgemustertAm !== null ? aufbewahrungBisAus(ausgemustertAm, e.aufbewahrungJahre) : 'unbegrenzt',
    gesamtStatus: gesamt.status,
    gesamtStatusGrund: gesamt.grund,
    naechsteFaelligkeit: naechsteFaelligkeit(pruefarten.map((p) => p.status)),
    pruefarten,
    offeneMaengel,
  };
}
