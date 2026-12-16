// Incrémenter la version à chaque publication. Isoler les dépôts du même domaine.
const prefix = 'myha:' + self.registration.scope + ':';
const cacheName = prefix + 'v4.0.1';
const files = [
  "./",
  "index.html",
  "app.js",
  "journeys.js","privacy.js","reports.js","comfort.js","docs/radio.pdf","docs/mixte.pdf","icons/logo.png",
  "notices.js",
  "style.css",
  "manifest.json",
  "qr.js",
  "favicon.ico",
  "icons/180.png",
  "icons/192.png",
  "icons/512.png",
  "icons/apple-touch-icon.png",
  "icons/favicon-16x16.png",
  "icons/favicon-32x32.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable.png"
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(path => new Request(path,{cache:'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
// Ne jamais intercepter les liens SMS ou les requêtes externes.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(req,{ignoreSearch:true}) || fetch(req);
  })());
});

self.addEventListener('message',event=>{
  if(event.data==='activate')event.waitUntil(self.skipWaiting());
});
