// Service worker Ibadah & Produktif (versi web): situs tetap bisa dibuka tanpa internet.
// - Halaman: ambil dari jaringan, bila gagal pakai salinan terakhir.
// - Berkas aplikasi (_expo/, assets/, ikon): simpan saat pertama dimuat (nama berkas ber-hash, aman disimpan lama).
// - Audio murattal tidak ditangani di sini (disimpan sendiri oleh menu Juz 'Amma di cache "audio-quran-v1").
const VERSI = 'ibadah-v2';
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

// ---------- Notifikasi web ----------
// Server mengirim push kosong; isi diambil dari server dengan endpoint langganan sebagai bukti.
const API_PUSH = 'https://ibadah-pengingat.ibadah-pengingat.workers.dev/akun/push/ambil';

self.addEventListener('push', (e) => {
  e.waitUntil(
    (async () => {
      let pesan = [];
      try {
        const sub = await self.registration.pushManager.getSubscription();
        if (sub) {
          const r = await fetch(API_PUSH, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) });
          pesan = (await r.json()).pesan || [];
        }
      } catch {
        // jaringan gagal: tampilkan pengingat umum
      }
      // Peramban (terutama Safari) mewajibkan setiap push menampilkan notifikasi.
      if (!pesan.length) pesan = [{ j: 'Ibadah & Produktif', i: 'Ada pengingat untukmu. Ketuk untuk membuka.', u: '/' }];
      await Promise.all(
        pesan.map((p, n) =>
          self.registration.showNotification(p.j, { body: p.i, tag: `p${p.w || Date.now()}-${n}`, icon: `${SCOPE}icon-192.png`, badge: `${SCOPE}icon-192.png`, data: { u: p.u || '/' } }),
        ),
      );
    })(),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const tujuan = new URL(`${SCOPE.replace(/\/$/, '')}${e.notification.data?.u || '/'}`, self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
      for (const w of ws) if (w.url.startsWith(self.location.origin + SCOPE)) return w.navigate(tujuan).then((x) => (x || w).focus());
      return self.clients.openWindow(tujuan);
    }),
  );
});
