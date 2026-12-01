// BE-44: Export-Inhalt (F-68, F-70) – rein, mit von Hand gebauten Fixtures.
import { describe, expect, it } from 'vitest';
import {
  betriebKurz,
  dateinameXlsx,
  dateinameZip,
  EXPORT_FRIST_GBU,
  EXPORT_REKONSTRUKTION_HINWEIS,
  EXPORT_SPALTEN_MAENGEL,
  EXPORT_SPALTEN_NACHWEISE,
  EXPORT_SPALTEN_PRUEFUNGEN,
  exportHinweise,
  exportZeilen,
  fristZellen,
  liesmichText,
  nachweiseFuerZip,
  pruefsummenText,
  sichererPfadteil,
  zipPfade,
  type ExportZelle,
} from '@/domain/export';
import { FRIST_B, geraetFixture, nachweisFixture, pruefartFixture, standFixture } from './hilfen/export-stand';

const spalte = (name: string) => EXPORT_SPALTEN_PRUEFUNGEN.indexOf(name);
const wert = (z: ExportZelle) => (z.art === 'leer' ? '' : z.wert);

describe('Fristzellen (F-68)', () => {
  it('Frist vorhanden: Monate, Quelle, Stufe, Fundstelle', () => {
    const z = fristZellen(FRIST_B);
    expect(z[0]).toEqual({ art: 'zahl', wert: 12 });
    expect(z[1]).toEqual({ art: 'text', wert: 'Prüfkatalog' });
    expect(z[2]).toEqual({ art: 'text', wert: 'B' });
    expect(z[3]).toEqual({ art: 'text', wert: 'DGUV Regel 108-007, Abschn. 4' });
    expect(z[8]).toEqual({ art: 'datum', wert: '2026-01-15' });
  });

  it('ohne Frist: „Frist über GBU festlegen“, Quelle und Stufe leer', () => {
    const z = fristZellen(null);
    expect(z[0]).toEqual({ art: 'text', wert: EXPORT_FRIST_GBU });
    expect(z.slice(1).every((x) => x.art === 'leer')).toBe(true);
  });
});

