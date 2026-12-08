import { lazy, Suspense, useMemo, useRef, useState, type ChangeEvent } from "react";
import { isPractice } from "../../lib/buildCpns";
import { applyBundle, collectBundle } from "../../lib/transfer";
import { ActivityCalendar } from "./ActivityCalendar";
import { DailyGoal } from "./DailyGoal";
import { Prediction } from "./Prediction";

// pustaka QR (pembuat & pemindai) hanya dimuat saat halaman ini dibuka
const TransferCard = lazy(() => import("./TransferCard"));
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, Download, Minus, Trash2, Upload } from "lucide-react";
import { history, trendOf, weakSubs, type Attempt, type WeakSub } from "../../lib/history";
import { categoryByKey } from "../../lib/catalog";
import { subLabel } from "../../lib/labels";
import { Button, ButtonLink } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { EmptyState } from "../../ui/States";
import { Radar } from "../../ui/Radar";
import { cx } from "../../ui/cx";
import { fmtDate, TrendChart } from "./TrendChart";

const SKD = ["TWK", "TIU", "TKP"] as const;
const SKD_TITLE = { TWK: "TWK", TIU: "TIU", TKP: "TKP" } as const;

const groupLabel = (g: string) => (SKD as readonly string[]).includes(g) ? g : g === "iq" ? "Tes IQ" : categoryByKey(g)?.label ?? g;
const practiceHref = (w: WeakSub) =>
  (SKD as readonly string[]).includes(w.section) ? `/cpns/topik?s=${w.section}&t=${w.sub}` : w.section === "iq" ? "/iq" : `/latihan/${w.section}`;

function Trend({ t }: { t: number | null }) {
  if (t == null) return <span className="text-xs text-muted">baru 1 kali</span>;
  const Icon = t > 2 ? ArrowUpRight : t < -2 ? ArrowDownRight : Minus;
  const word = t > 2 ? `naik ${t} poin` : t < -2 ? `turun ${-t} poin` : "stabil";
  return <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-graphite-2"><Icon className="size-3.5" aria-hidden="true" />{word}</span>;
}

function summaryOf(a: Attempt) {
  const parts = SKD.filter((k) => a.sections[k]).map((k) => `${k} ${a.sections[k]!.skor}`);
  return parts.length ? parts.join(" · ") : `${a.correct}/${a.total} benar`;
}

