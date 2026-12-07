import { gradeQuiz, iqDomainMatrix } from "../../lib/grade";
import { subLabel } from "../../lib/labels";
import { Button, ButtonLink } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { ProgressRing } from "../../ui/ProgressRing";
import type { QuizSession } from "./session";

interface Props {
  s: QuizSession;
  onRestart: () => void;
  onRetryWrong: () => void;
}

function verdict(p: number) {
  if (p >= 85) return "Luar biasa. Pertahankan dengan soal yang lebih sulit.";
  if (p >= 70) return "Bagus. Tinggal rapikan beberapa topik yang masih lemah.";
  if (p >= 50) return "Cukup. Ulangi soal yang salah sampai polanya terasa akrab.";
  return "Masih perlu latihan. Baca pembahasan pelan-pelan, lalu coba lagi.";
}

function Bar({ label, correct, total }: { label: string; correct: number; total: number }) {
  const p = Math.round((correct / total) * 100);
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 sm:grid-cols-[12rem_1fr_auto]">
      <span className="truncate text-sm text-graphite-2">{label}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-surface-2">
        <span className="block h-full rounded-full" style={{ width: `${p}%`, background: p >= 70 ? "var(--good)" : p >= 50 ? "var(--doubt)" : "var(--bad)" }} />
      </span>
      <span className="w-12 text-right text-sm font-semibold tabular-nums">{correct}/{total}</span>
    </div>
  );
}

/** Ringkasan akhir kuis umum / Tes IQ. */
export function Summary({ s, onRestart, onRetryWrong }: Props) {
  const r = gradeQuiz(s.questions, s.answers);
  const iq = s.scope === "iq" ? iqDomainMatrix(s.questions, s.answers) : null;
  const subs = Object.entries(r.perSub).sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total);
  const wrong = r.total - r.correct;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Card className="flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:p-8 sm:text-left">
        <ProgressRing value={r.percent} color={r.percent >= 70 ? "var(--good)" : r.percent >= 50 ? "var(--doubt)" : "var(--bad)"} />
        <div>
          <p className="text-sm font-semibold text-graphite-2">{s.title}</p>
          <p className="mt-1 text-4xl font-extrabold tabular-nums">{r.correct}/{r.total}</p>
          <p className="mt-2 leading-relaxed text-graphite-2">{verdict(r.percent)}</p>
        </div>
      </Card>

      {iq && (
        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-bold">Peta kekuatan per domain</h2>
          <p className="mt-1 text-sm text-graphite-2">Gambaran latihan, bukan skor IQ resmi.</p>
          <div className="mt-4 space-y-3">{iq.map((d) => <Bar key={d.domain} label={d.label} correct={d.correct} total={d.total} />)}</div>
        </Card>
      )}

      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-bold">Per topik</h2>
        <p className="mt-1 text-sm text-graphite-2">Diurutkan dari yang paling perlu dilatih.</p>
        <div className="mt-4 space-y-3">{subs.map(([k, v]) => <Bar key={k} label={subLabel(k)} {...v} />)}</div>
      </Card>

      <div className="grid gap-2 sm:grid-cols-3">
        {wrong > 0 && <Button size="lg" onClick={onRetryWrong}>Ulangi {wrong} soal yang salah</Button>}
        <Button size="lg" variant="secondary" onClick={onRestart}>Latihan lagi (soal baru)</Button>
        <ButtonLink to="/perkembangan" size="lg" variant="ghost">Lihat perkembangan</ButtonLink>
        <ButtonLink to="/" size="lg" variant="ghost">Pilih bidang lain</ButtonLink>
      </div>
    </div>
  );
}
