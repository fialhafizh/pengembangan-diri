// Antrean perubahan lokal yang menunggu dikirim ke bot Telegram (sinkron dua arah).
// Sengaja tanpa dependensi supaya bisa dipanggil dari modul data mana pun tanpa impor melingkar.
// Hanya mengantre bila situs sudah terhubung ke bot; perubahan yang sedang diterapkan DARI bot tidak diantre.

const KUNCI = 'telegram.antrean.v1';
const MAKS = 3000;
let menerapkan = 0;

export type Op =
  | { t: 'nilai'; hari: string; id: string; nilai: boolean | number }
  | { t: 'item'; items: unknown[] }
  | { t: 'trx'; x: unknown }
  | { t: 'hapus-trx'; id: string }
  | { t: 'keu'; dompet: unknown[]; kategori: unknown[] };

function terhubung(): boolean {
  try {
    return typeof localStorage !== 'undefined' && JSON.parse(localStorage.getItem('telegram.v1') ?? '{}').terhubung === true;
  } catch {
    return false;
  }
}

export function ambilAntrean(): Op[] {
  try {
    return JSON.parse(localStorage.getItem(KUNCI) ?? '[]') as Op[];
  } catch {
    return [];
  }
}

function simpan(a: Op[]) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(a.slice(-MAKS)));
  } catch {
    // penyimpanan penuh: abaikan
  }
}

export function catatPerubahan(op: Op) {
  if (menerapkan > 0 || !terhubung()) return;
  const a = ambilAntrean();
  // Perubahan berulang pada hal yang sama cukup dikirim versi terakhirnya.
  const sama = (x: Op) =>
    x.t === op.t &&
    ((op.t === 'nilai' && x.t === 'nilai' && x.hari === op.hari && x.id === op.id) || op.t === 'item' || op.t === 'keu' ||
      (op.t === 'trx' && x.t === 'trx' && (x.x as { id: string }).id === (op.x as { id: string }).id));
  simpan([...a.filter((x) => !sama(x)), op]);
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('antrean-bot'));
}

/** Buang n antrean terdepan (sudah diterima bot). */
export function buangAntrean(n: number) {
  simpan(ambilAntrean().slice(n));
}

export function kosongkanAntrean() {
  try {
    localStorage.removeItem(KUNCI);
  } catch {
    // abaikan
  }
}

/** Jalankan fn tanpa mengantre perubahan (dipakai saat menerapkan data dari bot). */
export async function tanpaAntrean<T>(fn: () => Promise<T>): Promise<T> {
  menerapkan++;
  try {
    return await fn();
  } finally {
    menerapkan--;
  }
}
