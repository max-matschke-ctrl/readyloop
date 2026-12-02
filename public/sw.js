/* Readyloop Service Worker (FE-40, F-90). Nur Offline-Lesen:
 * (a) Navigation (GET) auf /meine-geraete und /g/{token}: Netz zuerst; bei Netzfehler oder nach 6 s die Offline-Seite
 *     aus dem Cache. Die HTML-Antworten dieser Seiten werden NICHT gespeichert.
 * (b) Die Offline-Seite und ihre statischen Dateien (aus dem HTML von /offline ermittelt): beim Installieren und nach
 *     der Nachricht 'shell-aktualisieren' (höchstens einmal je Stunde).
 * Alles andere (Büro-Seiten, /api/**, Server Actions, POST, RSC, Dateien) geht ohne respondWith ans Netz.
 * Schnappschüsse schreibt die Seite selbst (offline-speicher.ts), nie dieser Worker. */
'use strict';

const SW_VERSION = '1';
const SHELL_PRAEFIX = 'readyloop-shell-';
const SHELL_CACHE = SHELL_PRAEFIX + SW_VERSION;
const OFFLINE_SEITE = '/offline';
const NETZ_TIMEOUT_MS = 6000; // OFFLINE_NETZ_TIMEOUT_MS
const AKTUALISIEREN_ABSTAND_MS = 60 * 60 * 1000;
const STAND_URL = '/__readyloop-shell-stand';
const FESTE_DATEIEN = ['/manifest.webmanifest', '/pwa-icon/192', '/pwa-icon/512', '/icon.svg'];

function istOfflinePfad(pfad) {
  return pfad === '/meine-geraete' || pfad === '/meine-geraete/' || /^\/g\/[A-Za-z0-9_-]+\/?$/.test(pfad);
}

function istShellDatei(pfad) {
  return pfad.startsWith('/_next/static/') || FESTE_DATEIEN.includes(pfad) || pfad === OFFLINE_SEITE;
}

function statischeUrls(text) {
  const treffer = text.match(/\/_next\/static\/[^"'\s)\\]+/g) || [];
  return Array.from(new Set(treffer));
}

async function shellLaden() {
  const antwort = await fetch(OFFLINE_SEITE, { cache: 'reload', credentials: 'same-origin' });
  if (!antwort.ok) throw new Error('Offline-Seite nicht ladbar');
  const html = await antwort.text();
  const urls = statischeUrls(html);
  // Schriften und weitere Dateien aus dem CSS (url(/_next/static/media/…)).
  const css = urls.filter((u) => u.endsWith('.css'));
  for (const u of css) {
    try {
      const r = await fetch(u, { credentials: 'same-origin' });
      if (r.ok) for (const m of statischeUrls(await r.text())) if (!urls.includes(m)) urls.push(m);
    } catch {
      /* einzelne Datei fehlt: die Seite bleibt nutzbar */
    }
  }
  const cache = await caches.open(SHELL_CACHE);
  const neu = new Set([...urls, ...FESTE_DATEIEN].map((u) => new URL(u, self.location.origin).toString()));
  neu.add(new URL(OFFLINE_SEITE, self.location.origin).toString());
  await cache.put(
    OFFLINE_SEITE,
    new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
  );
  await Promise.all(
    [...urls, ...FESTE_DATEIEN].map(async (u) => {
      try {
        const r = await fetch(u, { credentials: 'same-origin' });
        if (r.ok) await cache.put(u, r);
      } catch {
        /* weiter */
      }
    }),
  );
  // Veraltete Dateien früherer Builds entfernen.
  for (const req of await cache.keys()) {
    if (req.url.endsWith(STAND_URL)) continue;
    if (!neu.has(req.url)) await cache.delete(req);
  }
  await cache.put(STAND_URL, new Response(String(Date.now())));
}

async function shellAktualisieren() {
  const cache = await caches.open(SHELL_CACHE);
  const stand = await cache.match(STAND_URL);
  const zuletzt = stand ? Number(await stand.text()) : 0;
  if (Date.now() - zuletzt < AKTUALISIEREN_ABSTAND_MS) return;
  await shellLaden();
}

async function allesLoeschen() {
  const namen = await caches.keys();
  await Promise.all(namen.filter((n) => n.startsWith('readyloop-')).map((n) => caches.delete(n)));
}

async function offlineAntwort() {
  const cache = await caches.open(SHELL_CACHE);
  const seite = await cache.match(OFFLINE_SEITE);
  return seite || Response.error();
}

async function netzZuerst(request) {
  let zeitgeber;
  const zeit = new Promise((_, ablehnen) => {
    zeitgeber = setTimeout(() => ablehnen(new Error('Zeitüberschreitung')), NETZ_TIMEOUT_MS);
  });
  try {
    return await Promise.race([fetch(request), zeit]);
  } catch {
    return offlineAntwort();
  } finally {
    clearTimeout(zeitgeber);
  }
}

async function ausShell(request) {
  const cache = await caches.open(SHELL_CACHE);
  const treffer = await cache.match(request, { ignoreSearch: false });
  return treffer || fetch(request);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    shellLaden()
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const namen = await caches.keys();
      await Promise.all(
        namen.filter((n) => n.startsWith(SHELL_PRAEFIX) && n !== SHELL_CACHE).map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.get('RSC') === '1' || request.headers.get('Next-Router-State-Tree')) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    if (istOfflinePfad(url.pathname)) event.respondWith(netzZuerst(request));
    else if (url.pathname === OFFLINE_SEITE) event.respondWith(fetch(request).catch(() => offlineAntwort()));
    return;
  }
  if (istShellDatei(url.pathname) && url.pathname !== OFFLINE_SEITE) event.respondWith(ausShell(request));
});

self.addEventListener('message', (event) => {
  const typ = event.data && event.data.typ;
  if (typ === 'alles-loeschen') event.waitUntil(allesLoeschen());
  else if (typ === 'shell-aktualisieren') event.waitUntil(shellAktualisieren().catch(() => undefined));
});
