// Réseau d'abord : la dernière version s'installe seule. Sans réseau : dernière copie connue.
const C = 'romevo', F = ['./', 'index.html', 'app.js', 'coach.js', 'engine.js', 'geist.woff2', 'icon-180.png', 'icon-512.png', 'manifest.webmanifest'];
addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F))); skipWaiting(); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))); });
