import { useEffect, useRef, useState } from "react";
import { cx } from "./cx";

interface Props {
  /** Tenggat absolut (epoch ms). Dipakai untuk ujian yang bisa dilanjutkan. */
  deadline?: number;
  /** Hitung mundur relatif sejak komponen tampil. */
  seconds?: number;
  onExpire: () => void;
  variant?: "clock" | "bar";
  warnAt?: number;
  /** Panjang penuh hitung mundur (detik). Perlu saat sesi dilanjutkan supaya bilah tidak mulai penuh lagi. */
  totalSeconds?: number;
}

function fmt(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

/** Timer hitung mundur; memanggil onExpire tepat sekali. */
export function Timer({ deadline, seconds, onExpire, variant = "clock", warnAt = 300, totalSeconds }: Props) {
  const end = useRef(deadline ?? Date.now() + (seconds ?? 0) * 1000);
  const total = useRef(Math.max(1, totalSeconds ?? Math.round((end.current - Date.now()) / 1000)));
  const fired = useRef(false);
  const cb = useRef(onExpire);
  cb.current = onExpire;
  const left = () => Math.max(0, Math.ceil((end.current - Date.now()) / 1000));
  const [remain, setRemain] = useState(left);

  useEffect(() => {
    const tick = () => {
      const r = left();
      setRemain(r);
      if (r <= 0 && !fired.current) {
        fired.current = true;
        cb.current();
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, []);

  if (variant === "bar") {
    const pct = Math.min(100, (remain / total.current) * 100);
    return (
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2" role="timer" aria-label={`Sisa waktu ${remain} detik`}>
        <div
          className={cx("h-full rounded-full transition-[width] duration-500 ease-linear",
            pct > 50 ? "bg-blue" : pct > 20 ? "bg-doubt" : "bg-bad")}
          style={{ width: `${pct}%` }}
        />
      </div>
    );
  }
  return (
    <span
      role="timer"
      aria-label={`Sisa waktu ${fmt(remain)}`}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold tabular-nums",
        remain <= warnAt ? "border-bad bg-bad-soft text-bad" : "border-line bg-surface text-graphite",
      )}
    >
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 9v4l2.5 2M9 2h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" /></svg>
      {fmt(remain)}
    </span>
  );
}
