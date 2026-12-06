import { useEffect, useState } from "react";

const ROWS = [3, 0, 4, 1, 2, 0];
const LETTERS = ["A", "B", "C", "D", "E"];

/** Ilustrasi lembar jawab: satu-satunya animasi otomatis di beranda —
 * bulatan dihitamkan satu per satu seperti diarsir pensil. */
export function LjkSheet() {
  const [filled, setFilled] = useState(0);
  useEffect(() => {
    const reduce = matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setFilled(ROWS.length); return; }
    const id = setInterval(() => setFilled((f) => (f >= ROWS.length ? f : f + 1)), 420);
    return () => clearInterval(id);
  }, []);

  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-sm rotate-[-1.5deg] rounded-2xl border border-ink/30 bg-surface p-5 shadow-paper sm:p-6 lg:max-w-md">
      <div className="flex items-end justify-between border-b-2 border-ink/60 pb-2 text-ink">
        <span className="text-sm font-bold">Lembar Jawab</span>
        <span className="text-xs">Pensil 2B</span>
      </div>
      <div className="mt-4 space-y-2.5">
        {ROWS.map((ans, r) => (
          <div key={r} className="flex items-center gap-3">
            <span className="w-5 text-right text-sm font-bold tabular-nums text-ink">{r + 1}</span>
            <div className="flex gap-2 sm:gap-2.5">
              {LETTERS.map((l, i) => (
                <span key={l} className="bubble size-8! text-xs sm:size-9!" data-filled={r < filled && i === ans}>
                  <span>{l}</span>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 border-t border-dashed border-ink/40 pt-3 text-xs text-muted">
        Jawab, lalu pelajari pembahasannya.
      </div>
    </div>
  );
}
