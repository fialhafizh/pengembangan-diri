import { Component, type ReactNode } from "react";
import { Button } from "./Button";

const RELOAD_FLAG = "pd.chunkReload";

/** Penangkap galat per halaman. File halaman yang gagal dimuat (sinyal lemah
 * atau versi lama setelah situs diperbarui) memuat ulang sekali secara
 * otomatis; bila tetap gagal, tampil pesan dengan tombol "Coba lagi". */
export class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(err: Error) {
    const chunk = /dynamically imported module|Importing a module script failed|Loading chunk/i.test(err.message);
    // Muat ulang paling banyak sekali per 30 detik, supaya tidak berulang tanpa akhir.
    const last = Number(sessionStorage.getItem(RELOAD_FLAG) ?? 0);
    if (chunk && Date.now() - last > 30_000) {
      sessionStorage.setItem(RELOAD_FLAG, String(Date.now()));
      window.location.reload();
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-6 text-center shadow-paper">
        <p className="text-lg font-bold">Gagal memuat halaman</p>
        <p className="mt-2 text-graphite-2">Periksa koneksi internet, lalu coba lagi. Jawaban yang sudah tersimpan tidak hilang.</p>
        <Button className="mt-5" onClick={() => window.location.reload()}>Coba lagi</Button>
      </div>
    );
  }
}
