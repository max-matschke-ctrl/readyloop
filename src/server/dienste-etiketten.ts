// Etiketten und Token (BE-17, F-24, F-25): Druckdaten mit QR und Prüfplakette, Aufkleber erneuern.
import { randomUUID } from 'node:crypto';
import { ausgemustertSperre } from '@/domain/lebenszyklus';
import { can } from '@/domain/rechte';
import type { EtikettErneuernEingabe } from '@/domain/schemas';
import { naechsteFaelligkeit } from '@/domain/status';
import { ETIKETTEN_MAX, type EtikettenErgebnis, type EtikettenFilter, type Id, type Sitzung } from '@/domain/types';
import {
  baueAnsicht,
  fehler,
  geraetGesamt,
  geraetImBereich,
  ladeKontext,
  neuesEreignis,
  type DienstErgebnis,
  type Zeit,
} from './dienste-basis';
import { qrMatrix } from './qr';
import type { Repository } from './repo/types';
import { kurzUrl, neuerToken, tokenUrl } from './token';

const vergleiche = (a: string | null, b: string | null) => (a ?? '').localeCompare(b ?? '', 'de', { numeric: true });

/**
 * etikett.verwalten. F-25: nur Geräte im Geltungsbereich (andere werden ignoriert), höchstens ETIKETTEN_MAX;
 * geraetIds hat Vorrang; ohne kategorie alle Kategorien. Sortierung Bereich, Inventarnummer, Bezeichnung.
 * gesamt/gekappt machen die Kappung sichtbar.
 * Plakette: Gesamtstatus nach F-9 über alle Prüfarten und offenen Mängel zum Druckzeitpunkt. Drucken erzeugt kein Ereignis.
 */
export async function holeEtiketten(sitzung: Sitzung, repo: Repository, zeit: Zeit, filter: EtikettenFilter): Promise<EtikettenErgebnis> {
  if (!can(sitzung.rolle, 'etikett.verwalten')) return { etiketten: [], gesamt: 0, gekappt: false };
  const [ctx, tokens] = await Promise.all([ladeKontext(sitzung, repo), repo.listeTokens(sitzung.organisation.id)]);
  const aktiv = new Map(tokens.filter((t) => t.aktiv).map((t) => [t.geraetId, t.token]));
  const ids = filter.geraetIds && filter.geraetIds.length > 0 ? new Set(filter.geraetIds) : null;

  const auswahl = [...ctx.geraete.values()].filter((g) => {
    if (!geraetImBereich(sitzung, g) || !aktiv.has(g.id)) return false;
    if (g.betriebsstatus === 'ausgemustert') return false; // F-80: nicht in der Etiketten-Auswahl
    if (ids) return ids.has(g.id);
    return (!filter.bereichId || g.bereichId === filter.bereichId) && (!filter.kategorie || g.kategorie === filter.kategorie);
  });
  const bereichName = (id: Id) => ctx.bereiche.get(id)?.name ?? '';
  auswahl.sort(
    (a, b) =>
      bereichName(a.bereichId).localeCompare(bereichName(b.bereichId), 'de') ||
      vergleiche(a.inventarnummer, b.inventarnummer) ||
      a.bezeichnung.localeCompare(b.bezeichnung, 'de'),
  );

  const etiketten = auswahl.slice(0, ETIKETTEN_MAX).map((g) => {
    const ansichten = ctx.pruefarten.filter((p) => p.geraetId === g.id).map((p) => baueAnsicht(p, g, ctx, zeit.heute));
    const gesamt = geraetGesamt(
      ansichten,
      ctx.maengel.filter((m) => m.geraetId === g.id),
    );
    const url = tokenUrl(aktiv.get(g.id)!);
    return {
      geraetId: g.id,
      bezeichnung: g.bezeichnung,
      inventarnummer: g.inventarnummer,
      organisationName: sitzung.organisation.name,
      url,
      kurzUrl: kurzUrl(url),
      qr: qrMatrix(url),
      status: gesamt.status,
      faelligAm: naechsteFaelligkeit(ansichten.map((a) => a.status)),
      stand: zeit.heute,
    };
  });
  return { etiketten, gesamt: auswahl.length, gekappt: auswahl.length > ETIKETTEN_MAX };
}

/** F-24: etikett.verwalten + Geltungsbereich. Alter Token sofort ungültig, neuer aus neuerToken(); Ereignis etikett_erneuert. */
export async function etikettErneuern(
  sitzung: Sitzung,
  repo: Repository,
  eingabe: EtikettErneuernEingabe,
  jetzt: Date,
): Promise<DienstErgebnis<{ geraetId: Id; token: string }>> {
  if (!can(sitzung.rolle, 'etikett.verwalten')) return fehler('Keine Berechtigung, Aufkleber zu erneuern.');
  if (eingabe.bestaetigung !== 'on') return fehler('Bitte bestätigen, dass der alte Aufkleber ungültig wird.', 'bestaetigung');
  const geraet = await repo.holeGeraet(eingabe.geraetId);
  if (!geraet || !geraetImBereich(sitzung, geraet)) return fehler('Gerät nicht gefunden.');
  const gesperrt = ausgemustertSperre(geraet); // F-80
  if (gesperrt) return fehler(gesperrt);
  const token = await repo.erneuereToken({
    geraetId: geraet.id,
    neu: {
      id: randomUUID(),
      organisationId: geraet.organisationId,
      geraetId: geraet.id,
      token: neuerToken(),
      aktiv: true,
      erstelltAm: jetzt.toISOString(),
      deaktiviertAm: null,
    },
    ereignis: neuesEreignis(sitzung, geraet.id, 'etikett_erneuert', {}, jetzt),
  });
  return { ok: true, geraetId: geraet.id, token };
}

/**
 * F-88, F-96 (I5): Ereignis nfc_beschrieben nach erfolgreichem Kontroll-Lesen im Browser. etikett.verwalten +
 * Geltungsbereich, nicht ausgemustert. Daten nur { schreibgeschuetzt } – ohne URL und ohne Token (Q-118).
 */
export async function nfcBeschrieben(
  sitzung: Sitzung,
  repo: Repository,
  e: { geraetId: Id; schreibgeschuetzt: boolean },
  jetzt: Date,
): Promise<DienstErgebnis<{ geraetId: Id; schreibgeschuetzt: boolean }>> {
  if (!can(sitzung.rolle, 'etikett.verwalten')) return fehler('Keine Berechtigung, NFC-Aufkleber zu beschreiben.');
  const geraet = await repo.holeGeraet(e.geraetId);
  if (!geraet || !geraetImBereich(sitzung, geraet)) return fehler('Gerät nicht gefunden.');
  const gesperrt = ausgemustertSperre(geraet); // F-80
  if (gesperrt) return fehler(gesperrt);
  await repo.protokolliereNfcBeschrieben(
    neuesEreignis(sitzung, geraet.id, 'nfc_beschrieben', { schreibgeschuetzt: e.schreibgeschuetzt }, jetzt),
  );
  return { ok: true, geraetId: geraet.id, schreibgeschuetzt: e.schreibgeschuetzt };
}
