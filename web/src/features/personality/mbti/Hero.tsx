import { motion, useReducedMotion } from "framer-motion";
import { Quote } from "lucide-react";
import { ICONS, type MbtiFullProfile, type MbtiIndex } from "./types";

/** 100 titik: berapa orang dari 100 yang bertipe sama. */
function Rarity({ pct }: { pct: number }) {
  const filled = Math.max(1, Math.round(pct));
  const label = pct.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  return (
    <div className="flex items-center gap-3">
      <div className="grid grid-cols-20 gap-[3px]" role="img" aria-label={`Sekitar ${label}% populasi, kira-kira ${filled} dari 100 orang`}>
        {Array.from({ length: 100 }, (_, i) => (
          <span key={i} className="size-[7px] rounded-full" style={{ background: i < filled ? "var(--acc)" : "var(--line)" }} />
        ))}
      </div>
      <p className="text-sm leading-snug text-graphite-2">
        Hanya <b className="text-graphite">±{label}%</b> populasi
        <span className="block text-xs text-muted">kira-kira {filled} dari 100 orang</span>
      </p>
    </div>
  );
}

export function Hero({ p, index, mine }: { p: MbtiFullProfile; index?: MbtiIndex | null; mine?: boolean }) {
  const reduce = useReducedMotion();
  const Icon = ICONS[p.icon] ?? ICONS.Sparkles;
  const group = index?.groups[p.group];
  return (
    <header className="mbti-hero relative overflow-hidden rounded-3xl border border-[var(--acc-line)] p-6 shadow-paper sm:p-10" data-group={p.group}>
      <Icon className="pointer-events-none absolute -right-6 -top-6 size-48 text-[var(--acc)] opacity-[0.09] sm:size-72" aria-hidden="true" strokeWidth={1.25} />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--acc)] px-3 py-1 text-xs font-bold text-[var(--on-acc)]">
            <Icon className="size-3.5" aria-hidden="true" />{group?.label ?? p.group}
          </span>
          {mine && <span className="rounded-full border border-[var(--acc-line)] bg-surface/70 px-3 py-1 text-xs font-semibold text-graphite-2">Tipe kepribadianmu</span>}
        </div>

        <p data-testid={mine ? "mbti-type" : undefined} className="mt-5 flex text-6xl font-black tracking-[0.08em] text-[var(--acc)] sm:text-8xl" aria-label={p.type}>
          {p.type.split("").map((ch, i) => (
            <motion.span key={i} aria-hidden="true" initial={reduce ? false : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.08 * i, type: "spring", stiffness: 260, damping: 18 }}>{ch}</motion.span>
          ))}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{p.nickname}</h1>
        <p className="mt-2 max-w-2xl text-lg font-semibold leading-snug text-graphite sm:text-xl">{p.tagline}</p>
        <p className="mt-4 max-w-3xl leading-relaxed text-graphite-2 sm:text-[1.05rem]">{p.hero}</p>

        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <Rarity pct={p.population} />
          <blockquote className="flex max-w-sm gap-2 rounded-2xl bg-surface/80 p-4 text-sm italic leading-relaxed text-graphite shadow-paper">
            <Quote className="size-5 shrink-0 text-[var(--acc)]" aria-hidden="true" />
            <span>{p.motto}</span>
          </blockquote>
        </div>
      </div>
    </header>
  );
}
