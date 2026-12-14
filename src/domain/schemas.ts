// Vertrag Inkrement 1 + 2 + I3M + I3 + I4a + I4b + I4c – siehe docs/backlog.md §3.2, §5.2, §7.2, §9.2, §13.2, §15.2 und §17.2
import { z } from 'zod';
import {
  ABBESTELLBARE_MAIL_ARTEN,
  AUFBEWAHRUNG_MAX_JAHRE,
  DOKUMENT_MAX_BYTES,
  ANLASS_ARTEN,
  DEMO_ROLLEN,
  EINLADBARE_ROLLEN,
  EINSATZORTE,
  ERSTERFASSUNG_HERKUNFT,
  ESKALATION_MAX_TAGE,
  GERAET_VORSCHLAG_TEXTE,
  ETIKETTEN_MAX,
  GERAETE_KATEGORIEN,
  IMPORT_DATEITYPEN,
  IMPORT_MAX_BYTES,
  IMPORT_MAX_KOPFZEILE,
  IMPORT_MAX_SPALTEN,
  IMPORT_MAX_ZEILEN,
  IMPORT_MAX_ZELLE,
  IMPORT_QUELLEN,
  IMPORT_ZIELFELDER,
  KI_BILD_MAX_BYTES,
  KI_PDF_MAX_BYTES,
  KI_QUELLEN,
  MAIL_ARTEN,
  MANGEL_FOTO_MAX_JE_MANGEL,
  MANGEL_FOTO_TEXTE,
  MANGEL_SCHWEREN,
  PRUEF_ERGEBNISSE,
  PRUEFER_TYPEN,
  STAFFEL_MAX_TAGE,
  STAFFEL_MAX_WERTE,
  VERSAND_STATUS,
  WAEHLBARER_BETRIEBSSTATUS,
  type ImportDateiTyp,
  type ImportEntwurf,
} from './types';

export const PDF_MAX_BYTES = 10 * 1024 * 1024;

