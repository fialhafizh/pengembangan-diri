/** Port generators/mbti.py. Keluaran sama persis dengan Python. */
import { shuffle, type Rand } from "./rng";
import { pyRound } from "./pyRound";

export interface MbtiOption { text: string; weights: Record<string, number> }
export interface MbtiItem { id: string; dichotomy: string; context: string; options: MbtiOption[] }
export interface MbtiProfile { title: string; summary: string; strengths: string[]; growth_areas: string[]; careers: string[]; famous_examples: string[] }
export interface MbtiData {
  type: string; note: string;
  dichotomies: Record<string, { poles: [string, string]; labels: Record<string, string> }>;
  items: MbtiItem[];
  types: Record<string, MbtiProfile>;
  career_disclaimer: string;
  famous_examples_disclaimer: string;
}
export interface DichotomyResult {
  percentages: Record<string, number>;
  winner: string;
  winner_percentage: number;
  strength: string;
  labels: Record<string, string>;
}
export interface MbtiResult {
  type: string;
  dichotomy_results: Record<string, DichotomyResult>;
  profile: MbtiProfile;
  note: string;
  career_disclaimer: string;
  famous_examples_disclaimer: string;
}

export const DICHOTOMY_ORDER = ["EI", "SN", "TF", "JP"];

/** 60 soal diacak urutannya; gradien opsi dibalik acak per soal. */
export function mbtiItems(data: MbtiData, rand: Rand = Math.random): MbtiItem[] {
  const items = data.items.map((it) => ({ ...it, options: rand() < 0.5 ? it.options.slice().reverse() : it.options.slice() }));
  return shuffle(items, rand);
}

export function scoreMbti(items: MbtiItem[], chosen: number[], data: MbtiData): MbtiResult {
  if (chosen.length !== items.length) throw new Error("Jumlah jawaban tidak sesuai jumlah item");
  const sums: Record<string, number> = {};
  const counts: Record<string, number> = {};
  items.forEach((it, i) => {
    counts[it.dichotomy] = (counts[it.dichotomy] ?? 0) + 1;
    for (const [pole, w] of Object.entries(it.options[chosen[i]].weights)) sums[pole] = (sums[pole] ?? 0) + w;
  });
  const results: Record<string, DichotomyResult> = {};
  const letters: string[] = [];
  for (const key of DICHOTOMY_ORDER) {
    const { poles: [a, b], labels } = data.dichotomies[key];
    const n = counts[key] ?? 0;
    const pa = n ? pyRound(((sums[a] ?? 0) / n) * 100, 1) : 0;
    const pb = n ? pyRound(100 - pa, 1) : 0;
    const winner = pa >= pb ? a : b;
    const wp = winner === a ? pa : pb;
    const strength = wp >= 75 ? "Kuat" : wp >= 60 ? "Sedang" : "Tipis (hampir seimbang)";
    letters.push(winner);
    results[key] = { percentages: { [a]: pa, [b]: pb }, winner, winner_percentage: wp, strength, labels };
  }
  const type = letters.join("");
  return {
    type, dichotomy_results: results, profile: data.types[type], note: data.note,
    career_disclaimer: data.career_disclaimer, famous_examples_disclaimer: data.famous_examples_disclaimer,
  };
}
