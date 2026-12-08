import { useState } from "react";
import { SPECIAL } from "../../lib/catalog";
import { useData } from "../../lib/data";
import { disc2Items, keHasilLama, kodekan, scoreDisc2, urai, type Disc2Data, type Disc2Item } from "../../lib/disc2";
import { scoreDisc, type DiscData, type DiscItem } from "../../lib/personality";
import { sessionStore } from "../../lib/sessionStore";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { ErrorState, Loading } from "../../ui/States";
import { DiscProfileView, type DiscProfiles } from "./disc/DiscProfileView";
import { Disc2Runner } from "./disc2/Disc2Runner";
import { GrafikTiga, Kualitas, Peta12, Prioritas, SisiGelap } from "./disc2/Disc2Sections";
import { Rujukan } from "./Rujukan";
import { usePersonalitySession, type PSession } from "./usePersonalitySession";

const FAKTA = [
  "32 kelompok pernyataan, sekitar 10–12 menit",
  "Di tiap kelompok pilih satu yang PALING mirip dan satu yang PALING TIDAK mirip denganmu",
  "Mencakup perilaku kerja, kata sifat, saat tertekan, dan hal yang kamu utamakan",
  "Hasil: tiga grafik, peta 12 gaya, tiga prioritas, sisi gelap saat tertekan, dan cek konsistensi jawaban",
];

function Hasil({ data, items, answers }: { data: Disc2Data; items: Disc2Item[]; answers: number[] }) {
  const h = scoreDisc2(items, answers.map(urai), data);
  const { data: prof, error, retry } = useData<DiscProfiles>("personality/disc_profiles.json");
  const sisip = (
    <>
      <Peta12 h={h} data={data} />
      <GrafikTiga h={h} />
      <Prioritas h={h} data={data} />
      <SisiGelap h={h} data={data} gayaUtama={h.urut[0]} />
      <Kualitas h={h} />
    </>
  );
  if (prof) return <DiscProfileView r={keHasilLama(h)} prof={prof} note={data.note} kode={h.urut} sisip={sisip} akhir={<Rujukan kunci="disc" />} />;
  return (
    <Card className="p-6 sm:p-8">
      <p className="text-sm font-semibold text-graphite-2">Gaya kerjamu</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight" data-testid="disc-style">{h.kode}</h1>
      <p className="mt-2 text-graphite-2">{data.gaya12[h.kode]?.judul}</p>
      {error ? <Button className="mt-4" variant="secondary" onClick={retry}>Muat profil lengkap</Button> : <p className="mt-4 text-sm text-muted">Memuat profil lengkap…</p>}
    </Card>
  );
}

/** Hasil tes versi lama (20 soal, satu pilihan) tetap bisa dilihat. */
function HasilLama({ onTutup }: { onTutup: () => void }) {
  const lama = sessionStore.load<PSession<DiscItem>>("disc");
  const { data } = useData<[DiscData, DiscProfiles]>(["personality/disc.json", "personality/disc_profiles.json"]);
  if (!lama?.done) return null;
  if (!data) return <Loading />;
  const r = scoreDisc(lama.items, lama.answers.map((a, i) => lama.items[i].options[a as number].trait), data[0]);
  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-surface-2 p-3 text-sm text-graphite-2">Ini hasil tes DISC versi lama (20 soal, satu pilihan per soal). Versi baru lebih tajam.</p>
      <DiscProfileView r={r} prof={data[1]} note={data[0].note} />
      <Button variant="secondary" onClick={onTutup}>Tutup hasil lama</Button>
    </div>
  );
}

export function DiscPage() {
  const { data, error, retry } = useData<Disc2Data>("personality/disc2.json");
  const { s, start, choose, back, reset } = usePersonalitySession<Disc2Item>("disc2");
  const [lihatLama, setLihatLama] = useState(false);
  const adaLama = !!sessionStore.load<PSession<DiscItem>>("disc")?.done;

  if (error) return <ErrorState onRetry={retry} />;
  if (!data) return <Loading />;

  if (s?.done) {
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <Hasil data={data} items={s.items} answers={s.answers as number[]} />
        <div className="grid gap-2 sm:grid-cols-2">
          <Button size="lg" variant="secondary" onClick={() => start(disc2Items(data))}>Ulangi tes</Button>
          <Button size="lg" variant="ghost" onClick={reset}>Kembali ke pengantar</Button>
        </div>
      </div>
    );
  }

  if (s) {
    const a = s.answers[s.index];
    return (
      <Disc2Runner key={s.index} item={s.items[s.index]} index={s.index} total={s.items.length}
        awal={a === null || a === undefined ? null : urai(a)} onSelesai={(j) => choose(s, kodekan(j))} onBack={() => back(s)} />
    );
  }

  if (lihatLama) return <div className="mx-auto max-w-5xl"><HasilLama onTutup={() => setLihatLama(false)} /></div>;

  const Icon = SPECIAL.disc.icon;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card className="p-6 sm:p-8">
        <span className="grid size-12 place-items-center rounded-2xl bg-ink-soft text-ink"><Icon className="size-6" aria-hidden="true" /></span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{SPECIAL.disc.label}</h1>
        <p className="mt-2 leading-relaxed text-graphite-2">{SPECIAL.disc.desc}</p>
        <ul className="mt-5 list-disc space-y-1.5 pl-5 text-graphite">{FAKTA.map((f) => <li key={f}>{f}</li>)}</ul>
        <p className="mt-4 rounded-xl bg-surface-2 p-3 text-sm leading-relaxed text-graphite-2">
          <b>Beda dengan MBTI:</b> MBTI melihat cara berpikir dan sumber energimu (relatif tetap). DISC melihat perilaku yang terlihat orang lain saat bekerja:
          cepat atau hati-hati, fokus tugas atau orang, dan bisa bergeser menurut peran serta tekanan.
        </p>
        <Button size="lg" className="mt-7 w-full sm:w-auto" onClick={() => start(disc2Items(data))}>Mulai tes</Button>
        {adaLama && <Button variant="ghost" className="mt-2 w-full sm:ml-2 sm:mt-7 sm:w-auto" onClick={() => setLihatLama(true)}>Lihat hasil versi lama</Button>}
      </Card>
      <Rujukan kunci="disc" />
    </div>
  );
}