const leerZuNull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);
const optText = (max: number) => z.preprocess(leerZuNull, z.string().trim().max(max).nullable());
const isoDate = z.iso.date();
const pflichtId = z.string().min(1);
const optId = z.preprocess(leerZuNull, z.string().min(1).nullable());
const checkbox = z.preprocess((v) => v === 'on', z.boolean());
const email = z.preprocess(
  (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
  z.email({ error: 'Bitte eine gültige E-Mail-Adresse angeben.' }),
);
export const PASSWORT_MIN = 10;

/** Relativer Rücksprung; Prüfung auf Sicherheit zusätzlich mit sichererRuecksprung (I3M). */
const ruecksprung = z.preprocess((v) => (v === undefined ? null : v), optText(300)); // fehlendes Feld = null

// I3M: + next (F-20)
export const demoRolleSchema = z.object({ rolle: z.enum(DEMO_ROLLEN), next: ruecksprung });

export const pruefartEingabeSchema = z
  .object({
    katalogSchluessel: z.string().min(1).nullable(),
    bezeichnung: z.string().trim().min(2).max(120),
    herstellerfristMonate: z.number().int().min(1).max(120).nullable(),
    herstellerfristQuelle: z.string().trim().max(200).nullable(),
    letztePruefung: isoDate.nullable(),
    letztePruefungHerkunft: z.enum(ERSTERFASSUNG_HERKUNFT),
  })
  .refine((p) => (p.letztePruefung === null) === (p.letztePruefungHerkunft === 'unbekannt'), {
    message: 'Ohne Datum ist die Herkunft „unbekannt“, mit Datum Prüfbericht oder Plakette.',
    path: ['letztePruefungHerkunft'],
  });
export type PruefartEingabe = z.infer<typeof pruefartEingabeSchema>;

export const geraetAnlegenSchema = z.object({
  bezeichnung: z.string().trim().min(2).max(120),
  inventarnummer: optText(60),
  bereichId: z.string().min(1),
  geraetegruppe: z.string().min(1), // 'sonstiges' erlaubt
  kategorie: z.enum(GERAETE_KATEGORIEN),
  hersteller: optText(120),
  typ: optText(120),
  seriennummer: optText(120),
  baujahr: z.preprocess(leerZuNull, z.coerce.number().int().min(1950).max(2100).nullable()),
  einsatzort: z.preprocess(leerZuNull, z.enum(EINSATZORTE).nullable()),
  pruefartenJson: z
    .string()
    .transform((s, ctx) => {
      try {
        return JSON.parse(s) as unknown;
      } catch {
        ctx.addIssue({ code: 'custom', message: 'Prüfarten unlesbar' });
        return z.NEVER;
      }
    })
    .pipe(z.array(pruefartEingabeSchema).min(1, 'Mindestens eine Prüfart').max(10)),
});
export type GeraetAnlegenEingabe = z.infer<typeof geraetAnlegenSchema>;

export const fristFreigebenSchema = z.discriminatedUnion('modus', [
  z.object({
    modus: z.literal('vorschlag'),
    geraetPruefartId: z.string().min(1),
    nachweisId: optId, // F-13: Bezug auf Nachweis, muss zur selben Prüfart gehören
  }),
  z.object({
    modus: z.literal('gbu'),
    geraetPruefartId: z.string().min(1),
    monate: z.coerce.number().int().min(1).max(120),
    fundstelle: z.string().trim().min(3).max(200),
    begruendung: z.string().trim().min(10).max(1000),
    nachweisId: optId, // F-13
  }),
]);
export type FristFreigebenEingabe = z.infer<typeof fristFreigebenSchema>;

export const nachweisErfassenSchema = z.object({
  geraetPruefartId: z.string().min(1),
  pruefdatum: isoDate, // zusätzlich in der Action: ≤ heute
  ergebnis: z.enum(PRUEF_ERGEBNISSE),
  pruefumfang: z.string().trim().min(3).max(500),
  prueferName: z.string().trim().min(2).max(120),
  unterschriftImPdf: z.literal('on', { error: 'Bitte bestätigen, dass das PDF die Unterschrift enthält.' }).transform(() => true),
  pdf: z.file().min(1, 'PDF fehlt').max(PDF_MAX_BYTES, 'PDF größer als 10 MB').mime('application/pdf'),
  fristEmpfehlungMonate: z.preprocess(leerZuNull, z.coerce.number().int().min(1).max(120).nullable()), // F-13
});
export type NachweisErfassenEingabe = z.infer<typeof nachweisErfassenSchema>;

// ---------- Inkrement 2 (§5.2) ----------

// Auth
// I3M: + next (F-20)
export const anmeldenSchema = z.object({ email, passwort: z.string().min(1, 'Passwort fehlt'), next: ruecksprung });
export const passwortVergessenSchema = z.object({ email });
export const passwortSetzenSchema = z
  .object({
    passwort: z.string().min(PASSWORT_MIN, `Mindestens ${PASSWORT_MIN} Zeichen`).max(72),
    passwortWiederholung: z.string(),
  })
  .refine((d) => d.passwort === d.passwortWiederholung, {
    message: 'Passwörter stimmen nicht überein.',
    path: ['passwortWiederholung'],
  });
export const organisationWaehlenSchema = z.object({ organisationId: pflichtId });
/** Review I2 (Befund 7): Einladungs-/Reset-Link; verifyOtp erst nach Klick auf der Bestätigungsseite. */
export const OTP_TYPEN = ['invite', 'recovery'] as const;
export const otpBestaetigenSchema = z.object({
  token_hash: z.string().trim().min(1).max(2000),
  type: z.enum(OTP_TYPEN),
  next: z.unknown(), // wird per sichererRuecksprung (src/server/pfade.ts) bereinigt
});

// Verwaltung
export const bereichSpeichernSchema = z.object({
  bereichId: optId, // null = neu
  name: z.string().trim().min(2).max(80),
  einsatzort: z.enum(EINSATZORTE),
});
export type BereichSpeichernEingabe = z.infer<typeof bereichSpeichernSchema>;

export const mitgliedEinladenSchema = z
  .object({
    email,
    name: z.string().trim().min(2).max(120),
    rolle: z.enum(EINLADBARE_ROLLEN),
    bereichIds: z.array(pflichtId).max(50), // formData.getAll
    prueferTypen: z.array(z.enum(PRUEFER_TYPEN)).max(PRUEFER_TYPEN.length), // formData.getAll
  })
  .refine((d) => d.rolle !== 'verantwortlicher' || d.bereichIds.length > 0, {
    message: 'Verantwortliche brauchen mindestens einen Bereich.',
    path: ['bereichIds'],
  });
export type MitgliedEinladenEingabe = z.infer<typeof mitgliedEinladenSchema>;

export const mitgliedAendernSchema = z
  .object({
    mitgliedschaftId: pflichtId,
    name: z.string().trim().min(2).max(120),
    rolle: z.enum(EINLADBARE_ROLLEN),
    bereichIds: z.array(pflichtId).max(50),
    prueferTypen: z.array(z.enum(PRUEFER_TYPEN)).max(PRUEFER_TYPEN.length),
    aktiv: checkbox,
  })
  .refine((d) => d.rolle !== 'verantwortlicher' || d.bereichIds.length > 0, {
    message: 'Verantwortliche brauchen mindestens einen Bereich.',
    path: ['bereichIds'],
  });
export type MitgliedAendernEingabe = z.infer<typeof mitgliedAendernSchema>;
// Dienst normalisiert: bereichIds nur bei 'verantwortlicher', prueferTypen nur bei 'pruefer', sonst [].

// Geräte und Prüfarten
export const prueferZuweisenSchema = z.object({ geraetPruefartId: pflichtId, prueferId: optId }); // null = Zuweisung entfernen
export type PrueferZuweisenEingabe = z.infer<typeof prueferZuweisenSchema>;

export const gbuDokumentSetzenSchema = z
  .object({
    geraetPruefartId: pflichtId,
    titel: optText(200), // null = Verweis entfernen
    url: z.preprocess(leerZuNull, z.url({ protocol: /^https$/, error: 'Nur https-Links.' }).max(500).nullable()),
  })
  .refine((d) => d.titel !== null || d.url === null, { message: 'Link nur mit Titel.', path: ['titel'] });
export type GbuDokumentSetzenEingabe = z.infer<typeof gbuDokumentSetzenSchema>;

export const betriebsstatusSetzenSchema = z.object({
  geraetId: pflichtId,
  betriebsstatus: z.enum(WAEHLBARER_BETRIEBSSTATUS),
  begruendung: optText(500),
});
export type BetriebsstatusSetzenEingabe = z.infer<typeof betriebsstatusSetzenSchema>;

export const geraetVerschiebenSchema = z.object({ geraetId: pflichtId, bereichId: pflichtId, begruendung: optText(500) });
export type GeraetVerschiebenEingabe = z.infer<typeof geraetVerschiebenSchema>;

// Anlass
export const anlassErfassenSchema = z.object({
  geraetId: pflichtId,
  geraetPruefartIds: z.array(pflichtId).min(1, 'Mindestens eine Prüfart wählen.').max(10), // formData.getAll
  art: z.enum(ANLASS_ARTEN),
  datum: isoDate, // zusätzlich im Dienst: ≤ heute
  beschreibung: z.string().trim().min(5).max(1000),
});
export type AnlassErfassenEingabe = z.infer<typeof anlassErfassenSchema>;

export const anlassAufhebenSchema = z.object({ anlassId: pflichtId, grund: z.string().trim().min(10).max(500) });
export type AnlassAufhebenEingabe = z.infer<typeof anlassAufhebenSchema>;

// Mängel
/** I5: Leere Dateifelder (ohne Auswahl, Größe 0) werden vor der Prüfung entfernt. Inhalt prüft der Dienst (pruefeFotos). */
export const fotosFeld = z.preprocess(
  (v) => (Array.isArray(v) ? v : v == null ? [] : [v]).filter((f) => f instanceof File && f.size > 0),
  z.array(z.file()).max(MANGEL_FOTO_MAX_JE_MANGEL, MANGEL_FOTO_TEXTE.zuViele),
);

export const mangelErfassenSchema = z.object({
  geraetId: pflichtId,
  geraetPruefartId: optId,
  nachweisId: optId,
  beschreibung: z.string().trim().min(5).max(1000),
  schwere: z.enum(MANGEL_SCHWEREN),
  termin: isoDate, // zusätzlich im Dienst: ≥ heute
  verantwortlichId: optId, // Prüfer: immer null
  zurueck: optText(300), // relativer Pfad für Redirect, sonst Default
  fotos: fotosFeld, // I5
});
export type MangelErfassenEingabe = z.infer<typeof mangelErfassenSchema>;

export const mangelKenntnisSchema = z.object({ mangelId: pflichtId, verantwortlichId: pflichtId, termin: isoDate });
export type MangelKenntnisEingabe = z.infer<typeof mangelKenntnisSchema>;

export const mangelBehebenSchema = z.object({
  mangelId: pflichtId,
  behobenAm: isoDate, // ≤ heute und ≥ Erfassungsdatum
  behobenDurch: z.string().trim().min(2).max(120),
  behebung: z.string().trim().min(5).max(1000),
});
export type MangelBehebenEingabe = z.infer<typeof mangelBehebenSchema>;

// ---------- Inkrement I3M (§7.2) ----------

// Mitarbeiter
export const geraetAktionSchema = z.object({ geraetId: pflichtId }); // uebernehmen, zurueckgeben, uebernahmeBeenden
export type GeraetAktionEingabe = z.infer<typeof geraetAktionSchema>;
export const mangelMeldenSchema = z.object({
  geraetId: pflichtId,
  schwere: z.enum(MANGEL_SCHWEREN),
  beschreibung: z.string().trim().min(5, 'Mindestens 5 Zeichen').max(1000),
  fotos: fotosFeld, // I5
});
export type MangelMeldenEingabe = z.infer<typeof mangelMeldenSchema>;
export const geraeteSucheSchema = z.object({ q: z.string().trim().min(2, 'Mindestens 2 Zeichen').max(80) });

// Verwaltung
export const geraetZuordnenSchema = z.object({ geraetId: pflichtId, benutzerId: optId }); // null = Zuordnung lösen
export type GeraetZuordnenEingabe = z.infer<typeof geraetZuordnenSchema>;
export const etikettErneuernSchema = z.object({
  geraetId: pflichtId,
  bestaetigung: z.literal('on', { error: 'Bitte bestätigen, dass der alte Aufkleber ungültig wird.' }),
});
export type EtikettErneuernEingabe = z.infer<typeof etikettErneuernSchema>;
export const mitarbeiterEinladenSchema = z.object({ email, name: z.string().trim().min(2).max(120) });
export type MitarbeiterEinladenEingabe = z.infer<typeof mitarbeiterEinladenSchema>;

// Etiketten (searchParams, nicht FormData)
export const etikettenFilterSchema = z.object({
  geraetIds: z.array(pflichtId).max(ETIKETTEN_MAX).default([]),
  bereichId: optId,
  kategorie: z.preprocess(leerZuNull, z.enum(GERAETE_KATEGORIEN).nullable()),
});

// ---------- Inkrement I3 (§9.2) ----------

const tage = (min: number, max: number) =>
  z.coerce.number({ error: 'Bitte eine ganze Zahl angeben.' }).int().min(min, `Mindestens ${min}.`).max(max, `Höchstens ${max}.`);
const idListe = z.array(z.string().min(1)).default([]);

/** Action liest staffel/sifaEmpfaenger/adminEmpfaenger mit formData.getAll() und entfernt leere Werte vorher. */
export const erinnerungEinstellungSchema = z
  .object({
    bereichId: z.string().min(1),
    staffel: z
      .array(tage(1, STAFFEL_MAX_TAGE))
      .min(1, 'Mindestens ein Vorlauf.')
      .max(STAFFEL_MAX_WERTE, `Höchstens ${STAFFEL_MAX_WERTE} Werte.`)
      .refine((a) => new Set(a).size === a.length, 'Jeder Wert nur einmal.')
      .transform((a) => [...a].sort((x, y) => y - x)),
    eskalationVerantwortlicher: tage(0, ESKALATION_MAX_TAGE),
    eskalationSifa: tage(0, ESKALATION_MAX_TAGE),
    eskalationAdmin: tage(0, ESKALATION_MAX_TAGE),
    sifaInKopie: z.preprocess((v) => v === 'on', z.boolean()),
    sifaAuswahl: z.enum(['alle', 'auswahl']),
    sifaEmpfaenger: idListe,
    adminAuswahl: z.enum(['alle', 'auswahl']),
    adminEmpfaenger: idListe,
  })
  .refine((v) => v.eskalationVerantwortlicher <= v.eskalationSifa, {
    message: 'Sifa frühestens am Tag der Verantwortlichen.',
    path: ['eskalationSifa'],
  })
  .refine((v) => v.eskalationSifa <= v.eskalationAdmin, {
    message: 'Admin frühestens am Tag der Sifa.',
    path: ['eskalationAdmin'],
  })
  .refine((v) => v.sifaAuswahl === 'alle' || v.sifaEmpfaenger.length > 0, {
    message: 'Mindestens eine Sifa auswählen oder „alle“ wählen.',
    path: ['sifaEmpfaenger'],
  })
  .refine((v) => v.adminAuswahl === 'alle' || v.adminEmpfaenger.length > 0, {
    message: 'Mindestens einen Admin auswählen oder „alle“ wählen.',
    path: ['adminEmpfaenger'],
  });
export type ErinnerungEinstellungEingabe = z.infer<typeof erinnerungEinstellungSchema>;

export const bereichIdSchema = z.object({ bereichId: z.string().min(1) });

export const benachrichtigungSchema = z.object({
  art: z.enum(ABBESTELLBARE_MAIL_ARTEN),
  abgemeldet: z.enum(['ja', 'nein']).transform((v) => v === 'ja'),
});

export const abmeldenTokenSchema = z.object({
  t: z.string().min(20).max(500),
  aktion: z.enum(['abmelden', 'anmelden']),
});

export const erinnerungslaufSchema = z.object({
  heute: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? null : v), z.iso.date().nullable()).default(null),
});

