// BE-57: Betriebsanleitung (F-84) mit dem Demo-Repository – US-66: Magic Bytes, Größe, Anzahl, Titel, Ereignis, Lesen.
import { beforeEach, describe, expect, it } from 'vitest';
import { DOKUMENT_FEHLT, DOKUMENT_ZU_GROSS } from '@/domain/schemas';
import { AUSGEMUSTERT_FEHLER, DOKUMENT_MAX_BYTES, type DemoRolle, type Sitzung } from '@/domain/types';
import { holeGeraetDetail, sitzungFuerDemoRolle } from '@/server/dienste';
import { DOKUMENT_GRENZE_ERREICHT, dokumentHochladen, holeDokumentPdf, istPdf, KEIN_PDF, TITEL_LAENGE } from '@/server/dienste-dokumente';
import { geraetAusmustern } from '@/server/dienste-lebenszyklus';
import { platzhalterPdf, sha256Hex } from '@/server/pdf';
import { DEMO_BENUTZER_IDS, DEMO_ORG2_ID, DEMO_ORG_ID } from '@/server/repo/demo/daten';
import { erzeugeDemoRepository, type DemoRepository } from '@/server/repo/demo/repository';

const HEUTE = '2026-12-01';
const JETZT = new Date('2026-12-01T09:30:00.000Z');

let repo: DemoRepository;
beforeEach(() => {
  repo = erzeugeDemoRepository(HEUTE);
});
const sitzung = async (rolle: DemoRolle, org?: string): Promise<Sitzung> => (await sitzungFuerDemoRolle(repo, rolle, org))!;
const idVon = async (inv: string) => (await repo.listeGeraete(DEMO_ORG_ID)).find((g) => g.inventarnummer === inv)!.id;
const PDF = platzhalterPdf('Betriebsanleitung');
const datei = (inhalt: Uint8Array = PDF, name = 'Anleitung Regal.pdf') => ({ name, groesse: inhalt.length, inhalt });
async function hochladen(inv: string, rolle: DemoRolle = 'verantwortlicher', titel: string | null = 'Betriebsanleitung SSI Schäfer', d = datei()) {
  return dokumentHochladen(await sitzung(rolle), repo, { geraetId: await idVon(inv), titel, datei: d }, JETZT);
}

describe('istPdf', () => {
  it('nur %PDF- am Anfang', () => {
    expect(istPdf(PDF)).toBe(true);
    expect(istPdf(new TextEncoder().encode('%PDF'))).toBe(false);
    expect(istPdf(new TextEncoder().encode('<html>%PDF-1.7'))).toBe(false);
  });
});

