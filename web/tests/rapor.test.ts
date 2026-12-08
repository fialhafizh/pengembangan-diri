import { describe, expect, it } from "vitest";
import { geserTanggal, hitungRapor, trenMingguan, type DataRapor } from "../src/lib/rapor";

const ITEMS = [
  { id: "witir", judul: "Shalat Witir", jenis: "centang" as const },
  { id: "dhuha", judul: "Shalat Dhuha", jenis: "centang" as const },
  { id: "air", judul: "Minum Air", jenis: "hitung" as const, target: 2000 },
];
const AKHIR = "2026-12-13"; // Ahad
const at = (tgl: string, jam = 10) => new Date(`${tgl}T${String(jam).padStart(2, "0")}:00:00`).getTime();

function data(): DataRapor {
  const log: DataRapor["log"] = {};
  for (let d = 7; d <= 13; d++) log[`2026-12-${String(d).padStart(2, "0")}`] = { witir: true, ...(d <= 9 ? { dhuha: true } : {}), air: d >= 12 ? 2000 : 500 };
  log["2026-12-01"] = { witir: true };
  log["2026-12-03"] = { witir: true };
  return {
    items: ITEMS,
    log,
    trx: [
      { jenis: "keluar", jumlah: 50000, dompetId: "tunai", kategoriId: "makan", waktu: "2026-12-10 12:00" },
      { jenis: "keluar", jumlah: 30000, dompetId: "tunai", kategoriId: "makan", waktu: "2026-12-02 12:00" },
      { jenis: "keluar", jumlah: 99999, dompetId: "tabungan", kategoriId: "makan", waktu: "2026-12-10 12:00" },
      { jenis: "pindah", jumlah: 10000, dompetId: "tunai", kategoriId: null, waktu: "2026-12-10 12:00" },
      { jenis: "masuk", jumlah: 900000, dompetId: "tunai", kategoriId: "gaji", waktu: "2026-12-08 08:00" },
    ],
    dompetAbaikan: ["tabungan"],
    attempts: [
      { at: at("2026-12-08"), total: 30, percent: 70 },
      { at: at("2026-12-12"), total: 10, percent: 90 },
      { at: at("2026-12-02"), total: 20, percent: 50 },
    ],
    jumat: { "2026-12-11": ["mandi", "kahfi", "doa"], "2026-12-04": ["mandi"] },
  };
}

describe("rapor mingguan situs", () => {
  it("geserTanggal melintasi bulan", () => {
    expect(geserTanggal("2026-12-01", -1)).toBe("2026-11-30");
    expect(geserTanggal("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("habit pekan ini vs lalu, habit terbaik & terlemah", () => {
    const r = hitungRapor(data(), AKHIR);
    expect(r.ini.hari.map((h) => h.tanggal)).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
    expect(r.ini.habit).toBe(57);
    expect(r.lalu.habit).toBe(10);
    expect(r.terbaik?.judul).toBe("Shalat Witir");
    expect(r.terlemah?.judul).toBe("Minum Air");
  });

  it("keuangan mengabaikan dompet yang dikecualikan & pindah dompet", () => {
    const r = hitungRapor(data(), AKHIR);
    expect([r.ini.keluar, r.lalu.keluar, r.ini.masuk]).toEqual([50000, 30000, 900000]);
  });

  it("latihan belajar: sesi, soal, rata-rata skor, hari aktif", () => {
    const r = hitungRapor(data(), AKHIR);
    expect(r.ini.latihan).toEqual({ sesi: 2, soal: 40, rataSkor: 80, hariAktif: 2 });
    expect(r.lalu.latihan).toEqual({ sesi: 1, soal: 20, rataSkor: 50, hariAktif: 1 });
    expect(r.ini.hari[1].soal).toBe(30);
  });

  it("sunnah Jumat pada pekan itu", () => {
    const r = hitungRapor(data(), AKHIR);
    expect(r.ini.jumat).toBe(3);
    expect(r.lalu.jumat).toBe(1);
  });

  it("tanpa data apa pun tidak galat dan bernilai nol", () => {
    const r = hitungRapor({ items: [], log: {}, trx: [], dompetAbaikan: [], attempts: [], jumat: {} }, AKHIR);
    expect(r.ini.habit).toBe(0);
    expect(r.ini.latihan.rataSkor).toBeNull();
    expect(r.terbaik).toBeNull();
  });

  it("tren 8 pekan untuk perkembangan gabungan, urut lama → baru", () => {
    const t = trenMingguan(data(), AKHIR, 8);
    expect(t).toHaveLength(8);
    expect(t[7]).toMatchObject({ akhir: AKHIR, habit: 57, soal: 40 });
    expect(t[6]).toMatchObject({ akhir: "2026-12-06", habit: 10, soal: 20 });
    expect(t[0].habit).toBe(0);
  });
});

describe("rapor: puasa & hafalan", () => {
  it("menghitung puasa (semua & sunnah) serta hafalan baru/murajaah dalam pekan", () => {
    const d: DataRapor = {
      ...data(),
      puasa: {
        "2026-12-07": { jenis: "sunnah", sunnah: ["senin-kamis"] },
        "2026-12-10": { jenis: "sunnah" },
        "2026-12-11": { jenis: "qadha" },
        "2026-12-03": { jenis: "sunnah" }, // pekan lalu
      },
      hafalan: {
        "2026-12-08": { baru: 5, murajaah: 20 },
        "2026-12-12": { baru: 0, murajaah: 12 },
        "2026-12-02": { baru: 3, murajaah: 4 },
      },
    };
    const r = hitungRapor(d, AKHIR);
    expect(r.ini.puasa).toEqual({ hari: 3, sunnah: 2 });
    expect(r.ini.hafalan).toEqual({ baru: 5, murajaah: 32, hariAktif: 2 });
    expect(r.lalu.puasa).toEqual({ hari: 1, sunnah: 1 });
    expect(r.lalu.hafalan).toEqual({ baru: 3, murajaah: 4, hariAktif: 1 });
  });

  it("tanpa data puasa/hafalan: nol, tidak error", () => {
    const r = hitungRapor(data(), AKHIR);
    expect(r.ini.puasa).toEqual({ hari: 0, sunnah: 0 });
    expect(r.ini.hafalan).toEqual({ baru: 0, murajaah: 0, hariAktif: 0 });
  });
});
