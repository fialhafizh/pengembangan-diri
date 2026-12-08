import { useEffect, useState, type FormEvent } from "react";
import { Copy, Users } from "lucide-react";
import { GalatAkun, panggil } from "../../akun/klien";
import { jumatPekanIni, kirimRingkasanKeluarga, tandaiIkut, type Anggota, type Bagikan, type InfoKeluarga } from "../../akun/keluarga";
import { tanggalLokal } from "../../lib/rapor";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Bidang, PesanGalat } from "./ui";

const PILIHAN: [keyof Bagikan, string][] = [["habit", "Persen habit 7 hari & runtunan"], ["kahfi", "Al-Kahfi Jumat ini"], ["latihan", "Jumlah soal latihan 7 hari"]];

function kapan(t: number | null) {
  if (!t) return "belum ada ringkasan";
  const m = Math.round((Date.now() - t) / 60_000);
  return m < 60 ? `${Math.max(1, m)} menit lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`;
}

function BarisAnggota({ a, pemilik, keluarkan }: { a: Anggota; pemilik: boolean; keluarkan: (id: string) => void }) {
  const r = a.ringkasan;
  const jumat = jumatPekanIni(tanggalLokal(Date.now()));
  const bagian: string[] = [];
  if (r.habit) bagian.push(`✅ Habit ${r.habit.persen7}%${r.habit.rantai ? ` · 🔥 ${r.habit.rantai} hari` : ""}`);
  if (r.kahfi) bagian.push(r.kahfi.jumat === jumat ? (r.kahfi.selesai ? "📖 Al-Kahfi selesai" : r.kahfi.ayat ? `📖 Al-Kahfi ayat ${r.kahfi.ayat}/110` : "📖 Al-Kahfi belum") : "📖 Al-Kahfi belum");
  if (r.latihan) bagian.push(`📚 ${r.latihan.soal7} soal`);
  return (
    <li className="flex items-start justify-between gap-3 rounded-xl border border-line p-3">
      <div className="min-w-0">
        <p className="font-semibold">{a.nama}{a.saya ? " (kamu)" : ""}{a.pemilik ? " · pembuat" : ""}</p>
        <p className="text-sm text-graphite-2">{bagian.length ? bagian.join(" · ") : "Tidak membagikan apa pun"}</p>
        <p className="text-xs text-muted">{kapan(a.diperbarui)}</p>
      </div>
      {pemilik && !a.saya && <Button variant="ghost" className="text-red-700 dark:text-red-300" onClick={() => keluarkan(a.id)}>Keluarkan</Button>}
    </li>
  );
}

