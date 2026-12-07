import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { bookmarks, type Bookmark } from "../../lib/bookmarks";
import { examStore, startPractice } from "../../lib/buildCpns";
import { useData } from "../../lib/data";
import { matchMateri } from "../../lib/grade";
import { shuffle } from "../../lib/rng";
import type { MateriCard } from "../../types";
import { Button, ButtonLink } from "../../ui/Button";
import { EmptyState } from "../../ui/States";
import { cx } from "../../ui/cx";
import { Pembahasan } from "./Pembahasan";

/** Daftar soal favorit beserta pembahasan, bisa disaring per bagian dan dilatih ulang. */
export function Favorit() {
  const navigate = useNavigate();
  const [list, setList] = useState<Bookmark[]>(() => bookmarks.list());
  useEffect(() => bookmarks.subscribe(() => setList(bookmarks.list())), []);
  const { data } = useData<{ cards: MateriCard[] }>("cpns/materi.json");
  const sections = useMemo(() => [...new Set(list.map((b) => b.section))].sort(), [list]);
  const [sec, setSec] = useState<string>("semua");
  const shown = list.filter((b) => sec === "semua" || b.section === sec);
  const [err, setErr] = useState(false);

  const practice = () => {
    const s = startPractice("favorit", shuffle(shown.map((b) => b.q)).slice(0, 30), "Latihan soal favorit");
    if (!examStore.save(s)) { setErr(true); return; }
    navigate("/cpns/ujian");
  };

  if (!list.length) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState title="Belum ada soal favorit" body="Saat latihan atau membaca pembahasan, tekan ikon penanda untuk menyimpan soal penting ke sini."
          action={<ButtonLink to="/cpns">Mulai latihan</ButtonLink>} />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Soal favorit</h1>
          <p className="mt-1 text-graphite-2">{list.length} soal tersimpan di perangkat ini, lengkap dengan pembahasannya.</p>
        </div>
        <Button onClick={practice}>Latih {Math.min(shown.length, 30)} soal ini</Button>
      </header>
      {err && <p role="alert" className="rounded-xl bg-bad-soft p-3 text-sm font-semibold text-bad">Penyimpanan perangkat penuh, sesi tidak bisa dimulai. Hapus riwayat soal di halaman CPNS lalu coba lagi.</p>}
      {sections.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Saring bagian">
          {["semua", ...sections].map((k) => (
            <button key={k} type="button" aria-pressed={sec === k} onClick={() => setSec(k)}
              className={cx("rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                sec === k ? "border-graphite bg-graphite text-paper" : "border-line bg-surface text-graphite-2 hover:bg-surface-2")}>
              {k === "semua" ? "Semua" : k} ({k === "semua" ? list.length : list.filter((b) => b.section === k).length})
            </button>
          ))}
        </div>
      )}
      <div className="space-y-3">
        {shown.map((b, i) => <Pembahasan key={b.id} q={b.q} no={i + 1} answer={null} ragu={false} plain cards={matchMateri(b.q, data?.cards ?? [])} />)}
      </div>
    </div>
  );
}
