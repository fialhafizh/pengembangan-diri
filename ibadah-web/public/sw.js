// Service worker Ibadah & Produktif (versi web): situs tetap bisa dibuka tanpa internet.
// - Halaman: ambil dari jaringan, bila gagal pakai salinan terakhir.
// - Berkas aplikasi (_expo/, assets/, ikon): simpan saat pertama dimuat (nama berkas ber-hash, aman disimpan lama).
// - Audio murattal tidak ditangani di sini (disimpan sendiri oleh menu Juz 'Amma di cache "audio-quran-v1").
const VERSI = 'ibadah-v1';
const SCOPE = new URL(self.registration.scope).pathname;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.add(SCOPE)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ibadah-') && k !== VERSI).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(SCOPE)) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          if (r.ok) caches.open(VERSI).then((c) => c.put(SCOPE, r.clone()));
          return r;
        })
        .catch(() => caches.match(SCOPE).then((r) => r || Response.error())),
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((r) => {
          if (r.ok) {
            const salin = r.clone();
            caches.open(VERSI).then((c) => c.put(req, salin));
          }
          return r;
        }),
    ),
  );
});
