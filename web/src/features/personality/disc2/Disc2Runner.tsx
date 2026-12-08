import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ThumbsDown, ThumbsUp } from "lucide-react";
import type { Disc2Item, Jawaban } from "../../../lib/disc2";
import { Card } from "../../../ui/Card";
import { cx } from "../../../ui/cx";

const LABEL: Record<string, string> = {
  kerja: "Saat bekerja", sifat: "Kata sifat", tekanan: "Saat tertekan", prioritas: "Yang kamu utamakan", ulangan: "Saat bekerja",
};

interface Props {
  item: Disc2Item;
  index: number;
  total: number;
  awal: Jawaban | null;
  onSelesai: (j: Jawaban) => void;
  onBack: () => void;
}

/** Satu kelompok pernyataan: pilih satu "paling mirip" dan satu "paling tidak mirip". */
export function Disc2Runner({ item, index, total, awal, onSelesai, onBack }: Props) {
  const [m, setM] = useState<number | null>(awal?.m ?? null);
  const [l, setL] = useState<number | null>(awal?.l ?? null);
  const timer = useRef(0);
  // Cermin pilihan terbaru, supaya dua ketukan cepat sebelum render ulang tetap tercatat.
  const kini = useRef<{ m: number | null; l: number | null }>({ m: awal?.m ?? null, l: awal?.l ?? null });
  const heading = useRef<HTMLParagraphElement>(null);
  useEffect(() => heading.current?.focus(), [index]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pilih = (jenis: "m" | "l", i: number) => {
    let { m: nm, l: nl } = kini.current;
    if (jenis === "m") { nm = i; if (nl === i) nl = null; } else { nl = i; if (nm === i) nm = null; }
    kini.current = { m: nm, l: nl };
    setM(nm); setL(nl);
    window.clearTimeout(timer.current);
    if (nm !== null && nl !== null) {
      const j = { m: nm, l: nl };
      timer.current = window.setTimeout(() => onSelesai(j), 320);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        <button type="button" onClick={() => { window.clearTimeout(timer.current); onBack(); }} disabled={index === 0}
          className="flex items-center gap-1 rounded-full px-2 py-1.5 text-sm font-semibold text-graphite-2 hover:bg-surface-2 disabled:opacity-40">
          <ChevronLeft className="size-4" aria-hidden="true" />Kembali
        </button>
        <p className="text-sm font-semibold tabular-nums text-graphite-2">Pertanyaan {index + 1} dari {total}</p>
      </div>
      <div className="mb-5 h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${(index / total) * 100}%` }} />
      </div>
      <Card className="p-5 sm:p-7">
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-bold text-graphite-2">{LABEL[item.jenis]}</span>
        <p ref={heading} tabIndex={-1} id="dq" style={{ outline: "none" }} className="mt-3 text-xl font-bold leading-snug sm:text-2xl">{item.context}</p>
        {item.jenis === "tekanan" && (
          <p className="mt-2 text-sm text-graphite-2">Semua pilihan di sini memang kurang enak. Pilih yang paling sering terjadi padamu dan yang paling jarang.</p>
        )}
        <div className="mt-5 space-y-2.5" role="group" aria-labelledby="dq">
          {item.options.map((o, i) => (
            <div key={i} className={cx("flex items-center gap-2 rounded-2xl border px-3 py-2.5 transition-colors",
              m === i ? "border-good bg-good-soft" : l === i ? "border-bad bg-bad-soft" : "border-line bg-surface")}>
              <span className="min-w-0 flex-1 leading-snug text-graphite">{o.text}</span>
              <button type="button" aria-pressed={m === i} aria-label={`Paling mirip: ${o.text}`} onClick={() => pilih("m", i)}
                className={cx("grid size-10 shrink-0 place-items-center rounded-xl border", m === i ? "border-good bg-good text-white" : "border-line text-graphite-2 hover:border-good")}>
                <ThumbsUp className="size-4" aria-hidden="true" />
              </button>
              <button type="button" aria-pressed={l === i} aria-label={`Paling tidak mirip: ${o.text}`} onClick={() => pilih("l", i)}
                className={cx("grid size-10 shrink-0 place-items-center rounded-xl border", l === i ? "border-bad bg-bad text-white" : "border-line text-graphite-2 hover:border-bad")}>
                <ThumbsDown className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
        <p className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-graphite-2">
          <span className="inline-flex items-center gap-1"><ThumbsUp className="size-4 text-good" aria-hidden="true" />Paling mirip denganku</span>
          <span className="inline-flex items-center gap-1"><ThumbsDown className="size-4 text-bad" aria-hidden="true" />Paling tidak mirip</span>
        </p>
      </Card>
      <p className="mt-4 text-center text-sm text-muted">Jawab sesuai dirimu sehari-hari, bukan yang terdengar paling baik.</p>
    </div>
  );
}
