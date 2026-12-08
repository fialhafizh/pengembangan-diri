// Status akun reaktif (berubah saat masuk/keluar, juga dari tab/situs lain).
import { useEffect, useState } from "react";
import { bacaAkun, type SimpananAkun } from "./klien";

export function useAkun(): SimpananAkun {
  const [a, setA] = useState(bacaAkun);
  useEffect(() => {
    const segarkan = () => setA(bacaAkun());
    window.addEventListener("akun-berubah", segarkan);
    window.addEventListener("storage", segarkan);
    return () => {
      window.removeEventListener("akun-berubah", segarkan);
      window.removeEventListener("storage", segarkan);
    };
  }, []);
  return a;
}
