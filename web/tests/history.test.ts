import { attemptFromExam, attemptFromQuiz, history, trendOf, weakSubs, type Attempt } from "../src/lib/history";
import type { ExamSession } from "../src/lib/buildCpns";
import type { QuizSession } from "../src/features/quiz/session";
import { makeBank } from "./helpers";

beforeEach(() => localStorage.clear());

const exam = (startedAt: number, answers: (number | null)[], mode: ExamSession["mode"] = "twk"): ExamSession => {
  const questions = makeBank(answers.length, "twk");
  return { mode, title: "Simulasi TWK", questions, answers, ragu: answers.map(() => false), revealed: answers.map(() => false),
    startedAt, deadline: startedAt + 1, current: 0, finished: true };
};

test("attemptFromExam: skor per bagian dan rincian subtopik", () => {
  const a = attemptFromExam(exam(1000, [0, 1, 0, null, 0, 0]), 61_000);
  expect(a.id).toBe("cpns:1000");
  expect(a).toMatchObject({ kind: "cpns", mode: "twk", title: "Simulasi TWK", at: 61_000, durationSec: 60, correct: 4, total: 6, percent: 67 });
  expect(a.sections.TWK).toMatchObject({ skor: 20, maks: 30, benar: 4, total: 6 });
  expect(a.sections.TIU).toBeUndefined();
  expect(a.subs).toContainEqual({ section: "TWK", sub: "sub0", correct: 1, total: 2, points: 5, max: 10 });
});

test("attemptFromQuiz: kuis umum tercatat per subtopik", () => {
  const questions = makeBank(3, "gk");
  const s: QuizSession = { scope: "gk", title: "Pengetahuan umum", questions, answers: [0, 1, 0], timedOut: [false, false, false],
    index: 2, phase: "done", deadline: null, startedAt: 500 };
  const a = attemptFromQuiz(s, 10_500);
  expect(a).toMatchObject({ id: "quiz:500", kind: "quiz", mode: "gk", correct: 2, total: 3, percent: 67, durationSec: 10 });
  expect(a.subs.find((x) => x.sub === "sub1")).toEqual({ section: "gk", sub: "sub1", correct: 0, total: 1, points: 0, max: 1 });
});

test("record idempoten (id sama tidak ganda) dan urut terbaru dulu", () => {
  history.record(attemptFromExam(exam(1000, [0, 0]), 2000));
  history.record(attemptFromExam(exam(1000, [0, 0]), 2000));
  history.record(attemptFromExam(exam(3000, [1, 1]), 4000));
  const list = history.list();
  expect(list.map((a) => a.id)).toEqual(["cpns:3000", "cpns:1000"]);
});

test("record membatasi 300 percobaan terakhir", () => {
  for (let i = 0; i < 305; i++) history.record(attemptFromExam(exam(i * 10, [0]), i * 10 + 5));
  const list = history.list();
  expect(list).toHaveLength(300);
  expect(list.at(-1)!.id).toBe("cpns:50");
});

test("export lalu import ke perangkat lain menggabungkan tanpa duplikat", () => {
  history.record(attemptFromExam(exam(1000, [0]), 2000));
  const backup = history.exportJson();
  localStorage.clear();
  history.record(attemptFromExam(exam(5000, [0]), 6000));
  expect(history.importJson(backup)).toBe(1);
  expect(history.importJson(backup)).toBe(0);
  expect(history.list()).toHaveLength(2);
  expect(() => history.importJson("bukan json")).toThrow();
  expect(() => history.importJson(JSON.stringify({ app: "lain" }))).toThrow();
});

test("clear menghapus semua riwayat; data rusak dianggap kosong", () => {
  history.record(attemptFromExam(exam(1000, [0]), 2000));
  history.clear();
  expect(history.list()).toEqual([]);
  localStorage.setItem("pd.history", "{rusak");
  expect(history.list()).toEqual([]);
});

const att = (at: number, subs: Attempt["subs"]): Attempt => ({
  id: `cpns:${at}`, kind: "cpns", mode: "skd", title: "x", at, durationSec: 0, correct: 0, total: 0, percent: 0, sections: {}, subs,
});

test("weakSubs: gabungan semua percobaan, terlemah dulu, dengan tren lama vs baru", () => {
  const s = (sub: string, points: number, max = 10) => ({ section: "TWK", sub, correct: points / 5, total: max / 5, points, max });
  const list = [att(1, [s("sejarah", 0), s("pilar", 10)]), att(2, [s("sejarah", 0), s("pilar", 10)]),
    att(3, [s("sejarah", 10), s("pilar", 5)]), att(4, [s("sejarah", 10), s("pilar", 5)])];
  const w = weakSubs(list, "TWK");
  expect(w.map((x) => x.sub)).toEqual(["sejarah", "pilar"]);
  expect(w[0]).toMatchObject({ section: "TWK", attempts: 4, points: 20, max: 40, percent: 50, trend: 100 });
  expect(w[1]).toMatchObject({ percent: 75, trend: -50 });
  expect(weakSubs([att(1, [s("sejarah", 5)])], "TWK")[0].trend).toBeNull();
  expect(weakSubs(list, "TIU")).toEqual([]);
});

test("trendOf: titik per percobaan berurutan waktu untuk bagian tertentu", () => {
  const sec = (skor: number) => ({ skor, maks: 150, ambang: 65, lulus: skor >= 65, benar: skor / 5, total: 30 });
  const list = [att(3, []), att(1, []), att(2, [])];
  list[0].sections = { TWK: sec(90) };
  list[1].sections = { TWK: sec(50) };
  const t = trendOf(list, "TWK");
  expect(t.map((p) => p.skor)).toEqual([50, 90]);
  expect(t[0]).toMatchObject({ at: 1, maks: 150, ambang: 65 });
});
