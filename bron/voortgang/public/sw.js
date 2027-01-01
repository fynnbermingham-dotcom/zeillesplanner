// Service worker: maakt de app offline bruikbaar.
// Pagina: eerst netwerk (nieuwste versie), anders cache. Overige bestanden: cache, op de achtergrond verversen.
const PREFIX = 'zeilvoortgang-';
const CACHE = PREFIX + 'v4';
// De build vult hier de gebouwde scripts, stijlen en letters in (zie vite.config.ts),
// zodat de app al na het eerste bezoek volledig offline werkt.
const ASSETS = [/*ASSETS*/];
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './apple-touch-icon.png', ...ASSETS];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    // Alleen eigen oude caches opruimen: andere apps op hetzelfde adres (github.io) delen deze opslag.
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const kopie = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', kopie));
          }
          return res;
        })
        .catch(() => caches.open(CACHE).then((c) => c.match('./index.html'))),
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then((c) => c.match(req)).then((cached) => {
      const netwerk = fetch(req)
        .then((res) => {
          if (res.ok) {
            const kopie = res.clone();
            caches.open(CACHE).then((c) => c.put(req, kopie));
          }
          return res;
        })
        .catch(() => cached);
      return cached || netwerk;
    }),
  );
});

// De app vraagt bij elke start om de offline kopie aan te vullen. Dat is nodig omdat andere apps
// op hetzelfde adres (github.io) deze opslag bij hun eigen update kunnen leegmaken.
self.addEventListener('message', (e) => {
  if (e.data !== 'aanvullen') return;
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(SHELL.map((u) => c.match(u).then((er) => er || c.add(u)))),
    ).catch(() => undefined),
  );
});
