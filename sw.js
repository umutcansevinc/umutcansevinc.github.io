/* İnternet yokken de açılsın, inen afişler telefonda kalsın diye. Yalnız kendi dosyalarına karışır. */
const KABUK = 'filmlerim-kabuk-1';
const RESIM = 'filmlerim-resim-1';
const SINIR = 2500;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((a) => Promise.all(a.filter((x) => x.startsWith('filmlerim-') && x !== KABUK && x !== RESIM).map((x) => caches.delete(x)))).then(() => self.clients.claim())
));

async function resim(req) {
  const c = await caches.open(RESIM);
  const v = await c.match(req.url);
  if (v) return v;
  const y = await fetch(req);
  if (y.ok || y.type === 'opaque') {
    c.put(req.url, y.clone()).then(async () => {
      if (Math.random() > 0.02) return;
      const k = await c.keys();
      for (const r of k.slice(0, Math.max(0, k.length - SINIR))) await c.delete(r);
    }).catch(() => {});
  }
  return y;
}
async function dosya(req, sabit) {
  const c = await caches.open(KABUK);
  const ad = req.url.split('?')[0];
  if (sabit) { const v = await c.match(ad); if (v) return v; }
  const kes = new AbortController();
  const s = setTimeout(() => kes.abort(), 5000);
  try {
    const y = await fetch(req.url, { cache: 'no-cache', signal: kes.signal });
    clearTimeout(s);
    if (y.ok) { c.put(ad, y.clone()).catch(() => {}); return y; }
    return (await c.match(ad)) || y;
  } catch (h) {
    clearTimeout(s);
    const v = await c.match(ad);
    if (v) return v;
    throw h;
  }
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.host === 'image.tmdb.org') { e.respondWith(resim(e.request)); return; }
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const ic = u.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (ic === 'kasa.json' || ic === 'surum.txt') return;
  const sabit = ic.startsWith('_expo/') || ic.startsWith('assets/');
  if (!sabit && ic !== '' && ic !== 'index.html' && ic.includes('/')) return; // aynı adresteki başka sitelere karışma
  e.respondWith(dosya(e.request, sabit));
});
