import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Briefcase, Check, Gem, Heart, Lightbulb, Sprout, Star, ThumbsDown, ThumbsUp, Users2 } from "lucide-react";
import { cx } from "../../../ui/cx";
import { accentVars, FUNCTION_ROLE, ICONS, type MbtiFullProfile, type MbtiIndex } from "./types";

/** Bagian dengan judul berikon dan animasi muncul saat digulir. */
export function Section({ id, icon: Icon, title, sub, children }: { id: string; icon: typeof Star; title: string; sub?: string; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-36"
      initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.45 }}>
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--acc-soft)] text-[var(--acc)]"><Icon className="size-5" aria-hidden="true" /></span>
        <div>
          <h2 id={`${id}-h`} className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h2>
          {sub && <p className="text-sm text-graphite-2">{sub}</p>}
        </div>
      </div>
      {children}
    </motion.section>
  );
}

export function Superpowers({ p }: { p: Pick<MbtiFullProfile, "type" | "superpowers"> }) {
  return (
    <Section id="kekuatan" icon={Gem} title="Kekuatan supermu" sub={`Hal-hal yang membuat seorang ${p.type} istimewa`}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {p.superpowers.map((s, i) => (
          <div key={s.title} className={cx("group relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-paper transition-transform hover:-translate-y-0.5",
            i === 0 && "sm:col-span-2 lg:col-span-1")}>
            <span className="absolute -right-2 -top-4 text-7xl font-black text-[var(--acc)] opacity-10 transition-opacity group-hover:opacity-20" aria-hidden="true">{i + 1}</span>
            <p className="relative text-lg font-bold">{s.title}</p>
            <p className="relative mt-1.5 leading-relaxed text-graphite-2">{s.desc}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

export function Functions({ p }: { p: MbtiFullProfile }) {
  return (
    <Section id="fungsi" icon={Lightbulb} title="Cara otakmu bekerja" sub="Urutan fungsi kognitif: dari yang paling kuat sampai yang paling perlu dilatih">
      <ol className="space-y-2.5">
        {p.functions.map((f, i) => (
          <li key={f.code} className="flex gap-4 rounded-2xl border border-line bg-surface p-4 shadow-paper">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl text-lg font-black"
              style={{ background: `color-mix(in oklab, var(--acc) ${90 - i * 22}%, var(--surface))`, color: i < 2 ? "var(--surface)" : "var(--graphite)" }}>{f.code}</span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2"><b>{f.name}</b><span className="text-xs font-semibold uppercase tracking-wide text-muted">{FUNCTION_ROLE[i]}</span></p>
              <p className="mt-1 text-sm leading-relaxed text-graphite-2">{f.desc}</p>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                <span className="block h-full rounded-full bg-[var(--acc)]" style={{ width: `${100 - i * 25}%` }} />
              </span>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Work({ p, disclaimer }: { p: Pick<MbtiFullProfile, "work" | "careers">; disclaimer?: string }) {
  return (
    <Section id="karier" icon={Briefcase} title="Karier yang cocok untukmu" sub="Beserta alasan mengapa kamu bisa bersinar di sana">
      <p className="mb-4 max-w-3xl leading-relaxed text-graphite">{p.work.style}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {p.careers.map((c, i) => (
          <div key={c.title} className="flex gap-3 rounded-2xl border border-line bg-surface p-4 shadow-paper">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--acc-soft)] text-sm font-bold text-[var(--acc)]">{i + 1}</span>
            <div><p className="font-bold">{c.title}</p><p className="mt-0.5 text-sm leading-relaxed text-graphite-2">{c.why}</p></div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-good-soft p-4">
          <p className="mb-2 flex items-center gap-2 font-bold text-good"><ThumbsUp className="size-4" aria-hidden="true" />Lingkungan idealmu</p>
          <ul className="space-y-1 text-sm text-graphite">{p.work.ideal.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-good" aria-hidden="true" />{x}</li>)}</ul>
        </div>
        <div className="rounded-2xl bg-bad-soft p-4">
          <p className="mb-2 flex items-center gap-2 font-bold text-bad"><ThumbsDown className="size-4" aria-hidden="true" />Yang menguras energimu</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-graphite">{p.work.avoid.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </div>
      {disclaimer && <p className="mt-3 text-xs text-muted">{disclaimer}</p>}
    </Section>
  );
}

const KIND_LABEL = { nyata: "Tokoh nyata", fiksi: "Fiksi", anime: "Anime" } as const;
type KindFilter = "semua" | keyof typeof KIND_LABEL;

const initials = (name: string) => name.replace(/\(.*?\)/g, "").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export function Famous({ p, disclaimer }: { p: Pick<MbtiFullProfile, "type" | "famous">; disclaimer?: string }) {
  const [f, setF] = useState<KindFilter>("semua");
  const kinds = (Object.keys(KIND_LABEL) as (keyof typeof KIND_LABEL)[]).filter((k) => p.famous.some((x) => x.kind === k));
  const shown = p.famous.filter((x) => f === "semua" || x.kind === f);
  return (
    <Section id="tokoh" icon={Star} title={`Tokoh ${p.type} yang sering disebut`} sub="Kamu berada di barisan orang-orang hebat ini">
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Saring tokoh">
        {(["semua", ...kinds] as KindFilter[]).map((k) => (
          <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)}
            className={cx("rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
              f === k ? "border-[var(--acc)] bg-[var(--acc)] text-[var(--on-acc)]" : "border-line bg-surface text-graphite-2 hover:bg-surface-2")}>
            {k === "semua" ? "Semua" : KIND_LABEL[k]} ({k === "semua" ? p.famous.length : p.famous.filter((x) => x.kind === k).length})
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map((x) => (
          <motion.div layout key={x.name} className="flex gap-3 rounded-2xl border border-line bg-surface p-4 shadow-paper">
            <span className="grid size-12 shrink-0 place-items-center rounded-full text-sm font-black text-[var(--on-acc)]"
              style={{ background: "linear-gradient(135deg, var(--acc), color-mix(in oklab, var(--acc) 55%, var(--graphite)))" }} aria-hidden="true">{initials(x.name)}</span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2"><b>{x.name}</b><span className="rounded-full bg-surface-2 px-2 py-0.5 text-[0.7rem] font-semibold text-graphite-2">{KIND_LABEL[x.kind]}</span></p>
              <p className="mt-0.5 text-sm leading-relaxed text-graphite-2">{x.why}</p>
            </div>
          </motion.div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">{disclaimer ?? "Tipe tokoh di atas adalah perkiraan populer dari para penggemar MBTI, bukan hasil tes resmi mereka."}</p>
    </Section>
  );
}

export function Relations({ p, index }: { p: MbtiFullProfile; index?: MbtiIndex | null }) {
  return (
    <Section id="relasi" icon={Heart} title="Cinta & pertemanan" sub="Bagaimana kamu mencintai dan siapa yang paling klop denganmu">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-paper"><p className="mb-1.5 flex items-center gap-2 font-bold"><Heart className="size-4 text-[var(--acc)]" aria-hidden="true" />Dalam cinta</p><p className="leading-relaxed text-graphite-2">{p.love}</p></div>
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-paper"><p className="mb-1.5 flex items-center gap-2 font-bold"><Users2 className="size-4 text-[var(--acc)]" aria-hidden="true" />Sebagai teman</p><p className="leading-relaxed text-graphite-2">{p.friendship}</p></div>
      </div>
      <p className="mb-2 mt-5 font-bold">Paling klop dengan</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {p.compatible.map((c) => {
          const e = index?.types[c.type];
          const Icon = e ? ICONS[e.icon] : null;
          return (
            <Link key={c.type} to={`/mbti/tipe/${c.type}`} className="mbti-theme group rounded-2xl border border-[var(--acc-line)] bg-[var(--acc-soft)] p-4 transition-transform hover:-translate-y-0.5"
              style={e ? accentVars(e.accent) : undefined}>
              <p className="flex items-center gap-2 text-lg font-black tracking-wider text-[var(--acc)]">{Icon && <Icon className="size-5" aria-hidden="true" />}{c.type}</p>
              {e && <p className="text-sm font-semibold">{e.nickname}</p>}
              <p className="mt-1 text-sm leading-relaxed text-graphite-2">{c.why}</p>
              <p className="mt-2 text-xs font-semibold text-[var(--acc)] group-hover:underline">Lihat profil →</p>
            </Link>
          );
        })}
      </div>
    </Section>
  );
}

export function Growth({ p }: { p: Pick<MbtiFullProfile, "blindspots" | "stress" | "growth"> }) {
  const [done, setDone] = useState<Set<number>>(new Set());
  const toggle = (i: number) => setDone((d) => { const n = new Set(d); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  return (
    <Section id="tumbuh" icon={Sprout} title="Naik level: sisi yang bisa diasah" sub="Bukan kelemahan, hanya bagian dari dirimu yang belum dilatih">
      <div className="grid gap-3 sm:grid-cols-2">
        {p.blindspots.map((b) => (
          <div key={b.title} className="rounded-2xl border border-line bg-surface p-4 shadow-paper">
            <p className="font-bold">{b.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-graphite-2"><b className="text-[var(--acc)]">Coba ini:</b> {b.tip}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-2xl bg-doubt-soft p-4 text-sm leading-relaxed text-graphite"><b>Saat stres:</b> {p.stress}</div>
      <div className="mt-3 rounded-2xl border border-line bg-surface p-4 shadow-paper">
        <p className="mb-2 font-bold">Tantangan tumbuh minggu ini <span className="text-sm font-semibold text-muted">({done.size}/{p.growth.length})</span></p>
        <ul className="space-y-1.5">
          {p.growth.map((g, i) => (
            <li key={g}>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg p-1.5 hover:bg-surface-2">
                <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} className="mt-0.5 size-4 accent-[var(--acc)]" />
                <span className={cx("leading-relaxed", done.has(i) && "text-muted line-through")}>{g}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

export function FunFacts({ p }: { p: Pick<MbtiFullProfile, "funfacts"> }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {p.funfacts.map((f, i) => (
        <div key={f} className="rounded-2xl bg-[var(--acc-soft)] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--acc)]">Fakta unik #{i + 1}</p>
          <p className="mt-1 text-sm leading-relaxed text-graphite">{f}</p>
        </div>
      ))}
    </div>
  );
}
