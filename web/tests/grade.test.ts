import { gradeQuiz, iqDomainMatrix } from "../src/lib/grade";
import { makeBank } from "./helpers";

test("gradeQuiz menghitung benar, total, persen, dan per subtopik", () => {
  const qs = makeBank(4);
  const r = gradeQuiz(qs, [0, 1, null, 0]);
  expect(r.correct).toBe(2);
  expect(r.total).toBe(4);
  expect(r.percent).toBe(50);
  expect(r.perSub.sub0).toEqual({ correct: 2, total: 2 });
});

test("gradeQuiz berbasis indeks walau ada opsi bertulisan sama", () => {
  const [q] = makeBank(1, "verbal", { options: ["Sama", "Sama", "Lain", "Beda"], answer: 1 });
  expect(gradeQuiz([q], [0]).correct).toBe(0);
  expect(gradeQuiz([q], [1]).correct).toBe(1);
});

test("iqDomainMatrix mengelompokkan per kategori", () => {
  const qs = [...makeBank(2, "verbal"), ...makeBank(2, "math")];
  const m = iqDomainMatrix(qs, [0, 0, 1, 0]);
  expect(m).toEqual([
    { domain: "verbal", label: "Verbal", correct: 2, total: 2, percent: 100 },
    { domain: "math", label: "Numerik", correct: 1, total: 2, percent: 50 },
  ]);
});
