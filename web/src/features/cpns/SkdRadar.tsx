import { useMemo, useState } from "react";
import type { SubScore, SkdSection } from "../../lib/grade";
import { history, weakSubs } from "../../lib/history";
import { subLabel } from "../../lib/labels";
import { Radar, type RadarSeries } from "../../ui/Radar";
import { cx } from "../../ui/cx";

/** Radar kekuatan per subtopik untuk satu bagian SKD, dengan pembanding
 * rata-rata semua percobaan sebelumnya (dari riwayat di perangkat). */
export function SkdRadar({ perSub, excludeId }: { perSub: SubScore[]; excludeId?: string }) {
  const sections = (["TWK", "TIU", "TKP"] as SkdSection[]).filter((k) => perSub.filter((p) => p.section === k).length >= 3);
  const [pick, setPick] = useState<SkdSection | null>(null);
  const sec = pick && sections.includes(pick) ? pick : sections[0];
  const past = useMemo(() => history.list().filter((a) => a.id !== excludeId), [excludeId]);
  if (!sec) return null;

  const subs = perSub.filter((p) => p.section === sec);
  const axes = subs.map((p) => ({ key: p.subcategory, label: subLabel(p.subcategory) }));
  const series: RadarSeries[] = [{ name: "Hasil ini", values: Object.fromEntries(subs.map((p) => [p.subcategory, p.percent])) }];
  const prev = weakSubs(past, sec);
  if (prev.length && axes.some((a) => prev.find((w) => w.sub === a.key))) {
    series.push({ name: "Rata-rata sebelumnya", muted: true, values: Object.fromEntries(prev.map((w) => [w.sub, w.percent])) });
  }

  return (
    <div>
      {sections.length > 1 && (
        <div className="mb-2 flex justify-center gap-1.5" role="group" aria-label="Pilih bagian radar">
          {sections.map((k) => (
            <button key={k} type="button" aria-pressed={sec === k} onClick={() => setPick(k)}
              className={cx("rounded-full border px-3 py-1 text-xs font-bold",
                sec === k ? "border-graphite bg-graphite text-paper" : "border-line bg-surface text-graphite-2 hover:bg-surface-2")}>
              {k}
            </button>
          ))}
        </div>
      )}
      <Radar title={`Peta kekuatan ${sec}`} axes={axes} series={series} />
    </div>
  );
}
