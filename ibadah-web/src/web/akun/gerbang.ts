// Situs Ibadah wajib akun: halaman akun ada di situs Pengembangan Diri (satu origin, token bersama di localStorage).
import { useSyncExternalStore } from 'react';
import { muatUlangKeuangan } from '../../lib/keuangan/db';
import { bacaAkun } from './klien';
import { HALAMAN_AKUN } from './konfig';
import { adaptorIbadah, ambilKeuanganBerubah, kunciLokalIbadah } from './adaptor-ibadah';
import { buatMesin } from './mesin';

export const mesinIbadah = buatMesin(adaptorIbadah);

/** Alamat halaman akun di Pengembangan Diri (mis. "/masuk"), dengan kembali ke halaman ini setelahnya. */
export const alamatAkun = (sub = '') => `${HALAMAN_AKUN}${sub}?kembali=${encodeURIComponent(location.href)}`;

/** Tanpa sesi → ke halaman Masuk. Mengembalikan false bila sedang dialihkan. */
export function pastikanAkun(): boolean {
  if (typeof window === 'undefined') return true;
  const a = bacaAkun();
  if (!a.token) {
    location.replace(alamatAkun('/masuk'));
    return false;
  }
  if (a.wajibGanti) {
    location.replace(alamatAkun('/ganti-sandi'));
    return false;
  }
  return true;
}

type Status = { keadaan: 'diam' | 'menyinkron' | 'gagal'; terakhir: number | null };
let status: Status = { keadaan: 'diam', terakhir: null };
const pendengar = new Set<() => void>();
const umumkan = (s: Partial<Status>) => {
  status = { ...status, ...s };
  pendengar.forEach((p) => p());
};
export const useStatusSinkron = () => useSyncExternalStore((cb) => (pendengar.add(cb), () => void pendengar.delete(cb)), () => status, () => status);

/**
 * Sinkron sekarang. `muatUlangBilaBerubah`: saat situs dibuka/kembali dilihat, data dari server yang mengubah
 * perangkat membuat halaman dimuat ulang sekali (modul menyimpan salinan di memori). Setelah edit: hanya mendorong.
 */
export async function jalankanSinkron(muatUlangBilaBerubah: boolean): Promise<void> {
  if (!bacaAkun().token) return;
  umumkan({ keadaan: 'menyinkron' });
  try {
    const r = await mesinIbadah.mulai();
    umumkan({ keadaan: 'diam', terakhir: Date.now() });
    if (ambilKeuanganBerubah()) await muatUlangKeuangan().catch(() => {});
    const terakhirMuat = Number(sessionStorage.getItem('akun.muatUlang') ?? 0);
    if (r.berubah > 0 && muatUlangBilaBerubah && Date.now() - terakhirMuat > 30_000) {
      sessionStorage.setItem('akun.muatUlang', String(Date.now()));
      location.reload();
    }
  } catch {
    umumkan({ keadaan: 'gagal' });
  }
}

/** Pasang sinkron otomatis: saat dibuka, saat tab kembali dilihat, dan 4 detik setelah data berubah. */
export function pasangSinkronOtomatis(): () => void {
  let tunda: ReturnType<typeof setTimeout> | undefined;
  const nanti = () => {
    clearTimeout(tunda);
    tunda = setTimeout(() => void jalankanSinkron(false), 4000);
  };
  const asli = Storage.prototype.setItem;
  const asliHapus = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k: string, v: string) {
    asli.call(this, k, v);
    if (this === localStorage && kunciLokalIbadah(k)) nanti();
  };
  Storage.prototype.removeItem = function (k: string) {
    asliHapus.call(this, k);
    if (this === localStorage && kunciLokalIbadah(k)) nanti();
  };
  const terlihat = () => {
    if (document.visibilityState === 'visible') void jalankanSinkron(true);
  };
  void jalankanSinkron(true);
  document.addEventListener('visibilitychange', terlihat);
  window.addEventListener('keuangan-ditulis', nanti);
  return () => {
    clearTimeout(tunda);
    Storage.prototype.setItem = asli;
    Storage.prototype.removeItem = asliHapus;
    document.removeEventListener('visibilitychange', terlihat);
    window.removeEventListener('keuangan-ditulis', nanti);
  };
}
