import { useState } from "react";
import { Search } from "lucide-react";
import type { MateriCard } from "../../types";
import { useData } from "../../lib/data";
import { ErrorState, Loading } from "../../ui/States";
import { MateriCardView } from "./MateriCardView";

const SECTION_TITLE = { TWK: "Tes Wawasan Kebangsaan", TIU: "Tes Intelegensia Umum", TKP: "Tes Karakteristik Pribadi" } as const;

/** Ringkasan materi TWK, TIU & TKP dengan pencarian teks. */
export function Materi() {
  const { data, error, retry } = useData<{ cards: MateriCard[] }>("cpns/materi.json");
  const [q, setQ] = useState("");
  if (error) return <ErrorState onRetry={retry} />;
  if (!data) return <Loading />;
  const term = q.trim().toLowerCase();
  const match = (c: MateriCard) =>
    !term || [c.title, ...c.keywords, ...c.points, ...c.jebakan].some((t) => t.toLowerCase().includes(term));
  const found = data.cards.filter(match);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Ringkasan materi</h1>
        <p className="mt-2 text-graphite-2">Poin penting dan jebakan yang sering muncul di TWK, TIU, dan TKP.</p>
      </header>
      <label className="relative block">
        <span className="sr-only">Cari materi</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari, misalnya: gratifikasi, amandemen, deret"
          className="h-12 w-full rounded-xl border border-line bg-surface pl-11 pr-4 text-base outline-none focus:border-blue" />
      </label>
      {(["TWK", "TIU", "TKP"] as const).map((sec) => {
        const list = found.filter((c) => c.section === sec);
        if (!list.length) return null;
        return (
          <section key={sec} aria-labelledby={`m-${sec}`} className="space-y-2">
            <h2 id={`m-${sec}`} className="text-lg font-bold">{SECTION_TITLE[sec]} <span className="text-graphite-2">({list.length})</span></h2>
            {list.map((c) => <MateriCardView key={c.id} card={c} defaultOpen={!!term} />)}
          </section>
        );
      })}
      {!found.length && <p className="rounded-xl border border-dashed border-line p-6 text-center text-graphite-2">Tidak ada materi yang cocok dengan "{q}". Coba kata lain.</p>}
    </div>
  );
}
