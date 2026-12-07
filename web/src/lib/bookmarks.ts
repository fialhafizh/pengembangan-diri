import type { Question } from "../types";
import { sectionOf } from "./grade";
import { readJson, writeJson } from "./store";

/** Soal yang ditandai favorit. Disimpan utuh (dengan pembahasan) supaya bisa
 * dibaca ulang tanpa memuat bank soal. */
export interface Bookmark { id: string; section: string; at: number; q: Question }

const KEY = "pd.bookmarks";
export const MAX_BOOKMARKS = 500;
const read = (): Bookmark[] => {
  const v = readJson<{ items?: Bookmark[] }>(KEY, {});
  return Array.isArray(v.items) ? v.items.filter((b) => b?.id && b.q) : [];
};
const write = (items: Bookmark[]) => writeJson(KEY, { version: 1, items: items.slice(0, MAX_BOOKMARKS) });
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

export const bookmarks = {
  /** Terbaru dulu. */
  list: (): Bookmark[] => read().sort((a, b) => b.at - a.at),
  has: (id: string) => read().some((b) => b.id === id),
  /** Tandai/hapus tanda; kembalikan status baru (true = ditandai). */
  toggle(q: Question, now = Date.now()): boolean {
    const items = read();
    const on = !items.some((b) => b.id === q.id);
    const next = on ? [{ id: q.id, section: sectionOf(q), at: now, q }, ...items] : items.filter((b) => b.id !== q.id);
    write(next);
    emit();
    return on;
  },
  remove(id: string) { write(read().filter((b) => b.id !== id)); emit(); },
  merge(other: Bookmark[] | null | undefined): number {
    if (!Array.isArray(other)) return 0;
    const items = read();
    const ids = new Set(items.map((b) => b.id));
    const fresh = other.filter((b) => b?.id && b.q && !ids.has(b.id));
    if (fresh.length) { write([...items, ...fresh].sort((a, b) => b.at - a.at)); emit(); }
    return fresh.length;
  },
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
};