/** Für searchParams von /erinnerungen/protokoll; ungültige Werte → safeParse-Fehler → Defaults. */
export const protokollFilterSchema = z.object({
  von: z.iso.date().optional(),
  bis: z.iso.date().optional(),
  status: z.enum([...VERSAND_STATUS, 'probleme']).optional(),
  art: z.enum(MAIL_ARTEN).optional(),
  bereich: z.string().min(1).optional(), // → ProtokollFilter.bereichId
  seite: z.coerce.number().int().min(1).max(1000).optional(),
});

// ---------- Import (I4a, F-49–F-57) ----------

/** String → JSON.parse; Fehler „Importdaten unlesbar“ (Muster wie pruefartenJson). */
const jsonText = z.string().transform((s, ctx) => {
  try {
    return JSON.parse(s) as unknown;
  } catch {
    ctx.addIssue({ code: 'custom', message: 'Importdaten unlesbar' });
    return z.NEVER;
  }
});

/** Felder neben der Datei (File wird in der Action auf Typ und Größe geprüft). */
export const importDateiSchema = z.object({
  blatt: optText(100),
  kopfzeile: z.preprocess(leerZuNull, z.coerce.number().int().min(1).max(IMPORT_MAX_KOPFZEILE).nullable()),
});

const MAX_BYTES_JE_TYP: Record<ImportDateiTyp, number> = {
  xlsx: IMPORT_MAX_BYTES,
  csv: IMPORT_MAX_BYTES,
  pdf: KI_PDF_MAX_BYTES,
  bild: KI_BILD_MAX_BYTES,
};

