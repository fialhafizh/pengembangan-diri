// Grup keluarga (opsional): ringkasan kecil yang dibagikan ke anggota grup. Hanya habit, Al-Kahfi Jumat ini, latihan.
// Keuangan & siklus tidak pernah dihitung atau dikirim dari sini (server juga menyaringnya).
import { panggil } from "./klien";
import { geserTanggal, hitungRapor, selesai, tanggalLokal, type DataRapor } from "../lib/rapor";

export type Bagikan = { habit: boolean; kahfi: boolean; latihan: boolean };
export type RingkasanKeluarga = { habit: { persen7: number; rantai: number }; kahfi: { selesai: boolean; ayat: number; jumat: string }; latihan: { soal7: number; sesi7: number } };
export type Anggota = { id: string; nama: string; ringkasan: Partial<RingkasanKeluarga>; diperbarui: number | null; saya: boolean; pemilik: boolean };
export type InfoKeluarga = { keluarga: null | { nama: string; kode: string; pemilik: boolean; anggota: Anggota[] }; bagikan?: Bagikan };

const KUNCI_IKUT = "keluarga.ikut";
const KUNCI_KIRIM = "keluarga.kirim";
const ENAM_JAM = 6 * 3_600_000;
const AMBANG = 80;

/** Tanggal Jumat pekan ini (hari Jumat yang sama atau berikutnya), sama dengan kunci kahfi.v1 di situs Ibadah. */
export function jumatPekanIni(hari: string): string {
  const d = new Date(`${hari}T00:00:00Z`).getUTCDay();
  return geserTanggal(hari, (5 - d + 7) % 7);
}

export function hitungRingkasanKeluarga(d: DataRapor, kahfi: Record<string, number>, hari: string): RingkasanKeluarga {
  const r = hitungRapor(d, hari);
  const persenHari = (t: string) => (d.items.length ? (d.items.filter((it) => selesai(it, d.log[t]?.[it.id])).length / d.items.length) * 100 : 0);
  let t = persenHari(hari) >= AMBANG ? hari : geserTanggal(hari, -1);
  let rantai = 0;
  while (rantai < 5000 && persenHari(t) >= AMBANG) { rantai++; t = geserTanggal(t, -1); }
  const jumat = jumatPekanIni(hari);
  const ayat = kahfi[jumat] ?? 0;
  return {
    habit: { persen7: r.ini.habit, rantai },
    kahfi: { selesai: ayat >= 110, ayat, jumat },
    latihan: { soal7: r.ini.latihan.soal, sesi7: r.ini.latihan.sesi },
  };
}

export const perluKirim = (o: { ikut: boolean; terakhir: number; kini: number }) => o.ikut && o.kini - o.terakhir >= ENAM_JAM;

export function tandaiIkut(ikut: boolean) {
  if (ikut) localStorage.setItem(KUNCI_IKUT, "1");
  else { localStorage.removeItem(KUNCI_IKUT); localStorage.removeItem(KUNCI_KIRIM); }
}

/** Kirim ringkasan (dipanggil setelah sinkron, atau paksa dari kartu Keluarga). Galat diabaikan. */
export async function kirimRingkasanKeluarga(paksa = false): Promise<void> {
  const kini = Date.now();
  if (!paksa && !perluKirim({ ikut: localStorage.getItem(KUNCI_IKUT) === "1", terakhir: Number(localStorage.getItem(KUNCI_KIRIM) ?? 0), kini })) return;
  try {
    const { bacaDataRapor } = await import("../lib/rapor-baca");
    let kahfi: Record<string, number> = {};
    try { kahfi = JSON.parse(localStorage.getItem("kahfi.v1") ?? "{}") ?? {}; } catch { /* kosong */ }
    const ringkasan = hitungRingkasanKeluarga(await bacaDataRapor(), kahfi, tanggalLokal(kini));
    const r = await panggil<{ anggota: boolean }>("/akun/keluarga/ringkasan", { ringkasan });
    if (!r.anggota) tandaiIkut(false);
    else localStorage.setItem(KUNCI_KIRIM, String(kini));
  } catch {
    // dicoba lagi pada sinkron berikutnya
  }
}
