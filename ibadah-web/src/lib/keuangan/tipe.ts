// Tipe data menu Catatan Keuangan (pribadi). Nominal selalu bilangan bulat rupiah.
// Waktu disimpan sebagai teks lokal 'YYYY-MM-DD HH:mm' supaya mudah diurutkan dan dikelompokkan per hari.

export type JenisDompet = 'tunai' | 'bank' | 'ewallet' | 'kartu_kredit' | 'paylater' | 'tabungan' | 'lainnya';

export type Dompet = {
  id: string;
  nama: string;
  jenis: JenisDompet;
  ikon: string;
  warna: string;
  saldoAwal: number;
  ikutStatistik: boolean; // false: transaksinya tidak dihitung di statistik
  ikutTotal: boolean; // false: saldonya tidak masuk "saldo semua dompet"
  urutan: number;
  arsip: boolean;
  dicocokkanPada: string | null; // waktu pencocokan saldo terakhir
};

export type JenisKategori = 'keluar' | 'masuk';

export type Kategori = {
  id: string;
  jenis: JenisKategori;
  nama: string;
  ikon: string;
  warna: string;
  indukId: string | null; // sub-kategori
  urutan: number;
  arsip: boolean;
  sistem: boolean; // Penyesuaian Saldo & Biaya Admin: tidak bisa dihapus
};

export type JenisTransaksi = 'keluar' | 'masuk' | 'pindah';

export type Transaksi = {
  id: string;
  jenis: JenisTransaksi;
  jumlah: number;
  dompetId: string; // keluar: dompet asal · masuk: dompet tujuan · pindah: dompet asal
  keDompetId: string | null; // pindah: dompet tujuan
  biayaAdmin: number; // pindah: biaya transfer, dihitung sebagai pengeluaran "Biaya Admin"
  kategoriId: string | null; // null untuk pindah
  waktu: string;
  catatan: string;
  tempat: string;
  label: string[];
  cocok: boolean; // sudah diverifikasi lewat Cocokkan Saldo
  templatId: string | null;
  dibuat: string;
  diubah: string;
};

export type SasaranAnggaran = { jenis: 'total' | 'kategori' | 'label'; nilai: string };
export type Anggaran = { id: string; sasaran: SasaranAnggaran; batas: number };

export type Berulang = {
  tiap: 'hari' | 'minggu' | 'bulan';
  tanggal: number; // bulan: tanggal 1–28 · minggu: 0 (Minggu)–6 (Sabtu) · hari: diabaikan
  mulai: string; // 'YYYY-MM-DD'
  terakhir: string | null; // tanggal terakhir yang sudah dibuat/dikonfirmasi
  otomatis: boolean; // true: langsung dicatat; false: menunggu konfirmasi di beranda
};

export type Templat = {
  id: string;
  nama: string;
  jenis: JenisTransaksi;
  jumlah: number;
  dompetId: string;
  keDompetId: string | null;
  biayaAdmin: number;
  kategoriId: string | null;
  catatan: string;
  label: string[];
  favorit: boolean;
  berulang: Berulang | null;
};

export type Pencocokan = {
  id: string;
  dompetId: string;
  waktu: string;
  saldoCatatan: number;
  saldoAsli: number;
  selisih: number;
  transaksiId: string | null; // transaksi penyesuaian, bila dibuat
};

// Filter statistik tiga keadaan: 1 = hanya ini, 2 = kecualikan (tidak ada = netral).
export type StatusFilter = 1 | 2;
export type Filter = {
  kategori: Record<string, StatusFilter>;
  dompet: Record<string, StatusFilter>;
  label: Record<string, StatusFilter>;
  minimal: number | null;
  maksimal: number | null;
  kata: string;
};
export type FilterTersimpan = { id: string; nama: string; filter: Filter };

export type PengaturanKeuangan = {
  sudahMulai: boolean;
  kunci: boolean; // kunci PIN (versi web)
  pin?: { hash: string; garam: string } | null; // SHA-256(garam + PIN); PIN asli tidak disimpan
  sembunyikan: boolean; // sembunyikan angka saldo di beranda
  pengingatHarian: string | null; // 'HH:mm', null = mati
  pengingatCocok: boolean; // pengingat mingguan cocokkan saldo (Minggu 19:00)
  awalBulan: number; // 1–28: bulan anggaran/statistik dimulai tanggal gajian
  filter: Filter;
  filterTersimpan: FilterTersimpan[];
};

export type DataKeuangan = {
  dompet: Dompet[];
  kategori: Kategori[];
  transaksi: Transaksi[]; // urut waktu terbaru dulu
  anggaran: Anggaran[];
  templat: Templat[];
  pencocokan: Pencocokan[];
  pengaturan: PengaturanKeuangan;
  versi: number; // naik setiap ada perubahan, untuk memoisasi perhitungan
};
