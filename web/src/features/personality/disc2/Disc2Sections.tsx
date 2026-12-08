import { AlertTriangle, BarChart3, CheckCircle2, Compass, ShieldAlert, Target } from "lucide-react";
import { TRAITS, type Trait } from "../../../lib/personality";
import type { Disc2Data, Disc2Hasil } from "../../../lib/disc2";
import { cx } from "../../../ui/cx";
import { Section } from "../mbti/Sections";
import { RefTag } from "../Rujukan";

type Skor = Record<Trait, number>;
const NAMA: Record<Trait, string> = { D: "Dominance", I: "Influence", S: "Steadiness", C: "Conscientiousness" };

function Batang({ judul, sub, skor }: { judul: string; sub: string; skor: Skor }) {
  const maks = Math.max(50, ...TRAITS.map((t) => skor[t]));
  return (
    <figure className="rounded-2xl border border-line bg-surface p-4 shadow-paper">
      <figcaption><b className="block">{judul}</b><span className="text-xs text-graphite-2">{sub}</span></figcaption>
      <div className="relative mt-3 flex h-36 items-end justify-around gap-2" role="img"
        aria-label={`${judul}: ${TRAITS.map((t) => `${t} ${skor[t]}%`).join(", ")}`}>
        <div className="absolute inset-x-0 border-t border-dashed border-graphite-2/40" style={{ bottom: `${(25 / maks) * 100}%` }} aria-hidden="true" />
        {TRAITS.map((t) => (
          <div key={t} className="flex h-full w-8 flex-col items-center justify-end">
            <span className="mb-1 text-xs font-bold tabular-nums">{skor[t]}</span>
            <div className="w-full rounded-t-md bg-[var(--acc)]" style={{ height: `${(skor[t] / maks) * 100}%`, opacity: skor[t] >= 25 ? 1 : 0.45 }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-around text-xs font-bold text-graphite-2" aria-hidden="true">{TRAITS.map((t) => <span key={t} className="w-8 text-center">{t}</span>)}</div>
    </figure>
  );
}

export function GrafikTiga({ h }: { h: Disc2Hasil }) {
  const kat = h.selisih < 10 ? "kecil" : h.selisih < 20 ? "sedang" : "besar";
  const daftar = (ts: Trait[]) => ts.map((t) => `${t} (${NAMA[t]})`).join(", ");
  return (
    <Section id="tiga-grafik" icon={BarChart3} title="Tiga grafik DISC" sub="Garis putus-putus = rata-rata 25%. Batang di atasnya berarti gaya itu menonjol.">
      <p className="mb-3 text-sm text-graphite-2">
        Grafik I dari pilihan "paling mirip", grafik II dari kebalikan pilihan "paling tidak mirip", dan grafik III gabungan keduanya.
        <RefTag kunci="disc" ids={["peoplekeys", "actioncoach", "disc_form"]} />
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Batang judul="I · Yang kamu tampilkan" sub="Gaya yang kamu pakai di lingkungan kerja" skor={h.grafik.tampil} />
        <Batang judul="II · Gaya alamimu" sub="Cenderung muncul saat lelah atau tertekan" skor={h.grafik.alami} />
        <Batang judul="III · Gambaran dirimu" sub="Gabungan; dipakai untuk peta gaya" skor={h.grafik.diri} />
      </div>
      <div className="mt-3 rounded-2xl bg-surface-2 p-4 text-sm leading-relaxed text-graphite">
        <b>Penyesuaian diri: {kat}</b> (selisih grafik I dan II {h.selisih} poin).{" "}
        {kat === "kecil" ? "Cara kerjamu sehari-hari dekat dengan gaya alamimu, jadi bekerja terasa wajar dan tidak menguras energi."
          : kat === "sedang" ? "Kamu sedikit menyesuaikan diri dengan tuntutan lingkungan. Ini wajar dan sehat selama ada waktu untuk menjadi diri sendiri."
          : "Kamu banyak menyesuaikan diri dengan tuntutan lingkungan. Bila berlangsung lama, ini bisa melelahkan; perhatikan tanda jenuh."}
        {h.naik.length > 0 && <> Di lingkungan kerja kamu <b>menaikkan</b> {daftar(h.naik)}.</>}
        {h.turun.length > 0 && <> Kamu <b>meredam</b> {daftar(h.turun)}.</>}
      </div>
    </Section>
  );
}

const TITIK = { D: [-1, 1], I: [1, 1], S: [1, -1], C: [-1, -1] } as const;
const SEKTOR = ["IS", "I", "ID", "DI", "D", "DC", "CD", "C", "CS", "SC", "S", "SI"];
const tampilKode = (k: string) => (k.length === 2 ? k[0] + k[1].toLowerCase() : k);

export function Peta12({ h, data }: { h: Disc2Hasil; data: Disc2Data }) {
  // Jarak maksimum dari pusat = 50√2 (satu gaya selalu "paling", lawannya selalu "kurang"); titik dijaga di dalam lingkaran.
  const R = 100, skala = (R * 0.7) / (50 * Math.SQRT2);
  const x = h.sumbu.orang * skala, y = h.sumbu.cepat * skala;
  const g = data.gaya12[h.kode];
  return (
    <Section id="peta12" icon={Compass} title="Posisimu di peta 12 gaya" sub="Atas = cepat dan aktif, bawah = hati-hati. Kiri = fokus tugas, kanan = fokus orang.">
      <div className="grid items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-paper sm:grid-cols-[minmax(0,280px)_1fr] sm:p-6">
        <svg viewBox="-130 -130 260 260" role="img" aria-label={`Peta 12 gaya DISC, posisimu di ${tampilKode(h.kode)}`} className="mx-auto w-full max-w-[280px]">
          <circle r={R} fill="var(--surface-2)" stroke="var(--line)" />
          {SEKTOR.map((k, i) => {
            const a = (i * 30 * Math.PI) / 180, b = ((i * 30 + 15) * Math.PI) / 180;
            return (
              <g key={k}>
                <line x1={0} y1={0} x2={R * Math.cos(a)} y2={-R * Math.sin(a)} stroke="var(--line)" />
                <text x={88 * Math.cos(b)} y={-88 * Math.sin(b)} textAnchor="middle" dominantBaseline="middle" fontSize="10"
                  fontWeight={k === h.kode ? 800 : 500} fill={k === h.kode ? "var(--acc)" : "var(--graphite-2)"}>{tampilKode(k)}</text>
              </g>
            );
          })}
          {TRAITS.map((t) => <text key={t} x={TITIK[t][0] * 104} y={-TITIK[t][1] * 104} textAnchor="middle" dominantBaseline="middle" fontSize="16" fontWeight={900} fill="var(--graphite)">{t}</text>)}
          <circle r={R * 0.2} fill="none" stroke="var(--line)" strokeDasharray="3 3" />
          <circle cx={x} cy={-y} r={8} fill="var(--acc)" stroke="var(--surface)" strokeWidth={3} />
        </svg>
        <div>
          <p className="text-4xl font-black text-[var(--acc)]">{tampilKode(h.kode)}</p>
          <p className="mt-1 text-xl font-extrabold">{g?.judul}</p>
          <p className="mt-1 leading-relaxed text-graphite-2">{g?.desc}</p>
          <p className="mt-3 text-sm leading-relaxed text-graphite">
            {h.intensitas === "kuat" ? "Titikmu jauh dari pusat: gaya ini sangat jelas terlihat pada dirimu."
              : h.intensitas === "sedang" ? "Titikmu cukup jauh dari pusat: gaya ini terlihat jelas, tetapi kamu masih mudah memahami gaya lain."
              : "Titikmu dekat pusat: keempat gaya cukup seimbang, jadi kamu mudah berganti gaya sesuai situasi."}
          </p>
          <p className="mt-2 text-xs text-graphite-2">Dasar: dua sumbu Marston dan model melingkar 12 gaya.<RefTag kunci="disc" ids={["marston1928", "ed_how", "ed_12"]} /></p>
        </div>
      </div>
    </Section>
  );
}

export function Prioritas({ h, data }: { h: Disc2Hasil; data: Disc2Data }) {
  const top = h.prioritas.slice(0, 3);
  return (
    <Section id="prioritas" icon={Target} title="Tiga hal yang paling kamu utamakan" sub="Dua orang dengan gaya sama bisa berbeda prioritas; bagian ini membedakannya.">
      <div className="grid gap-3 sm:grid-cols-3">
        {top.map((p, i) => (
          <div key={p.id} className="rounded-2xl border border-[var(--acc-line)] bg-[var(--acc-soft)] p-4">
            <p className="text-xs font-bold text-[var(--acc)]">#{i + 1} · gaya {data.prioritas[p.id].gaya}</p>
            <p className="mt-1 text-lg font-extrabold">{data.prioritas[p.id].nama}</p>
            <p className="mt-1 text-sm text-graphite-2">{data.prioritas[p.id].desc}</p>
          </div>
        ))}
      </div>
      <ul className="mt-3 grid gap-1.5 sm:grid-cols-2" aria-label="Skor kedelapan prioritas">
        {h.prioritas.map((p) => (
          <li key={p.id} className="flex items-center gap-2 text-sm">
            <span className="w-24 shrink-0 text-graphite-2">{data.prioritas[p.id].nama}</span>
            <span className="relative h-2.5 flex-1 rounded-full bg-surface-2">
              <span className="absolute inset-y-0 left-1/2 w-px bg-graphite-2/40" aria-hidden="true" />
              <span className={cx("absolute inset-y-0 rounded-full", p.skor >= 0 ? "left-1/2 bg-[var(--acc)]" : "right-1/2 bg-graphite-2/50")}
                style={{ width: `${(Math.abs(p.skor) / 3) * 50}%` }} />
            </span>
            <span className="w-6 text-right font-bold tabular-nums">{p.skor > 0 ? `+${p.skor}` : p.skor}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-graphite-2">Skor −3 sampai +3 dari enam kelompok prioritas.<RefTag kunci="disc" ids={["ed_priorities", "ed_workplace"]} /></p>
    </Section>
  );
}

export function SisiGelap({ h, data, gayaUtama }: { h: Disc2Hasil; data: Disc2Data; gayaUtama: Trait }) {
  const t = h.gelapUrut[0];
  const k = data.tekanan[t];
  const tingkat: [string, string][] = [["Normal", k.tanda.normal], ["Sedang", k.tanda.sedang], ["Ekstrem", k.tanda.ekstrem]];
  return (
    <Section id="sisi-gelap" icon={ShieldAlert} title="Saat tertekan: sisi gelapmu" sub="Kekuatan yang dipakai berlebihan bisa berbalik menjadi penghambat.">
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-paper sm:p-6">
        <p className="leading-relaxed text-graphite">
          Dari delapan situasi tekanan, sisi yang paling sering kamu akui adalah <b>{t} ({NAMA[t]})</b>, dengan kecenderungan <b>{h.gelapKuat}</b>.
          {t !== gayaUtama && <> Menariknya, ini berbeda dari gaya utamamu ({gayaUtama}): saat tertekan kamu bisa tampak seperti orang yang berbeda.</>}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><p className="text-sm font-bold">Yang paling ditakuti</p><p className="text-sm text-graphite-2">{k.takut}</p></div>
          <div><p className="text-sm font-bold">Pemicu</p><p className="text-sm text-graphite-2">{k.pemicu.join(" · ")}</p></div>
        </div>
        <ol className="mt-4 grid gap-2 sm:grid-cols-3">
          {tingkat.map(([nama, isi], i) => (
            <li key={nama} className={cx("rounded-xl p-3 text-sm", i === 0 ? "bg-surface-2" : i === 1 ? "bg-[var(--acc-soft)]" : "bg-bad-soft")}>
              <b className="block">{nama}</b><span className="text-graphite">{isi}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm font-bold">Cara meredamnya</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-graphite">{k.penawar.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="mt-3 text-xs text-graphite-2">Mirip skala penghambat Hogan: {k.hogan}.<RefTag kunci="disc" ids={["hogan_hds", "furnham_dark", "tti_pressure", "msu_crisis", "disc_stress"]} /></p>
        <ul className="mt-3 flex flex-wrap gap-2 text-xs" aria-label="Skor sisi gelap tiap gaya">
          {TRAITS.map((x) => <li key={x} className="rounded-full bg-surface-2 px-2.5 py-1 tabular-nums">{x}: {h.gelap[x] > 0 ? `+${h.gelap[x]}` : h.gelap[x]}</li>)}
        </ul>
      </div>
    </Section>
  );
}

export function Kualitas({ h }: { h: Disc2Hasil }) {
  return (
    <Section id="kualitas" icon={CheckCircle2} title="Seberapa bisa dipercaya hasil ini?" sub="Pemeriksaan otomatis atas pola jawabanmu.">
      <div className="space-y-2 rounded-2xl border border-line bg-surface p-4 text-sm shadow-paper">
        <p>Konsistensi pada dua pertanyaan ulangan: <b className="tabular-nums">{h.konsisten.cocok} dari {h.konsisten.dari}</b> pilihan sama.</p>
        {h.peringatan.length === 0
          ? <p className="flex items-center gap-2 text-good"><CheckCircle2 className="size-4" aria-hidden="true" />Tidak ada tanda jawaban asal atau tidak konsisten.</p>
          : h.peringatan.map((p) => <p key={p} className="flex gap-2 text-bad"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{p}</p>)}
        <p className="text-xs leading-relaxed text-graphite-2">
          Format paling/kurang dengan pilihan yang setara membuat jawaban sulit diarahkan, tetapi hasilnya hanya membandingkan gaya di dalam dirimu sendiri,
          bukan dengan orang lain.<RefTag kunci="disc" ids={["brown2012", "burkner2019", "discus"]} />
        </p>
      </div>
    </Section>
  );
}
