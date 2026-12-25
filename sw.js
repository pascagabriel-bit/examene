/* Keeps a copy of the app so that it opens without internet. The newest version always comes first. */
const C = 'examene-1';

self.addEventListener('install', e => e.waitUntil(
  caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png'])).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('examene-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));

const net = r => fetch(r).then(x => {
  if (x.ok) { const c = x.clone(); caches.open(C).then(k => k.put(r, c)); }
  return x;
});
const saved = r => caches.match(r, { ignoreSearch: true })
  .then(m => m || (r.mode === 'navigate' ? caches.match('./') : undefined));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    /* On a weak signal, show the saved copy after three seconds. */
    e.respondWith(new Promise((ok, no) => {
      /* If the site is down or gone, people who already use the app keep it, with their exams. */
      net(r).then(x => x.ok ? ok(x) : saved(r).then(m => ok(m || x)), err => saved(r).then(m => m ? ok(m) : no(err)));
      setTimeout(() => saved(r).then(m => m && ok(m)), 3000);
    }));
  } else if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(x => {
      if (x.ok || x.type === 'opaque') { const c = x.clone(); caches.open(C).then(k => k.put(r, c)); }
      return x;
    })));
  }
});
