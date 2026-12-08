import { describe, expect, it } from "vitest";
import { hitungRingkasanKeluarga, jumatPekanIni, perluKirim } from "../src/akun/keluarga";
import type { DataRapor } from "../src/lib/rapor";

const ITEMS = [{ id: "a", judul: "A", jenis: "centang" as const }, { id: "b", judul: "B", jenis: "centang" as const }];
const data = (): DataRapor => ({
  items: ITEMS,
  // 10–13 Des: semua selesai (100%), 9 Des: 50%, 8 Des: 100%
  log: { "2026-12-13": { a: true, b: true }, "2026-12-12": { a: true, b: true }, "2026-12-11": { a: true, b: true }, "2026-12-10": { a: true, b: true }, "2026-12-09": { a: true }, "2026-12-08": { a: true, b: true } },
  trx: [{ jenis: "keluar", jumlah: 99999, dompetId: "x", kategoriId: "k", waktu: "2026-12-12 10:00" }],
  dompetAbaikan: [],
  attempts: [{ at: new Date("2026-12-12T10:00:00").getTime(), total: 25, percent: 80 }],
  jumat: {},
});

describe("ringkasan keluarga", () => {
  it("Jumat pekan ini: hari Jumat yang sama atau berikutnya", () => {
    expect(jumatPekanIni("2026-12-11")).toBe("2026-12-11");
    expect(jumatPekanIni("2026-12-12")).toBe("2026-12-18");
    expect(jumatPekanIni("2026-12-08")).toBe("2026-12-11");
  });

  it("habit 7 hari, runtunan hari ≥80%, Al-Kahfi Jumat ini, latihan 7 hari — tanpa keuangan", () => {
    const r = hitungRingkasanKeluarga(data(), { "2026-12-18": 40 }, "2026-12-13");
    expect(r.habit.rantai).toBe(4);
    expect(r.habit.persen7).toBe(79); // 7–13 Des: (0+2+1+2+2+2+2)/14
    expect(r.kahfi).toEqual({ selesai: false, ayat: 40, jumat: "2026-12-18" });
    expect(r.latihan).toEqual({ soal7: 25, sesi7: 1 });
    expect(JSON.stringify(r)).not.toMatch(/99999|keluar|siklus/);
  });

  it("runtunan dihitung dari kemarin bila hari ini belum mencapai 80%", () => {
    const d = data();
    d.log["2026-12-14"] = { a: true };
    expect(hitungRingkasanKeluarga(d, {}, "2026-12-14").habit.rantai).toBe(4);
  });

  it("dikirim paling sering 6 jam sekali, dan hanya bila ikut grup", () => {
    expect(perluKirim({ ikut: false, terakhir: 0, kini: 1e12 })).toBe(false);
    expect(perluKirim({ ikut: true, terakhir: 1e12 - 3_600_000, kini: 1e12 })).toBe(false);
    expect(perluKirim({ ikut: true, terakhir: 1e12 - 7 * 3_600_000, kini: 1e12 })).toBe(true);
  });
});
