import { cx } from "./cx";

export type OptionState = "idle" | "chosen" | "correct" | "wrong" | "dim";

const LETTERS = "ABCDE";
const STATE_LABEL: Record<OptionState, string> = {
  idle: "", chosen: ", dipilih", correct: ", jawaban benar", wrong: ", jawaban salah", dim: "",
};
const FILL: Partial<Record<OptionState, string>> = {
  chosen: "var(--graphite)", correct: "var(--good)", wrong: "var(--bad)",
};

interface Props {
  index: number;
  text?: string;
  image?: string;
  imageAlt?: string;
  state: OptionState;
  onSelect: (index: number) => void;
  disabled?: boolean;
}

/** Satu opsi jawaban bergaya bulatan LJK. */
export function OptionButton({ index, text, image, imageAlt, state, onSelect, disabled }: Props) {
  const letter = LETTERS[index];
  const filled = state === "chosen" || state === "correct" || state === "wrong";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(index)}
      aria-label={`Opsi ${letter}${text ? `: ${text}` : ""}${STATE_LABEL[state]}`}
      aria-pressed={state === "chosen"}
      className={cx(
        "group flex w-full min-h-14 items-center gap-3 rounded-2xl border bg-surface px-3.5 py-3 text-left",
        "transition-colors duration-150 disabled:cursor-default",
        state === "idle" && "border-line hover:border-ink/60 hover:bg-surface-2",
        state === "chosen" && "border-graphite bg-surface-2",
        state === "correct" && "border-good bg-good-soft",
        state === "wrong" && "border-bad bg-bad-soft",
        state === "dim" && "border-line opacity-60",
      )}
    >
      <span
        className="bubble"
        data-filled={filled}
        style={FILL[state] ? ({ "--bubble-fill": FILL[state] } as React.CSSProperties) : undefined}
        aria-hidden="true"
      >
        <span>{letter}</span>
      </span>
      {image ? (
        <img src={image} alt={imageAlt ?? `Gambar opsi ${letter}`} className="h-14 w-auto rounded-md border border-line bg-white sm:h-16" />
      ) : (
        <span className="text-[0.98rem] leading-snug text-graphite sm:text-base">{text}</span>
      )}
    </button>
  );
}
