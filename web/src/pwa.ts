import { registerSW } from "virtual:pwa-register";

/** Daftarkan service worker. Mode autoUpdate: begitu versi baru terpasang,
 * halaman dimuat ulang otomatis (sesi ujian/kuis aman karena tersimpan di
 * localStorage). Pembaruan dicek saat aplikasi kembali dibuka dan tiap jam,
 * supaya PWA di layar utama HP tidak tertahan di versi lama. */
export function initPwa() {
  if (!("serviceWorker" in navigator)) return;
  registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
      setInterval(check, 60 * 60 * 1000);
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
    },
  });
}
