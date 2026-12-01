// BE-38 (I4b, F-58, F-59): KI-Modus, Claude-Adapter mit gemocktem SDK (keine echten Aufrufe), Fake, Prompt, PDF-Text.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KI_MAX_AUSGABE_TOKEN, KI_MODELL_STANDARD, KI_PDF_MAX_BYTES, KI_TEXT_MAX_ZEICHEN, KI_ZEITLIMIT_MS, type KiEingabe } from '@/domain/types';

const sdk = vi.hoisted(() => ({ create: vi.fn(), optionen: [] as unknown[] }));

vi.mock('@anthropic-ai/sdk', async (original) => {
  const echt = await original<typeof import('@anthropic-ai/sdk')>();
  class FakeAnthropic {
    messages = { create: sdk.create };
    constructor(opt: unknown) {
      sdk.optionen.push(opt);
    }
  }
  return { ...echt, default: FakeAnthropic, Anthropic: FakeAnthropic };
});

const { APIConnectionError, APIConnectionTimeoutError, APIUserAbortError, AuthenticationError, InternalServerError, PermissionDeniedError, RateLimitError } =
  await vi.importActual<typeof import('@anthropic-ai/sdk')>('@anthropic-ai/sdk');
const { claudeAdapter } = await import('@/server/ki/claude');
const { fakeKiAdapter } = await import('@/server/ki/fake');
const { holeKiAdapter, kiModell, kiModus } = await import('@/server/ki/index');
const { KI_SYSTEM, KI_WERKZEUG_GERAETE, KI_WERKZEUG_SPALTEN } = await import('@/server/ki/prompt');
const { pdfText } = await import('@/server/import/pdf');

const GRUPPEN = [{ schluessel: 'leiter', label: 'Leitern und Tritte' }];
const TEXT: KiEingabe = { art: 'text', text: 'L-200 | Stehleiter | geprüft am 12.03.2026', gruppen: GRUPPEN };
const BILD: KiEingabe = { art: 'bild', daten: new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]), mime: 'image/jpeg', gruppen: GRUPPEN };
const SPALTEN: KiEingabe = { art: 'spalten', spalten: ['Ding', 'Nr. intern'], beispiele: [['Leiter', 'L-1']], zielfelder: ['bezeichnung', 'inventarnummer'] };

const antwortMitWerkzeug = (name: string, input: unknown) => ({
  content: [{ type: 'text', text: 'ok' }, { type: 'tool_use', id: 't1', name, input }],
  usage: { input_tokens: 1234, output_tokens: 56 },
});
const hdr = new Headers();

const ENV = { ...process.env };
beforeEach(() => {
  sdk.create.mockReset();
  sdk.optionen.length = 0;
});
afterEach(() => {
  process.env = { ...ENV };
});

describe('kiModus und kiModell (F-58, Q-83)', () => {
  it('Demo → fake (ohne Schlüssel); Supabase mit Schlüssel → claude; Supabase ohne → null', () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    expect(kiModus()).toBe('fake');
    expect(holeKiAdapter()?.name).toBe('fake');
    process.env.ANTHROPIC_API_KEY = 'sk-test';
    expect(kiModus()).toBe('fake'); // Demo ignoriert den Schlüssel
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon';
    expect(kiModus()).toBe('claude');
    expect(holeKiAdapter()?.name).toBe('claude');
    delete process.env.ANTHROPIC_API_KEY;
    expect(kiModus()).toBeNull();
    expect(holeKiAdapter()).toBeNull();
  });

  it('KI_MODELL oder Default claude-sonnet-5-5', () => {
    delete process.env.KI_MODELL;
    expect(kiModell()).toBe(KI_MODELL_STANDARD);
    expect(KI_MODELL_STANDARD).toBe('claude-sonnet-5-5');
    process.env.KI_MODELL = 'claude-anderes-modell';
    expect(kiModell()).toBe('claude-anderes-modell');
  });
});

