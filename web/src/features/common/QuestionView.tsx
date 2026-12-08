import type { Question } from "../../types";
import { dataUrl } from "../../lib/data";
import { OptionButton, type OptionState } from "../../ui/OptionButton";
import { cx } from "../../ui/cx";

interface Props {
  q: Question;
  stateOf: (i: number) => OptionState;
  onSelect: (i: number) => void;
  disabled?: boolean;
}

/** Teks/gambar soal + daftar opsi. Dipakai kuis umum dan ujian CPNS. */
export function QuestionView({ q, stateOf, onSelect, disabled }: Props) {
  const imageOptions = !!q.optionImages;
  return (
    <div>
      {q.promptImage && (
        <img src={dataUrl(q.promptImage)} alt="Gambar soal"
          className="mb-4 max-h-64 w-auto max-w-full rounded-xl border border-line bg-white p-2 sm:max-h-80" />
      )}
      <p data-testid="prompt" className="whitespace-pre-line text-[1.05rem] leading-relaxed font-medium text-graphite sm:text-lg">
        {q.prompt}
      </p>
      {q.optionsImage && (
        <img src={dataUrl(q.optionsImage)} alt={`Pilihan jawaban A sampai ${"ABCDE"[q.options.length - 1]}`}
          className="mt-4 w-full max-w-2xl rounded-xl border border-line bg-white p-2" />
      )}
      <div className={cx("mt-5 grid gap-2.5", q.optionsImage && q.options.length === 5 ? "grid-cols-5" : imageOptions || q.optionsImage ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-1")}>
        {q.options.map((opt, i) => (
          <OptionButton
            key={i}
            index={i}
            text={q.optionsImage || imageOptions ? undefined : opt}
            image={imageOptions ? dataUrl(q.optionImages![i]) : undefined}
            imageAlt={imageOptions ? `Bendera opsi ${"ABCDE"[i]}` : undefined}
            state={stateOf(i)}
            onSelect={onSelect}
            disabled={disabled}
          />
        ))}
      </div>
    </div>
  );
}
