import { MessageCircle, Send } from "lucide-react";

export const WA_OWNER = "https://wa.me/628127380460";
export const TG_OWNER = "https://t.me/dafsk";

/** Kontak owner untuk kendala akun. */
export function Kontak({ ringkas = false }: { ringkas?: boolean }) {
  return (
    <section aria-label="Kontak" className={ringkas ? "" : "rounded-2xl border border-line bg-surface-2/60 p-4"}>
      {!ringkas && <h2 className="font-bold">Kontak</h2>}
      <p className="mt-1 text-sm leading-relaxed text-graphite-2">
        Ada kendala akun atau lupa kata sandi? Hubungi owner, owner bisa membantu memulihkan akunmu.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={WA_OWNER} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold hover:bg-surface-2">
          <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp 0812-7380-460
        </a>
        <a href={TG_OWNER} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold hover:bg-surface-2">
          <Send className="size-4" aria-hidden="true" /> Telegram @dafsk
        </a>
      </div>
    </section>
  );
}