const kiZeilenMetaSchema = z.object({
  gruppeVorschlag: z
    .object({ schluessel: z.string().min(1).max(100), label: z.string().max(200), konfidenz: z.number().min(0).max(1) })
    .nullable(),
  datumZitat: z.string().max(IMPORT_MAX_ZELLE).nullable(),
  entfernt: z.array(z.enum(IMPORT_ZIELFELDER)).max(IMPORT_ZIELFELDER.length),
});

/** I4b (§15.1): KI-Daten einer Tabelle; ohne Transformationen (Signatur). */
const kiTabellenMetaSchema = z.object({
  modell: z.string().min(1).max(100),
  quelle: z.enum(KI_QUELLEN),
  bereinigung: z.object({
    spaltenEntfernt: z.array(z.string().max(IMPORT_MAX_ZELLE)).max(IMPORT_MAX_SPALTEN),
    ersetzungen: z.number().int().min(0),
  }),
  zeilen: z.array(z.object({ nr: z.number().int().min(1), meta: kiZeilenMetaSchema })).max(IMPORT_MAX_ZEILEN),
});

// Tabelle ohne Transformationen: die Signatur (F-50) gilt für exakt diese Werte.
const importZeileSchema = z.object({
  nr: z.number().int().min(1),
  zellen: z.array(z.string().max(IMPORT_MAX_ZELLE)).max(IMPORT_MAX_SPALTEN),
  gekuerzt: z.array(z.number().int().min(0).max(IMPORT_MAX_SPALTEN - 1)).max(IMPORT_MAX_SPALTEN),
});