/** Halaman Perkembangan: tren skor SKD, topik terlemah, riwayat, dan cadangan. */
export function ProgressPage() {
  const [list, setList] = useState<Attempt[]>(() => history.list());
  const [askClear, setAskClear] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const groups = useMemo(() => {
    const present = new Set(list.flatMap((a) => a.subs.map((s) => s.section)));
    return [...SKD.filter((k) => present.has(k)), ...[...present].filter((g) => !(SKD as readonly string[]).includes(g)).sort()];
  }, [list]);
  const [group, setGroup] = useState<string | null>(null);
  const active = group && groups.includes(group) ? group : groups[0];
  const weak = useMemo(() => (active ? weakSubs(list, active) : []), [list, active]);
  const exams = useMemo(() => list.filter((a) => a.kind === "cpns" && !isPractice(a.mode)), [list]);

  const exportFile = () => {
    const blob = new Blob([JSON.stringify(collectBundle())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `riwayat-latihan-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const r = applyBundle(await f.text());
      setList(history.list());
      const parts = [r.attempts && `${r.attempts} hasil latihan`, r.review && `${r.review} soal antrean ulang`, r.bookmarks && `${r.bookmarks} favorit`].filter(Boolean);
      setMsg(parts.length ? `Ditambahkan dari cadangan: ${parts.join(", ")}.` : "Semua isi cadangan sudah ada di perangkat ini.");
    } catch {
      setMsg("Berkas itu bukan cadangan riwayat dari aplikasi ini.");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const backup = (
    <Card className="space-y-3 p-5">
      <h2 className="font-bold">Cadangan riwayat</h2>
      <p className="text-sm text-graphite-2">Riwayat, antrean ulang, dan favorit hanya tersimpan di browser perangkat ini. Unduh cadangan sebagai berkas untuk disimpan atau dipindahkan.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={exportFile} disabled={!list.length}><Download className="size-4" aria-hidden="true" />Unduh cadangan</Button>
        <label className={cx("inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold hover:bg-surface-2 focus-within:ring-2 focus-within:ring-blue")}>
          <Upload className="size-4" aria-hidden="true" />Impor cadangan
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={importFile} />
        </label>
        {list.length > 0 && !askClear && (
          <Button variant="ghost" onClick={() => setAskClear(true)}><Trash2 className="size-4" aria-hidden="true" />Hapus riwayat</Button>
        )}
      </div>
      {askClear && (
        <div className="flex flex-col gap-2 rounded-xl bg-bad-soft p-3 text-sm sm:flex-row sm:items-center">
          <span className="flex-1">Hapus {list.length} hasil latihan dari perangkat ini? Tidak bisa dibatalkan, kecuali kamu punya cadangan.</span>
          <Button variant="secondary" onClick={() => setAskClear(false)}>Batal</Button>
          <Button variant="ink" onClick={() => { history.clear(); setList([]); setAskClear(false); setMsg(null); }}>Ya, hapus</Button>
        </div>
      )}
      {msg && <p role="status" className="text-sm font-semibold text-graphite">{msg}</p>}
    </Card>
  );
  const transfer = (
    <Suspense fallback={null}>
      <TransferCard onImported={() => setList(history.list())} />
    </Suspense>
  );

  if (!list.length) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <h1 className="text-3xl font-extrabold tracking-tight">Perkembangan</h1>
        </header>
        <EmptyState title="Belum ada hasil latihan" body="Setiap latihan yang kamu selesaikan akan tercatat di sini, lengkap dengan topik yang masih lemah."
          action={<ButtonLink to="/cpns">Mulai latihan CPNS</ButtonLink>} />
        <DailyGoal list={list} />
        {transfer}
        {backup}
      </div>
    );
  }

  const shown = showAll ? list : list.slice(0, 10);
  const totalMin = Math.round(list.reduce((a, x) => a + x.durationSec, 0) / 60);
  const charts = SKD.map((k) => [k, trendOf(exams, k)] as const).filter(([, pts]) => pts.length > 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Perkembangan</h1>
        <p className="mt-2 text-graphite-2">Semua hasil latihan di perangkat ini: apakah skormu naik, dan topik mana yang perlu dilatih lagi.</p>
      </header>
      <Link to="/akun/rapor" className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 font-semibold hover:bg-surface-2"><span>📊 Rapor &amp; Perkembangan gabungan<span className="block text-sm font-normal text-graphite-2">Ibadah, belajar &amp; keuangan pekan ini dibanding pekan lalu</span></span><span aria-hidden="true">›</span></Link>

      <div className="grid grid-cols-3 gap-3">
        {[["Latihan selesai", list.length.toLocaleString("id-ID")], ["Simulasi CPNS", exams.length.toLocaleString("id-ID")], ["Total waktu", `${totalMin.toLocaleString("id-ID")} mnt`]].map(([k, v]) => (
          <Card key={k} className="p-4">
            <p className="text-xs font-semibold text-graphite-2 sm:text-sm">{k}</p>
            <p className="mt-1 whitespace-nowrap text-xl font-extrabold tabular-nums sm:text-3xl">{v}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <DailyGoal list={list} />
        <ActivityCalendar list={list} />
      </div>

      {charts.length > 0 && (
        <section aria-labelledby="tren" className="space-y-3">
          <div>
            <h2 id="tren" className="text-xl font-bold">Skor simulasi dari waktu ke waktu</h2>
            <p className="text-sm text-graphite-2">Garis putus-putus = ambang batas. Paket yang jumlah soalnya berbeda diskalakan ke skor penuh.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {charts.map(([k, pts]) => <TrendChart key={k} label={SKD_TITLE[k]} points={pts} />)}
          </div>
        </section>
      )}

      <Prediction exams={exams} />

      {groups.length > 0 && (
        <section aria-labelledby="lemah" className="space-y-3">
          <div>
            <h2 id="lemah" className="text-xl font-bold">Topik yang perlu dilatih</h2>
            <p className="text-sm text-graphite-2">Gabungan semua percobaan, dari yang paling lemah. Tren membandingkan separuh percobaan terbaru dengan separuh terlama.</p>
          </div>
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="Pilih bagian">
            {groups.map((g) => (
              <button key={g} type="button" aria-pressed={active === g} onClick={() => setGroup(g)}
                className={cx("shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                  active === g ? "border-graphite bg-graphite text-paper" : "border-line bg-surface text-graphite-2 hover:bg-surface-2")}>
                {groupLabel(g)}
              </button>
            ))}
          </div>
          <div className={cx("grid gap-3", weak.length >= 3 && "lg:grid-cols-[minmax(0,26rem)_1fr]")}>
          {weak.length >= 3 && (
            <Card className="p-4">
              <Radar title={`Kekuatan ${groupLabel(active!)} (gabungan)`} axes={weak.map((w) => ({ key: w.sub, label: subLabel(w.sub) }))}
                series={[{ name: "Semua percobaan", values: Object.fromEntries(weak.map((w) => [w.sub, w.percent])) }]} />
            </Card>
          )}
          <Card className="p-2 sm:p-3">
            <ul>
              {weak.map((w) => (
                <li key={w.sub} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-xl p-3 sm:grid-cols-[minmax(0,15rem)_1fr_auto_auto]">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{subLabel(w.sub)}</p>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">{w.attempts}× dikerjakan <Trend t={w.trend} /></p>
                  </div>
                  <span className="text-right text-lg font-extrabold tabular-nums sm:order-3">{w.percent}%</span>
                  <span className="col-span-2 h-2.5 overflow-hidden rounded-full bg-surface-2 sm:order-2 sm:col-span-1" aria-hidden="true">
                    <span className="block h-full rounded-full" style={{ width: `${w.percent}%`, background: w.percent >= 70 ? "var(--good)" : w.percent >= 50 ? "var(--doubt)" : "var(--bad)" }} />
                  </span>
                  <Link to={practiceHref(w)} aria-label={`Latih ${subLabel(w.sub)}`}
                    className="col-span-2 justify-self-start rounded-lg px-2 py-1 text-sm font-semibold text-blue hover:bg-blue-soft sm:order-4 sm:col-span-1">
                    Latih →
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          </div>
        </section>
      )}

      <section aria-labelledby="riwayat" className="space-y-3">
        <h2 id="riwayat" className="text-xl font-bold">Riwayat latihan</h2>
        <Card className="divide-y divide-line">
          <ul className="divide-y divide-line">
            {shown.map((a) => (
              <li key={a.id} className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{a.title}</p>
                  <p className="text-sm text-graphite-2">{fmtDate(a.at)} · {Math.max(1, Math.round(a.durationSec / 60))} mnt · {summaryOf(a)}</p>
                </div>
                <span className="text-lg font-extrabold tabular-nums">{a.percent}%</span>
              </li>
            ))}
          </ul>
          {list.length > 10 && (
            <div className="p-2 text-center">
              <Button variant="ghost" onClick={() => setShowAll((v) => !v)}>{showAll ? "Tampilkan lebih sedikit" : `Tampilkan semua (${list.length})`}</Button>
            </div>
          )}
        </Card>
      </section>

      {transfer}
      {backup}
    </div>
  );
}
