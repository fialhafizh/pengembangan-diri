import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Crosshair, Repeat } from "lucide-react";
import { buildFocus, questionIndex, startPractice, type CpnsBanks, type ExamSession, type Section } from "../../lib/buildCpns";
import { bookmarks } from "../../lib/bookmarks";
import { history, weakSubs } from "../../lib/history";
import { subLabel } from "../../lib/labels";
import { review } from "../../lib/review";
import { shuffle } from "../../lib/rng";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";

const REVIEW_SIZE = 20;
const fmtDay = (ts: number) => new Date(ts).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" });

/** 3 subtopik CPNS terlemah dari riwayat (minimal pernah dikerjakan). */
export function weakestTopics(n = 3): { section: Section; sub: string; percent: number }[] {
  const list = history.list();
  return (["TWK", "TIU", "TKP"] as Section[])
    .flatMap((sec) => weakSubs(list, sec).map((w) => ({ section: sec, sub: w.sub, percent: w.percent })))
    .sort((a, b) => a.percent - b.percent)
    .slice(0, n);
}

/** Tiga cara latihan yang dipersonalisasi: ulang soal salah, kelemahanku, favorit. */
export function SmartPractice({ banks, onStart }: { banks: CpnsBanks; onStart: (s: ExamSession) => void }) {
  const index = useMemo(() => questionIndex(banks), [banks]);
  const queue = useMemo(() => { review.prune((id) => index.has(id)); return review.list(); }, [index]);
  const now = Date.now();
  const due = queue.filter((x) => x.due <= now);
  const weak = useMemo(() => weakestTopics(), []);
  const favs = useMemo(() => bookmarks.list(), []);

  const startReview = (early: boolean) => {
    const pick = (early ? queue : due).slice(0, REVIEW_SIZE).map((x) => index.get(x.id)!).filter(Boolean);
    onStart(startPractice("ulang", shuffle(pick), early ? "Ulang soal (lebih awal)" : "Ulang soal salah & ragu"));
  };
  const startFocus = () => onStart(startPractice("fokus", buildFocus(weak, banks, 5), "Latih kelemahanku"));
  const startFav = () => onStart(startPractice("favorit", shuffle(favs.map((b) => b.q)).slice(0, 30), "Latihan soal favorit"));

  return (
    <section aria-labelledby="pintar" className="space-y-3">
      <div>
        <h2 id="pintar" className="text-xl font-bold">Latihan pintar</h2>
        <p className="text-sm text-graphite-2">Disusun dari hasil latihanmu sendiri, supaya waktu belajar dipakai untuk bagian yang paling perlu.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Card className="flex flex-col p-5">
          <Repeat className="size-6 text-ink" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold">Ulang soal salah</h3>
          <p className="mt-1 flex-1 text-sm text-graphite-2">
            {queue.length === 0 ? "Belum ada. Soal yang salah atau ragu-ragu akan masuk ke sini otomatis."
              : due.length ? `${due.length} soal siap diulang hari ini. Benar 3 kali berturut-turut = dikuasai.`
                : `Semua sudah diulang. Jadwal berikutnya ${fmtDay(queue[0].due)}.`}
          </p>
          <p className="mt-2 text-xs text-muted">{queue.length} di antrean · {review.mastered()} dikuasai</p>
          {due.length > 0 ? <Button className="mt-4" onClick={() => startReview(false)}>Ulang {Math.min(due.length, REVIEW_SIZE)} soal</Button>
            : <Button className="mt-4" variant="secondary" disabled={!queue.length} onClick={() => startReview(true)}>Ulang lebih awal</Button>}
        </Card>

        <Card className="flex flex-col p-5">
          <Crosshair className="size-6 text-ink" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold">Latih kelemahanku</h3>
          {weak.length ? (
            <ul className="mt-1 flex-1 space-y-1 text-sm text-graphite-2">
              {weak.map((w) => <li key={w.section + w.sub} className="flex justify-between gap-2"><span><b className="text-graphite">{w.section}</b> {subLabel(w.sub)}</span><span className="tabular-nums">{w.percent}%</span></li>)}
            </ul>
          ) : <p className="mt-1 flex-1 text-sm text-graphite-2">Selesaikan satu simulasi dulu, lalu paket ini otomatis berisi 3 topik terlemahmu.</p>}
          <Button className="mt-4" disabled={!weak.length} onClick={startFocus}>Mulai {weak.length * 5 || 15} soal</Button>
        </Card>

        <Card className="flex flex-col p-5">
          <Bookmark className="size-6 text-ink" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold">Soal favorit</h3>
          <p className="mt-1 flex-1 text-sm text-graphite-2">
            {favs.length ? `${favs.length} soal tersimpan. Baca ulang pembahasannya atau latih lagi.` : "Tekan ikon penanda di soal atau pembahasan untuk menyimpannya di sini."}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link to="/cpns/favorit" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-surface px-3 text-sm font-semibold hover:bg-surface-2">Lihat</Link>
            <Button variant="secondary" disabled={!favs.length} onClick={startFav}>Latih</Button>
          </div>
        </Card>
      </div>
    </section>
  );
}
