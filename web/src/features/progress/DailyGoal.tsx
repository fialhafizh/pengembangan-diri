import { useMemo, useState } from "react";
import { Flame, Target } from "lucide-react";
import type { Attempt } from "../../lib/history";
import { GOAL_OPTIONS, goal, streakOf } from "../../lib/daily";
import { ButtonLink } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { cx } from "../../ui/cx";

function Ring({ value, max }: { value: number; max: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, value / max);
  return (
    <svg viewBox="0 0 84 84" className="size-24 shrink-0 -rotate-90" role="img" aria-label={`${value} dari ${max} soal hari ini`}>
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="9" />
      <circle cx="42" cy="42" r={r} fill="none" stroke={p >= 1 ? "var(--good)" : "var(--series-1)"} strokeWidth="9" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: "stroke-dashoffset .8s ease" }} />
      <text x="42" y="42" transform="rotate(90 42 42)" textAnchor="middle" dominantBaseline="central" fontSize="17" fontWeight="800" fill="var(--graphite)">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}

/** Target soal harian + runtunan hari berturut-turut. */
export function DailyGoal({ list, compact }: { list: Attempt[]; compact?: boolean }) {
  const [perDay, setPerDay] = useState(() => goal.get());
  const st = useMemo(() => streakOf(list), [list]);
  const done = st.today >= perDay;
  const left = Math.max(0, perDay - st.today);
  return (
    <Card className="p-5">
      <div className="flex items-center gap-4">
        <Ring value={st.today} max={perDay} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-graphite-2"><Target className="size-4" aria-hidden="true" />Target hari ini</p>
          <p className="text-2xl font-extrabold tabular-nums">{st.today}<span className="text-base font-semibold text-muted"> / {perDay} soal</span></p>
          <p className={cx("text-sm", done ? "font-semibold text-good" : "text-graphite-2")}>
            {done ? "Target tercapai. Hebat, pertahankan!" : st.today ? `${left} soal lagi untuk mencapai target.` : "Belum ada latihan hari ini."}
          </p>
        </div>
        <div className="shrink-0 text-center" aria-label={`Runtunan ${st.current} hari`}>
          <Flame className={cx("mx-auto size-8", st.activeToday ? "text-ink" : "text-muted")} aria-hidden="true" fill={st.activeToday ? "currentColor" : "none"} />
          <p className="text-2xl font-extrabold leading-none tabular-nums">{st.current}</p>
          <p className="text-xs text-graphite-2">hari beruntun</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
        {!compact && (
          <label className="flex items-center gap-2 text-graphite-2">
            Target per hari
            <select value={perDay} onChange={(e) => { const n = Number(e.target.value); goal.set(n); setPerDay(n); }}
              className="h-9 rounded-lg border border-line bg-surface px-2 font-semibold text-graphite">
              {GOAL_OPTIONS.map((n) => <option key={n} value={n}>{n} soal</option>)}
            </select>
          </label>
        )}
        <span className="text-graphite-2">Rekor runtunan: <b className="text-graphite">{st.best} hari</b></span>
        {!done && <ButtonLink to="/cpns" variant="secondary" className="ml-auto">Latihan sekarang</ButtonLink>}
      </div>
    </Card>
  );
}
