import type { MetadataRoute } from 'next';

/**
 * Web-App-Manifest (F-89, DS5 §5.6): theme steel wie Kopfleiste und viewport.themeColor, Hintergrund paper.
 * Keine shortcuts, kein share_target, keine protocol_handlers, keine screenshots, keine orientation.
 * Hex-Ausnahme DS5 §5.6 (Manifest liest keine CSS-Variablen).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    start_url: '/',
    scope: '/',
    name: 'Readyloop',
    short_name: 'Readyloop',
    description: 'Prüffristen für Arbeitsmittel. Nachweise griffbereit.',
    lang: 'de',
    dir: 'ltr',
    display: 'standalone',
    theme_color: '#44546a',
    background_color: '#f5f3ee',
    icons: [
      { src: '/pwa-icon/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icon/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icon/512-maskable', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