describe('dokumentHochladen (US-66)', () => {
  it('VER Lager lädt für L-003 hoch: Metadaten, Detail neueste zuerst, Ereignis', async () => {
    const r = await hochladen('L-003');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const geraetId = await idVon('L-003');
    const d = (await holeGeraetDetail(await sitzung('sifa'), repo, HEUTE, geraetId, JETZT))!;
    expect(d.dokumente).toHaveLength(1);
    expect(d.dokumente[0]).toMatchObject({
      id: r.id, art: 'betriebsanleitung', titel: 'Betriebsanleitung SSI Schäfer', dateiname: 'Anleitung Regal.pdf', groesse: PDF.length,
      sha256: sha256Hex(PDF), hochgeladenVon: DEMO_BENUTZER_IDS.marco, hochgeladenVonName: 'Marco Lindner', hochgeladenAm: JETZT.toISOString(),
    });
    const e = (await repo.listeEreignisse(DEMO_ORG_ID)).filter((x) => x.typ === 'dokument_hochgeladen');
    expect(e).toHaveLength(1);
    expect(e[0]).toMatchObject({ geraetId, akteurName: 'Marco Lindner' });
    expect(e[0].daten).toEqual({ dokumentId: r.id, art: 'betriebsanleitung', titel: 'Betriebsanleitung SSI Schäfer', dateiname: 'Anleitung Regal.pdf' });
    const spaeter = new Date('2026-12-01T10:00:00Z');
    expect((await dokumentHochladen(await sitzung('admin'), repo, { geraetId, titel: 'Ersatzteilliste Regal', datei: datei() }, spaeter)).ok).toBe(true);
    expect((await holeGeraetDetail(await sitzung('sifa'), repo, HEUTE, geraetId, spaeter))!.dokumente.map((x) => x.titel))
      .toEqual(['Ersatzteilliste Regal', 'Betriebsanleitung SSI Schäfer']);
  });

  it('Titel leer → Dateiname ohne Endung; Titel < 3 → Feldfehler; Dateiname ohne Pfad und sicher', async () => {
    const r = await hochladen('L-003', 'verantwortlicher', '  ', datei(PDF, 'C:\\Ordner\\Anleitung<1>.pdf'));
    expect(r.ok).toBe(true);
    const d = (await repo.listeDokumente(await idVon('L-003')))[0];
    expect(d).toMatchObject({ titel: 'Anleitung<1>', dateiname: 'Anleitung_1_.pdf' });
    expect(await hochladen('L-003', 'verantwortlicher', 'AB')).toEqual({ ok: false, fehler: TITEL_LAENGE, feld: 'titel' });
    expect(await hochladen('L-003', 'verantwortlicher', null, datei(PDF, 'ab.pdf'))).toEqual({ ok: false, fehler: TITEL_LAENGE, feld: 'titel' });
  });

  it('kein PDF, leer, zu groß → Feldfehler datei', async () => {
    expect(await hochladen('L-003', 'verantwortlicher', 'Anleitung', datei(new TextEncoder().encode('MZ ausführbar'), 'boese.pdf')))
      .toEqual({ ok: false, fehler: KEIN_PDF, feld: 'datei' });
    expect(await hochladen('L-003', 'verantwortlicher', 'Anleitung', datei(new Uint8Array(0))))
      .toEqual({ ok: false, fehler: DOKUMENT_FEHLT, feld: 'datei' });
    const gross = new Uint8Array(DOKUMENT_MAX_BYTES + 1);
    gross.set(PDF);
    expect(await hochladen('L-003', 'verantwortlicher', 'Anleitung', datei(gross))).toEqual({ ok: false, fehler: DOKUMENT_ZU_GROSS, feld: 'datei' });
  });

  it('höchstens 10 je Gerät', async () => {
    for (let i = 0; i < 10; i += 1) expect((await hochladen('L-003', 'admin', `Anleitung Teil ${i + 1}`)).ok).toBe(true);
    expect(await hochladen('L-003', 'admin', 'Anleitung Teil 11')).toEqual({ ok: false, fehler: DOKUMENT_GRENZE_ERREICHT, feld: 'datei' });
  });

  it('Rechte: VER fremder Bereich, SIF, PRF, MA abgelehnt; darfDokumentHochladen im Detail', async () => {
    expect((await hochladen('P-005')).ok).toBe(false);
    for (const rolle of ['sifa', 'pruefer', 'mitarbeiter'] as const) expect((await hochladen('L-003', rolle)).ok).toBe(false);
    const l003 = await idVon('L-003');
    expect((await holeGeraetDetail(await sitzung('verantwortlicher'), repo, HEUTE, l003, JETZT))!.darfDokumentHochladen).toBe(true);
    expect((await holeGeraetDetail(await sitzung('sifa'), repo, HEUTE, l003, JETZT))!.darfDokumentHochladen).toBe(false);
  });

  it('ausgemustertes Gerät: Upload abgelehnt, Lesen erlaubt', async () => {
    const r = await hochladen('L-003');
    if (!r.ok) throw new Error(r.fehler);
    await geraetAusmustern(await sitzung('admin'), repo, { geraetId: await idVon('L-003'), begruendung: 'Regal abgebaut und entsorgt', bestaetigt: true }, JETZT);
    expect(await hochladen('L-003', 'admin', 'Noch eine Anleitung')).toEqual({ ok: false, fehler: AUSGEMUSTERT_FEHLER });
    expect((await holeDokumentPdf(await sitzung('sifa'), repo, r.id))?.inhalt).toEqual(PDF);
  });
});

describe('holeDokumentPdf (Lesen, Q-103)', () => {
  it('ADM, SIF, VER Lager lesen; VER fremder Bereich nicht', async () => {
    const r = await hochladen('L-003');
    if (!r.ok) throw new Error(r.fehler);
    for (const rolle of ['admin', 'sifa', 'verantwortlicher'] as const) {
      expect(await holeDokumentPdf(await sitzung(rolle), repo, r.id)).toEqual({ dateiname: 'Anleitung Regal.pdf', inhalt: PDF, sha256: sha256Hex(PDF) });
    }
    const p = await hochladen('P-005', 'admin');
    if (!p.ok) throw new Error(p.fehler);
    expect(await holeDokumentPdf(await sitzung('verantwortlicher'), repo, p.id)).toBeNull();
  });

  it('PRF nur bei zugewiesener Prüfart; MA nie; andere Organisation nie; unbekannte ID null', async () => {
    const zugewiesen = await hochladen('L-001', 'admin');
    const ohne = await hochladen('L-003', 'admin');
    if (!zugewiesen.ok || !ohne.ok) throw new Error('Upload');
    const prf = await sitzung('pruefer');
    expect(await holeDokumentPdf(prf, repo, zugewiesen.id)).not.toBeNull();
    expect(await holeDokumentPdf(prf, repo, ohne.id)).toBeNull();
    expect(await holeDokumentPdf(await sitzung('mitarbeiter'), repo, zugewiesen.id)).toBeNull();
    const adm = await sitzung('admin');
    const fremd: Sitzung = { ...adm, organisation: { ...adm.organisation, id: DEMO_ORG2_ID } };
    expect(await holeDokumentPdf(fremd, repo, zugewiesen.id)).toBeNull();
    expect(await holeDokumentPdf(await sitzung('admin'), repo, '00000000-0000-4000-8000-000000000000')).toBeNull();
  });
});
