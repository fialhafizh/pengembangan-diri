import { SPECIAL } from "../../lib/catalog";
import { DICHOTOMY_ORDER, mbtiItems, scoreMbti, type MbtiData, type MbtiItem } from "../../lib/mbti";
import { Card } from "../../ui/Card";
import { PersonalityFlow } from "./PersonalityFlow";

function List({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  return (
    <div className="rounded-xl bg-surface-2 p-4">
      <p className={`mb-2 font-bold ${tone}`}>{title}</p>
      <ul className="list-disc space-y-1 pl-5 leading-relaxed text-graphite">{items.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  );
}

function MbtiResult({ data, items, answers }: { data: MbtiData; items: MbtiItem[]; answers: number[] }) {
  const r = scoreMbti(items, answers, data);
  const p = r.profile;
  return (
    <>
      <Card className="p-6 text-center sm:p-8">
        <p className="text-sm font-semibold text-graphite-2">Tipe kepribadianmu</p>
        <p data-testid="mbti-type" className="mt-2 text-6xl font-extrabold tracking-[0.12em] text-ink sm:text-7xl">{r.type}</p>
        <h1 className="mt-2 text-2xl font-extrabold">{p.title}</h1>
        <p className="mx-auto mt-3 max-w-xl leading-relaxed text-graphite-2">{p.summary}</p>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-bold">Rincian tiap dimensi</h2>
        <div className="mt-4 space-y-5">
          {DICHOTOMY_ORDER.map((k) => {
            const d = r.dichotomy_results[k];
            const [a, b] = data.dichotomies[k].poles;
            return (
              <div key={k}>
                <div className="mb-1.5 flex justify-between gap-2 text-sm">
                  <span className={d.winner === a ? "font-bold" : "text-graphite-2"}>{d.labels[a]} {d.percentages[a]}%</span>
                  <span className={`text-right ${d.winner === b ? "font-bold" : "text-graphite-2"}`}>{d.percentages[b]}% {d.labels[b]}</span>
                </div>
                <div className="flex h-3 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`${d.labels[a]} ${d.percentages[a]}%, ${d.labels[b]} ${d.percentages[b]}%`}>
                  <div className="h-full bg-ink" style={{ width: `${d.percentages[a]}%` }} />
                  <div className="h-full bg-blue" style={{ width: `${d.percentages[b]}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted">Kecenderungan: {d.strength}</p>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <List title="Kekuatan" items={p.strengths} tone="text-good" />
        <List title="Area pengembangan" items={p.growth_areas} tone="text-bad" />
      </div>
      <Card className="space-y-4 p-6">
        <div>
          <h2 className="font-bold">Saran karier yang mungkin cocok</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">{p.careers.map((c) => <span key={c} className="rounded-full bg-blue-soft px-3 py-1 text-sm text-blue">{c}</span>)}</div>
          <p className="mt-2 text-xs text-muted">{r.career_disclaimer}</p>
        </div>
        <div>
          <h2 className="font-bold">Sering diasosiasikan dengan</h2>
          <p className="mt-1 text-graphite">{p.famous_examples.join(", ")}</p>
          <p className="mt-1 text-xs text-muted">{r.famous_examples_disclaimer}</p>
        </div>
      </Card>
      <p className="rounded-xl border border-dashed border-line p-4 text-sm leading-relaxed text-graphite-2">{r.note}</p>
    </>
  );
}

export function MbtiPage() {
  return (
    <PersonalityFlow<MbtiData, MbtiItem>
      storeKey="mbti" file="personality/mbti.json" title={SPECIAL.mbti.label} desc={SPECIAL.mbti.desc} icon={SPECIAL.mbti.icon} graded
      facts={["60 pertanyaan, sekitar 10–15 menit", "Setiap pertanyaan punya 5 pilihan berjenjang dari satu kutub ke kutub lain", "Untuk refleksi diri, bukan diagnosis"]}
      makeItems={(d) => mbtiItems(d)}
      question={(it) => ({ context: it.context, options: it.options.map((o) => o.text) })}
      result={(d, items, answers) => <MbtiResult data={d} items={items} answers={answers} />}
    />
  );
}