describe('Claude-Adapter (SDK gemockt)', () => {
  const adapter = () => claudeAdapter({ apiKey: 'sk-test', modell: 'modell-aus-env' });

  it('Client: timeout 45 s, keine Wiederholung', () => {
    adapter();
    expect(sdk.optionen[0]).toEqual({ apiKey: 'sk-test', timeout: KI_ZEITLIMIT_MS, maxRetries: 0 });
  });

  it('Erfolg mit Werkzeugaufruf → roh + Token; Anfrage: model, max_tokens, system, ein erzwungenes Werkzeug, kein document-Block', async () => {
    sdk.create.mockResolvedValue(antwortMitWerkzeug(KI_WERKZEUG_GERAETE, { geraete: [] }));
    const r = await adapter().analysiere(TEXT, {});
    expect(r).toEqual({ ok: true, roh: { geraete: [] }, tokenEin: 1234, tokenAus: 56 });
    const [anfrage, opt] = sdk.create.mock.calls[0]!;
    expect(anfrage).toMatchObject({ model: 'modell-aus-env', max_tokens: KI_MAX_AUSGABE_TOKEN, system: KI_SYSTEM });
    expect(anfrage.tools).toHaveLength(1);
    expect(anfrage.tools[0].name).toBe(KI_WERKZEUG_GERAETE);
    expect(anfrage.tool_choice).toEqual({ type: 'tool', name: KI_WERKZEUG_GERAETE });
    expect(anfrage.messages[0].content.map((b: { type: string }) => b.type)).toEqual(['text']);
    expect(JSON.stringify(anfrage)).not.toContain('"document"');
    expect(opt).toMatchObject({ maxRetries: 0, timeout: KI_ZEITLIMIT_MS });
    // Werkzeug-Schema ohne Frist-, Intervall- oder Vorschriftsfelder (F-62)
    expect(JSON.stringify(anfrage.tools[0].input_schema)).not.toMatch(/frist|intervall|vorschrift|herstellerfrist/i);
  });

  it('Bild → image-Block (base64, media_type) + Text; Spalten → Werkzeug spalten_zuordnen', async () => {
    sdk.create.mockResolvedValue(antwortMitWerkzeug(KI_WERKZEUG_GERAETE, { geraete: [] }));
    await adapter().analysiere(BILD, {});
    const bild = sdk.create.mock.calls[0]![0].messages[0].content;
    expect(bild[0]).toEqual({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: Buffer.from(BILD.art === 'bild' ? BILD.daten : []).toString('base64') } });
    expect(bild[1].type).toBe('text');
    sdk.create.mockResolvedValue(antwortMitWerkzeug(KI_WERKZEUG_SPALTEN, { zuordnung: [], kopfzeile: null }));
    await adapter().analysiere(SPALTEN, {});
    const anfrage = sdk.create.mock.calls[1]![0];
    expect(anfrage.tool_choice).toEqual({ type: 'tool', name: KI_WERKZEUG_SPALTEN });
    expect(anfrage.tools[0].input_schema.properties.zuordnung.items.properties.zielfeld.enum).toEqual(['bezeichnung', 'inventarnummer']);
  });

  it.each([
    ['429', () => new RateLimitError(429, undefined, 'rate', hdr), 'rate_limit'],
    ['500', () => new InternalServerError(500, undefined, 'boom', hdr), 'anbieter_fehler'],
    ['401', () => new AuthenticationError(401, undefined, 'auth', hdr), 'konfiguration'],
    ['403', () => new PermissionDeniedError(403, undefined, 'perm', hdr), 'konfiguration'],
    ['Timeout', () => new APIConnectionTimeoutError(), 'zeitueberschreitung'],
    ['Abbruch', () => new APIUserAbortError(), 'zeitueberschreitung'],
    ['Netz', () => new APIConnectionError({ message: 'netz' }), 'anbieter_fehler'],
  ] as const)('Fehler %s → %s', async (_fall, fehler, erwartet) => {
    sdk.create.mockRejectedValue(fehler());
    expect(await adapter().analysiere(TEXT, {})).toEqual({ ok: false, fehler: erwartet });
  });

  it('Antwort ohne Werkzeugaufruf → ungueltige_antwort', async () => {
    sdk.create.mockResolvedValue({ content: [{ type: 'text', text: 'Hier ist die Frist: 12 Monate' }], usage: { input_tokens: 1, output_tokens: 1 } });
    expect(await adapter().analysiere(TEXT, {})).toEqual({ ok: false, fehler: 'ungueltige_antwort' });
  });

  it('keine Ein- oder Ausgaben in Logs', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    sdk.create.mockRejectedValue(new InternalServerError(500, undefined, 'boom', hdr));
    await adapter().analysiere(TEXT, {});
    sdk.create.mockResolvedValue(antwortMitWerkzeug(KI_WERKZEUG_GERAETE, { geraete: [] }));
    await adapter().analysiere(TEXT, {});
    expect([...log.mock.calls, ...err.mock.calls, ...warn.mock.calls]).toEqual([]);
    log.mockRestore();
    err.mockRestore();
    warn.mockRestore();
  });
});

