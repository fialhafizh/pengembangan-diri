import { mulberry32 } from "../src/lib/rng";
import { seen, _resetSeenCache } from "../src/lib/seen";
import { buildSection, buildTopic, startExam, TIU_BLUEPRINT, TKP_BLUEPRINT, TWK_BLUEPRINT } from "../src/lib/buildCpns";
import { prepare } from "../src/lib/buildQuiz";
import type { Question } from "../src/types";
import { makeBank } from "./helpers";

beforeEach(() => { localStorage.clear(); _resetSeenCache(); });

function bankFor(blueprint: Record<string, number>, section: string, per = 40, skip: string[] = []): Question[] {
  return Object.keys(blueprint).filter((s) => !skip.includes(s)).flatMap((sub) =>
    makeBank(per, section, { subcategory: sub, source: "imported" }).map((q, i) => ({ ...q, id: `${section}:${sub}-${i}`, prompt: `${sub} soal ${i}` })));
}
const count = (qs: Question[]) => qs.reduce<Record<string, number>>((a, q) => ((a[q.subcategory] = (a[q.subcategory] ?? 0) + 1), a), {});

test("blueprint sesuai ketentuan", () => {
  expect(TWK_BLUEPRINT).toEqual({ sejarah: 9, pilar_negara: 7, integritas: 4, nasionalisme: 4, bela_negara: 3, bahasa_negara: 3 });
  expect(TIU_BLUEPRINT).toEqual({ analogi: 5, silogisme: 4, analitis: 4, sandi: 2, deret: 5, numerik: 6, perbandingan_kuantitatif: 2, kecukupan_data: 2, figural: 5 });
  expect(Object.values(TIU_BLUEPRINT).reduce((a, b) => a + b, 0)).toBe(35);
});

test("TWK: 30 soal persis sesuai blueprint", () => {
  const qs = buildSection("TWK", bankFor(TWK_BLUEPRINT, "twk"), [], mulberry32(1));
  expect(qs).toHaveLength(30);
  expect(count(qs)).toEqual(TWK_BLUEPRINT);
});

test("TIU: 35 soal termasuk 5 figural dari bank figural", () => {
  const fig = makeBank(30, "figural", { subcategory: "ganjil_beda" });
  const qs = buildSection("TIU", bankFor(TIU_BLUEPRINT, "tiu", 40, ["figural"]), fig, mulberry32(2));
  expect(qs).toHaveLength(35);
  expect(count(qs)).toEqual(TIU_BLUEPRINT);
  expect(qs.filter((q) => q.subcategory === "figural").every((q) => q.id.startsWith("figural-"))).toBe(true);
});

test("TIU: soal sulit didahulukan (±60% per subtopik) selama stoknya ada", () => {
  const bank = bankFor(TIU_BLUEPRINT, "tiu", 40, ["figural"]).map((q, i) => ({ ...q, difficulty: (i % 4 === 0 ? "sulit" : "sedang") as Question["difficulty"] }));
  const fig = makeBank(40, "figural", { subcategory: "seri_gambar" }).map((q, i) => ({ ...q, difficulty: (i % 4 === 0 ? "sulit" : "mudah") as Question["difficulty"] }));
  for (let s = 1; s <= 5; s++) {
    const qs = buildSection("TIU", bank, fig, mulberry32(s));
    const numerik = qs.filter((q) => q.subcategory === "numerik");
    expect(numerik.filter((q) => q.difficulty === "sulit").length).toBeGreaterThanOrEqual(4);
    expect(qs.filter((q) => q.subcategory === "figural" && q.difficulty === "sulit").length).toBeGreaterThanOrEqual(3);
  }
});

test("TWK tidak terkena prioritas soal sulit", () => {
  const bank = bankFor(TWK_BLUEPRINT, "twk", 40).map((q, i) => ({ ...q, difficulty: (i % 10 === 0 ? "sulit" : "mudah") as Question["difficulty"] }));
  const sulit = [1, 2, 3, 4, 5, 6].map((s) => buildSection("TWK", bank, [], mulberry32(s)).filter((q) => q.difficulty === "sulit").length);
  expect(Math.max(...sulit)).toBeLessThan(10);
});

