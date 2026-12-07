import { useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { useData } from "../../lib/data";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { ErrorState, Loading } from "../../ui/States";
import { QuestionRunner } from "./QuestionRunner";
import { usePersonalitySession } from "./usePersonalitySession";

interface Props<D, I> {
  storeKey: "disc" | "mbti";
  file: string;
  title: string;
  desc: string;
  icon: LucideIcon;
  facts: string[];
  graded?: boolean;
  /** Halaman hasil lebar (profil MBTI). */
  wide?: boolean;
  /** Konten tambahan di kartu pengantar. */
  extra?: ReactNode;
  makeItems: (data: D) => I[];
  question: (item: I) => { context: string; options: string[] };
  result: (data: D, items: I[], answers: number[]) => ReactNode;
}

/** Alur tes kepribadian: pengantar → pertanyaan → hasil. */
export function PersonalityFlow<D, I>(p: Props<D, I>) {
  const { data, error, retry } = useData<D>(p.file);
  const { s, start, choose, back, reset } = usePersonalitySession<I>(p.storeKey);
  const [pending, setPending] = useState<number | null>(null);
  const timer = useRef<number>(0);

  if (error) return <ErrorState onRetry={retry} />;
  if (!data) return <Loading />;

  if (s?.done) {
    return (
      <div className={`mx-auto space-y-5 ${p.wide ? "max-w-5xl" : "max-w-3xl"}`}>
        {p.result(data, s.items, s.answers as number[])}
        <div className="grid gap-2 sm:grid-cols-2">
          <Button size="lg" variant="secondary" onClick={() => start(p.makeItems(data))}>Ulangi tes</Button>
          <Button size="lg" variant="ghost" onClick={reset}>Kembali ke pengantar</Button>
        </div>
      </div>
    );
  }

  if (s) {
    const q = p.question(s.items[s.index]);
    return (
      <QuestionRunner index={s.index} total={s.items.length} context={q.context} options={q.options}
        chosen={pending ?? s.answers[s.index]} graded={p.graded}
        onBack={() => { window.clearTimeout(timer.current); setPending(null); back(s); }}
        onChoose={(i) => {
          setPending(i);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => { setPending(null); choose(s, i); }, 220);
        }} />
    );
  }

  const Icon = p.icon;
  return (
    <div className="mx-auto max-w-2xl">
      <Card className="p-6 sm:p-8">
        <span className="grid size-12 place-items-center rounded-2xl bg-ink-soft text-ink"><Icon className="size-6" aria-hidden="true" /></span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{p.title}</h1>
        <p className="mt-2 leading-relaxed text-graphite-2">{p.desc}</p>
        <ul className="mt-5 list-disc space-y-1.5 pl-5 text-graphite">{p.facts.map((f) => <li key={f}>{f}</li>)}</ul>
        <Button size="lg" className="mt-7 w-full sm:w-auto" onClick={() => start(p.makeItems(data))}>Mulai tes</Button>
        {p.extra && <div>{p.extra}</div>}
      </Card>
    </div>
  );
}