describe('Fake-Adapter (deterministisch, ohne Netz)', () => {
  it('gleiche Eingabe → gleiche Ausgabe; zeichnet die letzte Eingabe auf (Bild ohne Daten)', async () => {
    const a = fakeKiAdapter();
    const b = fakeKiAdapter();
    expect(await a.analysiere(TEXT, {})).toEqual(await b.analysiere(TEXT, {}));
    expect(a.letzteEingabe()).toEqual(TEXT);
    await a.analysiere(BILD, {});
    const letzte = a.letzteEingabe();
    expect(letzte?.art === 'bild' && letzte.daten.byteLength).toBe(0);
    expect(sdk.create).not.toHaveBeenCalled();
  });

  it('spalten: Synonyme 0,9, unscharfe Liste 0,6', async () => {
    const r = await fakeKiAdapter().analysiere(
      { art: 'spalten', spalten: ['Ding', 'Nr. intern', 'Wann zuletzt angeschaut', 'Hersteller'], beispiele: [], zielfelder: ['bezeichnung', 'inventarnummer', 'letztePruefung', 'hersteller'] },
      {},
    );
    expect(r.ok && r.roh).toEqual({
      zuordnung: [
        { zielfeld: 'hersteller', spalte: 3, konfidenz: 0.9 },
        { zielfeld: 'bezeichnung', spalte: 0, konfidenz: 0.6 },
        { zielfeld: 'inventarnummer', spalte: 1, konfidenz: 0.6 },
        { zielfeld: 'letztePruefung', spalte: 2, konfidenz: 0.6 },
      ],
      kopfzeile: null,
    });
  });

  it('text: je Zeile mit Inventarnummer ein Gerät, Datum nur mit wörtlichem Zitat; bild: festes Gerät ohne Datum', async () => {
    const t = await fakeKiAdapter().analysiere({ art: 'text', text: 'Kopf\nL-200 | Stehleiter | Zarges | geprüft am 12.03.2026\nL-201 | Tritt', gruppen: GRUPPEN }, {});
    expect(t.ok && t.roh).toEqual({
      geraete: [
        { bezeichnung: 'Stehleiter', hersteller: 'Zarges', typ: null, seriennummer: null, inventarnummer: 'L-200', baujahr: null, geraetegruppe: { schluessel: 'leiter', konfidenz: 0.85 }, letztePruefung: { datum: '2026-03-12', zitat: '12.03.2026' } },
        { bezeichnung: 'Tritt', hersteller: null, typ: null, seriennummer: null, inventarnummer: 'L-201', baujahr: null, geraetegruppe: null, letztePruefung: null },
      ],
    });
    const b = await fakeKiAdapter().analysiere(BILD, {});
    expect(b.ok && b.roh).toMatchObject({ geraete: [{ bezeichnung: 'Akku-Bohrschrauber', hersteller: 'Beispiel GmbH', geraetegruppe: { schluessel: 'elektro_ortsveraenderlich', konfidenz: 0.92 }, letztePruefung: null }] });
  });
});

