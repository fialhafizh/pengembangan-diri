import { Check, ChevronDown, X } from "lucide-react";
import type { MateriCard, Question } from "../../types";
import { dataUrl } from "../../lib/data";
import { subLabel } from "../../lib/labels";
import { Badge } from "../../ui/Badge";
import { cx } from "../../ui/cx";
import { ExplanationBox } from "../common/ExplanationBox";
import { MateriCardView } from "./MateriCardView";
import { BookmarkButton } from "./BookmarkButton";

interface Props {
  q: Question;
  no: number;
  /** Tanpa jawaban (mis. daftar favorit): kunci dan pembahasan saja. */
  answer: number | null;
  ragu: boolean;
  cards: MateriCard[];
  /** Tampilan baca ulang (favorit): tanpa status benar/salah. */
  plain?: boolean;
}

const L = "ABCDE";

/** Pembahasan satu soal: opsi bertanda ✓/✗ dengan alasan, langkah, cara
 * mengingat, dan kartu materi. Soal yang benar terlipat. */
export function Pembahasan({ q, no, answer, ragu, cards, plain }: Props) {
  const correct = !plain && answer === q.answer;
  const tkp = !!q.scores;
  const status = plain ? "Kunci & pembahasan" : answer == null ? "Kosong" : tkp ? `Skor ${q.scores![answer]}` : correct ? "Benar" : "Salah";
  const notes = q.explanation.analisis;
  const textOptions = !q.optionsImage && !q.optionImages;
  return (
    <details open={!correct && !plain} className="group rounded-2xl border border-line bg-surface shadow-paper">
      <summary className="flex cursor-pointer list-none items-start gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
        <span className={cx("grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums",
          correct ? "bg-good-soft text-good" : answer == null ? "bg-surface-2 text-graphite-2" : "bg-bad-soft text-bad")}>{no}</span>
        <span className="min-w-0 flex-1">
          <span className="mb-1 flex flex-wrap gap-1.5">
            <Badge tone={correct ? "good" : answer == null ? "neutral" : tkp && q.scores![answer] >= 3 ? "doubt" : "bad"}>{status}</Badge>
            {ragu && <Badge tone="doubt">Ragu-ragu</Badge>}
            <Badge>{subLabel(q.subcategory)}</Badge>
          </span>
          <span className="line-clamp-2 text-graphite group-open:line-clamp-none">{q.prompt}</span>
        </span>
        <BookmarkButton q={q} compact />
        <ChevronDown className="mt-1 size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>

      <div className="space-y-4 border-t border-line p-4 sm:p-5">
        {q.promptImage && <img src={dataUrl(q.promptImage)} alt="Gambar soal" className="max-h-56 rounded-xl border border-line bg-white p-2" />}
        {q.optionsImage && <img src={dataUrl(q.optionsImage)} alt={`Pilihan jawaban A sampai ${"ABCDE"[q.options.length - 1]}`} className="w-full max-w-2xl rounded-xl border border-line bg-white p-2" />}
        <ul className="space-y-2">
          {q.options.map((opt, i) => {
            const isKey = i === q.answer;
            const isMine = i === answer;
            return (
              <li key={i} className={cx("rounded-xl border p-3",
                isKey ? "border-good bg-good-soft" : isMine ? "border-bad bg-bad-soft" : "border-line")}>
                <div className="flex items-start gap-2.5">
                  <span className={cx("grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold",
                    isKey ? "bg-good text-white" : isMine ? "bg-bad text-white" : "border border-line text-graphite-2")}>
                    {isKey ? <Check className="size-4" aria-label="benar" /> : isMine ? <X className="size-4" aria-label="salah" /> : L[i]}
                  </span>
                  <div className="min-w-0 flex-1">
                    {q.optionImages ? (
                      <img src={dataUrl(q.optionImages[i])} alt={`Opsi ${L[i]}`} className="h-12 rounded border border-line bg-white" />
                    ) : (
                      <p className="text-graphite">{textOptions ? <><b>{L[i]}.</b> {opt}</> : <b>Opsi {L[i]}</b>}</p>
                    )}
                    {(tkp || (isMine && !isKey)) && (
                      <p className="mt-1 flex flex-wrap gap-1.5 text-xs font-semibold">
                        {tkp && <span className={cx("rounded-full px-2 py-0.5", isKey ? "bg-good text-white" : "bg-surface-2 text-graphite-2")}>Skor {q.scores![i]}</span>}
                        {isMine && !isKey && <span className="py-0.5 text-bad">Jawabanmu</span>}
                      </p>
                    )}
                    {notes?.[i] && <p className="mt-1 text-sm leading-relaxed text-graphite-2">{notes[i]}</p>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <ExplanationBox e={q.explanation} />
        {cards.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-bold">Materi terkait</p>
            {cards.map((c) => <MateriCardView key={c.id} card={c} />)}
          </div>
        )}
      </div>
    </details>
  );
}
