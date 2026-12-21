// Lumbre · service worker: guarda el juego para jugar sin internet.
const CACHE = 'lumbre-d547729b0a2e';
const FILES = ["./","./index.html","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./icons/apple-touch-icon.png","./icons/favicon-64.png"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('lumbre-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// la página: primero la red (para recibir arreglos), y si no hay conexión o tarda, la guardada.
// el resto (íconos, manifest): primero lo guardado.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const saved = () => cache.match('./index.html');
      try {
        const net = fetch(req, { cache: 'no-cache' }).then(res => {
          if (res.ok) cache.put('./index.html', res.clone());
          return res;
        });
        net.catch(() => {});
        const slow = new Promise(r => setTimeout(r, 4000)).then(saved);
        return (await Promise.race([net, slow])) || (await net);
      } catch (err) {
        return (await saved()) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
