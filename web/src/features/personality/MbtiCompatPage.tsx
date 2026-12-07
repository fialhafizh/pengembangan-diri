import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeftRight, Check, HeartHandshake, Lightbulb, TriangleAlert } from "lucide-react";
import { compatOf } from "../../lib/compat";
import { useData } from "../../lib/data";
import { Card } from "../../ui/Card";
import { Radar } from "../../ui/Radar";
import { ErrorState, Loading } from "../../ui/States";
import { cx } from "../../ui/cx";
import { accentVars, ICONS, TRAIT_LABEL, type MbtiFullProfile, type MbtiIndex, type TraitKey } from "./mbti/types";

const TYPES = [..."IE"].flatMap((a) => [..."SN"].flatMap((b) => [..."TF"].flatMap((c) => [..."JP"].map((d) => a + b + c + d))));
const valid = (t: string | null) => (t && TYPES.includes(t.toUpperCase()) ? t.toUpperCase() : null);

function Picker({ label, value, onChange, index }: { label: string; value: string; onChange: (t: string) => void; index: MbtiIndex }) {
  const e = index.types[value];
  const Icon = ICONS[e.icon];
  return (
    <label className="mbti-theme block flex-1 rounded-2xl border border-[var(--acc-line)] bg-[var(--acc-soft)] p-4" style={accentVars(e.accent)}>
      <span className="text-xs font-semibold text-graphite-2">{label}</span>
      <span className="mt-1 flex items-center gap-2">
        {Icon && <Icon className="size-6 text-[var(--acc)]" aria-hidden="true" />}
        <select value={value} onChange={(ev) => onChange(ev.target.value)} aria-label={label}
          className="min-w-0 flex-1 cursor-pointer bg-transparent text-2xl font-black tracking-wider text-[var(--acc)] outline-none">
          {TYPES.map((t) => <option key={t} value={t}>{t} · {index.types[t].nickname}</option>)}
        </select>
      </span>
    </label>
  );
}

function ScoreRing({ score }: { score: number }) {
  const reduce = useReducedMotion();
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 128 128" className="size-36 -rotate-90" role="img" aria-label={`Skor kecocokan ${score}%`}>
      <circle cx="64" cy="64" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="12" />
      <motion.circle cx="64" cy="64" r={r} fill="none" stroke="var(--ink)" strokeWidth="12" strokeLinecap="round" strokeDasharray={c}
        initial={reduce ? false : { strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }} transition={{ duration: 1, ease: "easeOut" }} />
      <text x="64" y="64" transform="rotate(90 64 64)" textAnchor="middle" dominantBaseline="central" fontSize="30" fontWeight="900" fill="var(--graphite)">{score}%</text>
    </svg>
  );
}

