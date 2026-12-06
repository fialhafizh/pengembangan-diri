import { SPECIAL } from "../../lib/catalog";
import { discItems, scoreDisc, TRAITS, type DiscData, type DiscItem } from "../../lib/personality";
import { Card } from "../../ui/Card";
import { cx } from "../../ui/cx";
import { PersonalityFlow } from "./PersonalityFlow";

const COLOR: Record<string, string> = { D: "#c2410c", I: "#e0a100", S: "#13875a", C: "#1e3a8a" };

function DiscResult({ data, items, answers }: { data: DiscData; items: DiscItem[]; answers: number[] }) {
  const r = scoreDisc(items, answers.map((a, i) => items[i].options[a].trait), data);
  return (
    <>
      <Card className="p-6 sm:p-8">
        <p className="text-sm font-semibold text-graphite-2">Profil gaya kerjamu</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
          {r.dominant_traits.map((t) => r.all_descriptions[t].name.split(" (")[0]).join(" + ")}
        </h1>
        <div className="mt-6 space-y-4">
          {TRAITS.map((t) => (
            <div key={t}>
              <div className="mb-1 flex justify-between text-sm">
                <span className={cx("font-semibold", r.dominant_traits.includes(t) && "text-graphite")}>{r.all_descriptions[t].name}</span>
                <span className="font-bold tabular-nums">{r.percentages[t]}%</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full" style={{ width: `${r.percentages[t]}%`, background: COLOR[t] }} />
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card className="p-6">
        <h2 className="text-lg font-bold">Dimensi paling menonjol</h2>
        <div className="mt-3 space-y-3">
          {r.dominant_descriptions.map((d) => (
            <div key={d.name} className="rounded-xl bg-surface-2 p-4">
              <p className="font-bold">{d.name}</p>
              <p className="mt-1 leading-relaxed text-graphite-2">{d.description}</p>
            </div>
          ))}
        </div>
        <details className="mt-4">
          <summary className="cursor-pointer font-semibold text-blue">Lihat penjelasan keempat dimensi</summary>
          <div className="mt-3 space-y-3">
            {TRAITS.filter((t) => !r.dominant_traits.includes(t)).map((t) => (
              <p key={t} className="leading-relaxed text-graphite-2"><b className="text-graphite">{r.all_descriptions[t].name}.</b> {r.all_descriptions[t].description}</p>
            ))}
          </div>
        </details>
        <p className="mt-4 text-sm text-muted">{data.note}</p>
      </Card>
    </>
  );
}

export function DiscPage() {
  return (
    <PersonalityFlow<DiscData, DiscItem>
      storeKey="disc" file="personality/disc.json" title={SPECIAL.disc.label} desc={SPECIAL.disc.desc} icon={SPECIAL.disc.icon}
      facts={["20 pertanyaan, sekitar 5 menit", "Pilih satu pernyataan yang paling mirip denganmu", "Jawaban tersimpan; bisa kembali ke pertanyaan sebelumnya"]}
      makeItems={(d) => discItems(d)}
      question={(it) => ({ context: it.context, options: it.options.map((o) => o.text) })}
      result={(d, items, answers) => <DiscResult data={d} items={items} answers={answers} />}
    />
  );
}
