import type { MateriCard, Question } from "../types";

export type Answers = (number | null)[];

export interface QuizResult {
  correct: number;
  total: number;
  percent: number;
  perSub: Record<string, { correct: number; total: number }>;
}

/** Benar = memilih kunci (untuk TKP: opsi berbobot 5). */
export const isCorrect = (q: Question, a: number | null | undefined) => a != null && a === q.answer;
/** Poin satu soal SKD: TWK/TIU 5 bila benar; TKP = bobot opsi terpilih. */
export const pointsOf = (q: Question, a: number | null | undefined) =>
  a == null ? 0 : q.scores ? (q.scores[a] ?? 0) : a === q.answer ? 5 : 0;

export function gradeQuiz(qs: Question[], answers: Answers): QuizResult {
  const perSub: QuizResult["perSub"] = {};
  let correct = 0;
  qs.forEach((q, i) => {
    const ok = isCorrect(q, answers[i]);
    correct += Number(ok);
    const s = (perSub[q.subcategory] ??= { correct: 0, total: 0 });
    s.total += 1;
    s.correct += Number(ok);
  });
  return { correct, total: qs.length, percent: qs.length ? Math.round((correct / qs.length) * 100) : 0, perSub };
}

const DOMAIN_LABEL: Record<string, string> = { verbal: "Verbal", math: "Numerik", figural: "Figural" };

export function iqDomainMatrix(qs: Question[], answers: Answers) {
  const order: string[] = [];
  const acc: Record<string, { correct: number; total: number }> = {};
  qs.forEach((q, i) => {
    if (!acc[q.category]) { acc[q.category] = { correct: 0, total: 0 }; order.push(q.category); }
    acc[q.category].total += 1;
    acc[q.category].correct += Number(isCorrect(q, answers[i]));
  });
  return order.map((d) => ({
    domain: d, label: DOMAIN_LABEL[d] ?? d, ...acc[d],
    percent: Math.round((acc[d].correct / acc[d].total) * 100),
  }));
}

// ---------- SKD CPNS ----------
export interface SectionScore { benar: number; total: number; skor: number; maks: number; ambang: number; lulus: boolean }
export type SkdSection = "TWK" | "TIU" | "TKP";
export interface SubScore {
  section: SkdSection; subcategory: string; correct: number; total: number;
  /** Poin diperoleh & maksimum (TKP memakai bobot 1–5). */
  points: number; max: number; percent: number;
}

/** Nilai ambang batas resmi untuk jumlah soal penuh. */
export const PASSING: Record<SkdSection, number> = { TWK: 65, TIU: 80, TKP: 166 };
export const FULL: Record<SkdSection, number> = { TWK: 30, TIU: 35, TKP: 45 };
export const POINT = 5;

export const sectionOf = (q: Question): SkdSection => {
  const c = q.category.toLowerCase();
  return c === "tiu" ? "TIU" : c === "tkp" ? "TKP" : "TWK";
};

/** Skor SKD: TWK/TIU benar ×5, TKP bobot opsi; ambang diskalakan dengan jumlah soal. */
export function gradeSkd(qs: Question[], answers: Answers) {
  const blank = () => ({ benar: 0, total: 0, skor: 0 });
  const sec: Record<SkdSection, { benar: number; total: number; skor: number }> = { TWK: blank(), TIU: blank(), TKP: blank() };
  const subs = new Map<string, SubScore>();
  qs.forEach((q, i) => {
    const s = sectionOf(q);
    const ok = isCorrect(q, answers[i]);
    const pts = pointsOf(q, answers[i]);
    sec[s].total += 1;
    sec[s].benar += Number(ok);
    sec[s].skor += pts;
    const key = `${s}:${q.subcategory}`;
    const sub = subs.get(key) ?? { section: s, subcategory: q.subcategory, correct: 0, total: 0, points: 0, max: 0, percent: 0 };
    sub.total += 1;
    sub.correct += Number(ok);
    sub.points += pts;
    sub.max += POINT;
    subs.set(key, sub);
  });
  const score = (s: SkdSection): SectionScore => {
    const { benar, total, skor } = sec[s];
    const ambang = Math.round((PASSING[s] * total) / FULL[s]);
    return { benar, total, skor, maks: total * POINT, ambang, lulus: total > 0 && skor >= ambang };
  };
  const perSub = [...subs.values()]
    .map((x) => ({ ...x, percent: Math.round((x.points / x.max) * 100) }))
    .sort((a, b) => a.percent - b.percent);
  return { TWK: score("TWK"), TIU: score("TIU"), TKP: score("TKP"), perSub };
}

/** Maksimal 2 kartu materi untuk satu soal, hanya dari section yang sama. */
export function matchMateri(q: Question, cards: MateriCard[]): MateriCard[] {
  const s = sectionOf(q);
  const same = cards.filter((c) => c.section === s);
  const out = (q.explanation.materi ?? []).map((id) => same.find((c) => c.id === id)).filter((c): c is MateriCard => !!c);
  if (out.length >= 2) return out.slice(0, 2);
  const text = [q.prompt, ...q.options, q.explanation.inti].join(" ").toLowerCase();
  const ranked = same
    .filter((c) => !out.includes(c))
    .map((c) => ({ c, n: c.keywords.filter((k) => text.includes(k.toLowerCase())).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  return [...out, ...ranked.map((x) => x.c)].slice(0, 2);
}
