import { expect, it } from "vitest";
import { bolehMuatUlang } from "../src/akun/otomatis";

const dasar = { berubah: 2, sedangUjian: false, tokenSaatMuat: "t1", tokenSekarang: "t1", terakhirMuat: 0, sekarang: 100_000 };

it("situs dibuka dengan sesi yang sudah ada dan data berubah → muat ulang", () => {
  expect(bolehMuatUlang(dasar)).toBe(true);
});

it("baru masuk di halaman ini (token berbeda dari saat dimuat) → tidak muat ulang", () => {
  expect(bolehMuatUlang({ ...dasar, tokenSaatMuat: null, tokenSekarang: "t2" })).toBe(false);
});

it("sedang ujian, tidak ada perubahan, atau baru saja dimuat ulang → tidak", () => {
  expect(bolehMuatUlang({ ...dasar, sedangUjian: true })).toBe(false);
  expect(bolehMuatUlang({ ...dasar, berubah: 0 })).toBe(false);
  expect(bolehMuatUlang({ ...dasar, terakhirMuat: 90_000 })).toBe(false);
});
