import { BookOpen, ExternalLink } from "lucide-react";
import { useData } from "../../lib/data";

export interface RujukanItem { id: string; penulis: string; tahun: string; judul: string; terbit: string; url: string; jenis: string; dipakai: string }
export interface RujukanData { jenis_urut: string[]; disc: RujukanItem[]; mbti: RujukanItem[] }
type Kunci = "disc" | "mbti";

/** Urutan tampil: dikelompokkan per jenis sumber, lalu diberi nomor 1..n. */
export function susun(d: RujukanData, kunci: Kunci) {
  const grup = d.jenis_urut.map((j) => ({ jenis: j, isi: d[kunci].filter((x) => x.jenis === j) })).filter((g) => g.isi.length);
  const nomor = new Map<string, number>();
  let n = 0;
  for (const g of grup) for (const x of g.isi) nomor.set(x.id, ++n);
  return { grup, nomor, total: n };
}

const anchor = (k: Kunci) => `rujukan-${k}`;

/** Panel lipat berisi semua sumber yang dirujuk tes ini. */
export function Rujukan({ kunci, judul = "Rujukan ilmiah" }: { kunci: Kunci; judul?: string }) {
  const { data } = useData<RujukanData>("personality/rujukan.json");
  if (!data) return null;
  const { grup, nomor, total } = susun(data, kunci);
  return (
    <details id={anchor(kunci)} className="group scroll-mt-24 rounded-2xl border border-line bg-surface p-4 text-left shadow-paper">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-bold">
        <BookOpen className="size-4 text-ink" aria-hidden="true" />{judul}
        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-graphite-2">{total} sumber</span>
        <span className="ml-auto text-xs font-semibold text-graphite-2 group-open:hidden">Lihat</span>
        <span className="ml-auto hidden text-xs font-semibold text-graphite-2 group-open:inline">Tutup</span>
      </summary>
      <p className="mt-3 text-sm leading-relaxed text-graphite-2">
        Sumber yang dipakai untuk menyusun soal, cara menghitung, dan isi hasil tes ini. Sumber dikelompokkan menurut jenisnya:
        penelitian ilmiah lebih kuat daripada materi penerbit tes atau artikel praktisi.
      </p>
      {grup.map((g) => (
        <div key={g.jenis} className="mt-4">
          <p className="text-xs font-bold uppercase tracking-wide text-graphite-2">{g.jenis}</p>
          <ol className="mt-2 space-y-3">
            {g.isi.map((x) => (
              <li key={x.id} id={`${anchor(kunci)}-${x.id}`} className="flex gap-3 text-sm">
                <span className="w-6 shrink-0 text-right font-bold tabular-nums text-graphite-2">[{nomor.get(x.id)}]</span>
                <span className="min-w-0 leading-relaxed">
                  <span className="text-graphite">{x.penulis} ({x.tahun}). <i>{x.judul}</i>. {x.terbit}. </span>
                  <a href={x.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-ink hover:underline">
                    Buka<ExternalLink className="size-3" aria-hidden="true" /><span className="sr-only"> (tab baru)</span>
                  </a>
                  <span className="block text-graphite-2">Dipakai untuk: {x.dipakai}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </details>
  );
}

/** Penanda kecil "[2][5]" di tiap bagian hasil; diklik membuka panel rujukan ke sumbernya. */
export function RefTag({ kunci, ids }: { kunci: Kunci; ids: string[] }) {
  const { data } = useData<RujukanData>("personality/rujukan.json");
  if (!data) return null;
  const { nomor } = susun(data, kunci);
  const ada = ids.filter((id) => nomor.has(id));
  if (!ada.length) return null;
  const buka = (id: string) => {
    const panel = document.getElementById(anchor(kunci)) as HTMLDetailsElement | null;
    if (panel) panel.open = true;
    document.getElementById(`${anchor(kunci)}-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  return (
    <span className="ml-1 inline-flex flex-wrap items-center gap-0.5 align-middle text-xs">
      <span className="text-graphite-2">Rujukan:</span>
      {ada.map((id) => (
        <button key={id} type="button" onClick={() => buka(id)} className="rounded px-0.5 font-semibold text-ink hover:underline"
          aria-label={`Rujukan nomor ${nomor.get(id)}`}>[{nomor.get(id)}]</button>
      ))}
    </span>
  );
}
