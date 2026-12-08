import { itemUzur, selesai, type Item, type Log } from './checklist';
import { AMBANG_KONSISTEN, geserHari, ringkasHari, tanggalDari, type RingkasHari } from './statistik';

// Laporan bulanan Habit Tracker: semua angka untuk satu bulan kalender (YYYY-MM).

export type ItemBulan = {
  item: Item;
  persen: number;
  hariSelesai: number;
  hariBerlaku: number;
  jumlah: number; // total nilai (hitung) atau total rakaat (rakaat)
  rantaiTerbaik: number;
};

export type Padanan = { ikon: string; nilai: string; label: string; ket?: string };
export type CapaianBulan = { ikon: string; judul: string; ket: string; tercapai: boolean };

export type Laporan = {
  bulan: string;
  namaBulan: string;
  hari: RingkasHari[]; // hari 1..akhir (sampai hari ini bila bulan berjalan)
  rata: number;
  hariSempurna: number;
  hariKonsisten: number;
  hariTercatat: number;
  rantaiKonsisten: number;
  terbaik: RingkasHari | null;
  tersulit: RingkasHari | null;
  perMinggu: { label: string; persen: number }[];
  perHariMinggu: { label: string; persen: number }[]; // Senin..Minggu
  perItem: ItemBulan[];
  padanan: Padanan[];
  capaian: CapaianBulan[];
  totalCentang: number;
  hariPuasa: number;
};

const NAMA_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const rata = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
const angka = (n: number, d = 0) => n.toLocaleString('id-ID', { maximumFractionDigits: d });

