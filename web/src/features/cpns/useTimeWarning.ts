import { useEffect, useRef, useState } from "react";

const MARKS = [10, 5, 1];

/** Pesan peringatan saat sisa waktu melewati 10, 5, dan 1 menit (seperti CAT). */
export function useTimeWarning(deadline: number | null): string | null {
  const [msg, setMsg] = useState<string | null>(null);
  const fired = useRef<Set<number> | null>(null);
  useEffect(() => {
    if (!deadline) return;
    const left = () => (deadline - Date.now()) / 60_000;
    // tanda yang sudah lewat saat halaman dibuka tidak diumumkan ulang
    fired.current = new Set(MARKS.filter((m) => left() <= m));
    let hide = 0;
    const id = window.setInterval(() => {
      const l = left();
      const m = MARKS.find((x) => l <= x && !fired.current!.has(x));
      if (m == null || l <= 0) return;
      MARKS.filter((x) => x >= m).forEach((x) => fired.current!.add(x));
      setMsg(`Sisa waktu ${m} menit. Periksa soal yang masih kosong atau ragu-ragu.`);
      window.clearTimeout(hide);
      hide = window.setTimeout(() => setMsg(null), 8000);
    }, 1000);
    return () => { window.clearInterval(id); window.clearTimeout(hide); };
  }, [deadline]);
  return msg;
}
