import { SPECIAL } from "../../lib/catalog";
import { useData } from "../../lib/data";
import { mbtiItems, scoreMbti, type MbtiData, type MbtiItem } from "../../lib/mbti";
import { Button, ButtonLink } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { ProfileView } from "./mbti/ProfileView";
import type { MbtiFullProfile, MbtiIndex } from "./mbti/types";
import { PersonalityFlow } from "./PersonalityFlow";
import { Rujukan } from "./Rujukan";

function MbtiResult({ data, items, answers }: { data: MbtiData; items: MbtiItem[]; answers: number[] }) {
  const r = scoreMbti(items, answers, data);
  const { data: prof, error, retry } = useData<[MbtiFullProfile, MbtiIndex]>([`personality/mbti/${r.type}.json`, "personality/mbti/index.json"]);
  if (prof) return <ProfileView p={prof[0]} index={prof[1]} user={{ result: r, data }} />;
  // Profil lengkap belum termuat: tampilkan inti hasil dulu.
  return (
    <Card className="p-6 text-center sm:p-8">
      <p className="text-sm font-semibold text-graphite-2">Tipe kepribadianmu</p>
      <p data-testid="mbti-type" className="mt-2 text-6xl font-extrabold tracking-[0.12em] text-ink sm:text-7xl">{r.type}</p>
      <h1 className="mt-2 text-2xl font-extrabold">{r.profile.title}</h1>
      <p className="mx-auto mt-3 max-w-xl leading-relaxed text-graphite-2">{r.profile.summary}</p>
      {error ? <Button className="mt-4" variant="secondary" onClick={retry}>Muat profil lengkap</Button> : <p className="mt-4 text-sm text-muted">Memuat profil lengkap…</p>}
      <p className="mt-4 text-xs text-muted">{r.note}</p>
    </Card>
  );
}

export function MbtiPage() {
  return (
    <PersonalityFlow<MbtiData, MbtiItem>
      storeKey="mbti" file="personality/mbti.json" title={SPECIAL.mbti.label} desc={SPECIAL.mbti.desc} icon={SPECIAL.mbti.icon} graded wide
      extra={<><ButtonLink to="/mbti/tipe" variant="ghost" className="mt-3">Atau jelajahi 16 tipe kepribadian →</ButtonLink><div className="mt-4"><Rujukan kunci="mbti" /></div></>}
      facts={["60 pertanyaan, sekitar 10–15 menit", "Setiap pertanyaan punya 5 pilihan berjenjang dari satu kutub ke kutub lain", "Hasil berisi profil lengkap: kekuatan, radar, karier, tokoh, dan relasi", "Untuk refleksi diri, bukan diagnosis"]}
      makeItems={(d) => mbtiItems(d)}
      question={(it) => ({ context: it.context, options: it.options.map((o) => o.text) })}
      result={(d, items, answers) => <MbtiResult data={d} items={items} answers={answers} />}
    />
  );
}
