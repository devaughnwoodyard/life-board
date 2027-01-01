// Opens DW Planner offline. Network first for the app's own files, so updates arrive when online.
// Raise the number when files change.
const CACHE = 'superapp-8';
const FILES = ['./', './style.css', './app.js', './store.js', './data.js', './parse.js', './manifest.webmanifest', './icons/icon-192.png', './icons/apple-touch-icon.png', './icons/favicon.svg',
  './fonts/inter-400.woff', './fonts/inter-700.woff', './fonts/manrope-400.woff', './fonts/manrope-700.woff'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('superapp-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
  // Registered without "?app" means Train's saved page answered at this address and registered us by accident: load the right page.
  .then(() => location.search ? [] : self.clients.matchAll({type: 'window'})).then(list => { list.forEach(c => c.navigate(c.url).catch(() => {})); })));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.host);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font)) return; // never touch calls to your Google script
  e.respondWith(caches.open(CACHE).then(async c => {
    const saved = () => c.match(e.request, {ignoreSearch: !font});
    if (font) { const hit = await saved(); if (hit) return hit; }
    const net = fetch(font ? e.request : new Request(e.request.url, {cache: 'no-cache'})).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    const slow = new Promise((_, no) => setTimeout(no, 4000));
    return Promise.race([net, slow]).catch(async () => (await saved()) || net);
  }));
});
