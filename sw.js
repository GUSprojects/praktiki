'use strict';
// Separate caches for projects hosted on the same GitHub Pages origin.
const scope = self.registration.scope;
const prefix = 'guide-life-' + scope + '-';
const version = prefix + 'edition-11';
const files = [
  'index.html', 'privacy.html', '003/index.html', '003/app.js', 'app.webmanifest',
  'assets/edition.css', '004/style.css', '004/Inter.woff2', 'assets/sky.js', 'assets/storage.js', 'assets/edition.js',
  'assets/icons/touch.png', 'assets/icons/app-192.png',
  'assets/icons/app-512.png', 'assets/icons/maskable.png'
];
const resources = new Set(files.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll([...resources].map(url => new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== version) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (url.pathname.endsWith('/')) url.pathname += 'index.html';
  if (!resources.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const hit = await cache.match(url.href);
    if (hit) return hit;
    const response = await fetch(url.href);
    if (response.ok) await cache.put(url.href,response.clone());
    return response;
  })());
});
