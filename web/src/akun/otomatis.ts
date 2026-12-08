// Menjalankan sinkron otomatis untuk situs Pengembangan Diri + status untuk ditampilkan.
import { useEffect, useSyncExternalStore } from "react";
import { bacaAkun } from "./klien";
import { adaptorPd, aturanPd } from "./adaptor-pd";
import { buatMesin } from "./mesin";

export const mesinPd = buatMesin(adaptorPd);

export type StatusSinkron = { keadaan: "diam" | "menyinkron" | "gagal"; terakhir: number | null };
let status: StatusSinkron = { keadaan: "diam", terakhir: null };
const pendengar = new Set<() => void>();
const umumkan = (s: Partial<StatusSinkron>) => {
  status = { ...status, ...s };
  pendengar.forEach((p) => p());
};
export const useStatusSinkron = () =>
  useSyncExternalStore((cb) => (pendengar.add(cb), () => void pendengar.delete(cb)), () => status, () => status);

/** Jalankan sinkron sekarang. Mengembalikan jumlah perubahan dari server yang diterapkan ke perangkat. */
export async function sinkronSekarang(): Promise<number> {
  if (!bacaAkun().token) return 0;
  umumkan({ keadaan: "menyinkron" });
  try {
    const r = await mesinPd.mulai();
    umumkan({ keadaan: "diam", terakhir: Date.now() });
    // Grup keluarga (opsional): ringkasan kecil, paling sering 6 jam sekali.
    void import("./keluarga").then((m) => m.kirimRingkasanKeluarga());
    return r.berubah;
  } catch {
    umumkan({ keadaan: "gagal" });
    return 0;
  }
}

// Pantau penulisan localStorage pada kunci yang ikut akun → kirim 4 detik setelah berhenti berubah.
let tunda: ReturnType<typeof setTimeout> | undefined;
let terpasang = false;
function pasangPantau() {
  if (terpasang || typeof Storage === "undefined") return;
  terpasang = true;
  const asli = { set: Storage.prototype.setItem, hapus: Storage.prototype.removeItem };
  const tandai = (k: string) => {
    if (!aturanPd(k) || !bacaAkun().token) return;
    clearTimeout(tunda);
    tunda = setTimeout(() => void sinkronSekarang(), 4000);
  };
  Storage.prototype.setItem = function (k: string, v: string) {
    asli.set.call(this, k, v);
    if (this === localStorage) tandai(k);
  };
  Storage.prototype.removeItem = function (k: string) {
    asli.hapus.call(this, k);
    if (this === localStorage) tandai(k);
  };
}

// Token saat halaman dimuat. Bila berbeda dengan token sekarang, pengguna baru saja masuk di halaman ini:
// alur masuk sudah menyinkron sebelum halaman tujuan dibuka, jadi tidak perlu muat ulang.
const tokenSaatMuat = typeof localStorage === "undefined" ? null : bacaAkun().token;

export function bolehMuatUlang(o: { berubah: number; sedangUjian: boolean; tokenSaatMuat: string | null; tokenSekarang: string | null; terakhirMuat: number; sekarang: number }) {
  return o.berubah > 0 && !o.sedangUjian && !!o.tokenSekarang && o.tokenSaatMuat === o.tokenSekarang && o.sekarang - o.terakhirMuat > 30_000;
}

/**
 * Sinkron saat situs dibuka dan saat tab kembali dilihat. Bila data dari server mengubah perangkat,
 * halaman dimuat ulang sekali supaya layar membaca data terbaru (tidak saat sedang ujian/latihan).
 */
export function useSinkronOtomatis(sedangUjian: boolean, token: string | null) {
  useEffect(() => {
    if (!token) return;
    pasangPantau();
    const jalan = async () => {
      if (document.visibilityState !== "visible") return;
      const berubah = await sinkronSekarang();
      const terakhirMuat = Number(sessionStorage.getItem("akun.muatUlang") ?? 0);
      const boleh = bolehMuatUlang({ berubah, sedangUjian, tokenSaatMuat, tokenSekarang: bacaAkun().token, terakhirMuat, sekarang: Date.now() });
      if (boleh && !import.meta.env.TEST) {
        sessionStorage.setItem("akun.muatUlang", String(Date.now()));
        location.reload();
      }
    };
    void jalan();
    document.addEventListener("visibilitychange", jalan);
    return () => document.removeEventListener("visibilitychange", jalan);
  }, [token, sedangUjian]);
}
