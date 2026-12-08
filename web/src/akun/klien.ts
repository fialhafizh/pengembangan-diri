// Klien API akun + simpanan token. Token ada di localStorage "akun.v1" dan dibaca bersama oleh dua situs (satu origin).
// BERKAS INI DISALIN IDENTIK ke ibadah-web/src/web/akun/klien.ts: ubah keduanya bersamaan.
import { API_AKUN } from "./konfig";

export type SimpananAkun = {
  token: string | null;
  username: string | null;
  /** Per situs ('pd' | 'ibadah'): username pemilik data di perangkat ini. Tidak ada = data belum milik akun mana pun. */
  pemilik: Record<string, string>;
  /** Owner mereset sandi: pengguna wajib membuat kata sandi baru sebelum memakai situs. */
  wajibGanti?: boolean;
};

const KUNCI = "akun.v1";
const KOSONG: SimpananAkun = { token: null, username: null, pemilik: {} };

export function bacaAkun(): SimpananAkun {
  try {
    const raw = localStorage.getItem(KUNCI);
    const s = raw ? { ...KOSONG, ...(JSON.parse(raw) as Partial<SimpananAkun>) } : { ...KOSONG };
    return { ...s, pemilik: typeof s.pemilik === "object" && s.pemilik ? { ...s.pemilik } : {} };
  } catch {
    return { ...KOSONG, pemilik: {} };
  }
}

export function tulisAkun(ubah: Partial<SimpananAkun>): SimpananAkun {
  const s = { ...bacaAkun(), ...ubah };
  try {
    localStorage.setItem(KUNCI, JSON.stringify(s));
  } catch {
    // penyimpanan penuh: abaikan
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event("akun-berubah"));
  return s;
}

/** Keluar di perangkat ini: token dibuang, penanda pemilik data tetap. */
export function hapusToken() {
  tulisAkun({ token: null });
}

export class GalatAkun extends Error {
  status: number;
  tambahan: Record<string, unknown>;
  constructor(status: number, pesan: string, tambahan: Record<string, unknown> = {}) {
    super(pesan);
    this.status = status;
    this.tambahan = tambahan;
  }
}

/** Kata sandi tidak pernah diperiksa langsung di server: browser mengirim PBKDF2-nya (150.000 putaran). */
export async function hitungPra(username: string, sandi: string): Promise<string> {
  const enc = new TextEncoder();
  const bahan = await crypto.subtle.importKey("raw", enc.encode(sandi), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(`pd-akun:${username.trim().toLowerCase()}`), iterations: 150_000 },
    bahan,
    256,
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function panggil<T>(jalur: string, isi?: unknown, admin?: string): Promise<T> {
  const { token } = bacaAkun();
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  if (admin) headers["x-admin"] = admin;
  let r: Response;
  try {
    r = await fetch(`${API_AKUN}${jalur}`, { method: isi === undefined ? "GET" : "POST", headers, body: isi === undefined ? undefined : JSON.stringify(isi) });
  } catch {
    throw new GalatAkun(0, "Tidak bisa terhubung ke server. Periksa koneksi internet.");
  }
  const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok) {
    if (r.status === 401 && token) {
      hapusToken();
      if (typeof window !== "undefined") window.dispatchEvent(new Event("akun-keluar"));
    }
    const { galat, ...tambahan } = j;
    throw new GalatAkun(r.status, typeof galat === "string" ? galat : `Server menjawab ${r.status}`, tambahan);
  }
  return j as T;
}

export type ProfilAkun = { username: string; telegram: boolean; wajibGanti: boolean; admin: boolean };
