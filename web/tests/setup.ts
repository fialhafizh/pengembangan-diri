import "@testing-library/jest-dom/vitest";

// jsdom tidak punya IntersectionObserver (dipakai animasi whileInView framer-motion).
class IO {
  constructor(private cb: IntersectionObserverCallback) {}
  observe(el: Element) { this.cb([{ isIntersecting: true, target: el, intersectionRatio: 1 } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
if (!("IntersectionObserver" in globalThis)) Object.assign(globalThis, { IntersectionObserver: IO });

// Suite berjalan paralel; render halaman lazy bisa >1 dtk di mesin sibuk.
import { configure } from "@testing-library/react";
configure({ asyncUtilTimeout: 4000 });

// Situs wajib akun: semua tes berjalan sebagai pengguna yang sudah masuk, kecuali tes yang menghapus "akun.v1" sendiri.
// localStorage.clear() di tes lama tetap mempertahankan akun ini.
import { beforeEach } from "vitest";
const AKUN_UJI = JSON.stringify({ token: "u".repeat(64), username: "uji", pemilik: { pd: "uji" } });
const hapusAsli = Storage.prototype.clear;
Storage.prototype.clear = function () {
  hapusAsli.call(this);
  if (this === localStorage) localStorage.setItem("akun.v1", AKUN_UJI);
};
beforeEach(() => localStorage.setItem("akun.v1", AKUN_UJI));
