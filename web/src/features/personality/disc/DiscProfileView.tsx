import { useState, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { Flame, HandHeart, MessageCircle, Megaphone, Microscope, Quote, Radar as RadarIcon, ThumbsDown, ThumbsUp, Users2, type LucideIcon } from "lucide-react";
import { TRAITS, type DiscResult, type Trait } from "../../../lib/personality";
import { Radar } from "../../../ui/Radar";
import { cx } from "../../../ui/cx";
import { ShareCardButton } from "../../share/ShareCardButton";
import { Famous, FunFacts, Growth, Section, Superpowers, Work } from "../mbti/Sections";
import { accentVars } from "../mbti/types";

export interface DiscStyle {
  nickname: string;
  name: string;
  icon: string;
  accent: [string, string];
  tagline: string;
  hero: string;
  motto: string;
  superpowers: { title: string; desc: string }[];
  work: { style: string; ideal: string[]; avoid: string[] };
  careers: { title: string; why: string }[];
  famous: { name: string; kind: "nyata" | "fiksi" | "anime"; why: string }[];
  communicate: { do: string[]; dont: string[] };
  team: string;
  pressure: string;
  blindspots: { title: string; tip: string }[];
  growth: string[];
  funfacts: string[];
}
export interface DiscProfiles { styles: Record<Trait, DiscStyle>; blends: Record<string, { title: string; desc: string }> }

const ICONS: Record<string, LucideIcon> = { Flame, Megaphone, HandHeart, Microscope };
/** Motif latar hero (lihat .mbti-hero di index.css). */
const MOTIF: Record<Trait, string> = { D: "penjelajah", I: "diplomat", S: "penjaga", C: "analis" };
const SITE = "fialhafizh.github.io/pengembangan-diri";

/** Urutkan gaya dari persentase tertinggi; seri mengikuti urutan D-I-S-C. */
export function rankStyles(r: DiscResult): Trait[] {
  return [...TRAITS].sort((a, b) => r.percentages[b] - r.percentages[a] || TRAITS.indexOf(a) - TRAITS.indexOf(b));
}
export const blendKey = (a: Trait, b: Trait) => [a, b].sort((x, y) => TRAITS.indexOf(x) - TRAITS.indexOf(y)).join("");

interface Props {
  r: DiscResult; prof: DiscProfiles; note: string;
  /** Gaya utama & kedua dari peta 12 gaya (DISC v2); tanpa ini dihitung dari persentase. */
  kode?: [Trait, Trait | null];
  /** Bagian tambahan setelah hero dan sebelum catatan akhir. */
  sisip?: ReactNode; akhir?: ReactNode;
}

export function DiscProfileView({ r, prof, note, kode, sisip, akhir }: Props) {
  const [r1, r2] = rankStyles(r);
  const first = kode ? kode[0] : r1;
  const second = kode ? (kode[1] ?? r2) : r2;
  const hasSecond = kode ? kode[1] !== null : r.percentages[second] > 0 && r.percentages[first] - r.percentages[second] <= 25;
  const p = prof.styles[first];
  const blend = hasSecond ? prof.blends[blendKey(first, second)] : null;
  const Icon = ICONS[p.icon] ?? Flame;
  const [peek, setPeek] = useState<Trait | null>(null);
  const label = (t: Trait) => `${t} · ${prof.styles[t].name}`;

  return (
    <MotionConfig reducedMotion="user">
      <div className="mbti-theme space-y-10" style={accentVars(p.accent)}>
        <header className="mbti-hero relative overflow-hidden rounded-3xl border border-[var(--acc-line)] p-6 shadow-paper sm:p-10" data-group={MOTIF[first]}>
          <Icon className="pointer-events-none absolute -right-6 -top-6 size-48 text-[var(--acc)] opacity-[0.09] sm:size-72" aria-hidden="true" strokeWidth={1.25} />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--acc)] px-3 py-1 text-xs font-bold text-[var(--on-acc)]">
              <Icon className="size-3.5" aria-hidden="true" />Gaya kerjamu
            </span>
            <p className="mt-5 text-6xl font-black tracking-[0.08em] text-[var(--acc)] sm:text-8xl" data-testid="disc-style">
              {first}{hasSecond && <span className="opacity-60">{second}</span>}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{p.nickname}</h1>
            <p className="mt-2 max-w-2xl text-lg font-semibold leading-snug text-graphite sm:text-xl">{p.tagline}</p>
            <p className="mt-4 max-w-3xl leading-relaxed text-graphite-2 sm:text-[1.05rem]">{p.hero}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-stretch">
              {blend && (
                <div className="flex-1 rounded-2xl bg-surface/80 p-4 shadow-paper">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--acc)]">Kombinasi {first}+{second}: {blend.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-graphite">{blend.desc}</p>
                </div>
              )}
              <blockquote className="flex flex-1 gap-2 rounded-2xl bg-surface/80 p-4 text-sm italic leading-relaxed text-graphite shadow-paper">
                <Quote className="size-5 shrink-0 text-[var(--acc)]" aria-hidden="true" /><span>{p.motto}</span>
              </blockquote>
            </div>
            <div className="mt-5">
              <ShareCardButton fileName={`disc-${first}${hasSecond ? second : ""}`} card={{
                kicker: "Gaya kerjaku (DISC)", big: hasSecond ? first + second : first, title: p.nickname, tagline: p.tagline, accent: p.accent[0],
                axes: TRAITS.map((t) => ({ label: `${t} ${r.percentages[t]}%`, value: (r.percentages[t] / Math.max(1, r.percentages[first])) * 92 })), bullets: p.superpowers.slice(0, 4).map((s) => s.title), footer: SITE,
              }} />
            </div>
          </div>
        </header>

        {sisip}

        <Section id="radar" icon={RadarIcon} title="Peta gaya kerjamu" sub="Seberapa kuat keempat gaya muncul dalam jawabanmu">
          <div className="grid items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-paper sm:p-6 lg:grid-cols-2">
            <Radar title="Peta gaya DISC" axes={TRAITS.map((t) => ({ key: t, label: label(t) }))}
              series={[{ name: "Jawabanmu", values: r.percentages, color: "var(--acc)" }]} />
            <div className="space-y-4">
              {rankStyles(r).map((t) => (
                <div key={t}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className={cx(t === first ? "font-bold text-[var(--acc)]" : "text-graphite-2")}>{label(t)} · {prof.styles[t].nickname}</span>
                    <span className="font-bold tabular-nums">{r.percentages[t]}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full" style={{ width: `${r.percentages[t]}%`, background: t === first ? "var(--acc)" : "var(--graphite-2)" }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        <Superpowers p={{ type: `bergaya ${first}`, superpowers: p.superpowers }} />

        <Section id="komunikasi" icon={MessageCircle} title="Cara terbaik bekerja denganmu" sub="Bagikan ke rekan kerja atau atasan supaya kerja sama makin lancar">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-good-soft p-4">
              <p className="mb-2 flex items-center gap-2 font-bold text-good"><ThumbsUp className="size-4" aria-hidden="true" />Lakukan</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-graphite">{p.communicate.do.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className="rounded-2xl bg-bad-soft p-4">
              <p className="mb-2 flex items-center gap-2 font-bold text-bad"><ThumbsDown className="size-4" aria-hidden="true" />Hindari</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-graphite">{p.communicate.dont.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
          <div className="mt-3 rounded-2xl border border-line bg-surface p-4 shadow-paper">
            <p className="flex items-center gap-2 font-bold"><Users2 className="size-4 text-[var(--acc)]" aria-hidden="true" />Peranmu di tim</p>
            <p className="mt-1 leading-relaxed text-graphite-2">{p.team}</p>
          </div>
        </Section>

        <Work p={p} />
        <Famous p={{ type: `bergaya ${first}`, famous: p.famous }} disclaimer="Gaya DISC tokoh di atas adalah perkiraan populer, bukan hasil tes resmi mereka." />
        <Growth p={{ blindspots: p.blindspots, stress: p.pressure, growth: p.growth }} />
        <FunFacts p={p} />

        <section aria-labelledby="gaya-lain" className="space-y-3">
          <h2 id="gaya-lain" className="text-xl font-extrabold">Kenali ketiga gaya lainnya</h2>
          <p className="text-sm text-graphite-2">Memahami gaya orang lain membantumu bekerja sama dengan siapa pun.</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {TRAITS.filter((t) => t !== first).map((t) => {
              const s = prof.styles[t];
              const I = ICONS[s.icon] ?? Flame;
              return (
                <button key={t} type="button" aria-expanded={peek === t} onClick={() => setPeek(peek === t ? null : t)} style={accentVars(s.accent)}
                  className="mbti-theme rounded-2xl border border-[var(--acc-line)] bg-[var(--acc-soft)] p-4 text-left">
                  <p className="flex items-center gap-2 text-lg font-black text-[var(--acc)]"><I className="size-5" aria-hidden="true" />{t} · {s.name}</p>
                  <p className="text-sm font-bold">{s.nickname}</p>
                  <p className="mt-1 text-sm text-graphite-2">{s.tagline}</p>
                  {peek === t && (
                    <div className="mt-2 border-t border-[var(--acc-line)] pt-2 text-sm text-graphite">
                      <p><b>Saat bekerja dengannya:</b> {s.communicate.do.slice(0, 2).join(". ")}.</p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <p className="rounded-xl border border-dashed border-line p-4 text-sm leading-relaxed text-graphite-2">{note}</p>
        {akhir}
      </div>
    </MotionConfig>
  );
}
