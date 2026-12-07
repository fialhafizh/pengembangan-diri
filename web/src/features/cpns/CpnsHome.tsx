import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, ChevronRight, Clock3, Layers, RotateCcw } from "lucide-react";
import { examStore, startExam, type ExamSession, type TimedMode } from "../../lib/buildCpns";
import { SmartPractice } from "./SmartPractice";
import { seen } from "../../lib/seen";
import { Button, ButtonLink } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { ErrorState, Loading } from "../../ui/States";
import { useCpnsBanks } from "./useCpnsBanks";

const MODES: { mode: TimedMode; title: string; detail: string; minutes: number; main?: boolean }[] = [
  { mode: "skd", title: "Simulasi SKD lengkap", detail: "110 soal: 30 TWK + 35 TIU + 45 TKP, seperti ujian sungguhan", minutes: 100, main: true },
  { mode: "twk", title: "TWK saja", detail: "30 soal wawasan kebangsaan", minutes: 30 },
  { mode: "tiu", title: "TIU saja", detail: "35 soal intelegensia umum", minutes: 35 },
  { mode: "tkp", title: "TKP saja", detail: "45 soal karakteristik pribadi, bobot 1–5", minutes: 40 },
];

/** Beranda CPNS: pilih mode ujian, latihan per topik, lanjutkan sesi. */
export function CpnsHome() {
  const navigate = useNavigate();
  const { banks, error, retry } = useCpnsBanks();
  const saved = examStore.load();
  const [askReset, setAskReset] = useState(false);
  const [seenCount, setSeenCount] = useState(() => seen.count());
  const [full, setFull] = useState(false);

  /** Simpan sesi lalu buka layar ujian; beri tahu bila penyimpanan penuh. */
  const launch = (s: ExamSession) => {
    if (!examStore.save(s)) { setFull(true); return; }
    navigate("/cpns/ujian");
  };
  const begin = (mode: TimedMode) => { if (banks) launch(startExam(mode, banks)); };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Latihan CPNS</h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-graphite-2">
          Format seperti ujian CAT: satu soal per layar, pindah nomor bebas, tandai ragu-ragu, dan waktu berjalan terus walau halaman dimuat ulang.
          TWK dan TIU: benar 5, salah atau kosong 0. TKP: setiap opsi bernilai 1–5, kosong 0.
        </p>
      </header>

      {saved && !saved.finished && (
        <Card className="flex flex-col gap-3 border-l-4 border-l-doubt p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold">Ada sesi yang belum selesai</p>
            <p className="text-sm text-graphite-2">{saved.title}: {saved.answers.filter((a) => a != null).length} dari {saved.questions.length} soal terjawab</p>
          </div>
          <ButtonLink to="/cpns/ujian">Lanjutkan sesi</ButtonLink>
        </Card>
      )}
      {saved?.finished && (
        <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-semibold">Hasil terakhir: {saved.title}</p>
          <ButtonLink to="/cpns/hasil" variant="secondary">Lihat hasil & pembahasan</ButtonLink>
        </Card>
      )}

      {full && (
        <div role="alert" className="flex flex-col gap-2 rounded-2xl bg-bad-soft p-4 text-sm text-bad sm:flex-row sm:items-center">
          <span className="flex-1 font-semibold">Penyimpanan perangkat penuh, sesi tidak bisa dimulai. Hapus riwayat soal yang pernah muncul untuk mengosongkan ruang, lalu coba lagi.</span>
          <Button variant="secondary" onClick={() => { seen.clear(); setSeenCount(0); setFull(false); }}>Hapus riwayat soal</Button>
        </div>
      )}

      {error ? <ErrorState onRetry={retry} /> : !banks ? <Loading /> : (
        <>
          <section aria-labelledby="mode-ujian" className="grid gap-3 sm:grid-cols-3">
            <h2 id="mode-ujian" className="sr-only">Mode ujian</h2>
            {MODES.map((m) => (
              <Card key={m.mode} className={`flex flex-col p-5 ${m.main ? "border-l-4 border-l-ink sm:col-span-3 md:flex-row md:items-center md:justify-between" : ""}`}>
                <div className={m.main ? undefined : "flex-1"}>
                  <h3 className={m.main ? "text-xl font-extrabold" : "text-lg font-bold"}>{m.title}</h3>
                  <p className="mt-1 text-graphite-2">{m.detail}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-graphite-2"><Clock3 className="size-4" aria-hidden="true" />{m.minutes} menit</p>
                </div>
                <Button className={m.main ? "mt-4 md:mt-0" : "mt-4"} variant={m.main ? "ink" : "secondary"} size={m.main ? "lg" : "md"} onClick={() => begin(m.mode)}>
                  Mulai {m.mode === "skd" ? "simulasi" : m.mode.toUpperCase()}
                </Button>
              </Card>
            ))}
          </section>

          <SmartPractice banks={banks} onStart={launch} />

          <div className="grid gap-3 md:grid-cols-2">
            <Link to="/cpns/topik" className="group">
              <Card className="flex h-full items-center gap-4 p-5 transition-colors group-hover:border-ink/50">
                <Layers className="size-6 shrink-0 text-ink" aria-hidden="true" />
                <div className="flex-1">
                  <p className="font-bold">Latihan per topik</p>
                  <p className="text-sm text-graphite-2">15 soal satu topik, pembahasan langsung terbuka</p>
                </div>
                <ChevronRight className="size-5 text-muted" aria-hidden="true" />
              </Card>
            </Link>
            <Link to="/cpns/materi" className="group">
              <Card className="flex h-full items-center gap-4 p-5 transition-colors group-hover:border-ink/50">
                <BookOpen className="size-6 shrink-0 text-ink" aria-hidden="true" />
                <div className="flex-1">
                  <p className="font-bold">Ringkasan materi</p>
                  <p className="text-sm text-graphite-2">Baca dulu sebelum mencoba simulasi</p>
                </div>
                <ChevronRight className="size-5 text-muted" aria-hidden="true" />
              </Card>
            </Link>
          </div>
        </>
      )}

      <div className="rounded-2xl border border-dashed border-line p-4 text-sm text-graphite-2">
        {askReset ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <span className="flex-1">Hapus riwayat {seenCount} soal? Soal lama bisa muncul lagi.</span>
            <Button variant="secondary" onClick={() => setAskReset(false)}>Batal</Button>
            <Button variant="ink" onClick={() => { seen.clear(); setSeenCount(0); setAskReset(false); }}>Ya, hapus riwayat</Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <span className="flex-1">Soal yang sudah pernah muncul ({seenCount}) disimpan di perangkat ini supaya latihan berikutnya memunculkan soal baru.</span>
            <Button variant="ghost" onClick={() => setAskReset(true)} disabled={!seenCount}><RotateCcw className="size-4" aria-hidden="true" />Reset riwayat soal</Button>
          </div>
        )}
      </div>
    </div>
  );
}
