import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import type { MateriCard } from "../../types";
import { examStore, isPractice } from "../../lib/buildCpns";
import { review } from "../../lib/review";
import { attemptFromExam, history } from "../../lib/history";
import { useData } from "../../lib/data";
import { gradeSkd, isCorrect, matchMateri, type SectionScore } from "../../lib/grade";
import { subLabel } from "../../lib/labels";
import { ButtonLink } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { cx } from "../../ui/cx";
import { Pembahasan } from "./Pembahasan";
import { SkdRadar } from "./SkdRadar";

type Filter = "semua" | "salah" | "ragu" | "benar";
const FILTERS: [Filter, string][] = [["semua", "Semua"], ["salah", "Salah/kosong"], ["ragu", "Ragu"], ["benar", "Benar"]];
// TKP: "benar" = memilih opsi berbobot 5; selain itu masuk "salah/kosong" agar mudah dipelajari.

function ScoreCard({ label, sc, tkp, practice }: { label: string; sc: SectionScore; tkp?: boolean; practice?: boolean }) {
  const pct = (sc.skor / sc.maks) * 100;
  const mark = (sc.ambang / sc.maks) * 100;
  if (practice) {
    // Latihan: ambang batas tidak berlaku untuk paket kecil, tampilkan persentase saja.
    const p = Math.round(pct);
    const tone = p >= 70 ? "good" : p >= 50 ? "doubt" : "bad";
    return (
      <Card className="p-5 sm:p-6">
        <p className="text-lg font-extrabold">{label}</p>
        <p className="text-sm text-graphite-2">{tkp ? `${sc.benar} kali memilih sikap terbaik dari ${sc.total} soal` : `${sc.benar} benar dari ${sc.total} soal`}</p>
        <p className="mt-3 text-5xl font-extrabold tabular-nums">{p}<span className="text-xl font-semibold text-muted">%</span></p>
        <div className="mt-4 h-3 rounded-full bg-surface-2" role="img" aria-label={`${p}% poin`}>
          <div className="h-full rounded-full" style={{ width: `${p}%`, background: `var(--${tone})` }} />
        </div>
        <p className="mt-2 text-sm text-graphite-2">Mode latihan: ambang batas hanya berlaku untuk simulasi.</p>
      </Card>
    );
  }
  return (
    <Card className={cx("border-l-4 p-5 sm:p-6", sc.lulus ? "border-l-good" : "border-l-bad")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-extrabold">{label}</p>
          <p className="text-sm text-graphite-2">{tkp ? `${sc.benar} kali memilih sikap terbaik dari ${sc.total} soal` : `${sc.benar} benar dari ${sc.total} soal`}</p>
        </div>
        <span className={cx("shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold", sc.lulus ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}>
          {sc.lulus ? "Memenuhi ambang" : "Di bawah ambang"}
        </span>
      </div>
      <p className="mt-3 text-5xl font-extrabold tabular-nums">{sc.skor}<span className="text-xl font-semibold text-muted">/{sc.maks}</span></p>
      <div className="relative mt-4 h-3 rounded-full bg-surface-2" role="img" aria-label={`Skor ${sc.skor}, ambang ${sc.ambang}`}>
        <div className={cx("h-full rounded-full", sc.lulus ? "bg-good" : "bg-bad")} style={{ width: `${pct}%` }} />
        <div className="absolute -top-1 h-5 w-0.5 bg-graphite" style={{ left: `${mark}%` }} />
      </div>
      <p className="mt-2 text-sm text-graphite-2">Ambang batas {sc.ambang}</p>
    </Card>
  );
}

/** Hasil simulasi: skor per bagian, peta kekuatan, dan pembahasan semua soal. */
export function Result() {
  const s = useMemo(() => examStore.load(), []);
  const { data } = useData<{ cards: MateriCard[] }>("cpns/materi.json");
  const [filter, setFilter] = useState<Filter>("semua");
  // Sesi yang selesai sebelum fitur riwayat ada ikut tercatat (record bersifat idempoten).
  const [queue, setQueue] = useState(0);
  useEffect(() => {
    if (!s?.finished) return;
    history.record(attemptFromExam(s));
    review.recordSession(s);
    const ids = new Set(review.list().map((x) => x.id));
    setQueue(s.questions.filter((q) => ids.has(q.id)).length);
  }, [s]);
  if (!s || !s.finished) return <Navigate to="/cpns" replace />;

  const r = gradeSkd(s.questions, s.answers);
  const practice = isPractice(s.mode);
  const allPass = r.TWK.lulus && r.TIU.lulus && r.TKP.lulus;
  const cards = data?.cards ?? [];
  const items = s.questions.map((q, i) => ({ q, i, ok: isCorrect(q, s.answers[i]) }));
  const counts: Record<Filter, number> = {
    semua: items.length,
    salah: items.filter((x) => !x.ok).length,
    ragu: items.filter((x) => s.ragu[x.i]).length,
    benar: items.filter((x) => x.ok).length,
  };
  const shown = items.filter((x) => filter === "semua" || (filter === "salah" ? !x.ok : filter === "ragu" ? s.ragu[x.i] : x.ok));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-graphite-2">Hasil latihan</p>
        <h1 className="text-3xl font-extrabold tracking-tight">{s.title}</h1>
      </header>

      <div className={cx("grid gap-3", r.TKP.total > 0 && r.TWK.total > 0 ? "md:grid-cols-3" : "md:grid-cols-2")}>
        {r.TWK.total > 0 && <ScoreCard label="TWK" sc={r.TWK} practice={practice} />}
        {r.TIU.total > 0 && <ScoreCard label="TIU" sc={r.TIU} practice={practice} />}
        {r.TKP.total > 0 && <ScoreCard label="TKP" sc={r.TKP} tkp practice={practice} />}
      </div>
      {s.mode === "skd" && (
        <Card className={cx("flex flex-col gap-1 p-5 sm:flex-row sm:items-center sm:justify-between", allPass ? "border-l-4 border-l-good" : "border-l-4 border-l-bad")}>
          <p className="font-bold">Total SKD: <span className="tabular-nums">{r.TWK.skor + r.TIU.skor + r.TKP.skor}</span><span className="text-muted">/{r.TWK.maks + r.TIU.maks + r.TKP.maks}</span></p>
          <p className="text-sm text-graphite-2">{allPass ? "Ketiga bagian memenuhi ambang batas." : "Agar lolos, setiap bagian harus memenuhi ambang batasnya masing-masing."}</p>
        </Card>
      )}

      {queue > 0 && (
        <Card className="flex flex-col gap-3 border-l-4 border-l-blue p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold">{queue} soal dari sesi ini masuk antrean ulang</p>
            <p className="text-sm text-graphite-2">Soal yang salah atau ragu-ragu akan muncul lagi sampai kamu menjawab benar 3 kali berturut-turut.</p>
          </div>
          <ButtonLink to="/cpns" variant="secondary">Ulang sekarang</ButtonLink>
        </Card>
      )}

      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-bold">Peta kekuatan per topik</h2>
        <p className="mt-1 text-sm text-graphite-2">Radar menunjukkan sisi yang menonjol dan yang masih cekung; daftar di sampingnya diurutkan dari yang paling lemah. Mulai belajar dari yang paling atas.</p>
        <div className="mt-4 grid items-center gap-6 lg:grid-cols-2">
        <SkdRadar perSub={r.perSub} excludeId={`cpns:${s.startedAt}`} />
        <div className="space-y-3">
          {r.perSub.map((p) => (
            <div key={p.section + p.subcategory} className="grid grid-cols-[minmax(0,8.5rem)_1fr_auto] items-center gap-3 sm:grid-cols-[14rem_1fr_auto]">
              <span className="truncate text-sm text-graphite-2"><b className="text-graphite">{p.section}</b> {subLabel(p.subcategory)}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-surface-2">
                <span className="block h-full rounded-full" style={{ width: `${p.percent}%`, background: p.percent >= 70 ? "var(--good)" : p.percent >= 50 ? "var(--doubt)" : "var(--bad)" }} />
              </span>
              <span className="w-14 text-right text-sm font-semibold tabular-nums">{p.section === "TKP" ? `${p.percent}%` : `${p.correct}/${p.total}`}</span>
            </div>
          ))}
        </div>
        </div>
      </Card>

      <section aria-labelledby="pembahasan">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="pembahasan" className="text-xl font-bold">Pembahasan</h2>
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="Saring pembahasan">
            {FILTERS.map(([f, label]) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
                className={cx("shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                  filter === f ? "border-graphite bg-graphite text-paper" : "border-line bg-surface text-graphite-2 hover:bg-surface-2")}>
                {label} ({counts[f]})
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          {shown.map(({ q, i }) => (
            <Pembahasan key={`${filter}-${i}`} q={q} no={i + 1} answer={s.answers[i]} ragu={s.ragu[i]} cards={matchMateri(q, cards)} />
          ))}
          {!shown.length && <p className="rounded-xl border border-dashed border-line p-6 text-center text-graphite-2">Tidak ada soal di kelompok ini.</p>}
        </div>
      </section>

      <div className="grid gap-2 sm:grid-cols-2">
        <ButtonLink to="/cpns" size="lg">Latihan lagi</ButtonLink>
        <ButtonLink to="/perkembangan" size="lg" variant="secondary">Lihat perkembangan belajar</ButtonLink>
      </div>
    </div>
  );
}