describe('exportZeilen', () => {
  const nb = nachweisFixture({ id: 'n-2', pruefartId: 'p-2', pruefdatum: '2026-07-01', ergebnis: 'nicht_bestanden' });
  const stand = standFixture(
    [
      geraetFixture({
        geraetId: 'g-1',
        pruefarten: [
          pruefartFixture({ pruefartId: 'p-1' }),
          pruefartFixture({ pruefartId: 'p-2', bezeichnung: 'Zusatzprüfung', frist: null, katalogEntwurf: true, letzterNachweis: nb,
            status: { status: 'gbu', faelligAm: null, restTage: null } }),
        ],
        offeneMaengel: [
          { id: 'm-1', pruefartBezeichnung: null, schwere: 'gefaehrlich', beschreibung: '=HYPERLINK("x")', erfasstAm: '2026-11-01T08:00:00.000Z',
            termin: '2026-11-01', terminUeberschritten: true, statusAmStichtag: 'offen', verantwortlichName: 'Marco Lindner', ausNachweisVom: null },
        ],
      }),
      geraetFixture({ geraetId: 'g-2', inventarnummer: 'L-099', bezeichnung: 'Leiter ohne Prüfart', pruefarten: [], gesamtStatus: 'gbu' }),
    ],
    { rekonstruiert: true },
  );

  it('Spaltenanzahl, Gerät ohne Prüfart, Entwurf', () => {
    const z = exportZeilen(stand, [nb]);
    expect(z.pruefungen).toHaveLength(3);
    for (const r of z.pruefungen) expect(r).toHaveLength(EXPORT_SPALTEN_PRUEFUNGEN.length);
    for (const r of z.maengel) expect(r).toHaveLength(EXPORT_SPALTEN_MAENGEL.length);
    for (const r of z.nachweise) expect(r).toHaveLength(EXPORT_SPALTEN_NACHWEISE.length);
    const ohne = z.pruefungen[2];
    expect(wert(ohne[spalte('Frist (Monate)')])).toBe(EXPORT_FRIST_GBU);
    expect(wert(ohne[spalte('Status am Stichtag')])).toBe('Frist über GBU festlegen');
    expect(wert(z.pruefungen[1][spalte('Katalog-Entwurf')])).toBe('ja');
    expect(wert(z.pruefungen[0][spalte('Katalog-Entwurf')])).toBe('');
    expect(wert(z.pruefungen[1][spalte('Letzter Nachweis: Ergebnis')])).toBe('Nicht bestanden, Weiterbetrieb nicht zulässig');
    expect(wert(z.pruefungen[0][spalte('davon gefährlich')])).toBe(1);
  });

  it('nie eine Monatszahl ohne Stufe', () => {
    const z = exportZeilen(stand, []);
    for (const r of z.pruefungen) {
      if (r[spalte('Frist (Monate)')].art === 'zahl') {
        expect(r[spalte('Stufe')].art).toBe('text');
        expect(r[spalte('Quelle')].art).toBe('text');
      }
    }
  });

  it('Info: Entwurfshinweis und Rekonstruktion wörtlich', () => {
    const z = exportZeilen(stand, []);
    const hinweise = z.info.filter(([l]) => l === 'Hinweis').map(([, w]) => wert(w));
    expect(hinweise).toContain(EXPORT_REKONSTRUKTION_HINWEIS);
    expect(hinweise.some((h) => String(h).includes('Entwurf'))).toBe(true);
    expect(exportHinweise({ ...stand, rekonstruiert: false, katalogEntwuerfe: 0 })).not.toContain(EXPORT_REKONSTRUKTION_HINWEIS);
  });

  it('kein Melder-Name in den Zeilen', () => {
    const z = exportZeilen(stand, [nb]);
    expect(JSON.stringify(z)).not.toContain('Jonas Richter');
    expect(JSON.stringify(z)).toContain('Marco Lindner');
  });
});

describe('Namen und Pfade', () => {
  it('betriebKurz', () => {
    expect(betriebKurz('Elbtal Fördertechnik GmbH')).toBe('Elbtal-Foerdertechnik');
    expect(betriebKurz('Müller & Söhne GmbH & Co. KG')).toBe('Mueller-Soehne');
    expect(betriebKurz('Sehr Langer Betriebsname Mit Vielen Wörtern GmbH').length).toBeLessThanOrEqual(30);
    expect(betriebKurz('GmbH')).toBe('Betrieb');
    expect(betriebKurz('Élan Café e.K.')).toBe('Elan-Cafe');
  });

  it('sichererPfadteil', () => {
    expect(sichererPfadteil('Prüfung ÄÖÜ/ß:*?', 60)).toBe('Pruefung_AeOeUe_ss');
    expect(sichererPfadteil('../../etc/passwd')).toBe('etc_passwd');
    expect(sichererPfadteil('x'.repeat(100)).length).toBe(60);
    expect(sichererPfadteil('///')).toBe('unbenannt');
  });

  const n1 = nachweisFixture({ id: 'aaaaaaaa-1111', pruefartId: 'p-1', pruefdatum: '2026-06-01' });
  const n2 = nachweisFixture({ id: 'aaaaaaaa-2222', pruefartId: 'p-1', pruefdatum: '2026-06-01' });
  const stand = standFixture([
    geraetFixture({ geraetId: 'g-1', bereichName: '../Lager', inventarnummer: null, pruefarten: [pruefartFixture({ pruefartId: 'p-1' })] }),
  ]);

  it('zipPfade eindeutig, ohne .. und ohne führenden Schrägstrich', () => {
    const d = zipPfade(stand, [n1, n2]);
    expect(d).toHaveLength(2);
    expect(new Set(d.map((x) => x.pfad)).size).toBe(2);
    for (const x of d) {
      expect(x.pfad).not.toContain('..');
      expect(x.pfad.startsWith('/')).toBe(false);
      expect(x.pfad).toMatch(/^nachweise\/Lager\/Palettenregal_Reihe_A\/Wiederkehrende_Pruefung\/2026-06-01_ohne_maengel_[A-Za-z0-9._-]+\.pdf$/);
      expect(x.url).toBe(`/api/nachweise/${x.nachweisId}`);
    }
    expect(pruefsummenText(d)).toBe(d.map((x) => `${x.sha256}  ${x.pfad}\n`).join(''));
  });
});

