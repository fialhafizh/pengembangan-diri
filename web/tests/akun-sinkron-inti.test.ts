import { describe, expect, it } from "vitest";
import { gabungTiga } from "../src/akun/sinkron-inti";

describe("gabungTiga", () => {
  it("tambah di dua perangkat → keduanya ada (array berobjek id)", () => {
    const dasar = [{ id: "a", n: 1 }];
    const lokal = [{ id: "a", n: 1 }, { id: "b", n: 2 }];
    const jauh = [{ id: "a", n: 1 }, { id: "c", n: 3 }];
    const g = gabungTiga(dasar, lokal, jauh, "gabung") as { id: string }[];
    expect(g.map((x) => x.id).sort()).toEqual(["a", "b", "c"]);
  });

  it("hapus di satu perangkat, sisi lain tak berubah → terhapus", () => {
    const dasar = { "2026-12-01": { a: true }, "2026-12-02": { b: true } };
    const lokal = { "2026-12-02": { b: true } };
    const jauh = { "2026-12-01": { a: true }, "2026-12-02": { b: true } };
    expect(gabungTiga(dasar, lokal, jauh, "gabung")).toEqual({ "2026-12-02": { b: true } });
  });

  it("dihapus jauh tapi diubah lokal → versi lokal tetap", () => {
    const dasar = [{ id: "x", v: 1 }];
    const lokal = [{ id: "x", v: 2 }];
    const jauh: unknown[] = [];
    expect(gabungTiga(dasar, lokal, jauh, "gabung")).toEqual([{ id: "x", v: 2 }]);
  });

  it("perubahan jauh pada item yang tak disentuh lokal → diambil", () => {
    const dasar = { a: { v: 1 }, b: { v: 1 } };
    const lokal = { a: { v: 1 }, b: { v: 9 } };
    const jauh = { a: { v: 5 }, b: { v: 1 } };
    expect(gabungTiga(dasar, lokal, jauh, "gabung")).toEqual({ a: { v: 5 }, b: { v: 9 } });
  });

  it("terbaru: dua-duanya berubah → lokal; hanya jauh berubah → jauh", () => {
    expect(gabungTiga(1, 2, 3, "terbaru")).toBe(2);
    expect(gabungTiga(1, 1, 3, "terbaru")).toBe(3);
    expect(gabungTiga(1, 2, 1, "terbaru")).toBe(2);
  });

  it("himpunan primitif (pd.seen) digabung, hapus lokal dihormati", () => {
    const g = gabungTiga(["q1", "q2"], ["q1", "q3"], ["q1", "q2", "q4"], "gabung") as string[];
    expect([...g].sort()).toEqual(["q1", "q3", "q4"]);
  });

  it("pertama kali (dasar undefined) → gabungan dua sisi tanpa kehilangan", () => {
    const g = gabungTiga(undefined, { app: "pd", attempts: [{ id: "1" }] }, { app: "pd", attempts: [{ id: "2" }] }, "gabung") as { attempts: { id: string }[] };
    expect(g.attempts.map((a) => a.id).sort()).toEqual(["1", "2"]);
  });

  it("dihapus utuh di jauh (null), lokal tak berubah → hilang; lokal belum ada → ambil jauh", () => {
    expect(gabungTiga({ a: 1 }, { a: 1 }, null, "terbaru")).toBe(null);
    expect(gabungTiga(undefined, undefined, { a: 1 }, "gabung")).toEqual({ a: 1 });
  });
});