const importTabelleSchema = z
  .object({
    quelle: z.enum(IMPORT_QUELLEN),
    dateiname: z.string().min(1).max(200),
    dateiTyp: z.enum(IMPORT_DATEITYPEN),
    dateiGroesse: z.number().int().min(1).max(Math.max(IMPORT_MAX_BYTES, KI_PDF_MAX_BYTES, KI_BILD_MAX_BYTES)),
    dateiSha256: z.string().regex(/^[0-9a-f]{64}$/),
    blatt: z.string().max(100).nullable(),
    blaetter: z.array(z.string().max(100)).max(IMPORT_MAX_SPALTEN),
    kopfzeile: z.number().int().min(1),
    spalten: z.array(z.string().max(IMPORT_MAX_ZELLE)).min(1).max(IMPORT_MAX_SPALTEN),
    zeilen: z.array(importZeileSchema).max(IMPORT_MAX_ZEILEN),
    ki: kiTabellenMetaSchema.nullable(),
    signatur: z.string().min(1).max(200),
  })
  .refine((t) => t.zeilen.every((r) => r.zellen.length === t.spalten.length), {
    message: 'Importdaten unlesbar',
    path: ['zeilen'],
  })
  // I4b: Quelle, Dateityp, Größe und KI-Daten müssen zusammenpassen (die Signatur deckt sie ohnehin ab).
  .refine((t) => t.dateiGroesse <= MAX_BYTES_JE_TYP[t.dateiTyp], { message: 'Importdaten unlesbar', path: ['dateiGroesse'] })
  .refine(
    (t) =>
      t.quelle === 'datei'
        ? t.ki === null && (t.dateiTyp === 'xlsx' || t.dateiTyp === 'csv')
        : t.quelle === 'ki_tabelle'
          ? t.ki !== null && t.ki.quelle === 'tabelle' && (t.dateiTyp === 'xlsx' || t.dateiTyp === 'csv')
          : t.ki !== null && (t.dateiTyp === 'pdf' || t.dateiTyp === 'bild') && t.ki.quelle === t.dateiTyp,
    { message: 'Importdaten unlesbar', path: ['ki'] },
  );

