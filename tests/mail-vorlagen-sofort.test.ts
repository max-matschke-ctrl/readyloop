// BE-48: Mail-Vorlage Sofortmeldung (F-76, D-I4d in docs/design/umsetzung-i4.md, US-61).
import { describe, expect, it } from 'vitest';
import type { MangelSofortMail } from '@/domain/mangel-sofort';
import { MANGEL_SOFORT_BEGRUENDUNG } from '@/domain/types';
import { meldeZeitText, renderMangelSofort, type MangelSofortKontext } from '@/server/mail/vorlagen';

const SITE = 'https://app.readyloop.example';
const PERSONEN = ['Katrin Vogel', 'Dr. Jens Hartmann', 'Marco Lindner', 'Sabine Krüger', 'Tobias Berger', 'Jonas Richter', 'Aylin Demir', 'Hans Beispiel'];
const BESCHREIBUNG = 'Seil angerissen – Hans Beispiel informiert';

const MAIL: MangelSofortMail = {
  empfaenger: { benutzerId: 'u-ver', email: 'marco@example.org', rolle: 'verantwortlicher' },
  rolle: 'zustaendig',
  hinweis: null,
  schluessel: 'mangel:mg-1:u-ver',
};
const KONTEXT: MangelSofortKontext = {
  organisationName: 'Elbtal Fördertechnik GmbH',
  geraet: { id: 'g-1', bezeichnung: 'Elektro-Hubwagen', inventarnummer: 'L-002' },
  bereichName: 'Lager',
  pruefartBezeichnung: null,
  mangelId: 'mg-1',
  gemeldetAm: '2026-12-01T08:14:00.000Z', // 09:14 Uhr Berlin
  melderRolle: 'mitarbeiter',
  siteUrl: `${SITE}/`,
  versandId: 'v-1',
};
const render = (m: Partial<MangelSofortMail> = {}, k: Partial<MangelSofortKontext> = {}) => renderMangelSofort({ ...MAIL, ...m }, { ...KONTEXT, ...k });
/** Gerätezeile unter dem Namen (zwischen dem ersten <br> nach dem Namen und dem nächsten <br>). */
const ortZeile = (html: string) => /<b style="font-size:16px;line-height:24px">[^<]*<\/b><br>(.*?)<br>/.exec(html)?.[1];

