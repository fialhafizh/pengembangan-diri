import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { bacaAkun, GalatAkun, panggil, type ProfilAkun } from "../../akun/klien";
import { Button } from "../../ui/Button";
import { Loading } from "../../ui/States";
import { BarisAdmin, type AkunAdmin } from "./BarisAdmin";
import { Bidang, KartuAkun, PesanGalat, PesanOk } from "./ui";

const KUNCI = "akun.admin";

/** Halaman owner: masuk dengan kode Telegram, lalu kelola akun pengguna. */
export function AdminPage() {
  const [profil, setProfil] = useState<ProfilAkun | null>(null);
  const [tokenAdmin, setTokenAdmin] = useState(() => sessionStorage.getItem(KUNCI));
  const [daftar, setDaftar] = useState<AkunAdmin[] | null>(null);
  const [cari, setCari] = useState("");
  const [otp, setOtp] = useState("");
  const [terkirim, setTerkirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    panggil<{ akun: ProfilAkun }>("/akun/saya").then((r) => setProfil(r.akun)).catch((e) => setGalat(e instanceof GalatAkun ? e.message : "Gagal memuat"));
  }, []);

  const tangani = useCallback((e: unknown) => {
    if (e instanceof GalatAkun && e.status === 403 && /admin/i.test(e.message)) {
      sessionStorage.removeItem(KUNCI);
      setTokenAdmin(null);
    }
    setGalat(e instanceof GalatAkun ? e.message : "Terjadi kesalahan");
  }, []);

  const muat = useCallback(async () => {
    if (!tokenAdmin) return;
    try {
      setDaftar((await panggil<{ akun: AkunAdmin[] }>("/akun/admin/daftar", undefined, tokenAdmin)).akun);
    } catch (e) {
      tangani(e);
    }
  }, [tokenAdmin, tangani]);
  useEffect(() => void muat(), [muat]);

  if (!profil) return galat ? <KartuAkun judul="Owner"><PesanGalat pesan={galat} /></KartuAkun> : <Loading />;
  if (!profil.admin) return <KartuAkun judul="Halaman ini khusus owner"><Link to="/akun" className="font-semibold text-blue hover:underline">Kembali ke Akun</Link></KartuAkun>;

  if (!tokenAdmin) {
    return (
      <KartuAkun judul="Masuk halaman owner" sub="Untuk keamanan, kode 6 angka dikirim ke Telegram owner setiap kali membuka halaman ini (berlaku 12 jam).">
        <div className="space-y-4">
          <Button variant="secondary" onClick={async () => {
            setGalat(null);
            try { await panggil("/akun/admin/kirim-otp", {}); setTerkirim(true); } catch (e) { tangani(e); }
          }}>Kirim kode ke Telegram</Button>
          {terkirim && (
            <form className="space-y-3" onSubmit={async (e) => {
              e.preventDefault();
              setGalat(null);
              try {
                const r = await panggil<{ tokenAdmin: string }>("/akun/admin/masuk", { otp: otp.trim() });
                sessionStorage.setItem(KUNCI, r.tokenAdmin);
                setTokenAdmin(r.tokenAdmin);
              } catch (err) { tangani(err); }
            }}>
              <Bidang label="Kode dari Telegram" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} />
              <Button type="submit" disabled={!/^\d{6}$/.test(otp.trim())}>Masuk</Button>
            </form>
          )}
          <PesanGalat pesan={galat} />
        </div>
      </KartuAkun>
    );
  }

  const aksi = async (jalur: string, isi: Record<string, unknown>) => {
    setGalat(null);
    setInfo(null);
    try {
      const r = await panggil<Record<string, unknown>>(jalur, isi, tokenAdmin);
      if (!jalur.endsWith("/sandi")) { setInfo("Berhasil."); await muat(); }
      return r;
    } catch (e) {
      tangani(e);
      throw e;
    }
  };

  const q = cari.trim().toLowerCase();
  const terlihat = (daftar ?? []).filter((a) => a.username.includes(q));
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Halaman owner</h1>
          <p className="text-sm text-graphite-2">{daftar ? `${daftar.length} akun` : "Memuat…"}</p>
        </div>
        <Button variant="ghost" onClick={() => { sessionStorage.removeItem(KUNCI); setTokenAdmin(null); setDaftar(null); }}>Kunci halaman</Button>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input aria-label="Cari username" placeholder="Cari username…" value={cari} onChange={(e) => setCari(e.target.value)}
          className="min-h-11 w-full rounded-xl border border-line bg-surface pr-3 pl-9 outline-none focus:border-blue" />
      </div>
      <PesanGalat pesan={galat} />
      <PesanOk pesan={info} />
      <ul className="space-y-3">
        {terlihat.map((a) => <BarisAdmin key={a.id} a={a} aksi={aksi} saya={a.username === bacaAkun().username} />)}
      </ul>
    </div>
  );
}
