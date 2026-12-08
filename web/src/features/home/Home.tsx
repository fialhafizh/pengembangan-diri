import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { CATEGORIES, SPECIAL } from "../../lib/catalog";
import { useData } from "../../lib/data";
import type { Manifest } from "../../types";
import { ButtonLink } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { ErrorState } from "../../ui/States";
import { LjkSheet } from "./LjkSheet";
import { history } from "../../lib/history";
import { DailyGoal } from "../progress/DailyGoal";
import { IklanIbadah } from "../common/IklanIbadah";

const fmt = (n: number) => n.toLocaleString("id-ID");

export function Home() {
  const { data: manifest, error, retry } = useData<Manifest>("manifest.json");
  const counts = manifest?.counts ?? {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const [list] = useState(() => history.list());
  const twk = counts["cpns/twk.json"];
  const tiu = counts["cpns/tiu.json"];
  const tkp = counts["cpns/tkp.json"];

  return (
    <div className="space-y-12 sm:space-y-16">
      <section className="grid items-center gap-8 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 className="text-[2rem] leading-[1.1] font-extrabold tracking-tight text-balance sm:text-5xl">
            Latihan tes potensi dan CPNS, langsung dari browser.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-graphite-2 sm:text-lg">
            Gratis. Soal yang sudah pernah kamu kerjakan dicatat di akunmu, jadi latihan berikutnya selalu memunculkan soal baru lebih dulu, di perangkat mana pun.
          </p>
          {/* tinggi tetap supaya angka yang dimuat belakangan tidak menggeser tata letak */}
          <p className="mt-3 h-6 font-semibold text-ink" aria-live="polite">{total ? `${fmt(total)} soal, semuanya dengan pembahasan` : ""}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <ButtonLink to="/cpns" size="lg">Mulai simulasi SKD</ButtonLink>
            <a href="#bidang" onClick={(e) => { e.preventDefault(); document.getElementById("bidang")?.scrollIntoView({ behavior: "smooth" }); }}
              className="inline-flex min-h-13 items-center rounded-xl border border-line bg-surface px-6 font-semibold hover:bg-surface-2">
              Pilih bidang latihan
            </a>
          </div>
        </div>
        <LjkSheet />
      </section>

      {error && <ErrorState onRetry={retry} />}

      {list.length > 0 && <section aria-label="Target harian"><DailyGoal list={list} compact /></section>}

      <section aria-labelledby="skd-title">
        <Card className="relative overflow-hidden border-ink/40 p-6 sm:p-8">
          <div className="absolute inset-y-0 left-0 w-1.5 bg-ink" aria-hidden="true" />
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <h2 id="skd-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Simulasi SKD CPNS</h2>
              <p className="mt-2 max-w-2xl leading-relaxed text-graphite-2">
                110 soal (30 TWK, 35 TIU, 45 TKP) dalam 100 menit, dengan tampilan seperti ujian CAT: pindah nomor bebas, tandai ragu-ragu, dan peringatan sisa waktu.
                Setelah selesai, setiap opsi dibahas: kenapa benar, kenapa salah, dan cara mengingatnya.
              </p>
              <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
                <div><dt className="text-sm text-muted">Bank soal TWK</dt><dd className="text-xl font-bold tabular-nums">{twk ? fmt(twk) : "–"}</dd></div>
                <div><dt className="text-sm text-muted">Bank soal TIU</dt><dd className="text-xl font-bold tabular-nums">{tiu ? fmt(tiu) : "–"}</dd></div>
                <div><dt className="text-sm text-muted">Bank soal TKP</dt><dd className="text-xl font-bold tabular-nums">{tkp ? fmt(tkp) : "–"}</dd></div>
                <div><dt className="text-sm text-muted">Ambang batas</dt><dd className="text-xl font-bold">TWK 65 · TIU 80 · TKP 166</dd></div>
              </dl>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
              <ButtonLink to="/cpns" variant="ink" size="lg">Buka Latihan CPNS</ButtonLink>
              <ButtonLink to="/cpns/materi" variant="secondary" size="lg">Baca ringkasan materi</ButtonLink>
            </div>
          </div>
        </Card>
      </section>

      <section id="bidang" aria-labelledby="bidang-title" className="scroll-mt-24">
        <h2 id="bidang-title" className="text-xl font-extrabold tracking-tight sm:text-2xl">Latihan per bidang</h2>
        <p className="mt-1 text-graphite-2">30 soal campuran mudah sampai sulit. Pembahasan muncul setelah setiap jawaban.</p>
        <ul className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map(({ key, label, desc, icon: Icon, hue, file }) => (
            <li key={key}>
              <Link to={`/latihan/${key}`} className="group flex h-full items-start gap-4 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-graphite/30">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: `${hue}1f`, color: hue }}>
                  <Icon className="size-5.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-bold">{label}</span>
                    {counts[file] ? <span className="shrink-0 text-xs text-muted tabular-nums">{fmt(counts[file])} soal</span> : null}
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug text-graphite-2">{desc}</span>
                </span>
                <ChevronRight className="mt-3 size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="diri-title">
        <h2 id="diri-title" className="text-xl font-extrabold tracking-tight sm:text-2xl">Kenali dirimu</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {([["/iq", SPECIAL.iq], ["/disc", SPECIAL.disc], ["/mbti", SPECIAL.mbti]] as const).map(([to, m]) => (
            <Link key={to} to={to} className="group rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-graphite/30">
              <m.icon className="size-6 text-ink" aria-hidden="true" />
              <p className="mt-3 text-lg font-bold">{m.label}</p>
              <p className="mt-1 text-sm leading-relaxed text-graphite-2">{m.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <section aria-label="Aplikasi lain"><IklanIbadah /></section>
    </div>
  );
}
