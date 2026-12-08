// Format rupiah, perhitungan papan angka, dan tanggal untuk menu Catatan Keuangan.

export const rupiah = (n: number, tanda = false): string => {
  const s = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '−' : tanda && n > 0 ? '+' : '') + 'Rp' + s;
};

// Ringkas untuk sumbu grafik: 1,2 jt · 350 rb · 900
export function ringkas(n: number): string {
  const a = Math.abs(n);
  const k = (x: number) => (Math.round(x * 10) / 10).toString().replace('.', ',');
  if (a >= 1_000_000_000) return k(n / 1_000_000_000) + ' M';
  if (a >= 1_000_000) return k(n / 1_000_000) + ' jt';
  if (a >= 1_000) return Math.round(n / 1_000) + ' rb';
  return Math.round(n).toString();
}

// Isian papan angka: digit, '000', '+', '−'. Hasilnya jumlah dari semua bagian (tidak boleh negatif).
export function hitungIsian(isian: string): number {
  const bagian = isian.replace(/−/g, '-').match(/[+-]?\d+/g) ?? [];
  const total = bagian.reduce((s, b) => s + parseInt(b, 10), 0);
  return Math.max(0, total);
}

export function tekanTombol(isian: string, tombol: string): string {
  if (tombol === '⌫') return isian.slice(0, -1);
  if (tombol === 'C') return '';
  if (tombol === '+' || tombol === '−') {
    if (!isian || /[+−]$/.test(isian)) return isian;
    return isian + tombol;
  }
  const baru = (isian + tombol).replace(/(^|[+−])0+(?=\d)/g, '$1');
  const potongan = baru.split(/[+−]/);
  return potongan[potongan.length - 1].length > 12 ? isian : baru;
}

// Ada lebih dari satu bagian (misalnya 25000+12000): tampilkan rumusnya.
export const adaRumus = (isian: string) => /\d[+−]\d/.test(isian);
export const rumusTampil = (isian: string) =>
  isian.split(/([+−])/).map((x) => (/^\d+$/.test(x) ? rupiah(parseInt(x, 10)).slice(2) : ` ${x} `)).join('');

// ---------- Tanggal (teks lokal) ----------

const dua = (n: number) => (n < 10 ? '0' : '') + n;
export const keHari = (d: Date) => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
export const keWaktu = (d: Date) => `${keHari(d)} ${dua(d.getHours())}:${dua(d.getMinutes())}`;
export const dariHari = (h: string) => {
  const [y, m, d] = h.slice(0, 10).split('-').map((x) => parseInt(x, 10));
  return new Date(y, m - 1, d);
};
export const dariWaktu = (w: string) => {
  const d = dariHari(w);
  const [jj, mm] = (w.slice(11, 16) || '00:00').split(':').map((x) => parseInt(x, 10));
  d.setHours(jj, mm, 0, 0);
  return d;
};
export function geser(h: string, hari: number): string {
  const d = dariHari(h);
  d.setDate(d.getDate() + hari);
  return keHari(d);
}
export const selisihHari = (a: string, b: string) => Math.round((dariHari(b).getTime() - dariHari(a).getTime()) / 86_400_000);

export const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
export const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function judulHari(h: string, hariIni: string): string {
  const d = dariHari(h);
  const dasar = `${HARI_PENDEK[d.getDay()]} ${d.getDate()} ${BULAN_PENDEK[d.getMonth()]}`;
  if (h === hariIni) return `Hari ini · ${dasar}`;
  if (h === geser(hariIni, -1)) return `Kemarin · ${dasar}`;
  return d.getFullYear() === dariHari(hariIni).getFullYear() ? dasar : `${dasar} ${d.getFullYear()}`;
}

export function waktuRelatif(w: string | null, sekarang: Date): string {
  if (!w) return 'belum pernah';
  const n = selisihHari(w.slice(0, 10), keHari(sekarang));
  if (n <= 0) return 'hari ini';
  if (n === 1) return 'kemarin';
  return `${n} hari lalu`;
}

export const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
