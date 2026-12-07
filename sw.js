const C = 'ar-demo-v0452-offline-1';
const ROOT = new URL('./', self.location.href).href;
const INDEX = new URL('index.html', ROOT).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(C);
    await cache.addAll(['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png'].map(path => new Request(new URL(path, ROOT), {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('ar-demo-') && name !== C) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(ROOT)) return;
  event.respondWith((async () => {
    const cache = await caches.open(C);
    const app = url.pathname === new URL(ROOT).pathname || url.pathname === new URL(INDEX).pathname;
    try {
      const response = await fetch(req, {cache:'no-cache'});
      if (!response.ok) throw new Error('HTTP '+response.status);
      try {
        if (app) {
          await cache.put(INDEX, response.clone());
          await cache.put(ROOT, response.clone());
        } else await cache.put(req, response.clone());
      } catch (error) { console.warn('No se pudo actualizar la caché', error); }
      return response;
    } catch (error) {
      return (app ? await cache.match(INDEX) : await cache.match(req)) || new Response('Recurso no disponible sin conexión.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
