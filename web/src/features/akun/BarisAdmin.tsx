// Satu akun di halaman owner beserta aksinya.
import { useState } from "react";
import { Eye, Lock, LogOut, RotateCcw, Trash2 } from "lucide-react";
import { hitungPra } from "../../akun/klien";
import { Button } from "../../ui/Button";
import { Bidang } from "./ui";

export type AkunAdmin = { id: string; username: string; dibuat: number; aktif: number | null; wajibGanti: boolean; telegram: boolean; ukuran: number; terkunci: boolean };
export type Aksi = (jalur: string, isi: Record<string, unknown>) => Promise<Record<string, unknown>>;

const tanggal = (t: number | null) => (t ? new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "–");
const kb = (b: number) => (b < 1024 ? `${b} B` : `${(b / 1024).toFixed(b < 10240 ? 1 : 0)} KB`);

/** 8 karakter mudah dibaca (tanpa I, l, O, 0, 1). */
export function sandiAcak(): string {
  const huruf = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(8))].map((b) => huruf[b % huruf.length]).join("");
}

export function BarisAdmin({ a, aksi, saya }: { a: AkunAdmin; aksi: Aksi; saya: boolean }) {
  const [mode, setMode] = useState<null | "reset" | "hapus">(null);
  const [sandi, setSandi] = useState<string | null>(null);
  const [baru, setBaru] = useState("");
  const [wajib, setWajib] = useState(true);
  const [konfirmasi, setKonfirmasi] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const jalan = async (f: () => Promise<void>) => { setSibuk(true); try { await f(); } finally { setSibuk(false); } };

  return (
    <li className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold">@{a.username} {saya && <span className="text-xs font-normal text-muted">(kamu)</span>}</p>
          <p className="text-xs text-graphite-2">
            Daftar {tanggal(a.dibuat)} · aktif {tanggal(a.aktif)} · data {kb(a.ukuran)} · {a.telegram ? "Telegram ✓" : "tanpa Telegram"}
            {a.wajibGanti && " · wajib ganti sandi"}
          </p>
        </div>
        {a.terkunci && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">Terkunci</span>}
      </div>

      {sandi !== null && (
        <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm">Kata sandi: <b className="font-mono select-all">{sandi}</b></p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={sibuk} onClick={() => jalan(async () => setSandi(sandi === null ? String((await aksi("/akun/admin/sandi", { id: a.id })).sandi) : null))}>
          <Eye className="size-4" aria-hidden="true" /> {sandi === null ? "Lihat sandi" : "Sembunyikan"}
        </Button>
        <Button variant="secondary" onClick={() => { setMode(mode === "reset" ? null : "reset"); setBaru(sandiAcak()); }}><RotateCcw className="size-4" aria-hidden="true" /> Reset</Button>
        {a.terkunci && <Button variant="secondary" disabled={sibuk} onClick={() => jalan(async () => void (await aksi("/akun/admin/buka-kunci", { id: a.id })))}><Lock className="size-4" aria-hidden="true" /> Buka kunci</Button>}
        <Button variant="secondary" disabled={sibuk} onClick={() => jalan(async () => void (await aksi("/akun/admin/keluarkan", { id: a.id })))}><LogOut className="size-4" aria-hidden="true" /> Keluarkan sesi</Button>
        {!saya && <Button variant="ghost" className="text-red-700 dark:text-red-300" onClick={() => setMode(mode === "hapus" ? null : "hapus")}><Trash2 className="size-4" aria-hidden="true" /> Hapus</Button>}
      </div>

      {mode === "reset" && (
        <form className="space-y-3 rounded-xl border border-line p-3" onSubmit={(e) => {
          e.preventDefault();
          if (baru.length < 6) return;
          void jalan(async () => {
            await aksi("/akun/admin/reset", { id: a.id, pra: await hitungPra(a.username, baru), sandi: baru, wajibGanti: wajib });
            setSandi(baru);
            setMode(null);
          });
        }}>
          <div className="flex items-end gap-2">
            <Bidang className="flex-1" label="Kata sandi baru" value={baru} onChange={(e) => setBaru(e.target.value)} bantuan="Minimal 6 karakter. Sampaikan ke pemilik akun." />
            <Button variant="ghost" className="mb-6" onClick={() => setBaru(sandiAcak())}>Acak</Button>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={wajib} onChange={(e) => setWajib(e.target.checked)} className="size-4" /> Wajib ganti saat masuk</label>
          <Button type="submit" disabled={sibuk || baru.length < 6}>Simpan & keluarkan semua sesinya</Button>
        </form>
      )}

      {mode === "hapus" && (
        <form className="space-y-3 rounded-xl border border-red-300/60 p-3" onSubmit={(e) => {
          e.preventDefault();
          if (konfirmasi.trim().toLowerCase() === a.username) void jalan(async () => void (await aksi("/akun/admin/hapus", { id: a.id })));
        }}>
          <Bidang label={`Ketik "${a.username}" untuk menghapus akun ini beserta semua datanya`} value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} />
          <Button type="submit" variant="ink" disabled={sibuk || konfirmasi.trim().toLowerCase() !== a.username}>Hapus permanen</Button>
        </form>
      )}
    </li>
  );
}
