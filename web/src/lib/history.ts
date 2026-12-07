import type { ExamSession } from "./buildCpns";
import type { QuizSession } from "../features/quiz/session";
import { gradeQuiz, gradeSkd, pointsOf, type SectionScore, type SkdSection } from "./grade";

/** Riwayat hasil latihan, disimpan di perangkat (localStorage), supaya
 * perkembangan belajar dan topik terlemah bisa dilihat di halaman Perkembangan. */

export interface AttemptSub {
  /** "TWK" | "TIU" | "TKP" untuk CPNS; nama bidang untuk kuis umum. */
  section: string;
  sub: string;
  correct: number;
  total: number;
  points: number;
  max: number;
}

export interface Attempt {
  /** `${kind}:${startedAt}`: mencatat sesi yang sama dua kali tidak menggandakan. */
  id: string;
  kind: "cpns" | "quiz";
  /** skd/twk/tiu/tkp/topik untuk CPNS; nama bidang atau "iq" untuk kuis. */
  mode: string;
  title: string;
  at: number;
  durationSec: number;
  correct: number;
  total: number;
  /** Persen poin keseluruhan (0–100). */
  percent: number;
  sections: Partial<Record<SkdSection, SectionScore>>;
  subs: AttemptSub[];
}

const KEY = "pd.history";
const APP = "pengembangan-diri";
export const MAX_ATTEMPTS = 300;

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const secs = (from: number, to: number) => Math.max(0, Math.round((to - from) / 1000));

export function attemptFromExam(s: ExamSession, now = Date.now()): Attempt {
  const r = gradeSkd(s.questions, s.answers);
  const sections: Attempt["sections"] = {};
  (["TWK", "TIU", "TKP"] as const).forEach((k) => { if (r[k].total) sections[k] = r[k]; });
  const points = s.questions.reduce((acc, q, i) => acc + pointsOf(q, s.answers[i]), 0);
  return {
    id: `cpns:${s.startedAt}`, kind: "cpns", mode: s.mode, title: s.title, at: now, durationSec: secs(s.startedAt, now),
    correct: r.TWK.benar + r.TIU.benar + r.TKP.benar, total: s.questions.length, percent: pct(points, s.questions.length * 5),
    sections,
    subs: r.perSub.map((p) => ({ section: p.section, sub: p.subcategory, correct: p.correct, total: p.total, points: p.points, max: p.max })),
  };
}

export function attemptFromQuiz(s: QuizSession, now = Date.now()): Attempt {
  const r = gradeQuiz(s.questions, s.answers);
  return {
    id: `quiz:${s.startedAt}`, kind: "quiz", mode: s.scope, title: s.title, at: now, durationSec: secs(s.startedAt, now),
    correct: r.correct, total: r.total, percent: r.percent, sections: {},
    subs: Object.entries(r.perSub).map(([sub, v]) => ({ section: s.scope, sub, correct: v.correct, total: v.total, points: v.correct, max: v.total })),
  };
}

const valid = (a: unknown): a is Attempt =>
  !!a && typeof a === "object" && typeof (a as Attempt).id === "string" && typeof (a as Attempt).at === "number" && Array.isArray((a as Attempt).subs);

function read(): Attempt[] {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : null;
    return Array.isArray(data?.attempts) ? data.attempts.filter(valid) : [];
  } catch {
    return [];
  }
}

function write(list: Attempt[]): boolean {
  const sorted = [...list].sort((a, b) => b.at - a.at).slice(0, MAX_ATTEMPTS);
  try {
    localStorage.setItem(KEY, JSON.stringify({ app: APP, version: 1, attempts: sorted }));
    return true;
  } catch {
    return false; // penyimpanan penuh
  }
}

export const history = {
  /** Terbaru dulu. */
  list: (): Attempt[] => read().sort((a, b) => b.at - a.at),
  record(a: Attempt): boolean {
    const list = read();
    if (list.some((x) => x.id === a.id)) return true;
    return write([...list, a]);
  },
  clear: () => localStorage.removeItem(KEY),
  exportJson: () => JSON.stringify({ app: APP, version: 1, exportedAt: new Date().toISOString(), attempts: history.list() }, null, 1),
  /** Gabungkan cadangan; kembalikan jumlah percobaan baru. Melempar galat bila berkas bukan cadangan aplikasi ini. */
  importJson(text: string): number {
    const data = JSON.parse(text);
    if (data?.app !== APP || !Array.isArray(data.attempts)) throw new Error("Berkas bukan cadangan riwayat Pengembangan Diri.");
    const list = read();
    const ids = new Set(list.map((a) => a.id));
    const fresh = (data.attempts as unknown[]).filter(valid).filter((a) => !ids.has(a.id));
    if (fresh.length) write([...list, ...fresh]);
    return fresh.length;
  },
};

export interface WeakSub {
  section: string;
  sub: string;
  attempts: number;
  points: number;
  max: number;
  percent: number;
  /** Selisih persen paruh percobaan terbaru vs paruh terlama; null bila < 2 percobaan. */
  trend: number | null;
}

/** Gabungkan subtopik dari semua percobaan; terlemah dulu. */
export function weakSubs(list: Attempt[], section: string): WeakSub[] {
  const by = new Map<string, { at: number; points: number; max: number }[]>();
  for (const a of list) {
    for (const s of a.subs) {
      if (s.section !== section || !s.max) continue;
      const arr = by.get(s.sub) ?? [];
      arr.push({ at: a.at, points: s.points, max: s.max });
      by.set(s.sub, arr);
    }
  }
  const sum = (xs: { points: number; max: number }[]) => xs.reduce((acc, x) => ({ points: acc.points + x.points, max: acc.max + x.max }), { points: 0, max: 0 });
  return [...by.entries()].map(([sub, rows]) => {
    rows.sort((a, b) => a.at - b.at);
    const all = sum(rows);
    let trend: number | null = null;
    if (rows.length >= 2) {
      const half = Math.floor(rows.length / 2);
      const old = sum(rows.slice(0, half));
      const recent = sum(rows.slice(half));
      trend = pct(recent.points, recent.max) - pct(old.points, old.max);
    }
    return { section, sub, attempts: rows.length, ...all, percent: pct(all.points, all.max), trend };
  }).sort((a, b) => a.percent - b.percent || b.max - a.max);
}

export interface TrendPoint extends SectionScore { at: number; id: string; mode: string }

/** Skor satu bagian SKD per percobaan, urut waktu (terlama dulu). */
export function trendOf(list: Attempt[], section: SkdSection): TrendPoint[] {
  return list
    .filter((a) => a.sections?.[section])
    .sort((a, b) => a.at - b.at)
    .map((a) => ({ at: a.at, id: a.id, mode: a.mode, ...a.sections[section]! }));
}