const importZuordnungSchema = z.partialRecord(z.enum(IMPORT_ZIELFELDER), z.number().int().min(0).max(IMPORT_MAX_SPALTEN - 1));

const importVorgabenSchema = z.object({
  bereichId: z.string().min(1).nullable(),
  kategorie: z.enum(GERAETE_KATEGORIEN).nullable(),
  geraetegruppe: z.string().min(1).max(100).nullable(),
  pruefartBezeichnung: z.string().max(120).nullable(),
  herstellerfristBestaetigt: z.boolean(),
  herstellerfristQuelle: z.string().max(200).nullable(),
});

const importUeberschreibungSchema = z.object({
  nr: z.number().int().min(1),
  bereichId: z.string().min(1).optional(),
  kategorie: z.enum(GERAETE_KATEGORIEN).optional(),
  geraetegruppe: z.string().min(1).max(100).optional(),
});

/** Struktur des Entwurfs; Signatur und Inhalt prüft der Dienst (F-50). Grenzen: zeilen ≤ IMPORT_MAX_ZEILEN,
 *  spalten ≤ IMPORT_MAX_SPALTEN, Zellen ≤ IMPORT_MAX_ZELLE, Zuordnung 0 ≤ i < spalten.length und ohne doppelte Spalten,
 *  ueberschreibungen ≤ IMPORT_MAX_ZEILEN. */
export const importEntwurfSchema: z.ZodType<ImportEntwurf> = z
  .object({
    tabelle: importTabelleSchema,
    zuordnung: importZuordnungSchema,
    vorgaben: importVorgabenSchema,
    ueberschreibungen: z.array(importUeberschreibungSchema).max(IMPORT_MAX_ZEILEN),
  })
  .refine((e) => Object.values(e.zuordnung).every((i) => i === undefined || i < e.tabelle.spalten.length), {
    message: 'Zuordnung verweist auf eine Spalte, die es nicht gibt.',
    path: ['zuordnung'],
  })
  .refine(
    (e) => {
      const indizes = Object.values(e.zuordnung).filter((i): i is number => i !== undefined);
      return new Set(indizes).size === indizes.length;
    },
    { message: 'Eine Spalte ist mehreren Feldern zugeordnet.', path: ['zuordnung'] },
  );

export const importPruefenSchema = z.object({ entwurfJson: jsonText.pipe(importEntwurfSchema) });
export const importUebernehmenSchema = importPruefenSchema.extend({
  zeilen: z.array(z.coerce.number().int().min(1)).min(1, 'Bitte mindestens eine Zeile auswählen.').max(IMPORT_MAX_ZEILEN),
});

// ---------- KI-Import (I4b, §15.2, F-58) ----------

export const kiEinstellungSchema = z
  .object({ aktiv: z.enum(['ja', 'nein']), zustimmung: checkbox })
  .refine((v) => v.aktiv === 'nein' || v.zustimmung, { message: 'Bitte bestätigen Sie den Text.', path: ['zustimmung'] });

