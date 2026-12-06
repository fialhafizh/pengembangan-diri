import { mulberry32 } from "../src/lib/rng";
import { seen, _resetSeenCache } from "../src/lib/seen";
import { buildIq, buildQuiz, prepare } from "../src/lib/buildQuiz";
import { makeBank } from "./helpers";

beforeEach(() => { localStorage.clear(); _resetSeenCache(); });

test("prepare mengacak opsi bersama analisis dan menyesuaikan kunci", () => {
  const [q] = makeBank(1);
  for (let s = 1; s < 20; s++) {
    const p = prepare(q, mulberry32(s));
    expect(p.options[p.answer]).toBe("benar 0");
    expect(p.explanation.analisis![p.answer]).toBe("");
    const iWrong = p.options.indexOf("salah2 0");
    expect(p.explanation.analisis![iWrong]).toBe("x2");
  }
});

test("prepare tidak mengacak soal figural bergambar opsi gabungan", () => {
  const [q] = makeBank(1, "figural", { kind: "image", options: ["A", "B", "C", "D"], answer: 2, optionsImage: "img/x.webp" });
  const p = prepare(q, mulberry32(3));
  expect(p.options).toEqual(["A", "B", "C", "D"]);
  expect(p.answer).toBe(2);
});

test("prepare mengacak gambar bendera bersama opsinya", () => {
  const [q] = makeBank(1, "gk", { options: ["A", "B", "C", "D"], answer: 1, optionImages: ["a.png", "b.png", "c.png", "d.png"] });
  const p = prepare(q, mulberry32(5));
  expect(p.optionImages![p.answer]).toBe("b.png");
  expect(p.options).toEqual(["A", "B", "C", "D"]);
});

test("buildQuiz menghasilkan 30 soal unik", () => {
  const qs = buildQuiz(makeBank(200), 30, mulberry32(1));
  expect(qs).toHaveLength(30);
  expect(new Set(qs.map((q) => q.id)).size).toBe(30);
});

test("buildQuiz mencampur tingkat kesulitan kira-kira sepertiga", () => {
  const qs = buildQuiz(makeBank(300), 30, mulberry32(2));
  for (const d of ["mudah", "sedang", "sulit"]) {
    expect(qs.filter((q) => q.difficulty === d).length).toBe(10);
  }
});

test("buildQuiz tetap penuh walau semua soal sudah pernah muncul", () => {
  const bank = makeBank(40);
  seen.add(bank.map((q) => q.id));
  expect(buildQuiz(bank, 30, mulberry32(3))).toHaveLength(30);
});

test("buildQuiz mendahulukan soal yang belum pernah muncul", () => {
  const bank = makeBank(111);
  const fresh = bank.slice(0, 9).map((q) => q.id);
  seen.add(bank.slice(9).map((q) => q.id));
  const ids = buildQuiz(bank, 30, mulberry32(4)).map((q) => q.id);
  for (const id of fresh) expect(ids).toContain(id);
});

test("buildQuiz dengan bank kecil mengembalikan seluruh bank", () => {
  expect(buildQuiz(makeBank(12), 30, mulberry32(1))).toHaveLength(12);
});

test("buildIq menghasilkan 35 soal: verbal 12, math 12, figural 11", () => {
  const qs = buildIq({ verbal: makeBank(100, "verbal"), math: makeBank(100, "math"), figural: makeBank(100, "figural") }, mulberry32(9));
  expect(qs).toHaveLength(35);
  const c = (cat: string) => qs.filter((q) => q.category === cat).length;
  expect([c("verbal"), c("math"), c("figural")]).toEqual([12, 12, 11]);
});

test("seen membatasi riwayat ke 20.000 id terbaru", () => {
  seen.add(Array.from({ length: 20005 }, (_, i) => `id${i}`));
  expect(seen.has("id0")).toBe(false);
  expect(seen.has("id20004")).toBe(true);
});

test("prepare tidak mengacak soal fixedOrder (pembahasan menyebut huruf opsi)", () => {
  const [q] = makeBank(1, "twk", { fixedOrder: true });
  const p = prepare(q, mulberry32(7));
  expect(p.options).toEqual(q.options);
  expect(p.answer).toBe(0);
});
