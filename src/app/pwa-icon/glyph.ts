// App-Icon (DS5 §5.6, E-24): Glyph-Plakette aus src/app/icon.svg, zeichengleich (Test: tests in src/components/sw.test.ts).
// Hex-Ausnahme DS5 §5.6: ImageResponse liest keine CSS-Variablen.
export const GLYPH_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><!-- Readyloop Glyph-Plakette (Designsystem §5.3), Farbe steel --><circle cx="32" cy="32" r="32" fill="#fff"/><g fill="#44546a"><path d="M32.54 1.00A31 31 0 0 1 47.03 4.89L42.67 12.76A22 22 0 0 0 32.38 10.00Z"/><path d="M47.97 5.43A31 31 0 0 1 58.57 16.03L50.86 20.67A22 22 0 0 0 43.33 13.14Z" fill-opacity=".38"/><path d="M59.11 16.97A31 31 0 0 1 63.00 31.46L54.00 31.62A22 22 0 0 0 51.24 21.33Z" fill-opacity=".38"/><path d="M63.00 32.54A31 31 0 0 1 59.11 47.03L51.24 42.67A22 22 0 0 0 54.00 32.38Z" fill-opacity=".38"/><path d="M58.57 47.97A31 31 0 0 1 47.97 58.57L43.33 50.86A22 22 0 0 0 50.86 43.33Z" fill-opacity=".38"/><path d="M47.03 59.11A31 31 0 0 1 32.54 63.00L32.38 54.00A22 22 0 0 0 42.67 51.24Z" fill-opacity=".38"/><path d="M31.46 63.00A31 31 0 0 1 16.97 59.11L21.33 51.24A22 22 0 0 0 31.62 54.00Z" fill-opacity=".38"/><path d="M16.03 58.57A31 31 0 0 1 5.43 47.97L13.14 43.33A22 22 0 0 0 20.67 50.86Z" fill-opacity=".38"/><path d="M4.89 47.03A31 31 0 0 1 1.00 32.54L10.00 32.38A22 22 0 0 0 12.76 42.67Z" fill-opacity=".38"/><path d="M1.00 31.46A31 31 0 0 1 4.89 16.97L12.76 21.33A22 22 0 0 0 10.00 31.62Z" fill-opacity=".38"/><path d="M5.43 16.03A31 31 0 0 1 16.03 5.43L20.67 13.14A22 22 0 0 0 13.14 20.67Z" fill-opacity=".38"/><path d="M16.97 4.89A31 31 0 0 1 31.46 1.00L31.62 10.00A22 22 0 0 0 21.33 12.76Z" fill-opacity=".38"/></g></svg>';

export const ICON_STEEL = '#44546a';

/** data:-URL für <img> in ImageResponse (Satori). */
export function glyphDataUrl(): string {
  return `data:image/svg+xml;base64,${Buffer.from(GLYPH_SVG).toString('base64')}`;
}
