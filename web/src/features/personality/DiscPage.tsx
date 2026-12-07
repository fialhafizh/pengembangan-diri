import { SPECIAL } from "../../lib/catalog";
import { discItems, scoreDisc, TRAITS, type DiscData, type DiscItem } from "../../lib/personality";
import { useData } from "../../lib/data";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { DiscProfileView, type DiscProfiles } from "./disc/DiscProfileView";
import { PersonalityFlow } from "./PersonalityFlow";

function DiscResultView({ data, items, answers }: { data: DiscData; items: DiscItem[]; answers: number[] }) {
  const r = scoreDisc(items, answers.map((a, i) => items[i].options[a].trait), data);
  const { data: prof, error, retry } = useData<DiscProfiles>("personality/disc_profiles.json");
  if (prof) return <DiscProfileView r={r} prof={prof} note={data.note} />;
  // profil lengkap belum termuat: tampilkan inti hasil dulu
  return (
    <Card className="p-6 sm:p-8">
      <p className="text-sm font-semibold text-graphite-2">Profil gaya kerjamu</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{r.dominant_traits.map((t) => r.all_descriptions[t].name.split(" (")[0]).join(" + ")}</h1>
      <p className="mt-2 text-graphite-2">Dimensi paling menonjol</p>
      <ul className="mt-3 space-y-1 text-sm">{TRAITS.map((t) => <li key={t}>{r.all_descriptions[t].name}: <b>{r.percentages[t]}%</b></li>)}</ul>
      {error ? <Button className="mt-4" variant="secondary" onClick={retry}>Muat profil lengkap</Button> : <p className="mt-4 text-sm text-muted">Memuat profil lengkap…</p>}
    </Card>
  );
}

export function DiscPage() {
  return (
    <PersonalityFlow<DiscData, DiscItem>
      storeKey="disc" file="personality/disc.json" title={SPECIAL.disc.label} desc={SPECIAL.disc.desc} icon={SPECIAL.disc.icon}
      facts={["20 pertanyaan, sekitar 5 menit", "Pilih satu pernyataan yang paling mirip denganmu", "Jawaban tersimpan; bisa kembali ke pertanyaan sebelumnya", "Hasil berisi profil lengkap, radar, cara bekerja denganmu, dan kartu untuk dibagikan"]}
      makeItems={(d) => discItems(d)}
      question={(it) => ({ context: it.context, options: it.options.map((o) => o.text) })}
      result={(d, items, answers) => <DiscResultView data={d} items={items} answers={answers} />}
      wide
    />
  );
}
