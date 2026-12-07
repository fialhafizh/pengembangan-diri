import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { BLUEPRINTS, examStore, startExam, TIU_BLUEPRINT, TKP_BLUEPRINT, topicPool, TWK_BLUEPRINT, type Section } from "../../lib/buildCpns";
import { subLabel } from "../../lib/labels";
import { Card } from "../../ui/Card";
import { ErrorState, Loading } from "../../ui/States";
import { useCpnsBanks } from "./useCpnsBanks";

/** Pilih satu subtopik TWK/TIU/TKP untuk latihan 15 soal dengan pembahasan langsung. */
export function TopicPicker() {
  const navigate = useNavigate();
  const { banks, error, retry } = useCpnsBanks();
  const [params] = useSearchParams();
  const [full, setFull] = useState(false);
  // Tautan "Latih" dari halaman Perkembangan: ?s=TWK&t=sejarah langsung memulai topiknya.
  const autoSec = params.get("s") as Section | null;
  const autoSub = params.get("t");
  useEffect(() => {
    if (!banks || !autoSec || !autoSub || !(autoSec in BLUEPRINTS) || !(autoSub in BLUEPRINTS[autoSec])) return;
    examStore.save(startExam("topik", banks, { section: autoSec, subcategory: autoSub, title: `${autoSec}: ${subLabel(autoSub)}` }));
    navigate("/cpns/ujian", { replace: true });
  }, [banks, autoSec, autoSub, navigate]);
  if (error) return <ErrorState onRetry={retry} />;
  if (!banks) return <Loading />;

  const begin = (section: Section, sub: string) => {
    if (!examStore.save(startExam("topik", banks, { section, subcategory: sub, title: `${section}: ${subLabel(sub)}` }))) {
      setFull(true);
      return;
    }
    navigate("/cpns/ujian");
  };
  const sections: [Section, string, string[]][] = [
    ["TWK", "Tes Wawasan Kebangsaan", Object.keys(TWK_BLUEPRINT)],
    ["TIU", "Tes Intelegensia Umum", Object.keys(TIU_BLUEPRINT)],
    ["TKP", "Tes Karakteristik Pribadi", Object.keys(TKP_BLUEPRINT)],
  ];
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Latihan per topik</h1>
        <p className="mt-2 text-graphite-2">15 soal, tanpa batas waktu. Pembahasan terbuka begitu kamu menjawab.</p>
      </header>
      {full && <p role="alert" className="rounded-xl bg-bad-soft p-3 text-sm font-semibold text-bad">Penyimpanan perangkat penuh, sesi tidak bisa dimulai. Hapus riwayat soal di halaman Latihan CPNS lalu coba lagi.</p>}
      {sections.map(([sec, title, subs]) => (
        <section key={sec} aria-labelledby={`sec-${sec}`}>
          <h2 id={`sec-${sec}`} className="mb-3 text-lg font-bold">{title}</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {subs.map((sub) => {
              const n = topicPool(sec, sub, banks).filter((q) => sub === "figural" || q.subcategory === sub).length;
              return (
                <button key={sub} type="button" onClick={() => begin(sec, sub)} disabled={!n} className="group text-left disabled:opacity-50">
                  <Card className="flex items-center gap-3 p-4 transition-colors group-hover:border-ink/50">
                    <div className="flex-1">
                      <p className="font-semibold">{subLabel(sub)}</p>
                      <p className="text-sm text-graphite-2">{n.toLocaleString("id-ID")} soal</p>
                    </div>
                    <ChevronRight className="size-5 text-muted" aria-hidden="true" />
                  </Card>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
