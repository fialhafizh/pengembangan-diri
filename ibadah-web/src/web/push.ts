// Notifikasi web (Web Push) per perangkat. Langganan terikat akun; jadwal dihitung di perangkat lalu dikirim ke
// server (tanpa siklus & keuangan). Server mengirim push kosong, service worker mengambil isinya (public/sw.js).
// iPhone/iPad: hanya bila situs dipasang ke Layar Utama (iOS/iPadOS 16.4+).
import { useEffect, useState } from 'react';

import { panggil } from './akun/klien';
import type { AturPush } from './push-rencana';

type Simpanan = AturPush & { id: string | null; sidik: string | null };
const KUNCI = 'push.v1'; // per perangkat, tidak ikut akun
const AWAL: Simpanan = { id: null, sidik: null, shalat: true, sebelum: true, jumat: true, pelita: true, kalender: true };
const pendengar = new Set<(s: Simpanan) => void>();

export function bacaPush(): Simpanan {
  try {
    return { ...AWAL, ...(JSON.parse(localStorage.getItem(KUNCI) ?? '{}') as Partial<Simpanan>) };
  } catch {
    return AWAL;
  }
}
function tulisPush(ubah: Partial<Simpanan>) {
  const s = { ...bacaPush(), ...ubah };
  try {
    localStorage.setItem(KUNCI, JSON.stringify(s));
  } catch {
    // penuh: abaikan
  }
  pendengar.forEach((p) => p(s));
  return s;
}
export function usePush() {
  const [s, setS] = useState(bacaPush);
  useEffect(() => {
    pendengar.add(setS);
    return () => void pendengar.delete(setS);
  }, []);
  return s;
}

export type KeadaanPush = 'didukung' | 'perlu-pasang-ios' | 'tidak-didukung' | 'diblokir';

export function keadaanPush(): KeadaanPush {
  if (typeof window === 'undefined') return 'tidak-didukung';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const terpasang = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return ios && !terpasang ? 'perlu-pasang-ios' : 'tidak-didukung';
  if (Notification.permission === 'denied') return 'diblokir';
  return 'didukung';
}

function keUint8(b64: string) {
  const t = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4));
  return Uint8Array.from(t, (c) => c.charCodeAt(0));
}

export async function aktifkanPush(): Promise<string | null> {
  if (keadaanPush() !== 'didukung') return 'Peramban ini belum mendukung notifikasi web.';
  const izin = await Notification.requestPermission();
  if (izin !== 'granted') return 'Izin notifikasi tidak diberikan. Aktifkan lewat pengaturan situs di peramban.';
  const reg = await navigator.serviceWorker.ready;
  const { kunci } = await panggil<{ kunci: string | null }>('/akun/push/kunci');
  if (!kunci) return 'Server notifikasi belum siap.';
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keUint8(kunci) }));
  const { id } = await panggil<{ id: string }>('/akun/push/langganan', { endpoint: sub.endpoint });
  tulisPush({ id, sidik: null });
  return null;
}

export async function matikanPush(): Promise<void> {
  const { id } = bacaPush();
  try {
    if (id) await panggil('/akun/push/henti', { id });
    const reg = await navigator.serviceWorker.getRegistration();
    await (await reg?.pushManager.getSubscription())?.unsubscribe();
  } finally {
    tulisPush({ id: null, sidik: null });
  }
}

export const ubahAturPush = (a: Partial<AturPush>) => tulisPush({ ...a, sidik: null });

export type PesanJadwal = { w: number; j: string; i: string; u?: string; k?: string };

/** Kirim jadwal ke server bila berubah. Dipanggil dari jadwalkanPengingat(). */
export async function kirimJadwalPush(daftar: PesanJadwal[]): Promise<void> {
  const s = bacaPush();
  if (!s.id) return;
  const bersih = daftar.filter((p) => !p.k).slice(0, 300).map(({ w, j, i, u }) => ({ w, j, i, u }));
  const sidik = JSON.stringify(bersih.map((p) => [p.w, p.j]));
  if (sidik === s.sidik) return;
  const r = await panggil<{ jumlah?: number; ulang?: boolean }>('/akun/push/jadwal', { id: s.id, daftar: bersih });
  if (r.ulang) {
    // Langganan hilang di server (mis. dihapus karena kedaluwarsa): daftar ulang sekali.
    if ((await aktifkanPush()) === null) await kirimJadwalPush(daftar);
    return;
  }
  tulisPush({ sidik });
}