describe('renderMangelSofort (F-76)', () => {
  it('Betreff, Kopfzeilen, Empfänger, Idempotenz', () => {
    const r = render();
    expect(r.betreff).toBe('Readyloop · Elbtal Fördertechnik GmbH: Gefährlicher Mangel – Elektro-Hubwagen nicht verwenden');
    expect(r.kopfzeilen).toEqual({ 'X-Readyloop-Art': 'mangel_sofort' });
    expect(r.kopfzeilen['List-Unsubscribe']).toBeUndefined();
    expect(r.an).toBe('marco@example.org');
    expect(r.idempotenzSchluessel).toBe('v-1');
  });
  it('Meldezeit in Europe/Berlin (Winter- und Sommerzeit)', () => {
    expect(meldeZeitText('2026-12-01T08:14:00.000Z')).toBe('01.12.2026, 09:14 Uhr');
    expect(meldeZeitText('2026-07-01T22:30:00.000Z')).toBe('02.07.2026, 00:30 Uhr');
  });
  it('Text und HTML: Bereich, Inventarnummer, Rolle des Meldenden, Link, Begründung', () => {
    const { text, html } = render();
    for (const teil of [text, html]) {
      expect(teil).toContain('Lager');
      expect(teil).toContain('L-002');
      expect(teil).toMatch(/gemeldet von:\s+Mitarbeiter\/in/i);
      expect(teil).toContain(`${SITE}/maengel/mg-1`);
      expect(teil).toContain('01.12.2026, 09:14 Uhr');
    }
    expect(html).toContain(MANGEL_SOFORT_BEGRUENDUNG);
    expect(text.replace(/\s+/g, ' ')).toContain(MANGEL_SOFORT_BEGRUENDUNG);
  });
  it('US-61: keine Namen, keine Beschreibung (auch nicht über Kontextfelder)', () => {
    const r = render();
    for (const teil of [r.betreff, r.text, r.html]) {
      for (const n of PERSONEN) expect(teil).not.toContain(n);
      expect(teil).not.toContain(BESCHREIBUNG);
      expect(teil).not.toContain('Seil angerissen');
    }
  });
  it('Abnahme 1: Reihenfolge im HTML', () => {
    const { html } = render();
    const stellen = [
      html.indexOf('bgcolor="#44546a"'),
      html.indexOf('Sofortmeldung gefährlicher Mangel vom 01.12.2026, 09:14 Uhr'),
      html.indexOf('Guten Tag,'),
      html.indexOf('bgcolor="#a6452f"'),
      html.indexOf('✕ Nicht verwenden'),
      html.indexOf('Gefährlicher Mangel gemeldet<'),
      html.indexOf('border-radius:50%'),
      html.indexOf('>!</div>'),
      html.indexOf('Bitte sorgen Sie dafür'),
      html.indexOf('>Mangel öffnen</a>'),
      html.indexOf('aus Datenschutzgründen'),
      html.indexOf(MANGEL_SOFORT_BEGRUENDUNG),
    ];
    expect(stellen.every((s) => s >= 0)).toBe(true);
    expect([...stellen].sort((a, b) => a - b)).toEqual(stellen);
  });
  it('Abnahme 2: genau zwei Links (Button, Benachrichtigungen)', () => {
    const { html } = render();
    expect(html.match(/<a /g)).toHaveLength(2);
    const hrefs = [...html.matchAll(/<a href="([^"]+)"/g)].map((x) => x[1]);
    expect(hrefs).toEqual([`${SITE}/maengel/mg-1`, `${SITE}/einstellungen/benachrichtigungen`]);
  });
  it('Abnahme 4: kein Frist, Monate, Stufe, Abbestellen', () => {
    const { text, html } = render({}, { pruefartBezeichnung: 'Wiederkehrende Prüfung' });
    for (const teil of [text, html]) for (const w of ['Frist', 'Monate', 'Stufe', 'Diese Mails abbestellen']) expect(teil).not.toContain(w);
  });
  it('Abnahme 5: ohne Inventarnummer und Prüfart lautet die Gerätezeile genau „Lager“', () => {
    const r = render({}, { geraet: { ...KONTEXT.geraet, inventarnummer: null }, pruefartBezeichnung: null });
    expect(ortZeile(r.html)).toBe('Lager');
    expect(r.html).not.toContain(' ·  · ');
    expect(r.text).toContain('[!] Elektro-Hubwagen · Lager\n');
    const mit = render({}, { pruefartBezeichnung: 'Wiederkehrende Prüfung' });
    expect(ortZeile(mit.html)).toBe('<span class="m">L-002</span> · Lager · Wiederkehrende Prüfung');
    expect(mit.text).toMatch(/^ {2}Prüfung: +Wiederkehrende Prüfung$/m);
  });
  it('Abnahme 6: Kopie ohne <b>, mit Hinweis', () => {
    const zust = render();
    expect(zust.html).toContain('<b>Sie sind zuständig</b>');
    const k = render({ rolle: 'kopie', empfaenger: { ...MAIL.empfaenger, rolle: 'sifa' } });
    expect(k.html).toContain('<br>Zur Kenntnis</td>');
    expect(k.html).not.toContain('<b>Zur Kenntnis</b>');
    expect(k.text).toMatch(/Rolle: +Zur Kenntnis$/m);
    const h = render({ rolle: 'kopie', hinweis: 'Bereich ohne Verantwortlichen' });
    expect(h.html).toContain('Zur Kenntnis · Bereich ohne Verantwortlichen');
    expect(h.text).toContain('Zur Kenntnis · Bereich ohne Verantwortlichen');
    expect(k.html).toContain('Sie erhalten diese Mail als Sifa bei Elbtal Fördertechnik GmbH.');
  });
  it('Abnahme 7: langer Betrieb und lange Bezeichnung', () => {
    const r = render({}, { organisationName: 'B'.repeat(80), geraet: { ...KONTEXT.geraet, bezeichnung: 'G'.repeat(120) } });
    expect(r.betreff.length).toBeLessThanOrEqual(150);
    expect(r.betreff.endsWith(' nicht verwenden')).toBe(true);
    expect(r.betreff.match(/…/g)).toHaveLength(2);
    const cr = render({}, { organisationName: 'A\r\nB', geraet: { ...KONTEXT.geraet, bezeichnung: 'X\nY' } });
    expect(cr.betreff).not.toMatch(/[\r\n]/);
  });
  it('Abnahme 8: HTML-Regeln und Größe', () => {
    const { html } = render();
    expect(html).not.toContain('\n');
    for (const v of ['#c8902e', '<img', '<script', '<link', '<svg', 'http://']) expect(html).not.toContain(v);
    expect(html.match(/<style>/g)).toHaveLength(2); // .m + MSO-Block
    expect(new TextEncoder().encode(html).length).toBeLessThan(15_000);
  });
  it('Abnahme 9: Textteil höchstens 72 Zeichen außer URLs; Band und Marke', () => {
    const { text } = render({}, { organisationName: 'Elbtal Fördertechnik GmbH mit einem sehr langen Firmennamen und Zusatz', pruefartBezeichnung: 'Wiederkehrende Prüfung nach DGUV Vorschrift 3 durch eine befähigte Person' });
    for (const z of text.split('\n')) if (!z.includes('://')) expect(z.length).toBeLessThanOrEqual(72);
    expect(text).toContain('✕ NICHT VERWENDEN – Gefährlicher Mangel gemeldet');
    expect(text).toContain('[!] ');
  });
  it('Abnahme 10: Vorschauzeile ≤ 110 Zeichen vor der ersten Tabelle', () => {
    const { html } = render({}, { geraet: { ...KONTEXT.geraet, bezeichnung: 'H'.repeat(140) } });
    const v = /<div style="display:none[^>]*>(.*?)(&#847;|<\/div>)/.exec(html)![1];
    expect(v.length).toBeLessThanOrEqual(110);
    expect(html.indexOf('display:none')).toBeLessThan(html.indexOf('<table'));
    expect(render().html).toContain('Elektro-Hubwagen (Lager): Gefährlicher Mangel gemeldet. Gerät nicht verwenden lassen und Mangel bearbeiten.');
  });
  it('Escaping wie BE-24', () => {
    const r = render({}, { organisationName: 'A & B <GmbH>', geraet: { ...KONTEXT.geraet, bezeichnung: '<script>"x"</script>' }, bereichName: "O'Hara" });
    expect(r.html).not.toContain('<script>');
    expect(r.html).toContain('&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
    expect(r.html).toContain('A &amp; B &lt;GmbH&gt;');
    expect(r.html).toContain('O&#39;Hara');
  });
  it('Snapshot Text und HTML', () => {
    const r = render();
    expect(r.text).toMatchSnapshot('text');
    expect(r.html).toMatchSnapshot('html');
    expect(render({ rolle: 'kopie', hinweis: 'Bereich ohne Verantwortlichen' }, { pruefartBezeichnung: 'Wiederkehrende Prüfung' }).text).toMatchSnapshot('text-kopie');
  });
});
