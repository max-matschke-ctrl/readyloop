// PWA-Icons (FE-40, DS5 §5.6): /pwa-icon/192, /pwa-icon/512, /pwa-icon/512-maskable als PNG über ImageResponse.
// Glyph-Plakette weiß auf steel, ohne Text, Jahr, Statusfarbe oder Schatten. Unbekannte Variante → 404.
import { ImageResponse } from 'next/og';
import { ICON_STEEL, glyphDataUrl } from '../glyph';

interface Variante {
  groesse: number;
  /** Eckenradius in px; maskable 0 (vollflächig bis an den Rand). */
  radius: number;
  plakette: number;
}

const VARIANTEN: Record<string, Variante> = {
  '192': { groesse: 192, radius: 36, plakette: 144 },
  '512': { groesse: 512, radius: 96, plakette: 384 },
  // Sicherheitszone: Kreis mit 40 % Radius (Ø 409,6 px); die Plakette Ø 300 liegt mit Luft darin.
  '512-maskable': { groesse: 512, radius: 0, plakette: 300 },
};

export const dynamic = 'force-static';

export function generateStaticParams() {
  return Object.keys(VARIANTEN).map((variante) => ({ variante }));
}

export const dynamicParams = false;

export async function GET(_req: Request, { params }: { params: Promise<{ variante: string }> }): Promise<Response> {
  const { variante } = await params;
  const v = Object.hasOwn(VARIANTEN, variante) ? VARIANTEN[variante] : undefined;
  if (!v) return new Response('Nicht gefunden', { status: 404 });
  const bild = new ImageResponse(
    (
      <div
        style={{
          width: v.groesse,
          height: v.groesse,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: ICON_STEEL,
          borderRadius: v.radius,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={glyphDataUrl()} width={v.plakette} height={v.plakette} alt="" />
      </div>
    ),
    { width: v.groesse, height: v.groesse },
  );
  const kopf = new Headers(bild.headers);
  kopf.set('Content-Type', 'image/png');
  kopf.set('Cache-Control', 'public, max-age=86400');
  return new Response(bild.body, { status: 200, headers: kopf });
}
