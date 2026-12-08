import Constants from 'expo-constants';

// Mendaftarkan service worker (mode offline + bisa dipasang ke layar utama). Hanya di situs terbit (https).
export function daftarkanServiceWorker(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  const base = (Constants.expoConfig?.experiments as { baseUrl?: string } | undefined)?.baseUrl ?? '';
  navigator.serviceWorker.register(`${base}/sw.js`, { scope: `${base}/` }).catch(() => {});
}
