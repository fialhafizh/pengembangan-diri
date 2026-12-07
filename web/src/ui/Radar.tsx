import { useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cx } from "./cx";

export interface RadarAxis { key: string; label: string }
export interface RadarSeries {
  name: string;
  /** Nilai 0–100 per kunci sumbu. */
  values: Record<string, number>;
  /** Warna garis/isi; bawaan var(--series-1). */
  color?: string;
  /** Seri pembanding: garis putus-putus abu-abu tanpa isi. */
  muted?: boolean;
}

interface Props {
  title: string;
  axes: RadarAxis[];
  series: RadarSeries[];
  /** Tampilkan nilai di ujung tiap sumbu untuk seri utama. */
  showValues?: boolean;
  className?: string;
}

const W = 420;
const H = 360;
const CX = W / 2;
const CY = H / 2 + 4;
const R = 118;
const RINGS = [25, 50, 75, 100];

const clamp = (v: number) => Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0));

/** Pecah label panjang menjadi maksimal dua baris. */
function lines(label: string, max = 15): string[] {
  if (label.length <= max) return [label];
  const words = label.split(" ");
  let first = "";
  for (const w of words) {
    if ((first + " " + w).trim().length > max && first) break;
    first = (first + " " + w).trim();
  }
  const rest = label.slice(first.length).trim();
  return rest ? [first, rest.length > max + 3 ? rest.slice(0, max + 1) + "…" : rest] : [first];
}

/** Grafik radar (jaring laba-laba) untuk 3–10 sumbu bernilai 0–100.
 * Bisa disorot dengan kursor atau Tab; tabel data tersedia untuk pembaca layar. */
