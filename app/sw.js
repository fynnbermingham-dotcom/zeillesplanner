// Zet de hele app op het toestel. bouw.sh vult de versie en de bestandslijst in.
const VERSIE = 'ezb2-__VERSIE__', BESTANDEN = [/*BESTANDEN*/];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSIE).then(c => c.addAll(BESTANDEN.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Alleen eigen oude versies opruimen: andere apps op hetzelfde adres delen deze opslag.
// Versies met 'ezb-' verversen zichzelf nog niet, dus die pagina's laadt de nieuwe versie één keer opnieuw.
self.addEventListener('activate', e => e.waitUntil((async () => {
  const weg = (await caches.keys()).filter(n => /^ezb2?-/.test(n) && n !== VERSIE);
  await Promise.all(weg.map(n => caches.delete(n))); await self.clients.claim();
  if (weg.some(n => n.startsWith('ezb-'))) for (const c of await self.clients.matchAll({ type: 'window' })) if (c.frameType === 'top-level') c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSIE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
