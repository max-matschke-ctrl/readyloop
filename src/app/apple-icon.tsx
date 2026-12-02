// Apple-Touch-Icon (FE-40, DS5 §5.6): 180 px, steel vollflächig ohne Alphakanal (iOS füllt Transparenz schwarz
// und rundet selbst), Glyph-Plakette Ø 124 mittig.
import { ImageResponse } from 'next/og';
import { ICON_STEEL, glyphDataUrl } from './pwa-icon/glyph';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: ICON_STEEL,
        }}
      >
        <img src={glyphDataUrl()} width={124} height={124} alt="" />
      </div>
    ),
    size,
  );
}
