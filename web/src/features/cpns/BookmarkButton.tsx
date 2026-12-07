import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import type { Question } from "../../types";
import { bookmarks } from "../../lib/bookmarks";
import { cx } from "../../ui/cx";

/** Tombol tandai soal sebagai favorit (disimpan beserta pembahasannya). */
export function BookmarkButton({ q, compact }: { q: Question; compact?: boolean }) {
  const [on, setOn] = useState(() => bookmarks.has(q.id));
  useEffect(() => {
    setOn(bookmarks.has(q.id));
    return bookmarks.subscribe(() => setOn(bookmarks.has(q.id)));
  }, [q.id]);
  const Icon = on ? BookmarkCheck : Bookmark;
  return (
    <button type="button" aria-pressed={on} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOn(bookmarks.toggle(q)); }}
      aria-label={on ? "Hapus dari favorit" : "Simpan ke favorit"} title={on ? "Hapus dari favorit" : "Simpan ke favorit"}
      className={cx("inline-flex shrink-0 items-center gap-1.5 rounded-full border text-sm font-semibold transition-colors",
        compact ? "size-9 justify-center" : "px-3 py-1.5",
        on ? "border-ink bg-ink-soft text-ink" : "border-line bg-surface text-graphite-2 hover:bg-surface-2")}>
      <Icon className={cx("size-4", on && "fill-current")} aria-hidden="true" />
      {!compact && (on ? "Favorit" : "Simpan")}
    </button>
  );
}
