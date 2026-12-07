import type { Attempt } from "./history";
import { DAY, readJson, writeJson } from "./store";

/** Target soal harian, runtunan hari aktif, dan kalender aktivitas. */
const KEY = "pd.goal";
export const GOAL_OPTIONS = [10, 20, 30, 50, 110];
export const DEFAULT_GOAL = 20;

export const goal = {
  get: (): number => {
    const v = readJson<{ perDay?: number }>(KEY, {}).perDay;
    return typeof v === "number" && v > 0 ? v : DEFAULT_GOAL;
  },
  set: (n: number) => writeJson(KEY, { perDay: Math.max(1, Math.round(n)) }),
  isSet: () => readJson<{ perDay?: number }>(KEY, {}).perDay != null,
};

/** Kunci hari lokal YYYY-MM-DD. */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const startOfDay = (ts: number) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
/** Mundur n hari kalender (aman terhadap pergantian jam musim panas). */
const back = (ts: number, n: number) => { const d = new Date(ts); d.setDate(d.getDate() - n); return d.getTime(); };

/** Jumlah soal dikerjakan per hari. */
export function soalPerDay(list: Attempt[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const a of list) m.set(dayKey(a.at), (m.get(dayKey(a.at)) ?? 0) + a.total);
  return m;
}

export interface StreakInfo { current: number; best: number; today: number; activeToday: boolean }

/** Runtunan = hari berturut-turut dengan minimal satu latihan. Belum latihan
 * hari ini tidak memutus runtunan sampai hari berganti. */
export function streakOf(list: Attempt[], now = Date.now()): StreakInfo {
  const m = soalPerDay(list);
  const today = m.get(dayKey(now)) ?? 0;
  let current = 0;
  for (let i = today ? 0 : 1; m.has(dayKey(back(now, i))); i++) current++;
  const days = [...m.keys()].sort();
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const k of days) {
    const [y, mo, d] = k.split("-").map(Number);
    const t = new Date(y, mo - 1, d).getTime();
    run = prev != null && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return { current, best: Math.max(best, current), today, activeToday: today > 0 };
}

export interface DayCell { key: string; ts: number; count: number; future: boolean }

/** Kalender `weeks` minggu terakhir, kolom per minggu (Senin di atas). */
export function calendarOf(list: Attempt[], weeks = 15, now = Date.now()): DayCell[][] {
  const m = soalPerDay(list);
  const today = startOfDay(now);
  const dow = (new Date(today).getDay() + 6) % 7; // Senin = 0
  const first = back(today, dow + (weeks - 1) * 7);
  const cols: DayCell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: DayCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(first);
      dt.setDate(dt.getDate() + w * 7 + d);
      const ts = dt.getTime();
      col.push({ key: dayKey(ts), ts, count: m.get(dayKey(ts)) ?? 0, future: ts > today });
    }
    cols.push(col);
  }
  return cols;
}
