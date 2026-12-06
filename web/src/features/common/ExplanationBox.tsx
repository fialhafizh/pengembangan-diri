import type { Explanation } from "../../types";

/** Pembahasan ringkas: inti, langkah bernomor, dan cara mengingat. */
export function ExplanationBox({ e }: { e: Explanation }) {
  return (
    <div className="space-y-3">
      {e.inti && (
        <div className="rounded-xl border-l-4 border-blue bg-blue-soft/60 p-4 leading-relaxed">
          <p className="mb-1 text-sm font-bold text-blue">Pembahasan</p>
          <p className="text-graphite">{e.inti}</p>
        </div>
      )}
      {e.langkah && e.langkah.length > 0 && (
        <div className="rounded-xl border border-line bg-surface p-4">
          <p className="mb-2 text-sm font-bold">Langkah penyelesaian</p>
          <ol className="list-decimal space-y-1.5 pl-5 leading-relaxed text-graphite">
            {e.langkah.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </div>
      )}
      {e.kunciIngat && (
        <div className="rounded-xl border-l-4 border-doubt bg-doubt-soft p-4 leading-relaxed">
          <p className="mb-1 text-sm font-bold">Cara mengingat</p>
          <p>{e.kunciIngat}</p>
        </div>
      )}
    </div>
  );
}
