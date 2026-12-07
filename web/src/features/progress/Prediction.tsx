import { CheckCircle2, AlertTriangle, XCircle, TrendingUp } from "lucide-react";
import type { Attempt } from "../../lib/history";
import { trendOf } from "../../lib/history";
import { chanceOf, predictSection, type Prediction as P } from "../../lib/predict";
import { Card } from "../../ui/Card";
import { cx } from "../../ui/cx";

const STATUS = {
  aman: { icon: CheckCircle2, label: "Aman", tone: "text-good", bg: "bg-good-soft" },
  tipis: { icon: AlertTriangle, label: "Tipis", tone: "text-doubt", bg: "bg-doubt-soft" },
  kurang: { icon: XCircle, label: "Belum aman", tone: "text-bad", bg: "bg-bad-soft" },
} as const;

function needText(p: P) {
  if (!p.need) return p.status === "tipis" ? "Di atas ambang, tapi selisihnya tipis. Jaga konsistensi." : `Unggul sekitar ${p.value - p.ambang} poin dari ambang.`;
  return p.section === "TKP" ? `Kurang sekitar ${p.need} poin. Pilih sikap paling ideal lebih sering.` : `Kurang sekitar ${p.need} poin, kira-kira ${Math.ceil(p.need / 5)} soal benar lagi.`;
}

function SectionCard({ p }: { p: P }) {
  const S = STATUS[p.status];
  const at = (v: number) => `${(v / p.max) * 100}%`;
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-extrabold">{p.section}</p>
        <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold", S.bg, S.tone)}>
          <S.icon className="size-3.5" aria-hidden="true" />{S.label}
        </span>
      </div>
      <p className="mt-2 text-3xl font-extrabold tabular-nums">±{p.value}<span className="text-base font-semibold text-muted">/{p.max}</span></p>
      <div className="relative mt-3 h-3 rounded-full bg-surface-2" role="img" aria-label={`Perkiraan ${p.low} sampai ${p.high}, ambang ${p.ambang}`}>
        <span className="absolute inset-y-0 rounded-full bg-[color-mix(in_oklab,var(--series-1)_35%,var(--surface))]" style={{ left: at(p.low), width: `calc(${at(p.high)} - ${at(p.low)})` }} />
        <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-[var(--series-1)]" style={{ left: at(p.value) }} />
        <span className="absolute -top-1 h-5 w-0.5 bg-graphite" style={{ left: at(p.ambang) }} />
      </div>
      <p className="mt-1.5 text-xs text-muted">Rentang {p.low}–{p.high} · garis = ambang {p.ambang}</p>
      <p className="mt-2 text-sm text-graphite-2">{needText(p)}</p>
      {p.n >= 2 && <p className="mt-1 text-xs text-graphite-2">Tren: {p.slope > 0 ? "+" : ""}{p.slope} poin per percobaan</p>}
    </Card>
  );
}

/** Perkiraan skor simulasi berikutnya dan peluang lolos ambang SKD. */
export function Prediction({ exams }: { exams: Attempt[] }) {
  const preds = (["TWK", "TIU", "TKP"] as const).map((k) => predictSection(k, trendOf(exams, k))).filter((p): p is P => !!p);
  if (!preds.length) return null;
  const chance = chanceOf(preds);
  const n = Math.max(...preds.map((p) => p.n));
  return (
    <section aria-labelledby="prediksi" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="prediksi" className="flex items-center gap-2 text-xl font-bold"><TrendingUp className="size-5" aria-hidden="true" />Prediksi peluang lulus</h2>
          <p className="text-sm text-graphite-2">Perkiraan kasar skor simulasi berikutnya dari tren {n} percobaan terakhir, diskalakan ke paket penuh.</p>
        </div>
        {chance && (
          <p className={cx("rounded-full px-4 py-1.5 text-sm font-bold",
            chance === "tinggi" ? "bg-good-soft text-good" : chance === "sedang" ? "bg-doubt-soft text-doubt" : "bg-bad-soft text-bad")}>
            Peluang lolos SKD: {chance}
          </p>
        )}
      </div>
      <div className="grid gap-3 md:grid-cols-3">{preds.map((p) => <SectionCard key={p.section} p={p} />)}</div>
      <p className="text-xs text-muted">{n < 3 ? "Data masih sedikit, perkiraan akan makin akurat setelah beberapa simulasi lagi. " : ""}Lolos SKD mensyaratkan ketiga bagian memenuhi ambang batas. Ini bukan jaminan hasil ujian sebenarnya.</p>
    </section>
  );
}