test("tidak ada teks soal kembar dalam satu paket", () => {
  const bank = bankFor(TWK_BLUEPRINT, "twk").map((q, i) => ({ ...q, prompt: `teks ${i % 25}` }));
  const qs = buildSection("TWK", bank, [], mulberry32(3));
  expect(new Set(qs.map((q) => q.prompt)).size).toBe(qs.length);
});

test("sejarah: minimal 3 dari 9 soal authored selama stok belum habis", () => {
  const bank = bankFor(TWK_BLUEPRINT, "twk", 60);
  bank.filter((q) => q.subcategory === "sejarah").slice(0, 5).forEach((q) => (q.source = "authored"));
  for (let s = 1; s <= 10; s++) {
    const qs = buildSection("TWK", bank, [], mulberry32(s)).filter((q) => q.subcategory === "sejarah");
    expect(qs.filter((q) => q.source === "authored").length).toBeGreaterThanOrEqual(3);
  }
});

test("paket tetap penuh walau semua soal sudah pernah muncul", () => {
  const bank = bankFor(TWK_BLUEPRINT, "twk", 10);
  seen.add(bank.map((q) => q.id));
  expect(buildSection("TWK", bank, [], mulberry32(4))).toHaveLength(30);
});

test("buildTopic: 15 soal dari satu subtopik", () => {
  const qs = buildTopic("TWK", "integritas", bankFor(TWK_BLUEPRINT, "twk"), 15, mulberry32(5));
  expect(qs).toHaveLength(15);
  expect(qs.every((q) => q.subcategory === "integritas")).toBe(true);
});

const tkpBank = () => bankFor(TKP_BLUEPRINT, "tkp").map((q) => ({ ...q, options: ["a", "b", "c", "d", "e"], scores: [5, 1, 2, 3, 4], answer: 0 }));

test("TKP: blueprint 45 soal, enam aspek", () => {
  expect(Object.values(TKP_BLUEPRINT).reduce((a, b) => a + b, 0)).toBe(45);
  const qs = buildSection("TKP", tkpBank(), [], mulberry32(7));
  expect(qs).toHaveLength(45);
  expect(count(qs)).toEqual(TKP_BLUEPRINT);
});

test("prepare: bobot skor TKP ikut teracak bersama opsi", () => {
  const [q] = tkpBank();
  for (let s = 1; s <= 5; s++) {
    const p = prepare(q, mulberry32(s));
    p.options.forEach((o, i) => expect(p.scores![i]).toBe(q.scores![q.options.indexOf(o)]));
    expect(p.scores![p.answer]).toBe(5);
  }
});

test("startExam: durasi per mode", () => {
  const banks = { twk: bankFor(TWK_BLUEPRINT, "twk"), tiu: bankFor(TIU_BLUEPRINT, "tiu", 40, ["figural"]), figural: makeBank(30, "figural"), tkp: tkpBank() };
  const now = 1_000_000;
  const skd = startExam("skd", banks, { now });
  expect(skd.questions).toHaveLength(110);
  expect(skd.deadline).toBe(now + 100 * 60_000);
  expect(startExam("twk", banks, { now }).deadline).toBe(now + 30 * 60_000);
  expect(startExam("tiu", banks, { now }).deadline).toBe(now + 35 * 60_000);
  const tkp = startExam("tkp", banks, { now });
  expect(tkp.questions).toHaveLength(45);
  expect(tkp.deadline).toBe(now + 40 * 60_000);
  const topik = startExam("topik", banks, { now, section: "TKP", subcategory: "tik" });
  expect(topik.deadline).toBeNull();
  expect(topik.questions).toHaveLength(15);
  expect(topik.questions.every((q) => q.subcategory === "tik" && q.category === "tkp")).toBe(true);
  expect(skd.answers.every((a) => a === null) && skd.ragu.length === 110 && !skd.finished).toBe(true);
});
