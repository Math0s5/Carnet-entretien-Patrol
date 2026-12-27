/* sw.js : garde l'application sur l'appareil pour qu'elle s'ouvre sans Internet.
   Après une modification des fichiers, change le numéro de VERSION. */
const VERSION = 'carnet-patrol-1.1.0';
const FICHIERS = ['./', 'index.html', 'styles.css', 'donnees.js', 'rapports.js', 'sauvegarde.js', 'aide.js', 'ecrans.js', 'carburant.js', 'rappels.js', 'application.js',
  'manifest.webmanifest', 'lib-jspdf.js', 'lib-autotable.js', 'lib-pdfjs.js', 'lib-pdfjs-worker.js',
  'police-500.woff2', 'police-700.woff2', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'icone-masque-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('carnet-patrol-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'activer') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c =>
    (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('index.html')) || fetch(e.request)));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => {
    for (const c of l) { try { await c.focus(); await c.navigate(url); return; } catch (x) { /* fenêtre suivante */ } }
    return self.clients.openWindow(url);
  }));
});