/** Pflicht der Bestätigung nur bei Bildern (prüft der Dienst). */
export const kiDokumentSchema = z.object({ keineNamenBestaetigt: checkbox });
// kiSpaltenVorschlagen nutzt importPruefenSchema (entwurfJson)

// ---------- Export zum Stichtag (I4c, §17.2 Teil A, F-66–F-72) ----------

const uuid = z.uuid();
const leerZuUndefined = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);
/** GET-Parameter kommen einzeln als string oder mehrfach als string[]. */
const alsListe = (v: unknown) => (v === undefined ? [] : typeof v === 'string' ? [v] : v);

/** GET-Parameter der Export-Seite und -Routen; `bereich` mehrfach. Grenzen des Stichtags prüft der Dienst
 *  (heute − 10 Jahre … heute, `stichtagGueltig`); Default heute setzt der Dienst vor dem Parsen. */
export const exportAuswahlSchema = z
  .object({
    stichtag: isoDate,
    bereich: z.preprocess(alsListe, z.array(uuid).max(50)),
    ausgemustert: z.preprocess(leerZuUndefined, z.enum(['1']).optional()),
    nachweise: z.preprocess(leerZuUndefined, z.enum(['letzte', 'zeitraum']).default('letzte')),
    von: z.preprocess(leerZuUndefined, isoDate.optional()), // Pflicht bei 'zeitraum', ≤ stichtag
    zip: z.preprocess(leerZuUndefined, z.enum(['1']).optional()), // nur /api/export/xlsx: kein Protokoll (F-71)
  })
  .refine((v) => v.nachweise !== 'zeitraum' || (v.von !== undefined && v.von <= v.stichtag), {
    message: 'Bitte ein Startdatum vor dem Stichtag angeben.',
    path: ['von'],
  });
export type ExportAuswahlEingabe = z.infer<typeof exportAuswahlSchema>;

// ---------- Gerätelebenszyklus (I4e, §17.2 Teil C, F-79–F-84) ----------

const begruendung10 = z.string().trim().min(10, 'Mindestens 10 Zeichen').max(500, 'Höchstens 500 Zeichen');

/** F-79: Begründung 10–500, Pflicht-Checkbox AUSMUSTERUNG_BESTAETIGUNG. */
export const ausmusternSchema = z.object({
  geraetId: uuid,
  begruendung: begruendung10,
  bestaetigt: checkbox.refine((v) => v, 'Bitte bestätigen.'),
});
export type AusmusternEingabe = z.infer<typeof ausmusternSchema>;

/** F-81: nur ADM, Begründung 10–500. */
export const reaktivierenSchema = z.object({ geraetId: uuid, begruendung: begruendung10 });
export type ReaktivierenEingabe = z.infer<typeof reaktivierenSchema>;

/** F-83: Baujahr 1900 … aktuelles Jahr (zur Laufzeit). */
const optionalJahr = z.preprocess(
  leerZuNull,
  z.coerce
    .number({ error: 'Bitte ein Jahr angeben.' })
    .int('Bitte ein Jahr angeben.')
    .min(1900, 'Baujahr ab 1900')
    .refine((j) => j <= new Date().getFullYear(), 'Baujahr nicht in der Zukunft')
    .nullable(),
);

/** F-83: änderbare Stammdaten. einsatzort '' = wie Bereich. Gerätegruppe, Bereich, Prüfarten sind nicht änderbar (Q-101). */
export const stammdatenSchema = z.object({
  geraetId: uuid,
  bezeichnung: z.string().trim().min(2, 'Mindestens 2 Zeichen').max(120, 'Höchstens 120 Zeichen'),
  inventarnummer: optText(40),
  hersteller: optText(120),
  typ: optText(120),
  seriennummer: optText(120),
  baujahr: optionalJahr,
  einsatzort: z.preprocess((v) => (v === null || v === undefined ? '' : v), z.enum(['', ...EINSATZORTE])),
  kategorie: z.enum(GERAETE_KATEGORIEN),
  folgenBestaetigt: checkbox,
});
export type StammdatenEingabe = z.infer<typeof stammdatenSchema>;

/** F-82: 'unbegrenzt' oder 1–30 Jahre. */
export const aufbewahrungSchema = z
  .object({
    modus: z.enum(['unbegrenzt', 'jahre']),
    jahre: z.preprocess(
      leerZuUndefined,
      z.coerce
        .number({ error: 'Bitte 1 bis 30 Jahre angeben.' })
        .int('Bitte 1 bis 30 Jahre angeben.')
        .min(1, 'Bitte 1 bis 30 Jahre angeben.')
        .max(AUFBEWAHRUNG_MAX_JAHRE, 'Bitte 1 bis 30 Jahre angeben.')
        .optional(),
    ),
  })
  .refine((v) => v.modus === 'unbegrenzt' || v.jahre !== undefined, { message: 'Bitte 1 bis 30 Jahre angeben.', path: ['jahre'] });
