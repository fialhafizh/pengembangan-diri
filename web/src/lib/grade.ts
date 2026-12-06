import type { Question } from "../types";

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
