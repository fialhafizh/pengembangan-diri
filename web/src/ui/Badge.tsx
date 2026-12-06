import type { ReactNode } from "react";
import { cx } from "./cx";

type Tone = "neutral" | "ink" | "blue" | "good" | "bad" | "doubt";
const tones: Record<Tone, string> = {
  neutral: "bg-surface-2 text-graphite-2",
  ink: "bg-ink-soft text-ink",
  blue: "bg-blue-soft text-blue",
  good: "bg-good-soft text-good",
  bad: "bg-bad-soft text-bad",
  doubt: "bg-doubt-soft text-graphite",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold", tones[tone], className)}>{children}</span>;
}
