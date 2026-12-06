/** Port generators/personality.py (DISC). Keluaran sama persis dengan Python. */
import { shuffle, type Rand } from "./rng";
import { pyRound } from "./pyRound";

export type Trait = "D" | "I" | "S" | "C";
export const TRAITS: Trait[] = ["D", "I", "S", "C"];
export interface DiscItem { id: string; context: string; options: { text: string; trait: string }[] }
export interface TraitDesc { name: string; description: string }
export interface DiscData { type: string; note: string; trait_descriptions: Record<string, TraitDesc>; items: DiscItem[] }

export interface DiscResult {
  counts: Record<Trait, number>;
  percentages: Record<Trait, number>;
  dominant_traits: Trait[];
  dominant_descriptions: TraitDesc[];
  all_descriptions: Record<string, TraitDesc>;
}

/** Semua item; urutan opsi tiap item diacak (urutan item tetap). */
export function discItems(data: DiscData, rand: Rand = Math.random): DiscItem[] {
  return data.items.map((it) => ({ ...it, options: shuffle(it.options, rand) }));
}

export function scoreDisc(items: DiscItem[], chosen: string[], data: DiscData): DiscResult {
  if (chosen.length !== items.length) throw new Error("Jumlah jawaban tidak sesuai jumlah item");
  const counts = { D: 0, I: 0, S: 0, C: 0 } as Record<Trait, number>;
  for (const t of chosen) counts[t as Trait] += 1;
  const total = chosen.length;
  const percentages = Object.fromEntries(TRAITS.map((t) => [t, pyRound((counts[t] / total) * 100)])) as Record<Trait, number>;
  const max = Math.max(...TRAITS.map((t) => counts[t]));
  const dominant = TRAITS.filter((t) => counts[t] === max);
  const d = data.trait_descriptions;
  return { counts, percentages, dominant_traits: dominant, dominant_descriptions: dominant.map((t) => d[t]), all_descriptions: d };
}
