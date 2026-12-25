// Offline support for the installed game (/play/ only; the labs are not covered).
// The game page is always fetched fresh when there is a connection, so every deploy
// reaches the phone on the next launch; the saved copy is only used when offline
// (or when the network takes too long). Fonts and icons come from the saved copy first.
// Progress lives in localStorage and is never touched here.
const CACHE = 'kao-saffron-fa1cb9ee'
const SHELL = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png']
const WAIT_MS = 4000

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kao-saffron-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()))
})

// the page itself: network first, saved copy as fallback
async function page(req) {
  const c = await caches.open(CACHE)
  const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) c.put('./', r.clone()); return r })
  const slow = new Promise(res => setTimeout(res, WAIT_MS))
  const quick = await Promise.race([net.catch(() => null), slow.then(() => null)])
  if (quick) return quick
  const saved = await c.match('./')
  if (saved) { net.catch(() => {}); return saved }
  return net
}
// everything else (fonts, icons): saved copy first, refreshed in the background
async function asset(req) {
  const c = await caches.open(CACHE)
  const saved = await c.match(req)
  const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r })
  if (saved) { net.catch(() => {}); return saved }
  return net
}

self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (req.mode === 'navigate' && url.origin === location.origin) return e.respondWith(page(req))
  if (url.origin === location.origin || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') e.respondWith(asset(req))
})