export type AufbewahrungEingabe = z.infer<typeof aufbewahrungSchema>;

export const DOKUMENT_FEHLT = 'Bitte eine PDF-Datei wählen.';
export const DOKUMENT_ZU_GROSS = 'Die Datei ist größer als 10 MB.';

/** F-84: Titel leer → Dateiname ohne Endung (dann 3–200, prüft der Dienst); Datei wie Nachweis-PDF. */
export const dokumentHochladenSchema = z.object({
  geraetId: uuid,
  titel: z.preprocess((v) => (v === null || v === undefined ? undefined : v), z.string().trim().max(200, 'Höchstens 200 Zeichen').optional()),
  datei: z.file({ error: DOKUMENT_FEHLT }).min(1, DOKUMENT_FEHLT).max(DOKUMENT_MAX_BYTES, DOKUMENT_ZU_GROSS),
});
export type DokumentHochladenEingabe = z.infer<typeof dokumentHochladenSchema>;

// ---------- Inkrement 5 (§20.2) ----------
// Actions übergeben fotos als formData.getAll('fotos') (nicht über felder()).
export const mangelFotoNachreichenSchema = z.object({
  mangelId: pflichtId,
  fotos: fotosFeld.refine((a) => a.length >= 1, 'Bitte mindestens ein Foto wählen.'),
});
export type MangelFotoNachreichenEingabe = z.infer<typeof mangelFotoNachreichenSchema>;
export const mangelFotoEntfernenSchema = z.object({
  fotoId: pflichtId,
  grund: z.string().trim().min(10, MANGEL_FOTO_TEXTE.entfernenGrund).max(500, MANGEL_FOTO_TEXTE.entfernenGrund),
  bestaetigt: z.literal('on', { error: 'Bitte bestätigen, dass die Datei endgültig gelöscht wird.' }),
});
export type MangelFotoEntfernenEingabe = z.infer<typeof mangelFotoEntfernenSchema>;
/** F-95: erneuter Versuch, die Datei eines entfernten Fotos zu löschen. */
export const mangelFotoDateiLoeschenSchema = z.object({ fotoId: pflichtId });
export type MangelFotoDateiLoeschenEingabe = z.infer<typeof mangelFotoDateiLoeschenSchema>;
export const nfcBeschriebenSchema = z.object({ geraetId: pflichtId, schreibgeschuetzt: z.enum(['0', '1']).transform((v) => v === '1') });
export type NfcBeschriebenEingabe = z.infer<typeof nfcBeschriebenSchema>;

// ---------- Geräte-Vorschlag durch Mitarbeiter ----------

/** Höchstens ein Foto (Typenschild); leere Dateifelder zählen nicht. Inhalt prüft der Dienst (pruefeFotos). */
const einFotoFeld = z.preprocess(
  (v) => (Array.isArray(v) ? v : v == null ? [] : [v]).filter((f) => f instanceof File && f.size > 0),
  z.array(z.file()).max(1, GERAET_VORSCHLAG_TEXTE.einFoto),
);

export const geraetVorschlagenSchema = z.object({
  bereichId: pflichtId,
  bezeichnung: z.string().trim().min(2).max(120),
  hersteller: optText(120),
  typ: optText(120),
  seriennummer: optText(120),
  inventarnummer: optText(60),
  fotos: einFotoFeld,
});
export type GeraetVorschlagenEingabe = z.infer<typeof geraetVorschlagenSchema>;

/** Annehmen = normales Anlegen (Prüfarten ohne Frist, Frist nur über Katalog/GBU-Freigabe) + Verweis auf den Vorschlag. */
export const geraetVorschlagAnnehmenSchema = geraetAnlegenSchema.extend({ vorschlagId: pflichtId });
export type GeraetVorschlagAnnehmenEingabe = z.infer<typeof geraetVorschlagAnnehmenSchema>;

export const geraetVorschlagAblehnenSchema = z.object({
  vorschlagId: pflichtId,
  grund: optText(500),
});
export type GeraetVorschlagAblehnenEingabe = z.infer<typeof geraetVorschlagAblehnenSchema>;
