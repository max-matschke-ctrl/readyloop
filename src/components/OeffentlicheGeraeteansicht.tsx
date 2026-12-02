import type { ReactNode } from 'react';
import { kompaktAussagen } from '@/domain/kompakt';
import type { OeffentlicheGeraeteansicht as Ansicht } from '@/domain/types';
import { KompaktAussagen, KompaktNutzung, kompaktPlakette } from './KompaktAussagen';
import { PlaketteLeer } from './PlaketteGlyph';
import { PruefnachweisAufklapper } from './PruefnachweisAufklapper';
import { Pruefplakette } from './Pruefplakette';
import { zeitpunkt } from './format';

interface Props {
  ansicht: Ansicht;
  /** Aktionen (TokenAktionen) unter den Aussagen (DS+ §8.12). */
  aktionen?: ReactNode;
}

/**
 * Öffentliche Geräteansicht kompakt (DS+ §8.12, F-47). Reihenfolge im DOM: Nutzungsband (erstes Element in main),
 * Kennung mit Plakette 96 „Aktueller Stand“ (E-11), Aussagen „Geprüft“ und „Mängel“, Aktionen,
 * Prüfnachweis eingeklappt, Fuß „Stand“. Kein Bereich, kein Halter, keine Mängelbeschreibung (F-24),
 * keine Frist, Quelle oder Stufe (F-44). Als Fragment, damit das Band direkt in main steht.
 */
export function OeffentlicheGeraeteansicht({ ansicht, aktionen }: Props) {
  const aussagen = kompaktAussagen(ansicht);
  const plakette = kompaktPlakette(aussagen, ansicht.naechsteFaelligkeit);

  return (
    <>
      <KompaktNutzung aussagen={aussagen} groesse="seite" />

      <header className="mt-6 flex items-start gap-4">
        <figure className="flex shrink-0 flex-col items-center gap-1">
          {ansicht.betriebsstatus === 'ausgemustert' ? (
            // I4e (DS4 §5.3): kein Termin mehr – Leer-Plakette; die Bedeutung trägt das Band darüber.
            <PlaketteLeer groesse={96} />
          ) : (
            <Pruefplakette status={plakette.status} faelligAm={plakette.faelligAm} groesse={96} />
          )}
          <figcaption className="text-xs text-steel">Aktueller Stand</figcaption>
        </figure>
        <div className="min-w-0 space-y-1 pt-1">
          <h1 className="text-[1.75rem] font-semibold leading-[2.125rem] tracking-[-0.015em] text-ink hyphens-auto [overflow-wrap:break-word]">
            {ansicht.bezeichnung}
          </h1>
          {ansicht.inventarnummer && (
            <p className="font-mono text-base tabular-nums text-ink">
              <span className="sr-only">Inventarnummer </span>
              {ansicht.inventarnummer}
            </p>
          )}
          <p className="text-sm text-steel">{ansicht.organisationName}</p>
        </div>
      </header>

      <div className="mt-4">
        <KompaktAussagen aussagen={aussagen} groesse="seite" ohneNutzungsband />
      </div>

      {aktionen && <div className="mt-6">{aktionen}</div>}

      <div className="mt-8">
        <PruefnachweisAufklapper
          pruefarten={ansicht.pruefarten}
          kategorie={ansicht.kategorie}
          hersteller={ansicht.hersteller}
          typ={ansicht.typ}
        />
      </div>

      <footer className="mt-8 space-y-0.5 border-t border-steel-200 pt-3 text-xs text-steel">
        <p>
          Stand: <span className="font-mono tabular-nums">{zeitpunkt(ansicht.stand)} Uhr</span>
        </p>
        <p>Diese Seite zeigt den Prüfstatus zum Zeitpunkt des Aufrufs.</p>
      </footer>
    </>
  );
}
