import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { GalatAkun, hitungPra, panggil, type ProfilAkun } from "../../akun/klien";
import { pergiKe, tujuanKembali } from "../../akun/kembali";
import { Button } from "../../ui/Button";
import { Kontak } from "./Kontak";
import { simpanSesi } from "./selesaiMasuk";
import { Bidang, KartuAkun, PesanGalat } from "./ui";

export function Masuk() {
  const [cari] = useSearchParams();
  const navigate = useNavigate();
  const kembali = cari.get("kembali");
  const q = kembali ? `?kembali=${encodeURIComponent(kembali)}` : "";
  const [username, setUsername] = useState("");
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (!username.trim() || !sandi) return setGalat("Isi username dan kata sandi");
    setSibuk(true);
    setGalat(null);
    try {
      const pra = await hitungPra(username, sandi);
      const r = await panggil<{ token: string; akun: ProfilAkun }>("/akun/masuk", { username: username.trim().toLowerCase(), pra });
      await simpanSesi(r.token, r.akun);
      if (r.akun.wajibGanti) navigate(`/akun/ganti-sandi${q}`, { replace: true });
      else pergiKe(tujuanKembali(kembali), navigate);
    } catch (err) {
      setGalat(err instanceof GalatAkun ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <div className="space-y-6">
      <KartuAkun judul="Masuk" sub="Satu akun untuk Pengembangan Diri dan Ibadah & Produktif. Datamu tersimpan aman dan bisa dibuka di perangkat lain.">
        <form onSubmit={kirim} className="space-y-4" noValidate>
          <Bidang label="Username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <Bidang label="Kata sandi" sandi autoComplete="current-password" value={sandi} onChange={(e) => setSandi(e.target.value)} />
          <PesanGalat pesan={galat} />
          <Button type="submit" size="lg" className="w-full" disabled={sibuk}>{sibuk ? "Memeriksa…" : "Masuk"}</Button>
        </form>
        <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm">
          <Link to={`/akun/daftar${q}`} className="font-semibold text-blue hover:underline">Belum punya akun? Daftar</Link>
          <Link to={`/akun/lupa${q}`} className="text-graphite-2 hover:underline">Lupa kata sandi?</Link>
        </div>
      </KartuAkun>
      <div className="mx-auto max-w-md"><Kontak /></div>
    </div>
  );
}
