import { ArrowUpRight, Moon } from "lucide-react";

/** Kartu kecil promosi situs saudara: Ibadah & Produktif (akun yang sama). */
export function IklanIbadah({ className = "" }: { className?: string }) {
  return (
    <a href="/pengembangan-diri/ibadah/" aria-label="Buka Ibadah & Produktif"
      className={`group flex items-center gap-4 rounded-2xl border border-line bg-gradient-to-br from-emerald-50 to-surface p-4 shadow-paper transition hover:border-emerald-400 dark:from-emerald-950/40 ${className}`}>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white"><Moon className="size-6" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">Ibadah &amp; Produktif</span>
        <span className="block text-sm leading-snug text-graphite-2">Jadwal salat, checklist ibadah harian, puasa, hafalan, dan catatan keuangan. Pakai akun yang sama.</span>
      </span>
      <ArrowUpRight className="size-5 shrink-0 text-muted transition group-hover:text-emerald-600" aria-hidden="true" />
    </a>
  );
}
