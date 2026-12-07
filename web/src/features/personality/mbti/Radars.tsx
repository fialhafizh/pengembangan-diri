import { useEffect, useState } from "react";
import { Radar as RadarIcon } from "lucide-react";
import { loadJson } from "../../../lib/data";
import { DICHOTOMY_ORDER, type MbtiData, type MbtiResult } from "../../../lib/mbti";
import { Radar, type RadarSeries } from "../../../ui/Radar";
import { Section } from "./Sections";
import { TRAIT_LABEL, type MbtiFullProfile, type MbtiIndex, type TraitKey } from "./types";

const TRAIT_AXES = (Object.keys(TRAIT_LABEL) as TraitKey[]).map((k) => ({ key: k, label: TRAIT_LABEL[k] }));

/** Sidik jari 8 sifat khas tipe, bisa dibandingkan dengan tipe lain. */
function TraitRadar({ p, index }: { p: MbtiFullProfile; index?: MbtiIndex | null }) {
  const [other, setOther] = useState("");
  const [otherTraits, setOtherTraits] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    let alive = true;
    setOtherTraits(null);
    if (other) loadJson<MbtiFullProfile>(`personality/mbti/${other}.json`).then((o) => alive && setOtherTraits(o.traits)).catch(() => {});
    return () => { alive = false; };
  }, [other]);
  const series: RadarSeries[] = [{ name: p.type, values: p.traits, color: "var(--acc)" }];
  if (other && otherTraits) series.push({ name: `${other}${index ? ` · ${index.types[other]?.nickname}` : ""}`, values: otherTraits, muted: true });
  const types = Object.keys(index?.types ?? {}).filter((t) => t !== p.type);
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-paper sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-bold">Sidik jari {p.type}</p>
          <p className="text-xs text-muted">Gambaran khas tipe ini, bukan nilai tesmu</p>
        </div>
        {types.length > 0 && (
          <label className="flex items-center gap-2 text-sm text-graphite-2">
            Bandingkan dengan
            <select value={other} onChange={(e) => setOther(e.target.value)}
              className="h-9 rounded-lg border border-line bg-surface px-2 text-sm font-semibold text-graphite outline-none focus:border-[var(--acc)]">
              <option value="">—</option>
              {types.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
        )}
      </div>
      <Radar title={`Sidik jari ${p.type}`} axes={TRAIT_AXES} series={series} />
    </div>
  );
}

/** Persentase jawaban di 8 kutub; kutub yang berlawanan saling berhadapan. */
function PoleRadar({ result, data }: { result: MbtiResult; data: MbtiData }) {
  const first = DICHOTOMY_ORDER.map((k) => data.dichotomies[k].poles[0]);
  const second = DICHOTOMY_ORDER.map((k) => data.dichotomies[k].poles[1]);
  const poles = [...first, ...second]; // E N T J | I S F P → E berhadapan dengan I, dst.
  const values: Record<string, number> = {};
  const labels: Record<string, string> = {};
  for (const k of DICHOTOMY_ORDER) {
    const d = result.dichotomy_results[k];
    for (const pole of data.dichotomies[k].poles) { values[pole] = d.percentages[pole]; labels[pole] = d.labels[pole]; }
  }
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-paper sm:p-5">
      <p className="font-bold">Peta 8 kutub jawabanmu</p>
      <p className="text-xs text-muted">Kutub yang berlawanan saling berhadapan; semakin menjorok, semakin kuat kecenderunganmu</p>
      <Radar title="Peta 8 kutub jawabanmu" axes={poles.map((x) => ({ key: x, label: labels[x] ?? x }))}
        series={[{ name: "Jawabanmu", values, color: "var(--acc)" }]} />
    </div>
  );
}

function DichotomyBars({ result, data }: { result: MbtiResult; data: MbtiData }) {
  return (
    <div className="space-y-4">
      {DICHOTOMY_ORDER.map((k) => {
        const d = result.dichotomy_results[k];
        const [a, b] = data.dichotomies[k].poles;
        return (
          <div key={k}>
            <div className="mb-1.5 flex justify-between gap-2 text-sm">
              <span className={d.winner === a ? "font-bold text-[var(--acc)]" : "text-graphite-2"}>{d.labels[a]} {d.percentages[a]}%</span>
              <span className={`text-right ${d.winner === b ? "font-bold text-[var(--acc)]" : "text-graphite-2"}`}>{d.percentages[b]}% {d.labels[b]}</span>
            </div>
            <div className="flex h-3 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={`${d.labels[a]} ${d.percentages[a]}%, ${d.labels[b]} ${d.percentages[b]}%`}>
              <div className="h-full rounded-l-full" style={{ width: `${d.percentages[a]}%`, background: d.winner === a ? "var(--acc)" : "var(--line)" }} />
              <div className="h-full rounded-r-full" style={{ width: `${d.percentages[b]}%`, background: d.winner === b ? "var(--acc)" : "var(--line)" }} />
            </div>
            <p className="mt-1 text-xs text-muted">Kecenderungan: {d.strength}</p>
          </div>
        );
      })}
    </div>
  );
}

export function RadarSection({ p, index, user }: { p: MbtiFullProfile; index?: MbtiIndex | null; user?: { result: MbtiResult; data: MbtiData } }) {
  return (
    <Section id="radar" icon={RadarIcon} title={user ? "Peta kepribadianmu" : `Peta kepribadian ${p.type}`}
      sub={user ? "Arahkan kursor atau ketuk titik di grafik untuk melihat angkanya" : "Bandingkan dengan tipe lain untuk melihat perbedaannya"}>
      <div className={user ? "grid gap-3 lg:grid-cols-2" : "mx-auto max-w-xl"}>
        {user && <PoleRadar result={user.result} data={user.data} />}
        <TraitRadar p={p} index={index} />
        {user && (
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-paper lg:col-span-2">
            <p className="mb-3 font-bold">Rincian tiap dimensi</p>
            <DichotomyBars result={user.result} data={user.data} />
          </div>
        )}
      </div>
    </Section>
  );
}
