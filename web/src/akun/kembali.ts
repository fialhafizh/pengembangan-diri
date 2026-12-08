// Ke mana pengguna dikembalikan setelah masuk/daftar. Hanya rute dalam situs ini atau alamat di bawah
// /pengembangan-diri/ pada origin yang sama (mis. situs Ibadah); selain itu ke beranda (cegah alih ke situs lain).

export type Tujuan = { jenis: "rute"; ke: string } | { jenis: "url"; ke: string };

export function tujuanKembali(raw: string | null): Tujuan {
  if (raw && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/akun")) return { jenis: "rute", ke: raw };
  if (raw) {
    try {
      const u = new URL(raw);
      if (u.origin === location.origin && u.pathname.startsWith("/pengembangan-diri/")) return { jenis: "url", ke: u.href };
    } catch {
      // bukan URL
    }
  }
  return { jenis: "rute", ke: "/" };
}

/** Jalankan tujuan: rute dalam lewat navigate, alamat situs lain lewat location. */
export function pergiKe(t: Tujuan, navigate: (ke: string, o?: { replace?: boolean }) => void) {
  if (t.jenis === "url") location.assign(t.ke);
  else navigate(t.ke, { replace: true });
}
