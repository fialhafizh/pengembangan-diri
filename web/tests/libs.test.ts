import { startPractice, isPractice, buildFocus, questionIndex, type ExamSession } from "../src/lib/buildCpns";
import { review, INTERVAL_DAYS } from "../src/lib/review";
import { bookmarks } from "../src/lib/bookmarks";
import { calendarOf, goal, streakOf, dayKey } from "../src/lib/daily";
import { chanceOf, predictSection } from "../src/lib/predict";
import { compatOf } from "../src/lib/compat";
import { applyBundle, collectBundle, FrameCollector, pack, toFrames, unpack } from "../src/lib/transfer";
import type { Attempt, TrendPoint } from "../src/lib/history";
import { history } from "../src/lib/history";
import { makeBank } from "./helpers";
import { DAY } from "../src/lib/store";

beforeEach(() => localStorage.clear());

const twk = makeBank(6, "twk");
const session = (answers: (number | null)[], over: Partial<ExamSession> = {}): ExamSession => ({
  mode: "twk", title: "x", questions: twk.slice(0, answers.length), answers, ragu: answers.map(() => false), revealed: answers.map(() => false),
  startedAt: 1, deadline: null, current: 0, finished: true, ...over,
});

describe("antrean ulang", () => {
  test("salah & kosong masuk, sesi sama tidak dihitung dua kali", () => {
    expect(review.recordSession(session([0, 1, null]), 1000).added).toBe(2);
    expect(review.recordSession(session([0, 1, null]), 1000).added).toBe(0);
    expect(review.due(1000).map((x) => x.id)).toEqual(["twk-1", "twk-2"]);
  });
  test("benar 3 kali berturut-turut = dikuasai; salah kembali ke kotak 0", () => {
    review.recordSession(session([1]), 0);
    let t = 0;
    for (let k = 0; k < 2; k++) {
      review.recordSession(session([0], { startedAt: 10 + k, mode: "ulang" }), t);
      const it = review.list()[0];
      expect(it.box).toBe(k + 1);
      expect(it.due).toBe(t + INTERVAL_DAYS[k + 1] * DAY);
      t = it.due;
    }
    review.recordSession(session([1], { startedAt: 20, mode: "ulang" }), t);
    expect(review.list()[0].box).toBe(0);
    for (let k = 0; k < 3; k++) review.recordSession(session([0], { startedAt: 30 + k, mode: "ulang" }), t + k * 10 * DAY);
    expect(review.list()).toHaveLength(0);
    expect(review.mastered()).toBe(1);
  });
  test("latihan: soal yang dilewati tidak masuk; ragu-ragu benar ikut masuk", () => {
    review.recordSession(session([null, 0], { mode: "topik", ragu: [false, true] }), 0);
    expect(review.list().map((x) => x.id)).toEqual(["twk-1"]);
  });
  test("TKP: bobot < 4 perlu diulang", () => {
    const q = { ...twk[0], category: "tkp", scores: [5, 3, 4, 1] };
    review.recordSession({ ...session([1]), questions: [q] }, 0);
    review.recordSession({ ...session([2]), questions: [{ ...q, id: "b" }], startedAt: 2 }, 0);
    expect(review.list().map((x) => [x.id, x.section])).toEqual([["twk-0", "TKP"]]);
  });
});

test("sesi latihan & paket kelemahanku", () => {
  expect(isPractice("ulang") && isPractice("topik") && !isPractice("skd")).toBe(true);
  const s = startPractice("ulang", twk.slice(0, 3), "Ulang", { now: 5 });
  expect(s.deadline).toBeNull();
  expect(s.questions).toHaveLength(3);
  const banks = { twk, tiu: makeBank(6, "tiu"), figural: makeBank(3, "fig"), tkp: [] };
  const qs = buildFocus([{ section: "TWK", sub: "sub0" }, { section: "TIU", sub: "sub1" }], banks, 5);
  expect(qs.map((q) => q.id).sort()).toEqual(["tiu-1", "tiu-4", "twk-0", "twk-3"]);
  expect(questionIndex(banks).get("fig-0")?.subcategory).toBe("figural");
});

