import type { ExamSession } from "../../lib/buildCpns";
import { cx } from "../../ui/cx";

interface Props { s: ExamSession; onJump: (i: number) => void }

function statusOf(s: ExamSession, i: number) {
  if (s.ragu[i]) return "ragu";
  if (s.answers[i] != null) return "dijawab";
  return "kosong";
}

/** Lembar nomor soal: dijawab (terisi), ragu-ragu (kuning), kosong (garis). */
export function NavGrid({ s, onJump }: Props) {
  const groups: { label: string; start: number; end: number }[] = [];
  s.questions.forEach((q, i) => {
    const label = q.category.toUpperCase();
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.end = i;
    else groups.push({ label, start: i, end: i });
  });
  return (
    <div>
      {groups.map((g) => (
        <div key={g.label + g.start} className="mb-4">
          {groups.length > 1 && <p className="mb-2 text-sm font-bold text-ink">{g.label}</p>}
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
            {s.questions.slice(g.start, g.end + 1).map((_, k) => {
              const i = g.start + k;
              const st = statusOf(s, i);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onJump(i)}
                  aria-label={`Soal ${i + 1}, ${st}`}
                  aria-current={i === s.current ? "step" : undefined}
                  className={cx(
                    "h-10 rounded-lg border text-sm font-semibold tabular-nums transition-colors",
                    st === "dijawab" && "border-graphite bg-graphite text-paper",
                    st === "ragu" && "border-doubt bg-doubt text-graphite",
                    st === "kosong" && "border-line bg-surface text-graphite-2 hover:bg-surface-2",
                    i === s.current && "ring-2 ring-ink ring-offset-2 ring-offset-surface",
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-graphite-2" aria-hidden="true">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-graphite" />Dijawab</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-doubt" />Ragu</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded border border-line" />Kosong</span>
      </div>
    </div>
  );
}
