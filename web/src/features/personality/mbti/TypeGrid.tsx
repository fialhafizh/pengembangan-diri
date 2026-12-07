import { Link } from "react-router-dom";
import { cx } from "../../../ui/cx";
import { accentVars, ICONS, type Group, type MbtiIndex } from "./types";

const ORDER: Group[] = ["analis", "diplomat", "penjaga", "penjelajah"];

/** Kisi 16 tipe dikelompokkan per temperamen; tiap kartu memakai warna tipenya. */
export function TypeGrid({ index, current, compact }: { index: MbtiIndex; current?: string; compact?: boolean }) {
  return (
    <div className="space-y-5">
      {ORDER.map((g) => {
        const types = Object.entries(index.types).filter(([t, e]) => e.group === g && t !== current);
        if (!types.length) return null;
        return (
          <div key={g}>
            <p className="mb-2 text-sm"><b>{index.groups[g].label}</b> <span className="text-muted">· {index.groups[g].desc}</span></p>
            <div className={cx("grid gap-2", compact ? "grid-cols-2 sm:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-4")}>
              {types.map(([t, e]) => {
                const Icon = ICONS[e.icon];
                return (
                  <Link key={t} to={`/mbti/tipe/${t}`} style={accentVars(e.accent)} aria-label={`${t} ${e.nickname}`}
                    className="mbti-theme group relative overflow-hidden rounded-2xl border border-[var(--acc-line)] bg-[var(--acc-soft)] p-4 transition-transform hover:-translate-y-0.5">
                    {Icon && <Icon className="absolute -bottom-3 -right-3 size-16 text-[var(--acc)] opacity-15 transition-transform group-hover:scale-110" aria-hidden="true" />}
                    <p className="text-xl font-black tracking-wider text-[var(--acc)]">{t}</p>
                    <p className="text-sm font-bold">{e.nickname}</p>
                    {!compact && <p className="mt-1 pr-8 text-xs leading-relaxed text-graphite-2">{e.tagline}</p>}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
