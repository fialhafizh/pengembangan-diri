import { useState } from "react";
import { attemptFromQuiz, history } from "../../lib/history";
import { useParams } from "react-router-dom";
import { Clock3, ListChecks, MessageSquareText } from "lucide-react";
import type { Question } from "../../types";
import { categoryByKey, SPECIAL } from "../../lib/catalog";
import { useData } from "../../lib/data";
import { buildIq, buildQuiz, prepare } from "../../lib/buildQuiz";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { ErrorState, Loading } from "../../ui/States";
import { ComingSoon } from "../common/ComingSoon";
import { QuizPlayer } from "./QuizPlayer";
import { Summary } from "./Summary";
import { clearSession, loadSession, newSession, saveSession, type QuizSession } from "./session";

type Bank = { questions: Question[] };

/** Halaman kuis: pengantar → pemutar soal → ringkasan. Mode "iq" memakai tiga bank. */
export function QuizPage({ mode }: { mode: "category" | "iq" }) {
  const { kategori = "" } = useParams();
  const scope = mode === "iq" ? "iq" : kategori;
  const meta = mode === "iq" ? null : categoryByKey(kategori);
  const files = mode === "iq" ? ["bank/verbal.json", "bank/math.json", "bank/figural.json"] : meta ? [meta.file] : [];
  const { data, error, retry } = useData<Bank[]>(files.length ? files : ["manifest.json"]);
  const [session, setSession] = useState<QuizSession | null>(null);
  const saved = loadSession(scope);

  if (mode === "category" && !meta) return <ComingSoon title="Bidang latihan tidak ditemukan" />;
  const title = mode === "iq" ? SPECIAL.iq.label : meta!.label;
  const desc = mode === "iq" ? SPECIAL.iq.desc : meta!.desc;
  const count = mode === "iq" ? 35 : 30;

  const update = (s: QuizSession) => {
    setSession(s);
    if (s.phase === "done") {
      clearSession(scope);
      history.record(attemptFromQuiz(s));
    } else saveSession(s);
  };
  const start = () => {
    if (!data) return;
    const qs = mode === "iq"
      ? buildIq({ verbal: data[0].questions, math: data[1].questions, figural: data[2].questions })
      : buildQuiz(data[0].questions, count);
    update(newSession(scope, title, qs));
  };

  if (session && session.phase === "done") {
    return (
      <Summary s={session} onRestart={start}
        onRetryWrong={() => {
          const wrong = session.questions.filter((q, i) => session.answers[i] !== q.answer).map((q) => prepare(q));
          update(newSession(scope, `${title}: ulangi yang salah`, wrong));
        }} />
    );
  }
  if (session) return <QuizPlayer s={session} onChange={update} exitTo="/" />;
  if (error) return <ErrorState onRetry={retry} />;

  const Icon = mode === "iq" ? SPECIAL.iq.icon : meta!.icon;
  return (
    <div className="mx-auto max-w-2xl">
      <Card className="p-6 sm:p-8">
        <span className="grid size-12 place-items-center rounded-2xl" style={{ background: `${meta?.hue ?? "#d6336c"}1f`, color: meta?.hue ?? "var(--ink)" }}>
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 leading-relaxed text-graphite-2">{desc}</p>
        <ul className="mt-6 space-y-3 text-graphite">
          <li className="flex gap-3"><ListChecks className="size-5 shrink-0 text-ink" aria-hidden="true" />{count} soal, campuran mudah sampai sulit</li>
          <li className="flex gap-3"><Clock3 className="size-5 shrink-0 text-ink" aria-hidden="true" />Waktu per soal 30 detik (mudah), 45 detik (sedang), 60 detik (sulit)</li>
          <li className="flex gap-3"><MessageSquareText className="size-5 shrink-0 text-ink" aria-hidden="true" />Pembahasan muncul setelah setiap jawaban</li>
        </ul>
        {/* sesi tersimpan sudah berisi soalnya: "Lanjutkan" tidak perlu menunggu bank soal dimuat */}
        <div className="mt-7 flex flex-col gap-2 sm:flex-row">
          {saved && (
            <Button size="lg" onClick={() => setSession(saved)}>
              Lanjutkan (soal {saved.index + 1} dari {saved.questions.length})
            </Button>
          )}
          {data ? (
            <Button size="lg" variant={saved ? "secondary" : "primary"} onClick={start}>
              {saved ? "Mulai baru" : "Mulai latihan"}
            </Button>
          ) : !saved && <Loading />}
        </div>
        <p className="mt-4 text-sm text-muted">Tekan huruf A–E di keyboard untuk menjawab, Enter untuk lanjut.</p>
      </Card>
    </div>
  );
}
