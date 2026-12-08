import { useState } from "react";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Copy } from "lucide-react";
import { pergiKe, tujuanKembali } from "../../akun/kembali";
import { Button } from "../../ui/Button";
import { TautTelegram } from "./TautTelegram";
import { KartuAkun } from "./ui";

/** Menampilkan kode pemulihan sekali (setelah daftar, pulih dengan kode, atau buat kode baru). */
export function KodePemulihan() {
  const { state } = useLocation() as { state: { kode?: string; baru?: boolean } | null };
  const [cari] = useSearchParams();
  const navigate = useNavigate();
  const [tersalin, setTersalin] = useState(false);
  if (!state?.kode) return <Navigate to="/akun" replace />;
  const kode = state.kode;
  const lanjut = () => pergiKe(tujuanKembali(cari.get("kembali")), navigate);

  return (
    <KartuAkun judul={state.baru ? "Akun berhasil dibuat" : "Kode pemulihan baru"}
      sub="Simpan kode di bawah (tulis di catatan atau screenshot). Bila lupa kata sandi, kode ini bisa memulihkan akunmu. Kode hanya ditampilkan sekali dan hangus setelah dipakai.">
      <div className="rounded-2xl border-2 border-dashed border-line bg-surface-2 p-5 text-center">
        <p className="font-mono text-xl font-bold tracking-wider select-all sm:text-2xl" data-testid="kode-pemulihan">{kode}</p>
        <button type="button" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue"
          onClick={() => void navigator.clipboard?.writeText(kode).then(() => setTersalin(true))}>
          <Copy className="size-4" aria-hidden="true" /> {tersalin ? "Tersalin" : "Salin kode"}
        </button>
      </div>
      {state.baru && (
        <div className="mt-6 space-y-2 rounded-2xl border border-line p-4">
          <p className="text-sm font-semibold">Opsional: tautkan Telegram</p>
          <p className="text-xs leading-relaxed text-graphite-2">
            Bila lupa kata sandi, kode sekali pakai bisa dikirim ke Telegram-mu. Tidak wajib, dan bisa dilakukan kapan saja dari halaman Akun.
          </p>
          <TautTelegram />
        </div>
      )}
      <Button size="lg" className="mt-6 w-full" onClick={lanjut}>Sudah saya simpan, lanjutkan</Button>
    </KartuAkun>
  );
}
