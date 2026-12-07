import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { TrendPoint } from "../../lib/history";

const W = 320;
const H = 150;
const PAD = { l: 34, r: 14, t: 14, b: 24 };
const MODE_LABEL: Record<string, string> = { skd: "SKD lengkap", twk: "TWK saja", tiu: "TIU saja", tkp: "TKP saja", topik: "Per topik" };

export const fmtDate = (at: number) =>
  new Date(at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

/** Satu bagian SKD dari waktu ke waktu: garis skor + garis ambang batas.
 * Satu seri per grafik (TWK/TIU/TKP punya skala berbeda, jadi dibuat terpisah). */
export function TrendChart({ label, points }: { label: string; points: TrendPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const tipId = useId();
  const maks = Math.max(...points.map((p) => p.maks));
  const n = points.length;
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  // skor dinormalisasi ke skala maksimum terbesar agar paket berbeda ukuran tetap sebanding
  const val = (p: TrendPoint) => (p.skor / p.maks) * maks;
  const y = (v: number) => PAD.t + plotH - (v / maks) * plotH;
  const last = points[n - 1];
  const ambang = Math.round((last.ambang / last.maks) * maks);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(val(p)).toFixed(1)}`).join("");

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    points.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; });
    setHover(best);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const d = e.key === "ArrowRight" ? 1 : -1;
      setHover((h) => Math.max(0, Math.min(n - 1, (h ?? (d > 0 ? -1 : n)) + d)));
    }
  };
  const h = hover != null ? points[hover] : null;

  return (
    <figure className="rounded-2xl border border-line bg-surface p-4 shadow-paper">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="font-bold">{label}</span>
        <span className="text-sm text-graphite-2">
          terakhir <b className="text-graphite tabular-nums">{last.skor}</b>/{last.maks} · {last.lulus ? "memenuhi ambang" : "di bawah ambang"}
        </span>
      </figcaption>
      <div className="relative mt-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
          aria-label={`${label}: ${n} percobaan, terakhir ${last.skor} dari ${last.maks}, ambang ${last.ambang}`}>
          {/* sumbu: recessive */}
          <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} stroke="var(--line)" />
          <line x1={PAD.l} x2={W - PAD.r} y1={y(maks)} y2={y(maks)} stroke="var(--line)" strokeDasharray="2 3" />
          <text x={PAD.l - 6} y={y(0) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">0</text>
          <text x={PAD.l - 6} y={y(maks) + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{maks}</text>
          {/* ambang batas */}
          <line x1={PAD.l} x2={W - PAD.r} y1={y(ambang)} y2={y(ambang)} stroke="var(--graphite-2)" strokeWidth="1.25" strokeDasharray="5 4" />
          <text x={PAD.l - 6} y={y(ambang) + 4} textAnchor="end" fontSize="10" fontWeight="600" fill="var(--graphite-2)">{ambang}</text>
          {h && <line x1={x(hover!)} x2={x(hover!)} y1={PAD.t} y2={y(0)} stroke="var(--muted)" strokeWidth="1" />}
          <path d={path} fill="none" stroke="var(--series-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) => (
            <circle key={p.id} cx={x(i)} cy={y(val(p))} r={hover === i ? 5.5 : 4} fill="var(--series-1)" stroke="var(--surface)" strokeWidth="2" />
          ))}
          <text x={x(n - 1)} y={y(val(last)) - 9} textAnchor={n === 1 ? "middle" : "end"} fontSize="11" fontWeight="700" fill="var(--graphite)">{last.skor}</text>
          <text x={PAD.l} y={H - 6} fontSize="10" fill="var(--muted)">{fmtDate(points[0].at)}</text>
          {n > 1 && <text x={W - PAD.r} y={H - 6} textAnchor="end" fontSize="10" fill="var(--muted)">{fmtDate(last.at)}</text>}
        </svg>
        {/* lapisan sorot: area tangkap selebar grafik, bisa juga dengan panah kiri/kanan */}
        <div className="absolute inset-0 cursor-crosshair rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-blue"
          tabIndex={0} aria-label={`Telusuri titik grafik ${label} dengan panah kiri dan kanan`} aria-describedby={h ? tipId : undefined}
          onPointerMove={pick} onPointerLeave={() => setHover(null)} onBlur={() => setHover(null)} onKeyDown={key} />
        {h && (
          <div id={tipId} role="status" className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-paper"
            style={{ left: `${(x(hover!) / W) * 100}%`, transform: `translateX(${hover! > n / 2 ? "-105%" : "5%"})` }}>
            <p className="text-base font-extrabold tabular-nums text-graphite">{h.skor}<span className="text-xs font-semibold text-muted">/{h.maks}</span></p>
            <p className="text-graphite-2">{h.lulus ? "Memenuhi" : "Di bawah"} ambang {h.ambang}</p>
            <p className="text-muted">{fmtDate(h.at)} · {MODE_LABEL[h.mode] ?? h.mode}</p>
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-graphite-2">Lihat tabel</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead className="text-graphite-2"><tr><th className="py-1 font-semibold">Tanggal</th><th className="font-semibold">Mode</th><th className="text-right font-semibold">Skor</th><th className="text-right font-semibold">Ambang</th></tr></thead>
          <tbody>
            {[...points].reverse().map((p) => (
              <tr key={p.id} className="border-t border-line"><td className="py-1">{fmtDate(p.at)}</td><td>{MODE_LABEL[p.mode] ?? p.mode}</td><td className="text-right">{p.skor}/{p.maks}</td><td className="text-right">{p.ambang}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
