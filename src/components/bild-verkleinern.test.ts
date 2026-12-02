import { describe, expect, it } from 'vitest';
import { MANGEL_FOTO_MAX_KANTE, MANGEL_FOTO_TEXTE, MANGEL_FOTO_ZIEL_BYTES } from '@/domain/types';
import { dekodierFehlerText, fotoDateiname, freiePlaetze, naechsteQualitaet, summeZuGross, zielGroesse } from './bild-verkleinern';

describe('zielGroesse', () => {
  it('verkleinert die lange Kante auf 1600 px und hält das Seitenverhältnis', () => {
    expect(zielGroesse(4000, 3000)).toEqual({ breite: 1600, hoehe: 1200 });
    expect(zielGroesse(3000, 4000)).toEqual({ breite: 1200, hoehe: 1600 });
    expect(MANGEL_FOTO_MAX_KANTE).toBe(1600);
  });
  it('vergrößert nie', () => {
    expect(zielGroesse(800, 600)).toEqual({ breite: 800, hoehe: 600 });
    expect(zielGroesse(1600, 1600)).toEqual({ breite: 1600, hoehe: 1600 });
  });
  it('sehr schmale Bilder behalten mindestens 1 px', () => {
    expect(zielGroesse(10_000, 2)).toEqual({ breite: 1600, hoehe: 1 });
  });
  it('ungültige Maße → 0', () => {
    expect(zielGroesse(0, 100)).toEqual({ breite: 0, hoehe: 0 });
    expect(zielGroesse(Number.NaN, 100)).toEqual({ breite: 0, hoehe: 0 });
  });
});

describe('naechsteQualitaet', () => {
  it('bleibt bei 0,8, wenn das Ergebnis klein genug ist', () => {
    expect(naechsteQualitaet(0.8, MANGEL_FOTO_ZIEL_BYTES)).toBeNull();
  });
  it('versucht über 1,5 MB einmal 0,7, dann nicht weiter', () => {
    expect(naechsteQualitaet(0.8, MANGEL_FOTO_ZIEL_BYTES + 1)).toBe(0.7);
    expect(naechsteQualitaet(0.7, MANGEL_FOTO_ZIEL_BYTES + 1)).toBeNull();
  });
  it('unbekannte Stufe → kein weiterer Versuch', () => {
    expect(naechsteQualitaet(0.5, 10 * 1024 * 1024)).toBeNull();
  });
});

describe('Grenzen', () => {
  it('Summe über 4 MB', () => {
    const mb = 1024 * 1024;
    expect(summeZuGross([2 * mb, 2 * mb])).toBe(false);
    expect(summeZuGross([2 * mb, 2 * mb, 1])).toBe(true);
    expect(summeZuGross([])).toBe(false);
  });
  it('freie Plätze', () => {
    expect(freiePlaetze(0, 3)).toBe(3);
    expect(freiePlaetze(2, 3)).toBe(1);
    expect(freiePlaetze(4, 3)).toBe(0);
  });
  it('Dateinamen', () => {
    expect(fotoDateiname(1)).toBe('foto-1.jpg');
    expect(fotoDateiname(3)).toBe('foto-3.jpg');
  });
});

describe('dekodierFehlerText', () => {
  it('HEIC nach Typ oder Endung', () => {
    expect(dekodierFehlerText('IMG_4711.HEIC', '')).toBe(MANGEL_FOTO_TEXTE.heic);
    expect(dekodierFehlerText('bild', 'image/heif')).toBe(MANGEL_FOTO_TEXTE.heic);
  });
  it('fremdes Format', () => {
    expect(dekodierFehlerText('plan.pdf', 'application/pdf')).toBe(MANGEL_FOTO_TEXTE.format);
  });
  it('bekanntes Format, das sich nicht öffnen lässt → beschädigt', () => {
    expect(dekodierFehlerText('kaputt.jpg', 'image/jpeg')).toBe(MANGEL_FOTO_TEXTE.beschaedigt);
  });
});
