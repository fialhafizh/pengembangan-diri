import { useCallback, useEffect, useState } from "react";
import { attemptFromExam, history } from "../../lib/history";
import { Navigate, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Flag, Grid3x3 } from "lucide-react";
import { examStore, type ExamSession } from "../../lib/buildCpns";
import { subLabel } from "../../lib/labels";
import { seen } from "../../lib/seen";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Sheet } from "../../ui/Sheet";
import { Timer } from "../../ui/Timer";
import { cx } from "../../ui/cx";
import type { OptionState } from "../../ui/OptionButton";
import { QuestionView } from "../common/QuestionView";
import { ExplanationBox } from "../common/ExplanationBox";
import { ConfirmFinish } from "./ConfirmFinish";
import { NavGrid } from "./NavGrid";

/** Layar ujian bergaya CAT. Sesi disimpan tiap perubahan, jadi refresh atau
 * HP terkunci tidak menghapus jawaban; tenggat bersifat absolut. */
export function ExamPlayer() {
  const navigate = useNavigate();
  const [s, setS] = useState<ExamSession | null>(() => examStore.load());
  const [gridOpen, setGridOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  /** Ubah sesi berdasarkan keadaan terbaru (aman untuk klik beruntun). */
  const mutate = useCallback((fn: (cur: ExamSession) => ExamSession) => {
    setS((cur) => {
      if (!cur || cur.finished) return cur;
      const next = fn(cur);
      examStore.save(next);
      return next;
    });
  }, []);

  const finish = useCallback(() => {
    const cur = examStore.load();
    if (!cur || cur.finished) return;
    seen.add(cur.questions.map((q) => q.id));
    const done = { ...cur, finished: true };
    examStore.save(done);
    history.record(attemptFromExam(done));
    navigate("/cpns/hasil", { replace: true });
  }, [navigate]);

  // Tenggat lewat (mis. HP terkunci lama): selesaikan otomatis saat kembali.
  useEffect(() => {
    if (!s?.deadline || s.finished) return;
    const check = () => { if (Date.now() >= s.deadline!) finish(); };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [s?.deadline, s?.finished, finish]);

  // Soal baru: kembali ke atas (di HP opsi panjang membuat halaman tergulir).
  const current = s?.current;
  useEffect(() => { if (current != null) window.scrollTo({ top: 0 }); }, [current]);

  const go = (i: number) => mutate((c) => ({ ...c, current: Math.max(0, Math.min(c.questions.length - 1, i)) }));

  const choose = (i: number) => mutate((c) => {
    if (c.mode === "topik" && c.revealed[c.current]) return c;
    const answers = c.answers.slice();
    answers[c.current] = i;
    const revealed = c.revealed.slice();
    if (c.mode === "topik") revealed[c.current] = true;
    return { ...c, answers, revealed };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!s || gridOpen || confirmOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "ArrowLeft") go(s.current - 1);
      else if (e.key === "ArrowRight") go(s.current + 1);
      else {
        const i = "abcde".indexOf(e.key.toLowerCase());
        if (i >= 0 && i < s.questions[s.current].options.length) choose(i);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!s) return <Navigate to="/cpns" replace />;
  if (s.finished) return <Navigate to="/cpns/hasil" replace />;

  const q = s.questions[s.current];
  const total = s.questions.length;
  const isLast = s.current === total - 1;
  const chosen = s.answers[s.current];
  const revealed = s.mode === "topik" && s.revealed[s.current];

  const stateOf = (i: number): OptionState => {
    if (revealed) return i === q.answer ? "correct" : i === chosen ? "wrong" : "dim";
    return i === chosen ? "chosen" : "idle";
  };
  const toggleRagu = () => mutate((c) => {
    const ragu = c.ragu.slice();
    ragu[c.current] = !ragu[c.current];
    return { ...c, ragu };
  });
  const note = revealed && chosen != null && chosen !== q.answer ? q.explanation.analisis?.[chosen] : undefined;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="sticky top-[3.75rem] z-20 -mx-4 mb-4 border-b border-line bg-paper/90 px-4 py-2.5 backdrop-blur sm:top-16">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-graphite-2">{s.title}</p>
            <p className="text-lg font-extrabold tabular-nums">Soal {s.current + 1} dari {total}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {s.deadline ? <Timer variant="clock" deadline={s.deadline} onExpire={finish} /> : <Badge tone="blue">Mode belajar</Badge>}
            <div className="hidden sm:block"><Button variant="ink" onClick={() => setConfirmOpen(true)}>Selesai ujian</Button></div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          <Card className="p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge tone="ink">{q.category.toUpperCase()}</Badge>
              <Badge>{subLabel(q.subcategory)}</Badge>
              {s.ragu[s.current] && <Badge tone="doubt">Ragu-ragu</Badge>}
            </div>
            <QuestionView q={q} stateOf={stateOf} onSelect={choose} disabled={revealed} />
          </Card>

          {revealed && (
            <div className="mt-4 space-y-3" aria-live="polite">
              <p className={cx("rounded-2xl p-4 font-bold", chosen === q.answer ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}>
                {chosen === q.answer ? "Benar!" : `Kurang tepat. Jawaban benar: opsi ${"ABCDE"[q.answer]}`}
              </p>
              {note && <p className="rounded-xl border border-line bg-surface p-4 text-graphite"><b>Kenapa pilihanmu keliru:</b> {note}</p>}
              <ExplanationBox e={q.explanation} />
            </div>
          )}

          <div className="sticky bottom-0 z-10 -mx-4 mt-4 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
            <div className="grid grid-cols-[auto_1fr_auto] gap-2 sm:flex sm:flex-wrap">
              <Button variant="secondary" onClick={() => go(s.current - 1)} disabled={s.current === 0} aria-label="Soal sebelumnya">
                <ChevronLeft className="size-5" aria-hidden="true" /><span className="hidden sm:inline">Sebelumnya</span>
              </Button>
              <Button variant="secondary" onClick={toggleRagu} aria-pressed={s.ragu[s.current]}
                className={cx(s.ragu[s.current] && "border-doubt bg-doubt-soft")}>
                <Flag className="size-4" aria-hidden="true" />Ragu-ragu
              </Button>
              {isLast ? (
                <Button onClick={() => setConfirmOpen(true)}>Simpan & selesai</Button>
              ) : (
                <Button onClick={() => go(s.current + 1)} aria-label="Simpan & lanjut">
                  <span className="hidden sm:inline">Simpan & lanjut</span>
                  <ChevronRight className="size-5" aria-hidden="true" />
                </Button>
              )}
              <Button variant="ghost" onClick={() => setGridOpen(true)} className="col-span-2 lg:hidden">
                <Grid3x3 className="size-4" aria-hidden="true" />Nomor soal
              </Button>
              <Button variant="ink" onClick={() => setConfirmOpen(true)} className="sm:hidden">Selesai</Button>
            </div>
          </div>
        </div>

        <aside className="hidden lg:block">
          <Card className="sticky top-36 p-4">
            <p className="mb-3 font-bold">Nomor soal</p>
            <NavGrid s={s} onJump={go} />
          </Card>
        </aside>
      </div>

      <Sheet open={gridOpen} title="Nomor soal" onClose={() => setGridOpen(false)}>
        <NavGrid s={s} onJump={(i) => { go(i); setGridOpen(false); }} />
      </Sheet>
      <ConfirmFinish s={s} open={confirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={finish} />
    </div>
  );
}
