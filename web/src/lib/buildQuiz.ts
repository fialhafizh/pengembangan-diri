import type { Difficulty, Question } from "../types";
import { shuffle, type Rand } from "./rng";
import { seen } from "./seen";

const LEVELS: Difficulty[] = ["mudah", "sedang", "sulit"];

/** Acak urutan opsi untuk satu sesi. Catatan per opsi (analisis) dan gambar
 * bendera ikut teracak; kunci disesuaikan. Opsi figural (satu gambar berlabel
 * A–D) tidak diacak. */
export function prepare(q: Question, rand: Rand = Math.random): Question {
  if (q.optionsImage || q.fixedOrder) return q;
  const order = shuffle(q.options.map((_, i) => i), rand);
  const out: Question = { ...q, answer: order.indexOf(q.answer), explanation: { ...q.explanation } };
  if (q.optionImages) {
    out.optionImages = order.map((i) => q.optionImages![i]);
  } else {
    out.options = order.map((i) => q.options[i]);
  }
  if (q.scores) out.scores = order.map((i) => q.scores![i]);
  if (q.explanation.analisis) out.explanation.analisis = order.map((i) => q.explanation.analisis![i]);
  return out;
}

/** Ambil n soal: yang belum pernah muncul dulu (acak), lalu sisanya. */
export function pickFresh(pool: Question[], n: number, rand: Rand = Math.random, exclude?: Set<string>): Question[] {
  const avail = exclude ? pool.filter((q) => !exclude.has(q.id)) : pool;
  const fresh = shuffle(avail.filter((q) => !seen.has(q.id)), rand);
  const old = shuffle(avail.filter((q) => seen.has(q.id)), rand);
  return [...fresh, ...old].slice(0, n);
}

/** Paket kuis umum: ±⅓ per tingkat kesulitan, soal baru didahulukan. */
export function buildQuiz(bank: Question[], count = 30, rand: Rand = Math.random): Question[] {
  const chosen: Question[] = [];
  const used = new Set<string>();
  const per = Math.floor(count / LEVELS.length);
  LEVELS.forEach((lv, i) => {
    const want = per + (i < count % LEVELS.length ? 1 : 0);
    for (const q of pickFresh(bank.filter((x) => x.difficulty === lv), want, rand)) {
      chosen.push(q);
      used.add(q.id);
    }
  });
  if (chosen.length < count) chosen.push(...pickFresh(bank, count - chosen.length, rand, used));
  return shuffle(chosen, rand).map((q) => prepare(q, rand));
}

export const IQ_SPLIT = { verbal: 12, math: 12, figural: 11 } as const;

/** Tes IQ gaya TIU: 35 soal dari tiga domain. */
export function buildIq(banks: Record<keyof typeof IQ_SPLIT, Question[]>, rand: Rand = Math.random): Question[] {
  const all = (Object.keys(IQ_SPLIT) as (keyof typeof IQ_SPLIT)[]).flatMap((k) => buildQuiz(banks[k], IQ_SPLIT[k], rand));
  return shuffle(all, rand);
}
