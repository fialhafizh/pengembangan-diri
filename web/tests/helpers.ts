import type { Difficulty, Question } from "../src/types";

/** Bank soal palsu untuk tes. */
export function makeBank(n: number, category = "verbal", opts: Partial<Question> = {}): Question[] {
  const diffs: Difficulty[] = ["mudah", "sedang", "sulit"];
  return Array.from({ length: n }, (_, i) => ({
    id: `${category}-${i}`,
    kind: "text",
    category,
    subcategory: `sub${i % 3}`,
    difficulty: diffs[i % 3],
    prompt: `Soal ${category} ${i}`,
    options: [`benar ${i}`, `salah1 ${i}`, `salah2 ${i}`, `salah3 ${i}`],
    answer: 0,
    explanation: { inti: `bahas ${i}`, analisis: ["", "x1", "x2", "x3"] },
    ...opts,
  }));
}
