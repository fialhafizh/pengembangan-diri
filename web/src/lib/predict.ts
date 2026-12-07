import { FULL, PASSING, POINT, type SkdSection } from "./grade";
import type { TrendPoint } from "./history";

/** Perkiraan kasar skor simulasi berikutnya dari tren beberapa percobaan
 * terakhir (regresi garis lurus), diskalakan ke paket penuh. */
export interface Prediction {
  section: SkdSection;
  n: number;
  /** Skor perkiraan & rentang (skala paket penuh). */
  value: number;
  low: number;
  high: number;
  max: number;
  ambang: number;
  /** Poin yang masih kurang menuju ambang (0 bila sudah di atas). */
  need: number;
  /** Kenaikan rata-rata per percobaan. */
  slope: number;
  status: "aman" | "tipis" | "kurang";
}

export const WINDOW = 6;

export function predictSection(section: SkdSection, points: TrendPoint[]): Prediction | null {
  const pts = points.slice(-WINDOW).filter((p) => p.maks > 0);
  if (!pts.length) return null;
  const max = FULL[section] * POINT;
  const ambang = PASSING[section];
  const ys = pts.map((p) => (p.skor / p.maks) * max);
  const n = ys.length;
  const xm = (n - 1) / 2;
  const ym = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  ys.forEach((y, x) => { num += (x - xm) * (y - ym); den += (x - xm) ** 2; });
  const slope = den ? num / den : 0;
  // proyeksi satu langkah ke depan, kenaikan diredam setengah supaya tidak terlalu optimistis
  const raw = ym + slope * (n - xm) - (slope > 0 ? slope * 0.5 : 0);
  const resid = ys.map((y, x) => y - (ym + slope * (x - xm)));
  const sd = n > 2 ? Math.sqrt(resid.reduce((a, r) => a + r * r, 0) / (n - 2)) : max * 0.08;
  const clamp = (v: number) => Math.max(0, Math.min(max, Math.round(v)));
  const value = clamp(raw);
  const spread = Math.max(sd, max * 0.03);
  const low = clamp(raw - spread);
  const high = clamp(raw + spread);
  const status = low >= ambang ? "aman" : value >= ambang ? "tipis" : "kurang";
  return { section, n, value, low, high, max, ambang, need: Math.max(0, ambang - value), slope: Math.round(slope * 10) / 10, status };
}

export type Chance = "tinggi" | "sedang" | "rendah";
/** Peluang lolos SKD: semua bagian harus memenuhi ambang. */
export function chanceOf(preds: Prediction[]): Chance | null {
  if (preds.length < 3) return null;
  if (preds.every((p) => p.status === "aman")) return "tinggi";
  if (preds.some((p) => p.status === "kurang")) return "rendah";
  return "sedang";
}
