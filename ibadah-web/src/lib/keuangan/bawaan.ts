import type { Dompet, Filter, JenisDompet, Kategori, PengaturanKeuangan } from './tipe';

// Isi awal: kategori pribadi yang umum dan pilihan dompet yang populer di Indonesia. Semua bisa diubah.

export const ID_PENYESUAIAN = 'sys-penyesuaian';
export const ID_ADMIN = 'sys-admin';

type K = [id: string, nama: string, ikon: string, warna: string];
const KELUAR: K[] = [
  ['makan', 'Makanan & Minuman', '🍜', '#C2410C'],
  ['dapur', 'Belanja Dapur', '🥬', '#65A30D'],
  ['transport', 'Transportasi', '🛵', '#1D4ED8'],
  ['belanja', 'Belanja', '🛍️', '#DB2777'],
  ['tagihan', 'Tagihan & Pulsa', '🧾', '#7C3AED'],
  ['hiburan', 'Hiburan', '🎬', '#0E7490'],
  ['rumah', 'Rumah', '🏠', '#92400E'],
  ['kesehatan', 'Kesehatan', '💊', '#DC2626'],
  ['pendidikan', 'Pendidikan', '📚', '#2563EB'],
  ['keluarga', 'Keluarga', '👨‍👩‍👧', '#BE185D'],
  ['sedekah', 'Sedekah & Zakat', '🤲', '#15803D'],
  ['perawatan', 'Perawatan Diri', '💈', '#9333EA'],
  ['lain-keluar', 'Lainnya', '📦', '#64748B'],
];
const MASUK: K[] = [
  ['gaji', 'Gaji', '💼', '#15803D'],
  ['bonus', 'Bonus & THR', '🎁', '#7C3AED'],
  ['hadiah', 'Hadiah', '💝', '#DB2777'],
  ['refund', 'Pengembalian Dana', '↩️', '#1D4ED8'],
  ['jual', 'Jual Barang', '🏷️', '#B45309'],
  ['lain-masuk', 'Lainnya', '💰', '#64748B'],
];

export function kategoriBawaan(): Kategori[] {
  const buat = (jenis: 'keluar' | 'masuk') => ([id, nama, ikon, warna]: K, i: number): Kategori => ({
    id, jenis, nama, ikon, warna, indukId: null, urutan: i, arsip: false, sistem: false,
  });
  return [
    ...KELUAR.map(buat('keluar')),
    ...MASUK.map(buat('masuk')),
    { id: ID_ADMIN, jenis: 'keluar', nama: 'Biaya Admin', ikon: '🏦', warna: '#475569', indukId: null, urutan: 90, arsip: false, sistem: true },
    { id: ID_PENYESUAIAN, jenis: 'keluar', nama: 'Penyesuaian Saldo', ikon: '⚖️', warna: '#94A3B8', indukId: null, urutan: 91, arsip: false, sistem: true },
  ];
}

// Pilihan dompet saat pertama membuka menu.
export const PILIHAN_DOMPET: { nama: string; jenis: JenisDompet; ikon: string; warna: string }[] = [
  { nama: 'Tunai', jenis: 'tunai', ikon: '💵', warna: '#15803D' },
  { nama: 'BRI', jenis: 'bank', ikon: '🏦', warna: '#1D4ED8' },
  { nama: 'BCA', jenis: 'bank', ikon: '🏦', warna: '#1E40AF' },
  { nama: 'Mandiri', jenis: 'bank', ikon: '🏦', warna: '#0369A1' },
  { nama: 'BSI', jenis: 'bank', ikon: '🏦', warna: '#0F766E' },
  { nama: 'BNI', jenis: 'bank', ikon: '🏦', warna: '#C2410C' },
  { nama: 'GoPay', jenis: 'ewallet', ikon: '📱', warna: '#0891B2' },
  { nama: 'OVO', jenis: 'ewallet', ikon: '📱', warna: '#6D28D9' },
  { nama: 'ShopeePay', jenis: 'ewallet', ikon: '📱', warna: '#EA580C' },
  { nama: 'DANA', jenis: 'ewallet', ikon: '📱', warna: '#2563EB' },
  { nama: 'LinkAja', jenis: 'ewallet', ikon: '📱', warna: '#DC2626' },
  { nama: 'Tabungan', jenis: 'tabungan', ikon: '🐷', warna: '#BE185D' },
];

export const NAMA_JENIS_DOMPET: Record<JenisDompet, string> = {
  tunai: 'Tunai', bank: 'Rekening bank', ewallet: 'Dompet digital', kartu_kredit: 'Kartu kredit',
  paylater: 'Paylater', tabungan: 'Tabungan', lainnya: 'Lainnya',
};

export const IKON_PILIHAN = ['🍜', '☕', '🥬', '🍞', '🛵', '🚗', '⛽', '🚌', '🛍️', '👕', '🧾', '💡', '📶', '🎬', '🎮', '🏠', '🔧', '💊', '🏥', '📚', '✏️', '👨‍👩‍👧', '👶', '🤲', '🕌', '💈', '💄', '🐱', '🎁', '✈️', '🏖️', '💼', '💰', '💵', '🏦', '📱', '💳', '🐷', '📦', '🏷️', '↩️', '⚽', '🎓', '🧴', '🍰', '🍿'];
export const WARNA_PILIHAN = ['#C2410C', '#B45309', '#65A30D', '#15803D', '#0F766E', '#0E7490', '#0891B2', '#1D4ED8', '#4F46E5', '#7C3AED', '#9333EA', '#BE185D', '#DB2777', '#DC2626', '#92400E', '#475569'];

export const filterKosong = (): Filter => ({ kategori: {}, dompet: {}, label: {}, minimal: null, maksimal: null, kata: '' });

export const pengaturanBawaan = (): PengaturanKeuangan => ({
  sudahMulai: false,
  kunci: false,
  sembunyikan: false,
  pengingatHarian: '21:00',
  pengingatCocok: true,
  awalBulan: 1,
  filter: filterKosong(),
  filterTersimpan: [],
});

export const dompetBaru = (nama: string, jenis: JenisDompet, ikon: string, warna: string, saldoAwal: number, urutan: number, id: string): Dompet => ({
  id, nama, jenis, ikon, warna, saldoAwal, ikutStatistik: true, ikutTotal: true, urutan, arsip: false, dicocokkanPada: null,
});
