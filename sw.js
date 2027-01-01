/* Garde l'app utilisable hors ligne. Réseau d'abord (en revalidant, pour pas rester pris sur une vieille version), copie locale en secours. */
const CACHE = 'ref-v26';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'food.js', 'plan.js', 'report.js', 'duo.js', 'coach.js', 'montre.js', 'sync.js', 'push.js', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
  );
});

/* Rappels : affiche la notification reçue, pis ouvre l'app quand on tape dessus. */
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Remise en forme', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: d.tag || 'rappel',
    actions: String(d.tag || '').startsWith('eau') ? [{ action: 'verre', title: '+ 1 verre' }] : [] }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const eau = e.action === 'verre', semaine = e.notification.tag === 'resume';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (cs) => {
    for (const c of cs) {
      if (!('focus' in c)) continue;
      const w = await c.focus().catch(() => c);
      if (eau) (w || c).postMessage({ act: 'water' });
      else if (semaine) (w || c).postMessage({ act: 'week' });
      return;
    }
    return self.clients.openWindow(eau ? './?eau=1' : semaine ? './?vue=semaine' : './');
  }));
});
