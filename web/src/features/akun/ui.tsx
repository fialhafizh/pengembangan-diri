// Komponen kecil yang dipakai bersama halaman akun.
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Card } from "../../ui/Card";
import { cx } from "../../ui/cx";

export function KartuAkun({ judul, sub, children }: { judul: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-md">
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">{judul}</h1>
        {sub && <p className="mt-2 text-sm leading-relaxed text-graphite-2">{sub}</p>}
        <div className="mt-6">{children}</div>
      </Card>
    </div>
  );
}

type BidangProps = InputHTMLAttributes<HTMLInputElement> & { label: string; bantuan?: string; sandi?: boolean };

export function Bidang({ label, bantuan, sandi, className, ...rest }: BidangProps) {
  const id = useId();
  const [lihat, setLihat] = useState(false);
  return (
    <div className={cx("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
      <div className="relative">
        <input id={id} type={sandi && !lihat ? "password" : "text"} autoCapitalize="none" autoCorrect="off" spellCheck={false}
          className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 pr-11 text-base outline-none focus:border-blue focus:ring-2 focus:ring-blue/20"
          {...rest} />
        {sandi && (
          <button type="button" onClick={() => setLihat((x) => !x)} aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-graphite">
            {lihat ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {bantuan && <p className="text-xs text-muted">{bantuan}</p>}
    </div>
  );
}

export function PesanGalat({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return <p role="alert" className="rounded-xl border border-red-300/60 bg-red-50 px-3.5 py-2.5 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">{pesan}</p>;
}

export function PesanOk({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return <p role="status" className="rounded-xl border border-emerald-300/60 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">{pesan}</p>;
}

/** Aturan sama dengan server (sahUsername). */
export function cekUsername(u: string): string | null {
  const x = u.trim().toLowerCase();
  if (x.length < 3) return "Username minimal 3 karakter";
  if (x.length > 30) return "Username maksimal 30 karakter";
  if (!/^[a-z0-9._]+$/.test(x)) return "Username hanya boleh huruf, angka, titik, atau garis bawah";
  return null;
}

export function cekSandi(s: string, ulang?: string): string | null {
  if (s.length < 6) return "Kata sandi minimal 6 karakter";
  if (s.length > 200) return "Kata sandi terlalu panjang";
  if (ulang !== undefined && s !== ulang) return "Kedua kata sandi tidak sama";
  return null;
}
