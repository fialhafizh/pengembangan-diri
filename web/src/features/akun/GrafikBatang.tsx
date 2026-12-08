import { useEffect, useRef, useState } from "react";

/** Grafik batang kecil: nilai (series-1) dan, bila ada, pembanding pekan lalu (abu-abu). Satu sumbu. */
export function GrafikBatang({ judul, label, nilai, banding, maks, format = (v) => String(v), namaNilai = "Pekan ini", namaBanding = "Pekan lalu" }: {
  judul: string;
  label: string[];
  nilai: number[];
  banding?: number[];
  maks?: number;
  format?: (v: number) => string;
  namaNilai?: string;
  namaBanding?: string;
}) {
  const [aktif, setAktif] = useState<number | null>(null);
  // Lebar mengikuti wadah (diukur), tinggi tetap: teks & batang tidak membesar di layar lebar.
  const wadah = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(320);
  useEffect(() => {
    const el = wadah.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 140, PAD = { l: 8, r: 8, t: 10, b: 22 };
  const n = nilai.length;
  const atas = Math.max(maks ?? 0, ...nilai, ...(banding ?? []), 1);
  const lebarKolom = (W - PAD.l - PAD.r) / n;
  const tinggi = H - PAD.t - PAD.b;
  const lebarBatang = Math.min(14, (lebarKolom - 6) / (banding ? 2 : 1));
  // batang dengan ujung atas membulat 4px, menempel di garis dasar
  const batang = (x: number, v: number) => {
    const h = Math.max(0, (v / atas) * tinggi);
    if (h < 0.5) return "";
    const r = Math.min(4, h, lebarBatang / 2);
    const b = PAD.t + tinggi;
    return `M${x},${b}V${b - h + r}Q${x},${b - h} ${x + r},${b - h}H${x + lebarBatang - r}Q${x + lebarBatang},${b - h} ${x + lebarBatang},${b - h + r}V${b}Z`;
  };
  return (
    <figure className="space-y-2">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
        <span>{judul}</span>
        {banding && (
          <span className="flex items-center gap-3 text-xs font-normal text-muted">
            <span className="inline-flex items-center gap-1"><span className="inline-block size-2.5 rounded-sm" style={{ background: "var(--series-1)" }} />{namaNilai}</span>
            <span className="inline-flex items-center gap-1"><span className="inline-block size-2.5 rounded-sm" style={{ background: "var(--line)" }} />{namaBanding}</span>
          </span>
        )}
      </figcaption>
      <div className="relative" ref={wadah}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block max-w-full" role="img" aria-label={`${judul}: ${label.map((l, i) => `${l} ${format(nilai[i])}`).join(", ")}`} onPointerLeave={() => setAktif(null)}>
          <line x1={PAD.l} x2={W - PAD.r} y1={PAD.t + tinggi} y2={PAD.t + tinggi} stroke="var(--line)" />
          {nilai.map((v, i) => {
            const x0 = PAD.l + i * lebarKolom;
            const tengah = x0 + lebarKolom / 2;
            const xNilai = banding ? tengah + 1 : tengah - lebarBatang / 2;
            return (
              <g key={i} onPointerEnter={() => setAktif(i)} onFocus={() => setAktif(i)} tabIndex={0} aria-label={`${label[i]}: ${format(v)}${banding ? `, ${namaBanding.toLowerCase()} ${format(banding[i])}` : ""}`}>
                <rect x={x0} y={PAD.t} width={lebarKolom} height={tinggi + PAD.b} fill={aktif === i ? "var(--surface-2)" : "transparent"} />
                {banding && <path d={batang(tengah - 1 - lebarBatang, banding[i])} fill="var(--line)" />}
                <path d={batang(xNilai, v)} fill="var(--series-1)" />
                <text x={tengah} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">{label[i]}</text>
              </g>
            );
          })}
        </svg>
        {aktif !== null && (
          <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-surface px-2 py-1 text-xs shadow"
            style={{ left: `${((PAD.l + (aktif + 0.5) * lebarKolom) / W) * 100}%` }}>
            <div className="font-semibold">{label[aktif]}</div>
            <div>{namaNilai}: {format(nilai[aktif])}</div>
            {banding && <div className="text-muted">{namaBanding}: {format(banding[aktif])}</div>}
          </div>
        )}
      </div>
      <details className="text-xs text-muted">
        <summary className="cursor-pointer">Lihat sebagai tabel</summary>
        <table className="mt-1 w-full">
          <thead><tr><th className="text-left font-semibold"> </th><th className="text-right font-semibold">{namaNilai}</th>{banding && <th className="text-right font-semibold">{namaBanding}</th>}</tr></thead>
          <tbody>{label.map((l, i) => <tr key={l + i}><td>{l}</td><td className="text-right">{format(nilai[i])}</td>{banding && <td className="text-right">{format(banding[i])}</td>}</tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
