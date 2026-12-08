import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { GalatAkun, hitungPra, panggil, type ProfilAkun } from "../../akun/klien";
import { adaDataLama } from "../../akun/adaptor-pd";
import { Button } from "../../ui/Button";
import { simpanSesi } from "./selesaiMasuk";
import { Bidang, cekSandi, cekUsername, KartuAkun, PesanGalat } from "./ui";

export function Daftar() {
  const [cari] = useSearchParams();
  const navigate = useNavigate();
  const kembali = cari.get("kembali");
  const q = kembali ? `?kembali=${encodeURIComponent(kembali)}` : "";
  const [username, setUsername] = useState("");
  const [sandi, setSandi] = useState("");
  const [ulang, setUlang] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [dataLama] = useState(adaDataLama);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    const salah = cekUsername(username) ?? cekSandi(sandi, ulang);
    if (salah) return setGalat(salah);
    setSibuk(true);
    setGalat(null);
    try {
      const u = username.trim().toLowerCase();
      const pra = await hitungPra(u, sandi);
      const r = await panggil<{ token: string; kode: string; akun: ProfilAkun }>("/akun/daftar", { username: u, pra, sandi });
      await simpanSesi(r.token, r.akun);
      navigate(`/akun/kode${q}`, { replace: true, state: { kode: r.kode, baru: true } });
    } catch (err) {
      setGalat(err instanceof GalatAkun ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <KartuAkun judul="Daftar"
      sub={dataLama
        ? "Kamu sudah pernah memakai situs ini. Buat akun sekarang: semua data yang ada di perangkat ini langsung tersimpan ke akunmu, tidak ada yang hilang."
        : "Cukup username dan kata sandi. Tanpa email atau nomor HP."}>
      <form onSubmit={kirim} className="space-y-4" noValidate>
        <Bidang label="Username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)}
          bantuan="3–30 karakter: huruf, angka, titik, atau garis bawah." />
        <Bidang label="Kata sandi" sandi autoComplete="new-password" value={sandi} onChange={(e) => setSandi(e.target.value)} bantuan="Minimal 6 karakter." />
        <Bidang label="Ulangi kata sandi" sandi autoComplete="new-password" value={ulang} onChange={(e) => setUlang(e.target.value)} />
        <p className="rounded-xl bg-surface-2 px-3.5 py-2.5 text-xs leading-relaxed text-graphite-2">
          Simpan username dan kata sandimu baik-baik. Setelah daftar kamu mendapat kode pemulihan, dan bisa (tidak wajib) menautkan Telegram agar akun mudah dipulihkan bila lupa kata sandi.
        </p>
        <PesanGalat pesan={galat} />
        <Button type="submit" size="lg" className="w-full" disabled={sibuk}>{sibuk ? "Membuat akun…" : "Daftar"}</Button>
      </form>
      <p className="mt-5 text-sm">
        <Link to={`/akun/masuk${q}`} className="font-semibold text-blue hover:underline">Sudah punya akun? Masuk</Link>
      </p>
    </KartuAkun>
  );
}
