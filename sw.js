// AS Rodzina – praca offline. Zmień numer przy każdej aktualizacji plików.
const CACHE = 'as-rodzina-web-1.9.116';
const FILES = ['./', 'index.html', 'app.js', 'data.js', 'body.js', 'health.js', 'vitals.js', 'care.js', 'kit.js', 'ui.js', 'sections.js', 'plan.js', 'cycle.js', 'qrcode.js', 'ramka.js', 'updates.js', 'start.js', 'nauka.js', 'tut.js', 'news.js', 'apteki.js', 'bus.js', 'porzadek.js', 'figury.js', 'raport.js', 'plus.js', 'glos.js', 'gry.js', 'rok.js', 'osoby.js', 'przepisy.js', 'mikolaj.js', 'styl.js', 'cyszybko.js', 'przedokresem.js', 'jadlospis.js', 'pulpity.js', 'prywatne.js', 'spizarnia.js', 'opcje.js', 'domowe.js', 'tablica.js', 'ulotki.js', 'odliczanie.js', 'kody.js', 'zxing.min.js', 'osoba.js', 'treningi.js', 'zadania.js', 'szklo.js', 'leaflet.js', 'leaflet.css', 'opady.js', 'fig/man_f.webp', 'fig/man_b.webp', 'fig/woman_f.webp', 'fig/woman_b.webp', 'fig/boy_f.webp', 'fig/boy_b.webp', 'fig/girl_f.webp', 'fig/girl_b.webp', 'fonts/plus-jakarta-sans-latin-400-normal.woff2', 'fonts/caveat-latin-400-normal.woff2', 'fonts/caveat-latin-ext-400-normal.woff2', 'fonts/caveat-latin-600-normal.woff2', 'fonts/caveat-latin-ext-600-normal.woff2', 'fonts/plus-jakarta-sans-latin-700-normal.woff2', 'fonts/plus-jakarta-sans-latin-800-normal.woff2', 'manifest.webmanifest', 'icon.png', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))); self.clients.claim(); });
// najpierw sieć (zawsze spójna, najnowsza wersja wszystkich plików), bez sieci – z pamięci
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // synchronizacja idzie prosto do Google
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c2 = r.clone(); caches.open(CACHE).then(c => c.put(e.request, c2)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
