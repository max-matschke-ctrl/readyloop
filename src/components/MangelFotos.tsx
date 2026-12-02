import { ImageOff } from 'lucide-react';
import type { ReactNode } from 'react';
import type { MangelFotoAnsicht } from '@/domain/types';
import { tagVon } from './format';
import { MangelFotoDateiLoeschenForm } from './MangelFotoDateiLoeschenForm';

interface Props {
  fotos: MangelFotoAnsicht[];
  /** Namen nur für ADM, SIF und VER (F-95); PRF sieht keine Namen. */
  mitNamen: boolean;
  /** „Foto entfernen“ (nur ADM, §6.53) unter der Galerie. */
  entfernen?: ReactNode;
}

const KACHEL = 'block size-24 rounded-feld border';

/**
 * Fotos in der Mangelakte (F-95, DS5 §6.51, E-28): Galerie 96 × 96, eckig, Link öffnet das Bild in neuem Fenster.
 * Entfernte Fotos als gestrichelter Platzhalter ohne Link, Vermerk mit Grund darunter. Ohne Fotos kein Block.
 * Kein Lightbox-Dialog, kein Karussell. Die Bild-URL prüft der Server (mangel.lesen + Sichtbarkeit).
 */
export function MangelFotos({ fotos, mitNamen, entfernen }: Props) {
  if (fotos.length === 0) return null;
  const vorhanden = fotos.filter((f) => !f.entfernt).length;
  const entfernt = fotos.filter((f) => f.entfernt);

  return (
    <div className="border-b border-steel-200 px-4 py-4">
      <h3 id="mangel-fotos-titel" className="text-sm font-semibold text-ink">
        Fotos ({vorhanden})
      </h3>
      <ul aria-labelledby="mangel-fotos-titel" className="mt-3 grid grid-cols-[repeat(auto-fill,96px)] gap-3">
        {fotos.map((f) => (
          <li key={f.id} className="min-w-0">
            <figure>
              {f.url ? (
                <a
                  href={f.url}
                  target="_blank"
                  rel="noopener"
                  className="group/foto block w-fit rounded-feld focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-steel"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- geschützte Route mit Sitzung, kein Bild-Optimierer */}
                  <img
                    src={f.url}
                    alt={`Foto ${f.nr} zum Mangel`}
                    width={96}
                    height={96}
                    loading="lazy"
                    decoding="async"
                    className={`${KACHEL} border-steel-200 bg-steel-50 object-cover group-hover/foto:border-steel`}
                  />
                  <span className="sr-only"> (öffnet in neuem Fenster)</span>
                </a>
              ) : (
                <span className={`${KACHEL} flex items-center justify-center border-dashed border-steel-400 bg-steel-50`}>
                  <ImageOff aria-hidden="true" size={24} strokeWidth={1.75} className="text-steel" />
                </span>
              )}
              <figcaption className="mt-1.5 leading-4">
                <span className="block text-sm font-medium leading-5 text-ink">Foto {f.nr}</span>
                {f.entfernt ? (
                  <span className="block text-xs text-steel">entfernt</span>
                ) : (
                  <>
                    <time dateTime={f.hochgeladenAm} className="block font-mono text-xs text-ink">
                      {tagVon(f.hochgeladenAm)}
                    </time>
                    {mitNamen && f.hochgeladenVonName && (
                      <span className="block text-xs text-steel [overflow-wrap:anywhere]">{f.hochgeladenVonName}</span>
                    )}
                  </>
                )}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>

      {entfernt.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-ink">
          {entfernt.map((f) =>
            f.entfernt ? (
              <li key={f.id} className="max-w-prose [overflow-wrap:anywhere]">
                Foto {f.nr} entfernt am <span className="font-mono">{tagVon(f.entfernt.am)}</span> – {f.entfernt.grund}
                {mitNamen && f.entfernt.vonName && <span className="text-steel"> (von {f.entfernt.vonName})</span>}
                {f.entfernt.dateiNichtGeloescht && (
                  <div className="mt-2">
                    <MangelFotoDateiLoeschenForm fotoId={f.id} nr={f.nr} />
                  </div>
                )}
              </li>
            ) : null,
          )}
        </ul>
      )}

      {entfernen && <div className="mt-4">{entfernen}</div>}
    </div>
  );
}
