import type { MateriCard, Question } from "../types";

export type Answers = (number | null)[];

export interface QuizResult {
  correct: number;
  total: number;
  percent: number;
  perSub: Record<string, { correct: number; total: number }>;
}

export const isCorrect = (q: Question, a: number | null | undefined) => a != null && a === q.answer;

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
export interface SubScore { section: "TWK" | "TIU"; subcategory: string; correct: number; total: number; percent: number }

const PASSING = { TWK: 65, TIU: 80 } as const;
const FULL = { TWK: 30, TIU: 35 } as const;
const POINT = 5;

export const sectionOf = (q: Question): "TWK" | "TIU" => (q.category.toLowerCase() === "tiu" ? "TIU" : "TWK");

/** Skor SKD: benar ×5; ambang diskalakan dengan jumlah soal yang dikerjakan. */
export function gradeSkd(qs: Question[], answers: Answers) {
  const sec = { TWK: { benar: 0, total: 0 }, TIU: { benar: 0, total: 0 } };
  const subs = new Map<string, SubScore>();
  qs.forEach((q, i) => {
    const s = sectionOf(q);
    const ok = isCorrect(q, answers[i]);
    sec[s].total += 1;
    sec[s].benar += Number(ok);
    const key = `${s}:${q.subcategory}`;
    const sub = subs.get(key) ?? { section: s, subcategory: q.subcategory, correct: 0, total: 0, percent: 0 };
    sub.total += 1;
    sub.correct += Number(ok);
    subs.set(key, sub);
  });
  const score = (s: "TWK" | "TIU"): SectionScore => {
    const { benar, total } = sec[s];
    const ambang = Math.round((PASSING[s] * total) / FULL[s]);
    const skor = benar * POINT;
    return { benar, total, skor, maks: total * POINT, ambang, lulus: total > 0 && skor >= ambang };
  };
  const perSub = [...subs.values()]
    .map((x) => ({ ...x, percent: Math.round((x.correct / x.total) * 100) }))
    .sort((a, b) => a.percent - b.percent);
  return { TWK: score("TWK"), TIU: score("TIU"), perSub };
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