/** Grup keluarga (opsional). Keuangan & siklus tidak pernah dibagikan. */
export function KartuKeluarga() {
  const [info, setInfo] = useState<InfoKeluarga | null>(null);
  const [buka, setBuka] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [mode, setMode] = useState<"buat" | "gabung">("gabung");
  const [nama, setNama] = useState("");
  const [namaTampil, setNamaTampil] = useState("");
  const [kode, setKode] = useState("");
  const [yakinKeluar, setYakinKeluar] = useState(false);
  const [tersalin, setTersalin] = useState(false);

  const terima = (r: InfoKeluarga) => { setInfo(r); tandaiIkut(!!r.keluarga); };
  const jalankan = async (f: () => Promise<InfoKeluarga | { ok: boolean }>) => {
    setSibuk(true); setGalat(null);
    try {
      const r = await f();
      if ("keluarga" in r) terima(r);
      else terima(await panggil<InfoKeluarga>("/akun/keluarga"));
    } catch (e) { setGalat(e instanceof GalatAkun ? e.message : "Terjadi kesalahan"); }
    finally { setSibuk(false); }
  };

  useEffect(() => {
    panggil<InfoKeluarga>("/akun/keluarga").then((r) => {
      terima(r);
      if (r.keluarga) { setBuka(true); void kirimRingkasanKeluarga(); }
    }).catch(() => setInfo({ keluarga: null }));
  }, []);

  const kirim = (e: FormEvent) => {
    e.preventDefault();
    void jalankan(async () => {
      if (mode === "buat") await panggil<InfoKeluarga>("/akun/keluarga/buat", { nama, namaTampil });
      else await panggil<InfoKeluarga>("/akun/keluarga/gabung", { kode, namaTampil });
      tandaiIkut(true);
      await kirimRingkasanKeluarga(true);
      return panggil<InfoKeluarga>("/akun/keluarga");
    });
  };

  const k = info?.keluarga;
  return (
    <Card className="space-y-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold"><Users className="size-4" aria-hidden="true" /> Grup keluarga <span className="text-xs font-normal text-muted">(opsional)</span></h2>
        {!k && <Button variant="ghost" onClick={() => setBuka(!buka)} aria-expanded={buka}>{buka ? "Tutup" : "Buka"}</Button>}
      </div>
      <p className="text-sm text-graphite-2">Saling menyemangati ibadah dengan keluarga. Kamu memilih apa yang dibagikan; <b>keuangan dan siklus tidak pernah dibagikan</b>.</p>
      <PesanGalat pesan={galat} />

      {buka && info && !k && (
        <form className="space-y-3" onSubmit={kirim}>
          <div className="flex gap-2" role="tablist">
            {(["gabung", "buat"] as const).map((m) => (
              <Button key={m} role="tab" aria-selected={mode === m} variant={mode === m ? "primary" : "secondary"} onClick={() => setMode(m)}>{m === "gabung" ? "Gabung dengan kode" : "Buat grup baru"}</Button>
            ))}
          </div>
          {mode === "buat"
            ? <Bidang label="Nama grup" placeholder="misal: Keluarga Ahmad" value={nama} onChange={(e) => setNama(e.target.value)} maxLength={30} required />
            : <Bidang label="Kode undangan" placeholder="XXXX-XXXX" value={kode} onChange={(e) => setKode(e.target.value)} autoCapitalize="characters" required />}
          <Bidang label="Namamu di grup" placeholder="misal: Ayah, Ibu, Kakak" value={namaTampil} onChange={(e) => setNamaTampil(e.target.value)} maxLength={30} />
          <Button type="submit" disabled={sibuk}>{mode === "buat" ? "Buat grup" : "Gabung"}</Button>
        </form>
      )}

      {k && info && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2 p-3">
            <div>
              <p className="font-semibold">{k.nama}</p>
              <p className="text-sm text-graphite-2">Kode undangan: <span className="font-mono font-bold tracking-wider">{k.kode.slice(0, 4)}-{k.kode.slice(4)}</span></p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => { void navigator.clipboard?.writeText(`${k.kode.slice(0, 4)}-${k.kode.slice(4)}`).then(() => { setTersalin(true); setTimeout(() => setTersalin(false), 2000); }); }}>
                <Copy className="size-4" aria-hidden="true" /> {tersalin ? "Tersalin" : "Salin"}
              </Button>
              {k.pemilik && <Button variant="ghost" disabled={sibuk} onClick={() => void jalankan(() => panggil<InfoKeluarga>("/akun/keluarga/kode-baru", {}))}>Kode baru</Button>}
            </div>
          </div>

          <ul className="space-y-2">{k.anggota.map((a) => <BarisAnggota key={a.id} a={a} pemilik={k.pemilik} keluarkan={(id) => void jalankan(() => panggil<InfoKeluarga>("/akun/keluarga/keluarkan", { id }))} />)}</ul>

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Yang kamu bagikan</legend>
            {PILIHAN.map(([kunci, label]) => (
              <label key={kunci} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4" checked={!!info.bagikan?.[kunci]} disabled={sibuk}
                  onChange={(e) => void jalankan(async () => {
                    const r = await panggil<InfoKeluarga>("/akun/keluarga/atur", { bagikan: { ...info.bagikan, [kunci]: e.target.checked } });
                    await kirimRingkasanKeluarga(true);
                    return e.target.checked ? panggil<InfoKeluarga>("/akun/keluarga") : r;
                  })} />
                {label}
              </label>
            ))}
            <p className="text-xs text-muted">Ringkasan diperbarui otomatis saat data disinkron (paling sering 6 jam sekali).</p>
          </fieldset>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={sibuk} onClick={() => void jalankan(async () => { await kirimRingkasanKeluarga(true); return panggil<InfoKeluarga>("/akun/keluarga"); })}>Perbarui ringkasanku</Button>
            {!yakinKeluar
              ? <Button variant="ghost" className="text-red-700 dark:text-red-300" onClick={() => setYakinKeluar(true)}>Keluar dari grup</Button>
              : <>
                <Button variant="ink" disabled={sibuk} onClick={() => void jalankan(async () => { const r = await panggil<{ ok: boolean }>("/akun/keluarga/keluar", {}); setYakinKeluar(false); setBuka(false); return r; })}>Ya, keluar</Button>
                <Button variant="ghost" onClick={() => setYakinKeluar(false)}>Batal</Button>
              </>}
          </div>
        </div>
      )}
    </Card>
  );
}
