import { gradeSkd, matchMateri } from "../src/lib/grade";
import type { MateriCard } from "../src/types";
import { makeBank } from "./helpers";

const ans = (n: number, correct: number) => Array.from({ length: n }, (_, i) => (i < correct ? 0 : 1));

test("TWK 30 soal: 13 benar = skor 65 lulus; 12 benar tidak lulus", () => {
  const qs = makeBank(30, "twk");
  const r = gradeSkd(qs, ans(30, 13));
  expect(r.TWK).toEqual({ benar: 13, total: 30, skor: 65, maks: 150, ambang: 65, lulus: true });
  expect(gradeSkd(qs, ans(30, 12)).TWK.lulus).toBe(false);
});

test("TIU 35 soal: 16 benar = skor 80 lulus", () => {
  const r = gradeSkd(makeBank(35, "tiu"), ans(35, 16));
  expect(r.TIU).toMatchObject({ benar: 16, skor: 80, ambang: 80, lulus: true });
});

test("mode TWK saja: TIU kosong dan tidak lulus", () => {
  const r = gradeSkd(makeBank(30, "twk"), ans(30, 30));
  expect(r.TIU.total).toBe(0);
  expect(r.TIU.lulus).toBe(false);
});

test("ambang diskalakan dengan jumlah soal (topik 15 soal TWK)", () => {
  const r = gradeSkd(makeBank(15, "twk"), ans(15, 7));
  expect(r.TWK.ambang).toBe(33);
  expect(r.TWK.lulus).toBe(true);
});

test("perSub diurutkan dari yang terlemah", () => {
  const qs = makeBank(6, "twk");
  const r = gradeSkd(qs, [0, 1, 1, 0, 0, 1]);
  expect(r.perSub.map((p) => p.percent)).toEqual([0, 50, 100]);
  expect(r.perSub[0]).toMatchObject({ section: "TWK", subcategory: "sub2", points: 0, max: 10 });
});

const tkpQs = (n: number) => makeBank(n, "tkp").map((q) => ({ ...q, options: ["a", "b", "c", "d", "e"], scores: [5, 4, 3, 2, 1], answer: 0 }));

test("TKP: poin = bobot opsi terpilih, kosong 0, ambang 166 dari 45 soal", () => {
  const qs = tkpQs(45);
  const answers = qs.map((_, i) => (i < 30 ? 0 : i < 40 ? 1 : null)); // 30x5 + 10x4 = 190
  const r = gradeSkd(qs, answers);
  expect(r.TKP).toEqual({ benar: 30, total: 45, skor: 190, maks: 225, ambang: 166, lulus: true });
  expect(gradeSkd(qs, qs.map(() => 2)).TKP).toMatchObject({ skor: 135, lulus: false });
});

test("TKP: perSub memakai persentase poin", () => {
  const qs = tkpQs(3).map((q) => ({ ...q, subcategory: "tik" }));
  const r = gradeSkd(qs, [0, 1, null]); // 5 + 4 + 0 = 9 dari 15
  expect(r.perSub).toEqual([{ section: "TKP", subcategory: "tik", correct: 1, total: 3, points: 9, max: 15, percent: 60 }]);
});

const card = (id: string, section: "TWK" | "TIU", keywords: string[]): MateriCard => ({ id, section, title: id, keywords, points: [], jebakan: [] });
const cards = [card("pancasila", "TWK", ["pancasila", "sila"]), card("uud", "TWK", ["uud", "amandemen"]),
  card("sejarah", "TWK", ["proklamasi"]), card("deret", "TIU", ["pancasila", "deret"])];

test("matchMateri mendahulukan explanation.materi lalu kata kunci, maksimal 2", () => {
  const [q] = makeBank(1, "twk", { prompt: "Amandemen UUD dan sila Pancasila", explanation: { inti: "x", materi: ["sejarah"] } });
  expect(matchMateri(q, cards).map((c) => c.id)).toEqual(["sejarah", "pancasila"]);
});

test("matchMateri tidak pernah mengambil kartu section lain", () => {
  const [q] = makeBank(1, "tiu", { prompt: "pancasila sila", explanation: { inti: "x", materi: ["pancasila"] } });
  expect(matchMateri(q, cards).map((c) => c.id)).toEqual(["deret"]);
});
