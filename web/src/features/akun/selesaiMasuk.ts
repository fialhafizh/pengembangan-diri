// Langkah bersama setelah daftar / masuk / pulih: simpan token, unggah atau ambil data, lalu kembali.
import { tulisAkun, type ProfilAkun } from "../../akun/klien";
import { mesinPd } from "../../akun/otomatis";

export async function simpanSesi(token: string, akun: ProfilAkun) {
  tulisAkun({ token, username: akun.username, wajibGanti: akun.wajibGanti });
  // Data lama di perangkat langsung terunggah ke akun (atau data akun diambil). Gagal jaringan tidak menghalangi masuk.
  try {
    await Promise.race([mesinPd.pertamaMasuk(akun.username), new Promise((ok) => setTimeout(ok, 8000))]);
  } catch {
    // dicoba lagi otomatis saat situs dibuka
  }
}
