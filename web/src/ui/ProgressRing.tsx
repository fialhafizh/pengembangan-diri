interface Props { value: number; size?: number; stroke?: number; color?: string; label?: string }

/** Cincin progres 0–100 dengan angka di tengah. */
export function ProgressRing({ value, size = 120, stroke = 10, color = "var(--blue)", label }: Props) {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: "stroke-dashoffset 0.8s ease" }} />
      </svg>
      <div className="absolute text-center">
        <div className="text-2xl font-extrabold tabular-nums" style={{ fontSize: size / 4.6 }}>{Math.round(v)}%</div>
        {label && <div className="text-xs text-muted">{label}</div>}
      </div>
    </div>
  );
}
