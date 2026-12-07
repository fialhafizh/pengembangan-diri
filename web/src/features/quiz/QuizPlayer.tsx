import { useEffect } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { seen } from "../../lib/seen";
import { DIFF_LABEL, subLabel } from "../../lib/labels";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Timer } from "../../ui/Timer";
import { TIME_LIMITS } from "../../lib/labels";
import type { OptionState } from "../../ui/OptionButton";
import { QuestionView } from "../common/QuestionView";
import { ExplanationBox } from "../common/ExplanationBox";
import { StudyCard } from "./StudyCard";
import { phaseStart, type QuizSession } from "./session";

interface Props {
  s: QuizSession;
  onChange: (s: QuizSession) => void;
  exitTo: string;
}

/** Satu soal per layar: (hafalan) → jawab dengan timer → pembahasan. */
export function QuizPlayer({ s, onChange, exitTo }: Props) {
  const q = s.questions[s.index];
  const total = s.questions.length;
  const isLast = s.index === total - 1;
  const chosen = s.answers[s.index];

  const answer = (choice: number | null, timedOut = false) => {
    if (s.phase !== "answer") return;
    seen.add([q.id]);
    const answers = s.answers.slice();
    const to = s.timedOut.slice();
    answers[s.index] = choice;
    to[s.index] = timedOut;
    onChange({ ...s, answers, timedOut: to, phase: "feedback", deadline: null });
  };

  const next = () => {
    if (isLast) return onChange({ ...s, phase: "done", deadline: null });
    const i = s.index + 1;
    onChange({ ...s, index: i, ...phaseStart(s.questions[i]) });
  };

  // Soal baru: kembali ke atas supaya teks soal langsung terlihat di HP.
  useEffect(() => { window.scrollTo({ top: 0 }); }, [s.index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (s.phase === "answer") {
        const i = "abcde".indexOf(e.key.toLowerCase());
        if (i >= 0 && i < q.options.length) answer(i);
      } else if (s.phase === "feedback" && e.key === "Enter") {
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const stateOf = (i: number): OptionState => {
    if (s.phase !== "feedback") return "idle";
    if (i === q.answer) return "correct";
    if (i === chosen) return "wrong";
    return "dim";
  };

  const correct = chosen === q.answer;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-graphite-2">{s.title}</p>
          <p className="text-lg font-extrabold tabular-nums">Soal {s.index + 1} dari {total}</p>
        </div>
        <Link to={exitTo} aria-label="Keluar dari latihan" className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface hover:bg-surface-2">
          <X className="size-5" aria-hidden="true" />
        </Link>
      </div>
      <div className="mb-4 flex gap-1" aria-hidden="true">
        {s.questions.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < s.index ? (s.answers[i] === s.questions[i].answer ? "bg-good" : "bg-bad") : i === s.index ? "bg-graphite" : "bg-surface-2"}`} />
        ))}
      </div>

      {s.phase === "study" && q.study && s.deadline ? (
        <StudyCard key={`study-${s.index}`} content={q.study.content} deadline={s.deadline}
          onDone={() => onChange({ ...s, phase: "answer", deadline: Date.now() + 45_000 })} />
      ) : (
        <Card className="p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge>{subLabel(q.subcategory)}</Badge>
            <Badge tone={q.difficulty === "sulit" ? "ink" : q.difficulty === "sedang" ? "blue" : "neutral"}>{DIFF_LABEL[q.difficulty]}</Badge>
          </div>
          {s.phase === "answer" && s.deadline && (
            <div className="mb-4"><Timer key={`t-${s.index}`} variant="bar" deadline={s.deadline} totalSeconds={q.kind === "study" ? 45 : TIME_LIMITS[q.difficulty]} onExpire={() => answer(null, true)} /></div>
          )}
          <QuestionView q={q} stateOf={stateOf} onSelect={(i) => answer(i)} disabled={s.phase !== "answer"} />
        </Card>
      )}

      {s.phase === "feedback" && (
        <div className="mt-4 space-y-4" aria-live="polite">
          <div className={`flex items-center gap-3 rounded-2xl p-4 ${correct ? "bg-good-soft" : "bg-bad-soft"}`}>
            <span className={`bubble ${correct ? "" : ""}`} data-filled="true"
              style={{ "--bubble-fill": correct ? "var(--good)" : "var(--bad)" } as React.CSSProperties} aria-hidden="true">
              <span>{correct ? "✓" : "✕"}</span>
            </span>
            <div>
              <p className={`text-lg font-extrabold ${correct ? "text-good" : "text-bad"}`}>
                {correct ? "Benar!" : s.timedOut[s.index] ? "Waktu habis" : "Kurang tepat"}
              </p>
              {!correct && <p className="text-sm text-graphite-2">Jawaban yang benar: opsi {"ABCDE"[q.answer]}{q.optionsImage || q.optionImages ? "" : ` (${q.options[q.answer]})`}</p>}
            </div>
          </div>
          <ExplanationBox e={q.explanation} />
          <div className="sticky bottom-3 z-10">
            <Button size="lg" className="w-full shadow-paper" onClick={next}>{isLast ? "Lihat hasil" : "Soal berikutnya"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
