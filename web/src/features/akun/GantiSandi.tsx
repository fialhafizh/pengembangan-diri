import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { bacaAkun, GalatAkun, hitungPra, panggil, tulisAkun } from "../../akun/klien";
import { pergiKe, tujuanKembali } from "../../akun/kembali";
import { useAkun } from "../../akun/useAkun";
import { Button } from "../../ui/Button";
import { Bidang, cekSandi, KartuAkun, PesanGalat } from "./ui";

export function GantiSandi() {
  const { wajibGanti } = useAkun();
  const [cari] = useSearchParams();
  const navigate = useNavigate();
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    const salah = (lama ? null : "Isi kata sandi lama") ?? cekSandi(baru, ulang);
    if (salah) return setGalat(salah);
    setSibuk(true);
    setGalat(null);
    try {
      const u = bacaAkun().username ?? "";
      const [praLama, praBaru] = await Promise.all([hitungPra(u, lama), hitungPra(u, baru)]);
      await panggil("/akun/ganti-sandi", { praLama, praBaru, sandiBaru: baru });
      tulisAkun({ wajibGanti: false });
      if (wajibGanti) pergiKe(tujuanKembali(cari.get("kembali")), navigate);
      else navigate("/akun", { replace: true, state: { pesan: "Kata sandi berhasil diganti. Perangkat lain sudah dikeluarkan." } });
    } catch (err) {
      setGalat(err instanceof GalatAkun ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <KartuAkun judul="Ganti kata sandi"
      sub={wajibGanti ? "Kata sandimu baru direset owner. Buat kata sandi baru sebelum melanjutkan." : "Setelah diganti, akun ini otomatis keluar dari perangkat lain."}>
      <form onSubmit={kirim} className="space-y-4" noValidate>
        <Bidang label={wajibGanti ? "Kata sandi dari owner" : "Kata sandi lama"} sandi autoComplete="current-password" value={lama} onChange={(e) => setLama(e.target.value)} />
        <Bidang label="Kata sandi baru" sandi autoComplete="new-password" value={baru} onChange={(e) => setBaru(e.target.value)} />
        <Bidang label="Ulangi kata sandi baru" sandi autoComplete="new-password" value={ulang} onChange={(e) => setUlang(e.target.value)} />
        <PesanGalat pesan={galat} />
        <Button type="submit" size="lg" className="w-full" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan kata sandi"}</Button>
      </form>
      {!wajibGanti && <p className="mt-5 text-sm"><Link to="/akun" className="font-semibold text-blue hover:underline">Kembali ke Akun</Link></p>}
    </KartuAkun>
  );
}