describe('pdfText (unpdf, F-60)', () => {
  const fixture = (n: string) => new Uint8Array(readFileSync(path.resolve(__dirname, 'fixtures/import', n)));

  it('PDF mit Textebene → Text mit Seitentrenner', async () => {
    const r = await pdfText(fixture('liste-mit-text.pdf'));
    expect(r).toMatchObject({ ok: true, seiten: 1 });
    if (!r.ok) throw new Error('erwartet Text');
    expect(r.text).toContain('--- Seite 1 ---');
    expect(r.text).toContain('L-200 | Stehleiter 3 Stufen | Zarges | geprüft am 12.03.2026');
  });

  it('Scan ohne Text → ohne_text; zu groß → zu_gross; kein PDF → unlesbar', async () => {
    expect(await pdfText(fixture('scan-ohne-text.pdf'))).toEqual({ ok: false, fehler: 'ohne_text' });
    const gross = new Uint8Array(KI_PDF_MAX_BYTES + 1);
    gross.set([0x25, 0x50, 0x44, 0x46, 0x2d]);
    expect(await pdfText(gross)).toEqual({ ok: false, fehler: 'zu_gross' });
    expect(await pdfText(new TextEncoder().encode('kein pdf'))).toEqual({ ok: false, fehler: 'unlesbar' });
    expect(await pdfText(new TextEncoder().encode('%PDF-kaputt'))).toEqual({ ok: false, fehler: 'unlesbar' });
  });

  it('mehr als 20 Seiten → zu_viele_seiten', async () => {
    const seiten = 21;
    const objekte: string[] = [];
    const kids = Array.from({ length: seiten }, (_, i) => `${i + 3} 0 R`).join(' ');
    objekte.push('<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${kids}] /Count ${seiten} >>`);
    for (let i = 0; i < seiten; i++) objekte.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >>');
    let pdf = '%PDF-1.4\n';
    const offs: number[] = [];
    objekte.forEach((o, i) => {
      offs.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objekte.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
    pdf += `trailer\n<< /Size ${objekte.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    expect(await pdfText(new TextEncoder().encode(pdf))).toEqual({ ok: false, fehler: 'zu_viele_seiten' });
  });

  it('Text über KI_TEXT_MAX_ZEICHEN → zu_viel_text (Abbruch beim Seitenlesen); knapp darunter ok', async () => {
    const baue = (seitenTexte: string[]) => {
      const n = seitenTexte.length;
      const objekte: string[] = ['<< /Type /Catalog /Pages 2 0 R >>'];
      const kids = Array.from({ length: n }, (_, i) => `${4 + 2 * i} 0 R`).join(' ');
      objekte.push(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
      seitenTexte.forEach((t, i) => {
        const strom = `BT /F1 0.001 Tf 0 50 Td (${t}) Tj ET`; // winzige Schrift: pdf.js verwirft Text außerhalb der Seite
        objekte.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + 2 * i} 0 R >>`);
        objekte.push(`<< /Length ${strom.length} >>\nstream\n${strom}\nendstream`);
      });
      let pdf = '%PDF-1.4\n';
      const offs: number[] = [];
      objekte.forEach((o, i) => {
        offs.push(pdf.length);
        pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
      });
      const xref = pdf.length;
      pdf += `xref\n0 ${objekte.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
      pdf += `trailer\n<< /Size ${objekte.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
      return new TextEncoder().encode(pdf);
    };
    const knapp = await pdfText(baue(['A'.repeat(29_000), 'B'.repeat(29_000)]));
    expect(knapp).toMatchObject({ ok: true, seiten: 2 });
    if (!knapp.ok) throw new Error('erwartet Text');
    expect(knapp.text.length).toBeLessThanOrEqual(KI_TEXT_MAX_ZEICHEN);
    expect(await pdfText(baue(['A'.repeat(29_000), 'B'.repeat(29_000), 'C'.repeat(29_000), 'D'.repeat(100)]))).toEqual({ ok: false, fehler: 'zu_viel_text' });
  });
});
