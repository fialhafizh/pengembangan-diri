import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import type { Attempt } from "../../lib/history";
import { calendarOf, goal, type DayCell } from "../../lib/daily";
import { Card } from "../../ui/Card";

const WEEKS = 15;
const DAYS = ["Sen", "", "Rab", "", "Jum", "", "Min"];
const fmt = (ts: number) => new Date(ts).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });

/** Satu warna, terang → gelap sesuai jumlah soal relatif terhadap target. */
function fill(count: number, target: number) {
  if (!count) return "var(--surface-2)";
  const r = count / target;
  const pct = r >= 1 ? 100 : r >= 0.5 ? 65 : 35;
  return `color-mix(in oklab, var(--series-1) ${pct}%, var(--surface))`;
}

/** Kalender aktivitas 15 minggu terakhir (seperti grafik kontribusi). */
export function ActivityCalendar({ list }: { list: Attempt[] }) {
  const target = goal.get();
  const cols = useMemo(() => calendarOf(list, WEEKS), [list]);
  const [hover, setHover] = useState<DayCell | null>(null);
  const days = cols.flat().filter((d) => !d.future);
  const active = days.filter((d) => d.count > 0).length;
  const hit = days.filter((d) => d.count >= target).length;
  // label bulan di kolom pertama tiap bulan; dilewati bila terlalu dekat dengan label sebelumnya
  const mon = (ts: number) => new Date(ts).toLocaleDateString("id-ID", { month: "short" });
  let last = -9;
  const months = cols.map((c, i) => {
    const change = i === 0 || mon(c[0].ts) !== mon(cols[i - 1][0].ts);
    const nextChange = cols.findIndex((x, j) => j > i && mon(x[0].ts) !== mon(c[0].ts));
    if (!change || i - last < 3 || (i === 0 && nextChange > 0 && nextChange < 3)) return "";
    last = i;
    return mon(c[0].ts);
  });
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold"><CalendarDays className="size-4 text-graphite-2" aria-hidden="true" />Kalender belajar</h3>
        <p className="text-sm text-graphite-2"><b className="text-graphite">{active}</b> hari aktif · <b className="text-graphite">{hit}</b> hari target tercapai</p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <div className="inline-grid gap-[3px]" style={{ gridTemplateColumns: `auto repeat(${WEEKS}, 14px)` }}>
          <span />
          {months.map((m, i) => <span key={i} className="h-4 text-[10px] leading-4 text-muted">{m}</span>)}
          {DAYS.map((d, r) => (
            <div key={r} className="contents">
              <span className="pr-1 text-[10px] leading-[14px] text-muted">{d}</span>
              {cols.map((c) => {
                const cell = c[r];
                if (cell.future) return <span key={cell.key} className="size-[14px]" />;
                const label = `${fmt(cell.ts)}: ${cell.count} soal`;
                return (
                  <button key={cell.key} type="button" aria-label={label}
                    onPointerEnter={() => setHover(cell)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(cell)} onBlur={() => setHover(null)}
                    className="size-[14px] rounded-[3px] outline-offset-1 focus-visible:outline-2 focus-visible:outline-blue"
                    style={{ background: fill(cell.count, target), boxShadow: hover?.key === cell.key ? "0 0 0 2px var(--graphite)" : undefined }} />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-graphite-2">
        <p role="status" className="min-h-4">{hover ? `${fmt(hover.ts)}: ${hover.count} soal` : "Sorot kotak untuk melihat jumlah soal"}</p>
        <span className="flex items-center gap-1" aria-hidden="true">
          Sedikit {[0, 0.3, 0.6, 1].map((r) => <span key={r} className="size-3 rounded-[3px]" style={{ background: fill(r * target, target) }} />)} Target
        </span>
      </div>
    </Card>
  );
}
