import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, KeyRound, LogOut, RefreshCw, Shield, Trash2 } from "lucide-react";
import { GalatAkun, hapusToken, hitungPra, panggil, bacaAkun, type ProfilAkun } from "../../akun/klien";
import { hapusDataPerangkat } from "../../akun/adaptor-pd";
import { sinkronSekarang, useStatusSinkron } from "../../akun/otomatis";
import { Button, ButtonLink } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { IklanIbadah } from "../common/IklanIbadah";
import { Kontak } from "./Kontak";
import { KartuKeluarga } from "./KartuKeluarga";
import { TautTelegram } from "./TautTelegram";
import { Bidang, PesanGalat, PesanOk } from "./ui";

const jam = (t: number) => new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

/** Aksi yang perlu konfirmasi kata sandi (kode baru, hapus akun). */
function AksiSandi({ label, tombol, bahaya, jalankan }: { label: string; tombol: string; bahaya?: boolean; jalankan: (pra: string) => Promise<void> }) {
  const [buka, setBuka] = useState(false);
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  if (!buka) return <Button variant={bahaya ? "ghost" : "secondary"} className={bahaya ? "text-red-700 dark:text-red-300" : ""} onClick={() => setBuka(true)}>{tombol}</Button>;
  return (
    <form className="space-y-3 rounded-xl border border-line p-3" onSubmit={async (e) => {
      e.preventDefault();
      setSibuk(true); setGalat(null);
      try { await jalankan(await hitungPra(bacaAkun().username ?? "", sandi)); }
      catch (err) { setGalat(err instanceof GalatAkun ? err.message : "Terjadi kesalahan"); }
      finally { setSibuk(false); }
    }}>
      <Bidang label={label} sandi autoComplete="current-password" value={sandi} onChange={(e) => setSandi(e.target.value)} />
      <PesanGalat pesan={galat} />
      <div className="flex gap-2">
        <Button type="submit" variant={bahaya ? "ink" : "primary"} disabled={sibuk || !sandi}>{tombol}</Button>
        <Button variant="ghost" onClick={() => { setBuka(false); setSandi(""); }}>Batal</Button>
      </div>
    </form>
  );
}

export function AkunPage() {
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { pesan?: string } | null };
  const [profil, setProfil] = useState<ProfilAkun | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const status = useStatusSinkron();

  const muat = useCallback(() => {
    panggil<{ akun: ProfilAkun }>("/akun/saya").then((r) => setProfil(r.akun)).catch((e) => setGalat(e instanceof GalatAkun ? e.message : "Gagal memuat akun"));
  }, []);
  useEffect(muat, [muat]);

  const keluar = async (semua: boolean, hapusData: boolean) => {
    try { await sinkronSekarang(); await panggil(semua ? "/akun/keluar-semua" : "/akun/keluar", {}); } catch { /* tetap keluar di perangkat ini */ }
    hapusToken();
    if (hapusData) await hapusDataPerangkat();
    navigate("/akun/masuk", { replace: true });
  };

  const username = profil?.username ?? bacaAkun().username;
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <p className="text-sm text-graphite-2">Masuk sebagai</p>
        <h1 className="text-3xl font-extrabold tracking-tight">@{username}</h1>
      </div>
      <PesanOk pesan={state?.pesan ?? null} />
      <PesanGalat pesan={galat} />

      <Link to="/akun/rapor" className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 font-semibold hover:bg-surface-2"><span>📊 Rapor &amp; Perkembangan gabungan<span className="block text-sm font-normal text-graphite-2">Ibadah, belajar &amp; keuangan pekan ini dibanding pekan lalu</span></span><span aria-hidden="true">›</span></Link>

      <Card className="space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-bold"><RefreshCw className="size-4" aria-hidden="true" /> Sinkron data</h2>
        <p className="text-sm text-graphite-2">
          Data latihan, riwayat, dan hasil tes tersimpan di akunmu dan otomatis sama di semua perangkat.{" "}
          {status.keadaan === "menyinkron" ? "Menyinkron…" : status.keadaan === "gagal" ? "Sinkron terakhir gagal (mungkin sedang offline)." : status.terakhir ? `Terakhir sinkron pukul ${jam(status.terakhir)}.` : ""}
        </p>
        <Button variant="secondary" disabled={status.keadaan === "menyinkron"} onClick={() => void sinkronSekarang()}>Sinkron sekarang</Button>
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-bold"><KeyRound className="size-4" aria-hidden="true" /> Keamanan &amp; pemulihan</h2>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/akun/ganti-sandi" variant="secondary">Ganti kata sandi</ButtonLink>
        </div>
        <div className="border-t border-line pt-3">
          <p className="text-sm font-semibold">Telegram (opsional)</p>
          {profil?.telegram ? (
            <div className="mt-1 flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="size-4" aria-hidden="true" /> Tertaut, bisa dipakai memulihkan akun</span>
              <Button variant="ghost" onClick={async () => { await panggil("/akun/telegram/putus", {}).catch(() => {}); muat(); }}>Lepaskan</Button>
            </div>
          ) : (
            <div className="mt-1 space-y-2">
              <p className="text-xs leading-relaxed text-graphite-2">Bila lupa kata sandi, kode sekali pakai dikirim ke Telegram-mu oleh bot @up_grademe_bot.</p>
              <TautTelegram onSelesai={muat} />
            </div>
          )}
        </div>
        <div className="border-t border-line pt-3">
          <p className="mb-2 text-sm font-semibold">Kode pemulihan</p>
          <AksiSandi label="Kata sandi" tombol="Buat kode pemulihan baru" jalankan={async (pra) => {
            const { kode } = await panggil<{ kode: string }>("/akun/kode-baru", { pra });
            navigate("/akun/kode", { state: { kode } });
          }} />
        </div>
      </Card>

      {profil?.admin && (
        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-bold"><Shield className="size-4" aria-hidden="true" /> Owner</h2>
          <p className="mt-1 text-sm text-graphite-2">Kelola akun pengguna: lihat dan reset kata sandi.</p>
          <Link to="/akun/admin" className="mt-3 inline-block font-semibold text-blue hover:underline">Buka halaman owner</Link>
        </Card>
      )}

      <Card className="space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-bold"><LogOut className="size-4" aria-hidden="true" /> Keluar</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void keluar(false, false)}>Keluar</Button>
          <Button variant="secondary" onClick={() => void keluar(true, false)}>Keluar dari semua perangkat</Button>
        </div>
        <button type="button" className="text-left text-sm text-graphite-2 underline" onClick={() => void keluar(false, true)}>
          Memakai HP/laptop orang lain? Keluar &amp; hapus data dari perangkat ini (data tetap aman di akun).
        </button>
      </Card>

      <KartuKeluarga />

      <IklanIbadah />
      <Kontak />

      <div className="pt-2">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-300"><Trash2 className="size-4" aria-hidden="true" /> Hapus akun</p>
        <p className="mb-2 text-xs text-graphite-2">Semua data di akun (kedua situs) dihapus permanen dari server.</p>
        <AksiSandi label="Ketik kata sandi untuk menghapus akun" tombol="Hapus akun permanen" bahaya jalankan={async (pra) => {
          await panggil("/akun/hapus", { pra });
          hapusToken();
          await hapusDataPerangkat();
          navigate("/akun/daftar", { replace: true });
        }} />
      </div>
    </div>
  );
}