test("favorit: tandai, hapus tanda, gabung tanpa kembar", () => {
  expect(bookmarks.toggle(twk[0], 1)).toBe(true);
  expect(bookmarks.has("twk-0")).toBe(true);
  expect(bookmarks.list()[0].section).toBe("TWK");
  expect(bookmarks.merge([{ id: "twk-0", section: "TWK", at: 1, q: twk[0] }, { id: "twk-1", section: "TWK", at: 2, q: twk[1] }])).toBe(1);
  expect(bookmarks.toggle(twk[0])).toBe(false);
  expect(bookmarks.list().map((b) => b.id)).toEqual(["twk-1"]);
});

describe("target harian & runtunan", () => {
  const at = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h).getTime();
  const att = (ts: number, total = 10): Attempt => ({ id: `a${ts}`, kind: "cpns", mode: "twk", title: "", at: ts, durationSec: 60, correct: 1, total, percent: 50, sections: {}, subs: [] });
  test("runtunan bertahan sampai hari berganti, terputus bila bolos sehari", () => {
    const list = [att(at(2026, 12, 3)), att(at(2026, 12, 5)), att(at(2026, 12, 6)), att(at(2026, 12, 6, 20), 5)];
    expect(streakOf(list, at(2026, 12, 6, 22))).toMatchObject({ current: 2, today: 15, activeToday: true, best: 2 });
    expect(streakOf(list, at(2026, 12, 7, 8))).toMatchObject({ current: 2, today: 0, activeToday: false });
    expect(streakOf(list, at(2026, 12, 8, 8)).current).toBe(0);
  });
  test("kalender: kolom per minggu mulai Senin, hari ini terakhir", () => {
    const now = at(2026, 12, 7); // Senin
    const cols = calendarOf([att(now)], 3, now);
    expect(cols).toHaveLength(3);
    expect(cols[2][0].key).toBe(dayKey(now));
    expect(cols[2][0].count).toBe(10);
    expect(cols[2][1].future).toBe(true);
  });
  test("target bawaan 20 dan bisa diubah", () => {
    expect(goal.get()).toBe(20);
    goal.set(50);
    expect(goal.get()).toBe(50);
  });
});

test("prediksi: tren naik & peluang", () => {
  const pts = (ys: number[]): TrendPoint[] => ys.map((y, i) => ({ at: i, id: `${i}`, mode: "twk", benar: 0, total: 30, skor: y, maks: 150, ambang: 65, lulus: y >= 65 }));
  const up = predictSection("TWK", pts([50, 60, 70, 80]))!;
  expect(up.value).toBeGreaterThan(80);
  expect(up.status).not.toBe("kurang");
  const low = predictSection("TWK", pts([40, 42, 41]))!;
  expect(low.status).toBe("kurang");
  expect(low.need).toBeGreaterThan(20);
  expect(predictSection("TWK", [])).toBeNull();
  expect(chanceOf([up, up, up].map((p) => ({ ...p, status: "aman" as const })))).toBe("tinggi");
  expect(chanceOf([up, low, up])).toBe("rendah");
});

test("kecocokan MBTI: skor dalam rentang & pasangan saling menyebut lebih tinggi", () => {
  const a = compatOf("INFJ", "ENFP", ["ENFP"], ["INFJ"]);
  const b = compatOf("INFJ", "ESTP");
  expect(a.mutual).toBe(true);
  expect(a.score).toBeGreaterThan(b.score);
  expect(a.dims.map((d) => d.same)).toEqual([false, true, true, false]);
  expect(b.score).toBeGreaterThanOrEqual(40);
});

test("transfer: paket → bingkai acak → gabung ulang", async () => {
  history.record({ id: "cpns:1", kind: "cpns", mode: "twk", title: "x", at: 1, durationSec: 1, correct: 1, total: 2, percent: 50, sections: {}, subs: [] });
  bookmarks.toggle(twk[2]);
  const text = JSON.stringify(collectBundle());
  const frames = toFrames(await pack(text), 50, "ab12");
  expect(frames.length).toBeGreaterThan(1);
  const c = new FrameCollector();
  for (const f of [...frames].reverse()) c.add(f);
  expect(c.add(frames[0])).toBe(false);
  expect(c.done).toBe(true);
  const back = await unpack(c.joined());
  localStorage.clear();
  expect(applyBundle(back)).toEqual({ attempts: 1, review: 0, bookmarks: 1 });
  expect(() => applyBundle('{"app":"lain"}')).toThrow();
});
