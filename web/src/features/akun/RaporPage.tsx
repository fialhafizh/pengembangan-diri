import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, BarChart3, Lock, Minus } from "lucide-react";
import { hitungRapor, tanggalLokal, trenMingguan, type DataRapor } from "../../lib/rapor";
import { bacaDataRapor } from "../../lib/rapor-baca";
import { ButtonLink } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Loading } from "../../ui/States";
import { GrafikBatang } from "./GrafikBatang";

const NAMA_HARI = ["Ahd", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const SITUS_IBADAH = `${import.meta.env.BASE_URL}ibadah/`;
const rupiah = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;
const pendek = (t: string) => new Date(`${t}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
const hariKe = (t: string) => NAMA_HARI[new Date(`${t}T00:00:00Z`).getUTCDay()];

function Selisih({ ini, lalu, satuan = " poin", turunBaik = false }: { ini: number; lalu: number; satuan?: string; turunBaik?: boolean }) {
  const d = ini - lalu;
  const Ikon = d > 0 ? ArrowUpRight : d < 0 ? ArrowDownRight : Minus;
  const baik = d === 0 ? null : (d > 0) !== turunBaik;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${baik === null ? "text-muted" : baik ? "text-good" : "text-bad"}`}>
      <Ikon className="size-3.5" aria-hidden="true" />
      {d === 0 ? "sama" : `${d > 0 ? "naik" : "turun"} ${Math.abs(d).toLocaleString("id-ID")}${satuan}`}
    </span>
  );
}

function Ubin({ label, nilai, keterangan, children }: { label: string; nilai: string; keterangan?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line p-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="text-2xl font-bold tabular-nums">{nilai}</div>
      {children}
      {keterangan && <div className="text-xs text-muted">{keterangan}</div>}
    </div>
  );
}

