import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { SPECIAL } from "../../lib/catalog";
import { Card } from "../../ui/Card";

const ITEMS = [
  { to: "/disc", ...SPECIAL.disc },
  { to: "/mbti", ...SPECIAL.mbti },
  { to: "/iq", ...SPECIAL.iq },
];

/** Halaman "Kepribadian": DISC, MBTI, dan Tes IQ. */
export function PersonalityHub() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Kenali dirimu</h1>
        <p className="mt-2 text-graphite-2">Tes gaya kerja dan kepribadian tanpa jawaban benar atau salah, plus tes IQ gaya TIU.</p>
      </header>
      <div className="space-y-3">
        {ITEMS.map(({ to, label, desc, icon: Icon }) => (
          <Link key={to} to={to} className="group block">
            <Card className="flex items-center gap-4 p-5 transition-colors group-hover:border-ink/50">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ink-soft text-ink"><Icon className="size-6" aria-hidden="true" /></span>
              <div className="flex-1">
                <p className="text-lg font-bold">{label}</p>
                <p className="text-sm leading-relaxed text-graphite-2">{desc}</p>
              </div>
              <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
