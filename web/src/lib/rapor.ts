// Rapor mingguan & perkembangan gabungan: dihitung di browser dari data kedua situs (satu origin).
// Murni (tanpa akses penyimpanan); pembacaan data ada di rapor-baca.ts. Diuji di tests/rapor.test.ts.

export type JenisHabit = "centang" | "hitung" | "rakaat";
export interface ItemHabit { id: string; judul: string; jenis: JenisHabit; target?: number }
export interface TrxRapor { jenis: "masuk" | "keluar" | "pindah"; jumlah: number; dompetId: string; kategoriId: string | null; waktu: string }
export interface DataRapor {
  items: ItemHabit[];
  log: Record<string, Record<string, boolean | number>>;
  trx: TrxRapor[];
  /** Dompet yang "tidak ikut statistik" di situs Ibadah. */
  dompetAbaikan: string[];
  attempts: { at: number; total: number; percent: number }[];
  /** jumat.v1: tanggal Jumat → id sunnah yang dicentang. */
  jumat: Record<string, string[]>;
  /** puasa.v1 (situs Ibadah): tanggal → jenis puasa yang dicatat. */
  puasa?: Record<string, { jenis: string; sunnah?: string[] }>;
  /** hafalan.v1 (situs Ibadah): tanggal → jumlah ayat baru & ayat dimurajaah. */
  hafalan?: Record<string, { baru?: number; murajaah?: number }>;
}
export interface HariRapor { tanggal: string; habit: number; soal: number; keluar: number }
export interface Pekan {
  mulai: string;
  akhir: string;
  hari: HariRapor[];
  habit: number;
  keluar: number;
  masuk: number;
  latihan: { sesi: number; soal: number; rataSkor: number | null; hariAktif: number };
  jumat: number;
  puasa: { hari: number; sunnah: number };
  hafalan: { baru: number; murajaah: number; hariAktif: number };
}
export interface Rapor { ini: Pekan; lalu: Pekan; terbaik: { judul: string; hari: number } | null; terlemah: { judul: string; hari: number } | null }

export function geserTanggal(t: string, n: number): string {
  const d = new Date(`${t}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 'YYYY-MM-DD' waktu lokal perangkat. */
export function tanggalLokal(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function selesai(it: ItemHabit, v: boolean | number | undefined): boolean {
  if (it.jenis === "centang") return v === true;
  if (it.jenis === "hitung") return typeof v === "number" && v >= (it.target ?? 0);
  return typeof v === "number" && v > 0;
}

const persen = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function pekan(d: DataRapor, akhir: string): Pekan {
  const tanggal = Array.from({ length: 7 }, (_, i) => geserTanggal(akhir, i - 6));
  const set = new Set(tanggal);
  const abaikan = new Set(d.dompetAbaikan);
  const soalPerHari = new Map<string, number>();
  const keluarPerHari = new Map<string, number>();
  let masuk = 0;
  let keluar = 0;
  for (const x of d.trx) {
    const t = x.waktu.slice(0, 10);
    if (!set.has(t) || abaikan.has(x.dompetId) || x.jenis === "pindah") continue;
    if (x.jenis === "masuk") masuk += x.jumlah;
    else {
      keluar += x.jumlah;
      keluarPerHari.set(t, (keluarPerHari.get(t) ?? 0) + x.jumlah);
    }
  }
  const sesi = d.attempts.filter((a) => set.has(tanggalLokal(a.at)));
  for (const a of sesi) soalPerHari.set(tanggalLokal(a.at), (soalPerHari.get(tanggalLokal(a.at)) ?? 0) + a.total);
  const hari = tanggal.map((t) => ({
    tanggal: t,
    habit: persen(d.items.filter((it) => selesai(it, d.log[t]?.[it.id])).length, d.items.length),
    soal: soalPerHari.get(t) ?? 0,
    keluar: keluarPerHari.get(t) ?? 0,
  }));
  const jmlSelesai = tanggal.reduce((s, t) => s + d.items.filter((it) => selesai(it, d.log[t]?.[it.id])).length, 0);
  const jumatKunci = tanggal.find((t) => new Date(`${t}T00:00:00Z`).getUTCDay() === 5);
  return {
    mulai: tanggal[0],
    akhir,
    hari,
    habit: persen(jmlSelesai, d.items.length * 7),
    keluar,
    masuk,
    latihan: {
      sesi: sesi.length,
      soal: sesi.reduce((s, a) => s + a.total, 0),
      rataSkor: sesi.length ? Math.round(sesi.reduce((s, a) => s + a.percent, 0) / sesi.length) : null,
      hariAktif: soalPerHari.size,
    },
    jumat: jumatKunci ? (d.jumat[jumatKunci]?.length ?? 0) : 0,
    puasa: {
      hari: tanggal.filter((t) => d.puasa?.[t]).length,
      sunnah: tanggal.filter((t) => d.puasa?.[t]?.jenis === "sunnah").length,
    },
    hafalan: tanggal.reduce((h, t) => {
      const x = d.hafalan?.[t];
      const baru = x?.baru ?? 0;
      const mur = x?.murajaah ?? 0;
      return { baru: h.baru + baru, murajaah: h.murajaah + mur, hariAktif: h.hariAktif + (baru + mur > 0 ? 1 : 0) };
    }, { baru: 0, murajaah: 0, hariAktif: 0 }),
  };
}

export function hitungRapor(d: DataRapor, akhir: string): Rapor {
  const ini = pekan(d, akhir);
  const lalu = pekan(d, geserTanggal(akhir, -7));
  const perItem = d.items
    .map((it) => ({ judul: it.judul, hari: ini.hari.filter((h) => selesai(it, d.log[h.tanggal]?.[it.id])).length }))
    .sort((a, b) => b.hari - a.hari);
  return {
    ini,
    lalu,
    terbaik: perItem[0] ?? null,
    terlemah: perItem.length > 1 ? perItem[perItem.length - 1] : null,
  };
}

/** Ringkasan per pekan (n pekan, urut lama → baru) untuk grafik perkembangan gabungan. */
export function trenMingguan(d: DataRapor, akhir: string, n = 8) {
  return Array.from({ length: n }, (_, i) => {
    const p = pekan(d, geserTanggal(akhir, -7 * (n - 1 - i)));
    return { mulai: p.mulai, akhir: p.akhir, habit: p.habit, soal: p.latihan.soal, rataSkor: p.latihan.rataSkor, keluar: p.keluar };
  });
}