export function RaporPage() {
  const [data, setData] = useState<(DataRapor & { adaIbadah: boolean; pinKeuangan: boolean }) | null>(null);
  useEffect(() => { bacaDataRapor().then(setData).catch(() => setData(null)); }, []);
  if (!data) return <Loading />;

  const akhir = tanggalLokal(Date.now());
  const r = hitungRapor(data, akhir);
  const tren = trenMingguan(data, akhir, 8);
  const label = r.ini.hari.map((h) => hariKe(h.tanggal));
  const sembunyi = data.pinKeuangan;
  const labelTren = tren.map((t) => pendek(t.akhir));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight"><BarChart3 className="size-7" aria-hidden="true" /> Rapor &amp; Perkembangan</h1>
        <p className="text-sm text-muted">7 hari terakhir ({pendek(r.ini.mulai)} – {pendek(r.ini.akhir)}) dibanding 7 hari sebelumnya. Dihitung di perangkat ini dari data situs Ibadah &amp; latihan di sini.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Ubin label="Habit ibadah" nilai={`${r.ini.habit}%`} keterangan={`pekan lalu ${r.lalu.habit}%`}><Selisih ini={r.ini.habit} lalu={r.lalu.habit} /></Ubin>
        <Ubin label="Soal dikerjakan" nilai={r.ini.latihan.soal.toLocaleString("id-ID")} keterangan={`${r.ini.latihan.sesi} sesi · ${r.ini.latihan.hariAktif} hari aktif`}><Selisih ini={r.ini.latihan.soal} lalu={r.lalu.latihan.soal} satuan="" /></Ubin>
        <Ubin label="Rata-rata skor" nilai={r.ini.latihan.rataSkor === null ? "–" : `${r.ini.latihan.rataSkor}%`} keterangan={r.lalu.latihan.rataSkor === null ? "pekan lalu belum ada" : `pekan lalu ${r.lalu.latihan.rataSkor}%`}>
          {r.ini.latihan.rataSkor !== null && r.lalu.latihan.rataSkor !== null && <Selisih ini={r.ini.latihan.rataSkor} lalu={r.lalu.latihan.rataSkor} />}
        </Ubin>
        <Ubin label="Pengeluaran" nilai={sembunyi ? "Rp•••" : rupiah(r.ini.keluar)} keterangan={sembunyi ? "dikunci di situs Ibadah" : `pekan lalu ${rupiah(r.lalu.keluar)}`}>
          {!sembunyi && <Selisih ini={r.ini.keluar} lalu={r.lalu.keluar} satuan="" turunBaik />}
        </Ubin>
      </div>

      <Card className="space-y-4 p-5">
        <h2 className="font-bold">🕌 Ibadah pekan ini</h2>
        {!data.adaIbadah && <p className="text-sm text-muted">Belum ada catatan habit di perangkat ini. <a className="font-semibold text-blue underline" href={`${SITUS_IBADAH}checklist`}>Mulai centang habit di situs Ibadah</a>.</p>}
        <GrafikBatang judul="Habit selesai per hari (%)" label={label} nilai={r.ini.hari.map((h) => h.habit)} banding={r.lalu.hari.map((h) => h.habit)} maks={100} format={(v) => `${v}%`} />
        <ul className="space-y-1 text-sm">
          {r.terbaik && r.terbaik.hari > 0 && <li>💪 Paling konsisten: <b>{r.terbaik.judul}</b> ({r.terbaik.hari}/7 hari)</li>}
          {r.terlemah && r.terlemah.hari < 7 && <li>🎯 Fokus pekan depan: <b>{r.terlemah.judul}</b> ({r.terlemah.hari}/7 hari)</li>}
          <li>🕌 Sunnah Jumat dicentang: <b>{r.ini.jumat}</b> {r.lalu.jumat ? `(pekan lalu ${r.lalu.jumat})` : ""} · <a className="text-blue underline" href={`${SITUS_IBADAH}jumat`}>buka checklist Jumat</a></li>
          <li>🌙 Puasa dicatat: <b>{r.ini.puasa.hari} hari</b>{r.ini.puasa.sunnah ? ` (sunnah ${r.ini.puasa.sunnah})` : ""} {r.lalu.puasa.hari ? `· pekan lalu ${r.lalu.puasa.hari}` : ""} · <a className="text-blue underline" href={`${SITUS_IBADAH}puasa/tracker`}>catat puasa</a></li>
          <li>📖 Hafalan: <b>{r.ini.hafalan.baru} ayat baru</b>, murajaah <b>{r.ini.hafalan.murajaah} ayat</b> dalam {r.ini.hafalan.hariAktif}/7 hari {r.lalu.hafalan.hariAktif ? `(pekan lalu ${r.lalu.hafalan.hariAktif} hari)` : ""} · <a className="text-blue underline" href={`${SITUS_IBADAH}quran/murajaah`}>murajaah</a></li>
        </ul>
      </Card>

      <Card className="space-y-4 p-5">
        <h2 className="font-bold">📚 Belajar pekan ini</h2>
        <GrafikBatang judul="Soal dikerjakan per hari" label={label} nilai={r.ini.hari.map((h) => h.soal)} banding={r.lalu.hari.map((h) => h.soal)} format={(v) => `${v} soal`} />
        {r.ini.latihan.sesi === 0 && <ButtonLink to="/cpns" variant="secondary">Mulai latihan</ButtonLink>}
      </Card>

      {!sembunyi && (
        <Card className="space-y-4 p-5">
          <h2 className="font-bold">💸 Keuangan pekan ini</h2>
          <GrafikBatang judul="Pengeluaran per hari" label={label} nilai={r.ini.hari.map((h) => h.keluar)} banding={r.lalu.hari.map((h) => h.keluar)} format={rupiah} />
          <p className="text-sm">Masuk {rupiah(r.ini.masuk)} · Keluar {rupiah(r.ini.keluar)}</p>
        </Card>
      )}
      {sembunyi && (
        <p className="flex items-center gap-2 text-sm text-muted"><Lock className="size-4" aria-hidden="true" /> Angka keuangan disembunyikan karena dikunci PIN atau disembunyikan di situs Ibadah.</p>
      )}

      <Card className="space-y-4 p-5">
        <h2 className="font-bold">📈 Perkembangan 8 pekan</h2>
        <p className="text-sm text-muted">Setiap batang = 7 hari yang berakhir pada tanggal di bawahnya.</p>
        <GrafikBatang judul="Habit ibadah (%)" label={labelTren} nilai={tren.map((t) => t.habit)} maks={100} format={(v) => `${v}%`} namaNilai="Habit" />
        <GrafikBatang judul="Soal latihan" label={labelTren} nilai={tren.map((t) => t.soal)} format={(v) => `${v} soal`} namaNilai="Soal" />
      </Card>

      <p className="text-sm text-muted">
        Rapor juga dikirim bot Telegram tiap Ahad 20.00 (habit &amp; keuangan). <Link className="text-blue underline" to="/perkembangan">Detail latihan CPNS</Link> · <a className="text-blue underline" href={SITUS_IBADAH}>Situs Ibadah</a>
      </p>
    </div>
  );
}
