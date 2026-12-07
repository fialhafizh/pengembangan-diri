import type { ExamSession } from "./buildCpns";
import { isPractice } from "./buildCpns";
import { sectionOf } from "./grade";
import { DAY, readJson, writeJson } from "./store";
import type { Question } from "../types";

/** Antrean ulang soal salah/ragu (sistem kotak Leitner).
 * Soal salah masuk kotak 0 dan langsung bisa diulang. Tiap kali benar saat
 * diulang, naik satu kotak dan muncul lagi 1, 3, lalu 7 hari kemudian.
 * Benar 3 kali berturut-turut = dikuasai, keluar dari antrean. Salah = kembali ke kotak 0. */

export interface ReviewItem { id: string; section: string; sub: string; box: number; due: number; wrongs: number; added: number }
interface Store { version: 1; items: Record<string, ReviewItem>; done: string[]; mastered: number }

const KEY = "pd.review";
export const INTERVAL_DAYS = [1, 3, 7];
export const MASTER_BOX = 3;
const empty = (): Store => ({ version: 1, items: {}, done: [], mastered: 0 });
const read = (): Store => {
  const s = readJson<Store>(KEY, empty());
  return s && typeof s.items === "object" ? { ...empty(), ...s } : empty();
};

/** TKP: opsi berbobot di bawah 4 dianggap perlu diulang. */
function outcome(q: Question, a: number | null): "ok" | "wrong" {
  if (a == null) return "wrong";
  if (q.scores) return (q.scores[a] ?? 0) >= 4 ? "ok" : "wrong";
  return a === q.answer ? "ok" : "wrong";
}

export const review = {
  /** Catat hasil satu sesi; aman dipanggil berulang (sesi yang sama hanya dihitung sekali). */
  recordSession(s: ExamSession, now = Date.now()): { added: number; promoted: number; mastered: number } {
    const st = read();
    const key = `cpns:${s.startedAt}`;
    const res = { added: 0, promoted: 0, mastered: 0 };
    if (st.done.includes(key)) return res;
    const practice = isPractice(s.mode);
    s.questions.forEach((q, i) => {
      const a = s.answers[i];
      if (a == null && practice) return; // latihan: soal yang dilewati tidak dihitung
      const cur = st.items[q.id];
      const o = outcome(q, a);
      if (o === "wrong" || (s.ragu[i] && !cur)) {
        st.items[q.id] = { id: q.id, section: sectionOf(q), sub: q.subcategory, box: 0, due: now, wrongs: (cur?.wrongs ?? 0) + Number(o === "wrong"), added: cur?.added ?? now };
        if (!cur) res.added += 1;
      } else if (cur && !s.ragu[i]) {
        const box = cur.box + 1;
        if (box >= MASTER_BOX) { delete st.items[q.id]; st.mastered += 1; res.mastered += 1; }
        else { st.items[q.id] = { ...cur, box, due: now + INTERVAL_DAYS[box] * DAY }; res.promoted += 1; }
      }
    });
    st.done = [...st.done, key].slice(-100);
    writeJson(KEY, st);
    return res;
  },
  list: (): ReviewItem[] => Object.values(read().items).sort((a, b) => a.due - b.due),
  due: (now = Date.now()) => review.list().filter((x) => x.due <= now),
  mastered: () => read().mastered,
  /** Buang id yang tidak ada lagi di bank soal. */
  prune(valid: (id: string) => boolean) {
    const st = read();
    const before = Object.keys(st.items).length;
    for (const id of Object.keys(st.items)) if (!valid(id)) delete st.items[id];
    if (Object.keys(st.items).length !== before) writeJson(KEY, st);
  },
  raw: () => read(),
  /** Gabungkan dari perangkat lain: per soal ambil yang kotaknya lebih rendah (lebih perlu diulang). */
  merge(other: Partial<Store> | null | undefined): number {
    if (!other?.items) return 0;
    const st = read();
    let n = 0;
    for (const it of Object.values(other.items)) {
      if (!it?.id) continue;
      const cur = st.items[it.id];
      if (!cur) n += 1;
      if (!cur || it.box < cur.box) st.items[it.id] = it;
    }
    st.mastered = Math.max(st.mastered, other.mastered ?? 0);
    st.done = [...new Set([...st.done, ...(other.done ?? [])])].slice(-100);
    writeJson(KEY, st);
    return n;
  },
  clear: () => localStorage.removeItem(KEY),
};