export function Radar({ title, axes, series, showValues = true, className }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const tipId = useId();
  if (axes.length < 3 || !series.length) return null;

  const n = axes.length;
  const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, v: number) => {
    const r = (clamp(v) / 100) * R;
    return [CX + r * Math.cos(ang(i)), CY + r * Math.sin(ang(i))] as const;
  };
  const poly = (s: RadarSeries) => axes.map((a, i) => pt(i, s.values[a.key] ?? 0).join(",")).join(" ");
  const main = series.find((s) => !s.muted) ?? series[0];
  const mainColor = main.color ?? "var(--series-1)";
  const ranked = axes.map((a) => ({ a, v: Math.round(clamp(main.values[a.key] ?? 0)) })).sort((x, y) => x.v - y.v);
  const label = `${title}. ${main.name}: tertinggi ${ranked[n - 1].a.label} ${ranked[n - 1].v}%, terendah ${ranked[0].a.label} ${ranked[0].v}%.`;
  const ordered = [...series].sort((a, b) => Number(!!b.muted) - Number(!!a.muted)); // pembanding digambar dulu

  return (
    <div className={cx("relative", className)}>
      {series.length > 1 && (
        <div data-testid="radar-legend" className="mb-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-graphite-2">
          {series.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <svg width="18" height="8" aria-hidden="true">
                <line x1="1" x2="17" y1="4" y2="4" stroke={s.muted ? "var(--graphite-2)" : s.color ?? "var(--series-1)"} strokeWidth="2" strokeDasharray={s.muted ? "4 3" : undefined} strokeLinecap="round" />
              </svg>
              {s.name}
            </span>
          ))}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={label}>
        {/* jaring: recessive */}
        {RINGS.map((ring) => (
          <polygon key={ring} points={axes.map((_, i) => pt(i, ring).join(",")).join(" ")} fill={ring === 100 ? "var(--surface-2)" : "none"}
            fillOpacity={ring === 100 ? 0.45 : undefined} stroke="var(--line)" strokeWidth={ring === 100 ? 1.25 : 1} />
        ))}
        {axes.map((_, i) => {
          const [x, y] = pt(i, 100);
          return <line key={i} x1={CX} y1={CY} x2={x} y2={y} stroke={active === i ? "var(--graphite-2)" : "var(--line)"} strokeWidth="1" />;
        })}
        {[50, 100].map((ring) => {
          // di tengah antara sumbu pertama dan kedua, supaya tidak menimpa titik data
          const a = -Math.PI / 2 + Math.PI / n;
          const r = (ring / 100) * R * Math.cos(Math.PI / n);
          return <text key={ring} x={CX + r * Math.cos(a)} y={CY + r * Math.sin(a)} fontSize="9" fill="var(--muted)" textAnchor="middle" dominantBaseline="middle">{ring}</text>;
        })}

        {ordered.map((s) => {
          const color = s.muted ? "var(--graphite-2)" : s.color ?? "var(--series-1)";
          return (
            <motion.g key={s.name} initial={reduce ? false : { scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 16, delay: s.muted ? 0 : 0.1 }} style={{ originX: `${CX}px`, originY: `${CY}px` }}>
              <polygon points={poly(s)} fill={s.muted ? "none" : color} fillOpacity={s.muted ? 0 : 0.18}
                stroke={color} strokeWidth="2" strokeLinejoin="round" strokeDasharray={s.muted ? "5 4" : undefined} />
              {!s.muted && axes.map((a, i) => {
                const [x, y] = pt(i, s.values[a.key] ?? 0);
                return <circle key={a.key} cx={x} cy={y} r={active === i ? 6 : 4.5} fill={color} stroke="var(--surface)" strokeWidth="2" />;
              })}
            </motion.g>
          );
        })}

        {axes.map((a, i) => {
          const c = Math.cos(ang(i));
          const s = Math.sin(ang(i));
          const lx = CX + (R + 16) * c;
          const ly = CY + (R + 16) * s;
          const anchor = Math.abs(c) < 0.2 ? "middle" : c > 0 ? "start" : "end";
          const ls = lines(a.label);
          const v = Math.round(clamp(main.values[a.key] ?? 0));
          const top = s < -0.5;
          const baseY = ly + (top ? -(ls.length - 1) * 12 - (showValues ? 12 : 0) : s > 0.5 ? 10 : 4 - ((ls.length - 1) * 12) / 2);
          return (
            <text key={a.key} x={lx} y={baseY} textAnchor={anchor} fontSize="12" fill={active === i ? "var(--graphite)" : "var(--graphite-2)"} fontWeight={active === i ? 700 : 500}>
              {ls.map((t, k) => <tspan key={k} x={lx} dy={k ? 13 : 0}>{t}</tspan>)}
              {showValues && <tspan x={lx} dy="14" fontWeight="800" fill="var(--graphite)">{v}%</tspan>}
            </text>
          );
        })}

        {/* area tangkap per sumbu: lebih besar dari titiknya */}
        {axes.map((a, i) => {
          const [x, y] = pt(i, Math.max(35, main.values[a.key] ?? 0));
          return (
            <circle key={a.key} cx={x} cy={y} r="18" fill="transparent" className="cursor-pointer outline-none"
              role="button" tabIndex={0} aria-label={`${a.label}: ${series.map((s) => `${s.name} ${Math.round(clamp(s.values[a.key] ?? 0))}%`).join(", ")}`}
              aria-describedby={active === i ? tipId : undefined}
              onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
              style={{ outline: "none" }} />
          );
        })}
        {active != null && (() => { const [x, y] = pt(active, 100); return <circle cx={x} cy={y} r="3" fill="var(--graphite-2)" />; })()}
      </svg>

      {active != null && (() => {
        const [x, y] = pt(active, Math.max(40, main.values[axes[active].key] ?? 0));
        const right = x > CX;
        return (
          <div id={tipId} role="status" className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-paper"
            style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, transform: `translate(${right ? "-110%" : "10%"}, -50%)` }}>
            <p className="mb-1 font-semibold text-graphite-2">{axes[active].label}</p>
            {series.map((s) => (
              <p key={s.name} className="flex items-center gap-2">
                <svg width="14" height="6" aria-hidden="true"><line x1="1" x2="13" y1="3" y2="3" stroke={s.muted ? "var(--graphite-2)" : s.color ?? mainColor} strokeWidth="2" strokeDasharray={s.muted ? "3 2" : undefined} /></svg>
                <b className="text-sm tabular-nums text-graphite">{Math.round(clamp(s.values[axes[active].key] ?? 0))}%</b>
                <span className="text-muted">{s.name}</span>
              </p>
            ))}
          </div>
        );
      })()}

      <details className="mt-1 text-sm">
        <summary className="cursor-pointer text-graphite-2">Lihat tabel</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead className="text-graphite-2"><tr><th className="py-1 font-semibold">Sumbu</th>{series.map((s) => <th key={s.name} className="text-right font-semibold">{s.name}</th>)}</tr></thead>
          <tbody>
            {axes.map((a) => (
              <tr key={a.key} className="border-t border-line"><td className="py-1">{a.label}</td>
                {series.map((s) => <td key={s.name} className="text-right">{Math.round(clamp(s.values[a.key] ?? 0))}%</td>)}</tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
