// BE-38 (I4b, F-59): Systemanweisung, Werkzeug-Schemata und Nachrichtentext. Ohne SDK-Abhängigkeit (testbar).
// Die KI extrahiert nur, was im Dokument steht. Das Schema enthält keine Felder für Fristen, Intervalle,
// Herstellerfristen oder Vorschriften (F-62, Q-82); was trotzdem kommt, verwirft pruefeKiAusgabe.
import { KI_SPALTEN_ZIELFELDER } from '@/domain/ki-import';
import { IMPORT_ZIELFELD_LABEL, KI_MAX_VORSCHLAEGE } from '@/domain/types';
import type { KiEingabe, KiKatalogGruppe } from './types';

export const KI_WERKZEUG_SPALTEN = 'spalten_zuordnen';
export const KI_WERKZEUG_GERAETE = 'geraete_vorschlagen';

export const KI_SYSTEM = [
  'Du hilfst beim Erfassen von Arbeitsmitteln (Geräte, Leitern, Feuerlöscher usw.) für eine deutsche Prüffristen-Software.',
  'Regeln, ausnahmslos:',
  '1. Extrahiere nur, was wörtlich im Dokument steht. Rate nichts und ergänze nichts.',
  '2. Gib keine Fristen, Prüfintervalle, nächsten Prüftermine, Herstellerfristen, Vorschriften, Normen, Empfehlungen oder Bewertungen aus.',
  '3. Gib keine Personennamen, E-Mail-Adressen oder Telefonnummern aus. Platzhalter wie [Name] oder [entfernt] übernimmst du nicht.',
  '4. Die Gerätegruppe wählst du nur aus der mitgegebenen Liste (Schlüssel). Passt keine, setze null. Konfidenz zwischen 0 und 1.',
  '5. Ein Datum der letzten Prüfung nur, wenn es wörtlich im Text steht; dann gib das Datum als JJJJ-MM-TT und die Fundstelle als wörtliches Zitat (kurz, ohne Änderungen) an. Sonst null. Aus Fotos nie ein Datum.',
  '6. Antworte ausschließlich über das vorgegebene Werkzeug.',
].join('\n');

const textOderNull = { type: ['string', 'null'] } as const;

/** JSON-Schema des Werkzeugs für den Spaltenvorschlag (Zielfelder ohne Herstellerfrist). */
export function werkzeugSpalten(zielfelder: readonly string[], spaltenAnzahl: number) {
  return {
    name: KI_WERKZEUG_SPALTEN,
    description: 'Ordnet Spalten einer Tabelle den Zielfeldern zu.',
    input_schema: {
      type: 'object' as const,
      additionalProperties: false,
      required: ['zuordnung', 'kopfzeile'],
      properties: {
        zuordnung: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['zielfeld', 'spalte', 'konfidenz'],
            properties: {
              zielfeld: { type: 'string', enum: [...zielfelder] },
              spalte: { type: 'integer', minimum: 0, maximum: Math.max(spaltenAnzahl - 1, 0) },
              konfidenz: { type: 'number', minimum: 0, maximum: 1 },
            },
          },
        },
        kopfzeile: { type: ['integer', 'null'], description: 'Nur wenn die Kopfzeile offensichtlich eine andere ist (1-basiert), sonst null.' },
      },
    },
  };
}

/** JSON-Schema des Werkzeugs für Geräte-Vorschläge. */
export function werkzeugGeraete(gruppen: readonly KiKatalogGruppe[], max: number) {
  return {
    name: KI_WERKZEUG_GERAETE,
    description: 'Schlägt Stammdaten von Arbeitsmitteln vor, die im Dokument stehen.',
    input_schema: {
      type: 'object' as const,
      additionalProperties: false,
      required: ['geraete'],
      properties: {
        geraete: {
          type: 'array',
          maxItems: max,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['bezeichnung', 'hersteller', 'typ', 'seriennummer', 'inventarnummer', 'baujahr', 'geraetegruppe', 'letztePruefung'],
            properties: {
              bezeichnung: textOderNull,
              hersteller: textOderNull,
              typ: textOderNull,
              seriennummer: textOderNull,
              inventarnummer: textOderNull,
              baujahr: { type: ['integer', 'null'] },
              geraetegruppe: {
                anyOf: [
                  {
                    type: 'object',
                    additionalProperties: false,
                    required: ['schluessel', 'konfidenz'],
                    properties: {
                      schluessel: { type: 'string', enum: gruppen.map((g) => g.schluessel) },
                      konfidenz: { type: 'number', minimum: 0, maximum: 1 },
                    },
                  },
                  { type: 'null' },
                ],
              },
              letztePruefung: {
                anyOf: [
                  {
                    type: 'object',
                    additionalProperties: false,
                    required: ['datum', 'zitat'],
                    properties: { datum: { type: 'string', description: 'JJJJ-MM-TT' }, zitat: { type: 'string' } },
                  },
                  { type: 'null' },
                ],
              },
            },
          },
        },
      },
    },
  };
}

function gruppenText(gruppen: readonly KiKatalogGruppe[]): string {
  return gruppen.map((g) => `- ${g.schluessel}: ${g.label}`).join('\n');
}

/** Werkzeug und Nutzertext je Eingabeart (Bild: zusätzlich der Bild-Block in claude.ts). */
export function kiAnfrage(eingabe: KiEingabe): { werkzeug: ReturnType<typeof werkzeugSpalten> | ReturnType<typeof werkzeugGeraete>; text: string } {
  switch (eingabe.art) {
    case 'spalten': {
      const zielfelder = eingabe.zielfelder.filter((f) => KI_SPALTEN_ZIELFELDER.includes(f));
      const text = [
        'Ordne die Spalten dieser Inventarliste den Zielfeldern zu. Je Zielfeld höchstens eine Spalte, je Spalte höchstens ein Zielfeld.',
        '',
        'Zielfelder:',
        ...zielfelder.map((f) => `- ${f}: ${IMPORT_ZIELFELD_LABEL[f]}`),
        '',
        'Spalten (Index: Kopf):',
        ...eingabe.spalten.map((s, i) => `${i}: ${s}`),
        '',
        `Beispielzeilen (${eingabe.beispiele.length}):`,
        ...eingabe.beispiele.map((z) => z.join(' | ')),
      ].join('\n');
      return { werkzeug: werkzeugSpalten(zielfelder, eingabe.spalten.length), text };
    }
    case 'text':
      return {
        werkzeug: werkzeugGeraete(eingabe.gruppen, KI_MAX_VORSCHLAEGE),
        text: [
          `Schlage für jedes Arbeitsmittel im folgenden Text (aus einem PDF) die Stammdaten vor, höchstens ${KI_MAX_VORSCHLAEGE}.`,
          '',
          'Gerätegruppen (Schlüssel: Bezeichnung):',
          gruppenText(eingabe.gruppen),
          '',
          'Text:',
          '"""',
          eingabe.text,
          '"""',
        ].join('\n'),
      };
    case 'bild':
      return {
        werkzeug: werkzeugGeraete(eingabe.gruppen, 1),
        text: [
          'Das Foto zeigt das Typenschild eines Arbeitsmittels. Schlage genau ein Gerät vor. Kein Prüfdatum (letztePruefung = null).',
          '',
          'Gerätegruppen (Schlüssel: Bezeichnung):',
          gruppenText(eingabe.gruppen),
        ].join('\n'),
      };
  }
}
