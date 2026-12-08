import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { bacaAkun } from "../../akun/klien";
import { tujuanKembali } from "../../akun/kembali";
import { useAkun } from "../../akun/useAkun";

/** Situs wajib akun: tanpa sesi diarahkan ke Masuk, lalu dikembalikan ke halaman yang tadi dibuka. */
export function Gerbang() {
  const { token, wajibGanti } = useAkun();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const kembali = encodeURIComponent(pathname + search);

  // Sesi habis/dicabut saat sedang membuka situs (server menjawab 401).
  useEffect(() => {
    const keluar = () => navigate(`/akun/masuk?kembali=${kembali}`, { replace: true });
    window.addEventListener("akun-keluar", keluar);
    return () => window.removeEventListener("akun-keluar", keluar);
  }, [navigate, kembali]);

  if (!token) return <Navigate to={`/akun/masuk?kembali=${kembali}`} replace />;
  if (wajibGanti && pathname !== "/akun/ganti-sandi") return <Navigate to={`/akun/ganti-sandi?kembali=${kembali}`} replace />;
  return <Outlet />;
}

/** Halaman Masuk/Daftar/Lupa: yang sudah masuk langsung diteruskan. */
export function KhususTamu() {
  // Hanya dicek saat halaman dibuka: setelah masuk di halaman ini, halaman itu sendiri yang mengarahkan (mis. ke kode pemulihan).
  const [token] = useState(() => bacaAkun().token);
  const { search } = useLocation();
  if (token) {
    const t = tujuanKembali(new URLSearchParams(search).get("kembali"));
    if (t.jenis === "url") {
      location.replace(t.ke);
      return null;
    }
    return <Navigate to={t.ke} replace />;
  }
  return <Outlet />;
}
