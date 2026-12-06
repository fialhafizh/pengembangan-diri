import { useEffect, useRef } from "react";
import { ChevronLeft } from "lucide-react";
import { Card } from "../../ui/Card";
import { cx } from "../../ui/cx";

interface Props {
  index: number;
  total: number;
  context: string;
  options: string[];
  chosen: number | null;
  /** Opsi berjenjang (MBTI): tampilkan penanda skala. */
  graded?: boolean;
  onChoose: (i: number) => void;
  onBack: () => void;
}

/** Satu pertanyaan per layar dengan bar progres; tanpa jawaban benar/salah. */
export function QuestionRunner({ index, total, context, options, chosen, graded, onChoose, onBack }: Props) {
  const heading = useRef<HTMLParagraphElement>(null);
  useEffect(() => heading.current?.focus(), [index]);
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} disabled={index === 0}
          className="flex items-center gap-1 rounded-full px-2 py-1.5 text-sm font-semibold text-graphite-2 hover:bg-surface-2 disabled:opacity-40">
          <ChevronLeft className="size-4" aria-hidden="true" />Kembali
        </button>
        <p className="text-sm font-semibold tabular-nums text-graphite-2">Pertanyaan {index + 1} dari {total}</p>
      </div>
      <div className="mb-5 h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${(index / total) * 100}%` }} />
      </div>
      <Card className="p-5 sm:p-7">
        <p ref={heading} tabIndex={-1} id="pq" style={{ outline: "none" }} className="text-xl font-bold leading-snug sm:text-2xl">{context}</p>
        <div role="radiogroup" aria-labelledby="pq" className="mt-5 space-y-2.5">
          {options.map((text, i) => {
            const on = chosen === i;
            return (
              <button key={i} type="button" role="radio" aria-checked={on} onClick={() => onChoose(i)}
                className={cx("flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors",
                  on ? "border-ink bg-ink-soft" : "border-line bg-surface hover:border-ink/50 hover:bg-surface-2")}>
                {graded ? (
                  <span className="flex shrink-0 gap-0.5" aria-hidden="true">
                    {options.map((_, k) => (
                      <span key={k} className={cx("size-2 rounded-full", k === i ? "bg-ink" : "bg-line")} />
                    ))}
                  </span>
                ) : (
                  <span className="bubble" data-filled={on} aria-hidden="true"><span>{"ABCD"[i]}</span></span>
                )}
                <span className="leading-snug text-graphite">{text}</span>
              </button>
            );
          })}
        </div>
      </Card>
      <p className="mt-4 text-center text-sm text-muted">Pilih yang paling menggambarkan dirimu, bukan yang terdengar paling baik.</p>
    </div>
  );
}