describe('nachweiseFuerZip (Q-89)', () => {
  const bestanden = nachweisFixture({ id: 'n-best', pruefartId: 'p-1', pruefdatum: '2026-06-01' });
  const aelter = nachweisFixture({ id: 'n-alt', pruefartId: 'p-1', pruefdatum: '2025-06-01' });
  const neuNb = nachweisFixture({ id: 'n-nb', pruefartId: 'p-1', pruefdatum: '2026-07-01', ergebnis: 'nicht_bestanden' });
  const zukunft = nachweisFixture({ id: 'n-zuk', pruefartId: 'p-1', pruefdatum: '2026-12-01' });
  const fremd = nachweisFixture({ id: 'n-fremd', pruefartId: 'p-x', pruefdatum: '2026-06-01' });
  const stand = standFixture(
    [geraetFixture({ geraetId: 'g-1', pruefarten: [pruefartFixture({ pruefartId: 'p-1', letztePruefung: '2026-06-01', letzterNachweis: neuNb })] })],
    { auswahl: { stichtag: '2026-11-01', bereichIds: [], mitAusgemusterten: false, nachweise: { umfang: 'letzte' } } },
  );
  const alle = [bestanden, aelter, neuNb, zukunft, fremd];

  it('letzte: neuester + Nachweis der letzten bestandenen Prüfung', () => {
    expect(nachweiseFuerZip(stand, { umfang: 'letzte' }, alle).map((n) => n.id)).toEqual(['n-nb', 'n-best']);
  });

  it('zeitraum: genau die im Intervall', () => {
    expect(nachweiseFuerZip(stand, { umfang: 'zeitraum', von: '2025-06-01' }, alle).map((n) => n.id)).toEqual(['n-nb', 'n-best', 'n-alt']);
    expect(nachweiseFuerZip(stand, { umfang: 'zeitraum', von: '2025-06-02' }, alle).map((n) => n.id)).toEqual(['n-nb', 'n-best']);
  });
});

describe('Texte', () => {
  const stand = standFixture([geraetFixture({ geraetId: 'g-1', pruefarten: [pruefartFixture({ pruefartId: 'p-1' })] })], {
    auswahl: { stichtag: '2026-08-15', bereichIds: ['b-lager'], mitAusgemusterten: false, nachweise: { umfang: 'letzte' } },
    rekonstruiert: true,
  });

  it('Dateinamen', () => {
    expect(dateinameXlsx(stand)).toBe('readyloop-pruefstand_Elbtal-Foerdertechnik_2026-08-15.xlsx');
    expect(dateinameZip(stand)).toBe('readyloop-export_Elbtal-Foerdertechnik_2026-08-15.zip');
  });

  it('LIESMICH', () => {
    const t = liesmichText(stand, 3);
    expect(t).toContain('Stichtag: 15.08.2026');
    expect(t).toContain('Erstellt am: 01.12.2026 10:30');
    expect(t).toContain('3 Nachweise');
    expect(t).toContain(EXPORT_REKONSTRUKTION_HINWEIS);
    expect(t).toContain('pruefstand_2026-08-15.xlsx');
    expect(t).not.toContain('Nicht enthalten');
  });
});
