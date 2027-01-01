// STLTH web build: makes the page cross-origin isolated (needed for SharedArrayBuffer: the threads
// and the audio) by adding the COOP / COEP headers GitHub Pages does not send.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  const r = e.request;
  if (r.cache === 'only-if-cached' && r.mode !== 'same-origin') return;
  // our own files: always asked again to the site (it answers "the same" in a moment when they did not change). Without this, for some
  // minutes after an update the browser mixed old and new files: the app did not start, or stopped
  const own = r.method === 'GET' && new URL(r.url).origin === self.location.origin;
  e.respondWith((own ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r)).then(function (res) {
    if (res.status === 0) return res;
    const h = new Headers(res.headers);
    h.set('Cross-Origin-Embedder-Policy', 'require-corp');
    h.set('Cross-Origin-Opener-Policy', 'same-origin');
    h.set('Cross-Origin-Resource-Policy', 'cross-origin');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  }));
});
