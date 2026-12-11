const KOK = self.registration.scope;
const ON_EK = `aof-kocu-${KOK}`;
const ONBELLEK = ON_EK + 'v4';
const DOSYALAR = [
  './index.html', './style.css', './app.js', './manifest.webmanifest',
  './lib/soru.js', './lib/analiz.js', './lib/claude.js', './lib/ornek.js', './lib/takvim.js', './lib/paylas.js',
  './icons/koc.svg', './icons/koc-192.png', './icons/koc-512.png',
];
const URLLER = new Set(DOSYALAR.map((yol) => new URL(yol, KOK).href));
const GIRIS = new URL('./index.html', KOK).href;

self.addEventListener('install', (olay) => {
  olay.waitUntil(caches.open(ONBELLEK).then((bellek) => bellek.addAll(DOSYALAR)));
});

self.addEventListener('activate', (olay) => {
  olay.waitUntil(caches.keys().then((adlar) => Promise.all(
    adlar.filter((ad) => ad.startsWith(ON_EK) && ad !== ONBELLEK).map((ad) => caches.delete(ad))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (olay) => {
  const { request } = olay;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sayfa = request.mode === 'navigate' && [KOK, GIRIS].includes(url.origin + url.pathname);
  if (!sayfa && !URLLER.has(url.href)) return;
  olay.respondWith(caches.open(ONBELLEK).then(async (bellek) =>
    (await bellek.match(sayfa ? GIRIS : request)) ?? fetch(request)));
});