/** Cek kecocokan dua tipe MBTI: skor, radar sifat berdampingan, dan tips per dimensi. */
export function MbtiCompatPage() {
  const [params, setParams] = useSearchParams();
  const a = valid(params.get("a")) ?? "INFJ";
  const b = valid(params.get("b")) ?? "ENFP";
  const files = useMemo(() => [`personality/mbti/${a}.json`, `personality/mbti/${b}.json`, "personality/mbti/index.json"], [a, b]);
  const { data, error, retry } = useData<[MbtiFullProfile, MbtiFullProfile, MbtiIndex]>(files);
  const set = (k: "a" | "b", v: string) => setParams((p) => { p.set(k, v); if (!p.get(k === "a" ? "b" : "a")) p.set(k === "a" ? "b" : "a", k === "a" ? b : a); return p; }, { replace: true });

  if (error) return <ErrorState onRetry={retry} />;
  if (!data) return <Loading label="Memuat profil…" />;
  const [pa, pb, index] = data;
  const r = compatOf(a, b, pa.compatible.map((c) => c.type), pb.compatible.map((c) => c.type));
  const axes = (Object.keys(TRAIT_LABEL) as TraitKey[]).map((k) => ({ key: k, label: TRAIT_LABEL[k] }));
  const whyA = pa.compatible.find((c) => c.type === b)?.why;
  const whyB = pb.compatible.find((c) => c.type === a)?.why;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight sm:text-4xl"><HeartHandshake className="size-8 text-ink" aria-hidden="true" />Cek kecocokan</h1>
        <p className="mt-2 max-w-2xl text-graphite-2">Pilih tipemu dan tipe teman, pasangan, atau rekan kerja. Lihat apa yang membuat kalian klop dan di mana perlu saling memahami.</p>
      </header>

      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <Picker label="Tipe kamu" value={a} onChange={(t) => set("a", t)} index={index} />
        <button type="button" onClick={() => setParams({ a: b, b: a }, { replace: true })} aria-label="Tukar kedua tipe"
          className="grid size-11 shrink-0 place-items-center self-center rounded-full border border-line bg-surface hover:bg-surface-2"><ArrowLeftRight className="size-5" aria-hidden="true" /></button>
        <Picker label="Tipe dia" value={b} onChange={(t) => set("b", t)} index={index} />
      </div>

      <Card className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[auto_1fr]">
        <div className="mx-auto"><ScoreRing score={r.score} /></div>
        <div>
          <p className="text-sm font-semibold text-graphite-2">{a} + {b}</p>
          <p className="text-3xl font-extrabold tracking-tight" data-testid="compat-label">{r.label}</p>
          {r.mutual && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-good-soft px-3 py-1 text-sm font-bold text-good"><Check className="size-4" aria-hidden="true" />Saling menyebut sebagai pasangan paling klop</p>}
          {(whyA || whyB) && (
            <ul className="mt-3 space-y-1 text-sm leading-relaxed text-graphite">
              {whyA && <li><b>Menurut profil {a}:</b> {whyA}</li>}
              {whyB && <li><b>Menurut profil {b}:</b> {whyB}</li>}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted">Skor dihitung dari kemiripan dan perbedaan 4 dimensi MBTI. Untuk refleksi dan hiburan; hubungan yang sehat ditentukan oleh usaha kedua pihak, bukan oleh tipe.</p>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <Card className="mbti-theme p-4 sm:p-5" style={accentVars(pa.accent)}>
          <p className="font-bold">Sidik jari berdampingan</p>
          <p className="text-xs text-muted">Bagian yang tidak bertumpuk adalah tempat kalian saling melengkapi</p>
          <Radar title={`Sidik jari ${a} dan ${b}`} axes={axes} showValues={false} series={[
            { name: `${a} · ${pa.nickname}`, values: pa.traits, color: "var(--acc)" },
            { name: `${b} · ${pb.nickname}`, values: pb.traits, muted: true },
          ]} />
        </Card>
        <div className="space-y-3">
          {r.dims.map((d) => (
            <Card key={d.key} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-bold", d.same ? "bg-blue-soft text-blue" : "bg-ink-soft text-ink")}>
                  {a[r.dims.indexOf(d)]} · {b[r.dims.indexOf(d)]} · {d.same ? "sama" : "berbeda"}
                </span>
                <p className="font-bold">{d.title}</p>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-graphite"><Check className="mr-1 inline size-4 text-good" aria-hidden="true" />{d.strength}</p>
              <p className="mt-1 text-sm leading-relaxed text-graphite-2"><TriangleAlert className="mr-1 inline size-4 text-doubt" aria-hidden="true" />{d.friction}</p>
              <p className="mt-1 text-sm leading-relaxed text-graphite-2"><Lightbulb className="mr-1 inline size-4 text-blue" aria-hidden="true" />{d.tip}</p>
            </Card>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-sm font-semibold">
        <Link to={`/mbti/tipe/${a}`} className="text-blue hover:underline">Profil lengkap {a} →</Link>
        <Link to={`/mbti/tipe/${b}`} className="text-blue hover:underline">Profil lengkap {b} →</Link>
      </div>
    </div>
  );
}
