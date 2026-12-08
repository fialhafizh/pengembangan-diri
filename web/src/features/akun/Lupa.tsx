import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { GalatAkun, hitungPra, panggil, type ProfilAkun } from "../../akun/klien";
import { pergiKe, tujuanKembali } from "../../akun/kembali";
import { Button } from "../../ui/Button";
import { cx } from "../../ui/cx";
import { Kontak } from "./Kontak";
import { simpanSesi } from "./selesaiMasuk";
import { Bidang, cekSandi, cekUsername, KartuAkun, PesanGalat, PesanOk } from "./ui";

type Cara = "kode" | "telegram";

export function Lupa() {
  const [cari] = useSearchParams();
  const navigate = useNavigate();
  const kembali = cari.get("kembali");
  const q = kembali ? `?kembali=${encodeURIComponent(kembali)}` : "";
  const [cara, setCara] = useState<Cara>("kode");
  const [username, setUsername] = useState("");
  const [kode, setKode] = useState("");
  const [otp, setOtp] = useState("");
  const [sandi, setSandi] = useState("");
  const [ulang, setUlang] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  async function kirimOtp() {
    const salah = cekUsername(username);
    if (salah) return setGalat(salah);
    setGalat(null);
    try {
      await panggil("/akun/pulih/kirim-otp", { username: username.trim().toLowerCase() });
      setInfo("Bila akun ini menautkan Telegram, kode 6 angka sudah dikirim ke Telegram-mu oleh bot @up_grademe_bot.");
    } catch (e) {
      setGalat(e instanceof GalatAkun ? e.message : "Gagal mengirim kode");
    }
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    const salah = cekUsername(username) ?? (cara === "kode" ? (kode.trim() ? null : "Isi kode pemulihan") : /^\d{6}$/.test(otp.trim()) ? null : "Isi 6 angka dari Telegram") ?? cekSandi(sandi, ulang);
    if (salah) return setGalat(salah);
    setSibuk(true);
    setGalat(null);
    try {
      const u = username.trim().toLowerCase();
      const praBaru = await hitungPra(u, sandi);
      if (cara === "kode") {
        const r = await panggil<{ token: string; akun: ProfilAkun; kode: string }>("/akun/pulih/kode", { username: u, kode: kode.trim(), praBaru, sandiBaru: sandi });
        await simpanSesi(r.token, r.akun);
        navigate(`/akun/kode${q}`, { replace: true, state: { kode: r.kode } });
      } else {
        const r = await panggil<{ token: string; akun: ProfilAkun }>("/akun/pulih/otp", { username: u, otp: otp.trim(), praBaru, sandiBaru: sandi });
        await simpanSesi(r.token, r.akun);
        pergiKe(tujuanKembali(kembali), navigate);
      }
    } catch (err) {
      setGalat(err instanceof GalatAkun ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  const tab = (c: Cara, label: string) => (
    <button type="button" role="tab" aria-selected={cara === c} onClick={() => { setCara(c); setGalat(null); }}
      className={cx("flex-1 rounded-lg py-2 text-sm font-semibold", cara === c ? "bg-surface text-ink shadow-paper" : "text-graphite-2")}>
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      <KartuAkun judul="Lupa kata sandi" sub="Pulihkan akun dengan kode pemulihan yang kamu simpan saat daftar, atau dengan Telegram bila sudah ditautkan.">
        <div role="tablist" className="mb-5 flex gap-1 rounded-xl bg-surface-2 p-1">
          {tab("kode", "Kode pemulihan")}
          {tab("telegram", "Telegram")}
        </div>
        <form onSubmit={kirim} className="space-y-4" noValidate>
          <Bidang label="Username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
          {cara === "kode" ? (
            <Bidang label="Kode pemulihan" placeholder="XXXX-XXXX-XXXX-XXXX" value={kode} onChange={(e) => setKode(e.target.value)} />
          ) : (
            <div className="space-y-2">
              <Button variant="secondary" onClick={kirimOtp}>Kirim kode ke Telegram</Button>
              <PesanOk pesan={info} />
              <Bidang label="Kode dari Telegram" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} />
            </div>
          )}
          <Bidang label="Kata sandi baru" sandi autoComplete="new-password" value={sandi} onChange={(e) => setSandi(e.target.value)} />
          <Bidang label="Ulangi kata sandi baru" sandi autoComplete="new-password" value={ulang} onChange={(e) => setUlang(e.target.value)} />
          <PesanGalat pesan={galat} />
          <Button type="submit" size="lg" className="w-full" disabled={sibuk}>{sibuk ? "Memulihkan…" : "Pulihkan akun"}</Button>
        </form>
        <p className="mt-5 text-sm"><Link to={`/akun/masuk${q}`} className="font-semibold text-blue hover:underline">Kembali ke Masuk</Link></p>
      </KartuAkun>
      <div className="mx-auto max-w-md"><Kontak /></div>
    </div>
  );
}