export function geserBulan(bulan: string, delta: number): string {
  const [y, m] = bulan.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function hariDalamBulan(bulan: string, hariIni: string): string[] {
  const hasil: string[] = [];
  for (let h = `${bulan}-01`; h.startsWith(bulan) && h <= hariIni; h = geserHari(h, 1)) hasil.push(h);
  return hasil;
}

function rantai(hari: string[], ok: (h: string) => boolean) {
  let best = 0;
  let n = 0;
  for (const h of hari) {
    n = ok(h) ? n + 1 : 0;
    best = Math.max(best, n);
  }
  return best;
}

export function hitungLaporan(
  items: Item[],
  log: Log,
  bulan: string,
  hariIni: string,
  uzur: Set<string> = new Set(),
  hariPuasa: Set<string> = new Set()
): Laporan {
  const semua = hariDalamBulan(bulan, hariIni);
  // Hari ini masih berjalan: tidak ikut rata-rata, kecuali hanya hari ini yang ada
  const dihitung = semua.length > 1 && semua[semua.length - 1] === hariIni ? semua.slice(0, -1) : semua;
  const ringkas = semua.map((h) => ringkasHari(items, h, log[h], uzur.has(h)));
  const r = new Map(ringkas.map((x) => [x.hari, x]));
  const rD = dihitung.map((h) => r.get(h)!);
  const tercatat = rD.filter((x) => x.tercatat);

  const urutPersen = [...tercatat].sort((a, b) => b.persen - a.persen || a.hari.localeCompare(b.hari));

  // Per minggu dalam bulan (1–7, 8–14, ...)
  const perMinggu: Laporan['perMinggu'] = [];
  for (let i = 0; i < dihitung.length; i += 7) {
    const potong = rD.slice(i, i + 7);
    perMinggu.push({ label: `Mg ${i / 7 + 1}`, persen: rata(potong.map((x) => x.persen)) });
  }

  const perHariMinggu = NAMA_HARI.map((label, i) => {
    const xs = rD.filter((x) => (tanggalDari(x.hari).getDay() + 6) % 7 === i);
    return { label, persen: rata(xs.map((x) => x.persen)) };
  });

  const perItem: ItemBulan[] = items.map((it) => {
    const berlaku = itemUzur(it) ? dihitung.filter((h) => !uzur.has(h)) : dihitung;
    const done = (h: string) => selesai(it, log[h]?.[it.id]);
    const jumlah = semua.reduce((a, h) => {
      const v = log[h]?.[it.id];
      return a + (typeof v === 'number' ? v : 0);
    }, 0);
    const hariSelesai = berlaku.filter(done).length;
    return {
      item: it,
      persen: berlaku.length ? Math.round((hariSelesai / berlaku.length) * 100) : 0,
      hariSelesai,
      hariBerlaku: berlaku.length,
      jumlah,
      rantaiTerbaik: rantai(berlaku, done),
    };
  });

  const jumlahId = (id: string) => perItem.find((x) => x.item.id === id)?.jumlah ?? 0;
  const hariId = (id: string) => perItem.find((x) => x.item.id === id)?.hariSelesai ?? 0;
  const rakaat = perItem.filter((x) => x.item.jenis === 'rakaat').reduce((a, x) => a + x.jumlah, 0);
  const tahajud = semua.filter((h) => selesai({ jenis: 'rakaat' } as Item, log[h]?.tahajud)).length;
  const halamanBuku = jumlahId('baca-buku');
  const halamanNgaji = jumlahId('ngaji');
  const air = jumlahId('minum-air');
  const gerak = jumlahId('push-up') + jumlahId('sit-up') + jumlahId('squat');
  const dzikir = hariId('dzikir-pagi') + hariId('dzikir-petang');

  const padanan: Padanan[] = [];
  if (rakaat) padanan.push({ ikon: '🕌', nilai: angka(rakaat), label: 'rakaat shalat sunnah', ket: `≈ ${angka(rakaat * 2)} sujud` });
  if (tahajud) padanan.push({ ikon: '🌙', nilai: angka(tahajud), label: 'malam tahajud' });
  if (dzikir) padanan.push({ ikon: '📿', nilai: angka(dzikir), label: 'kali dzikir pagi & petang' });
  if (halamanNgaji) padanan.push({ ikon: '📖', nilai: angka(halamanNgaji), label: "halaman Al-Qur'an", ket: `≈ ${angka(halamanNgaji / 20, 1)} juz` });
  if (halamanBuku) padanan.push({ ikon: '📚', nilai: angka(halamanBuku), label: 'halaman buku', ket: `≈ ${angka(halamanBuku / 200, 1)} buku (200 hlm)` });
  if (air) padanan.push({ ikon: '💧', nilai: angka(air / 1000, 1), label: 'liter air', ket: `≈ ${angka(air / 600)} botol 600 ml` });
  if (gerak) padanan.push({ ikon: '💪', nilai: angka(gerak), label: 'gerakan olahraga', ket: `push up ${angka(jumlahId('push-up'))} · sit up ${angka(jumlahId('sit-up'))} · squat ${angka(jumlahId('squat'))}` });
  if (hariPuasa.size) padanan.push({ ikon: '🍽️', nilai: angka(hariPuasa.size), label: 'hari berpuasa' });

  const rataBulan = rata(rD.map((x) => x.persen));
  const hariSempurna = rD.filter((x) => x.persen === 100).length;
  const rantaiKonsisten = rantai(dihitung, (h) => (r.get(h)?.persen ?? 0) >= AMBANG_KONSISTEN);
  const capaian: CapaianBulan[] = [
    { ikon: '🌱', judul: 'Mulai Melangkah', ket: 'Mencatat minimal 7 hari bulan ini', tercapai: tercatat.length >= 7 },
    { ikon: '🔥', judul: 'Seminggu Penuh', ket: 'Rantai 7 hari ≥ 80%', tercapai: rantaiKonsisten >= 7 },
    { ikon: '⭐', judul: 'Hari Sempurna', ket: 'Minimal 5 hari 100%', tercapai: hariSempurna >= 5 },
    { ikon: '🏅', judul: 'Istiqamah', ket: 'Rata-rata bulan ≥ 80%', tercapai: rataBulan >= AMBANG_KONSISTEN },
    { ikon: '🌙', judul: 'Penghidup Malam', ket: '20 malam tahajud', tercapai: tahajud >= 20 },
    { ikon: '📖', judul: 'Satu Juz', ket: "Ngaji 20 halaman Al-Qur'an", tercapai: halamanNgaji >= 20 },
    { ikon: '📚', judul: 'Kutu Buku', ket: 'Membaca 300 halaman', tercapai: halamanBuku >= 300 },
    { ikon: '🕌', judul: 'Rumah di Surga', ket: '12 rakaat rawatib × 20 hari (≥ 240 rakaat)', tercapai: rakaat >= 240 },
    { ikon: '🍽️', judul: 'Ahli Puasa', ket: 'Puasa minimal 6 hari', tercapai: hariPuasa.size >= 6 },
  ];

  const [y, m] = bulan.split('-').map(Number);
  return {
    bulan,
    namaBulan: new Date(y, m - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
    hari: ringkas,
    rata: rataBulan,
    hariSempurna,
    hariKonsisten: rD.filter((x) => x.persen >= AMBANG_KONSISTEN).length,
    hariTercatat: tercatat.length,
    rantaiKonsisten,
    terbaik: urutPersen[0] ?? null,
    tersulit: urutPersen.length > 1 ? urutPersen[urutPersen.length - 1] : null,
    perMinggu,
    perHariMinggu,
    perItem,
    padanan,
    capaian,
    totalCentang: ringkas.reduce((a, x) => a + x.selesai, 0),
    hariPuasa: hariPuasa.size,
  };
}

// Kalimat penyemangat sesuai rata-rata bulan
export function predikat(p: number): { judul: string; ket: string } {
  if (p >= 90) return { judul: 'Luar biasa!', ket: '"Amalan yang paling dicintai Allah adalah yang paling kontinu walaupun sedikit." (HR. Bukhari 6464)' };
  if (p >= AMBANG_KONSISTEN) return { judul: 'Istiqamah', ket: 'Pertahankan, kebiasaan baik sudah terbentuk.' };
  if (p >= 50) return { judul: 'Terus bertumbuh', ket: 'Lebih dari separuh target tercapai. Fokus pada 1–2 habit yang paling sering terlewat.' };
  if (p > 0) return { judul: 'Awal yang baik', ket: 'Sedikit tapi rutin lebih baik. Coba kecilkan target supaya mudah dijaga.' };
  return { judul: 'Belum ada catatan', ket: 'Mulai catat hari ini; laporan bulan depan akan terisi.' };
}
