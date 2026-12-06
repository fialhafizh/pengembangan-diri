import { BookOpen, ChevronDown } from "lucide-react";
import type { MateriCard } from "../../types";

/** Kartu ringkasan materi yang bisa dibuka-tutup. */
export function MateriCardView({ card, defaultOpen = false }: { card: MateriCard; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group rounded-xl border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <BookOpen className="size-5 shrink-0 text-ink" aria-hidden="true" />
        <span className="flex-1 font-semibold">{card.title}</span>
        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-graphite-2">{card.section}</span>
        <ChevronDown className="size-5 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-3 border-t border-line px-4 pb-4 pt-3 leading-relaxed">
        <ul className="list-disc space-y-1.5 pl-5 text-graphite">
          {card.points.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
        {card.jebakan.length > 0 && (
          <div className="rounded-lg bg-bad-soft p-3">
            <p className="mb-1 text-sm font-bold text-bad">Jebakan yang sering muncul</p>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {card.jebakan.map((j, i) => <li key={i}>{j}</li>)}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
