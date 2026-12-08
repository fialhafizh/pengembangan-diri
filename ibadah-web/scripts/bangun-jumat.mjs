// Membangun src/data/jumat.json (dipakai situs & bot) dari korpus dalil yang sudah dicocokkan ke sunnah.com.
// Jalankan: node scripts/bangun-jumat.mjs  (menyalin juga ke ../telegram-bot-ibadah/src/data/jumat.json)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const baca = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url)));
const D = { ...baca('shalat.json').dalil, ...baca('puasa.json').dalil };
const ambil = (id) => {
  const d = D[id];
  if (!d) throw new Error(`dalil ${id} tidak ada`);
  const { judul, arab, latin, arti, perawi, rujukan, derajat } = d;
  return { id, judul, arab, latin, arti, perawi, rujukan, derajat };
};

// Dicek di sunnah.com 8 Des 2026 (Chrome): mishkat:2175 (hasan, Al-Albani) dan virtues:37.
const KAHFI = {
  id: 'kahfi-jumat',
  judul: 'Keutamaan membaca Al-Kahfi pada hari Jumat',
  arab: 'مَنْ قَرَأَ سُورَةَ الْكَهْفِ فِي يَوْمِ الْجُمُعَةِ أَضَاءَ لَهُ النُّورُ مَا بَيْنَ الْجُمُعَتَيْنِ',
  arti: 'Siapa yang membaca surat Al-Kahfi pada hari Jumat, cahaya akan meneranginya di antara dua Jumat.',
  perawi: "Abu Sa'id Al-Khudri",
  rujukan: "Al-Baihaqi dalam Ad-Da'awat Al-Kabir; Misykatul Mashabih 2175",
  derajat: 'Hasan (Al-Albani)',
  tautan: 'https://sunnah.com/mishkat:2175',
};
const KAHFI_MALAM = {
  id: 'kahfi-malam',
  judul: 'Riwayat membaca Al-Kahfi pada malam Jumat',
  arab: 'مَنْ قَرَأَ سُورَةَ الْكَهْفِ لَيْلَةَ الْجُمُعَةِ، أَضَاءَ لَهُ مِنْ النُّورِ فِيمَا بَيْنَهُ وَبَيْنَ الْبَيْتِ الْعَتِيقِ',
  arti: 'Siapa yang membaca surat Al-Kahfi pada malam Jumat, ia diterangi cahaya sejauh antara dirinya dan Baitul \'Atiq (Ka\'bah).',
  perawi: "Abu Sa'id Al-Khudri (perkataan beliau)",
  rujukan: "Sunan Ad-Darimi 3312; Sunan Al-Baihaqi 5856; Shahih At-Targhib wat Tarhib 736",
  derajat: 'Shahih (Al-Albani, Shahih At-Targhib 736)',
  tautan: 'https://sunnah.com/virtues:37',
  catatan: 'Hari Jumat dalam syariat dimulai sejak Maghrib hari Kamis sampai Maghrib hari Jumat, sehingga Al-Kahfi bisa dibaca sejak Kamis malam.',
};

const sunnah = [
  { id: 'mandi', ikon: '🚿', judul: 'Mandi Jumat', isi: 'Mandi seperti mandi junub sebelum berangkat Jumat.', dalil: ['b879', 'b881'] },
  { id: 'wangi', ikon: '🌸', judul: 'Bersuci, memakai minyak rambut & wewangian', isi: 'Bersihkan diri semampunya dan pakai wewangian yang ada di rumah.', dalil: ['b883'] },
  { id: 'pakaian', ikon: '👔', judul: 'Memakai pakaian terbaik', isi: 'Berhias dengan pakaian yang indah dan bersih saat ke masjid.', dalil: ['q7_31'] },
  { id: 'awal', ikon: '🕰', judul: 'Berangkat lebih awal', isi: 'Semakin awal datang, semakin besar pahalanya, seperti berkurban unta.', dalil: ['b881'] },
  { id: 'tahiyat', ikon: '🕌', judul: 'Shalat tahiyatul masjid', isi: 'Tetap shalat dua rakaat ringan walau khatib sudah berkhutbah.', dalil: ['o16_2'] },
  { id: 'khutbah', ikon: '🤫', judul: 'Diam mendengarkan khutbah', isi: 'Tidak melangkahi bahu orang, tidak memisahkan dua orang, diam saat imam berkhutbah.', dalil: ['b883'] },
  { id: 'kahfi', ikon: '📖', judul: 'Membaca surat Al-Kahfi', isi: 'Sejak Kamis Maghrib sampai Jumat Maghrib.', dalil: ['kahfi-jumat', 'kahfi-malam'] },
  { id: 'shalawat', ikon: '💚', judul: 'Memperbanyak shalawat', isi: 'Shalawat kita diperlihatkan kepada Nabi ﷺ.', dalil: ['d1047'] },
  { id: 'doa', ikon: '🤲', judul: 'Memperbanyak doa, mencari waktu mustajab', isi: 'Ada satu saat pada hari Jumat ketika doa dikabulkan; banyak ulama menguatkan akhir waktu setelah Ashar.', dalil: ['b935'] },
  { id: 'ba-dahu', ikon: '🙏', judul: 'Empat rakaat setelah Jumat', isi: 'Shalat sunnah empat rakaat setelah shalat Jumat (atau dua rakaat di rumah).', dalil: ['o16_3'] },
];

const out = {
  versi: 1,
  catatan: 'Semua dalil dari korpus situs (dicocokkan ke sunnah.com 18 Okt 2026) dan dua riwayat Al-Kahfi yang dicek 8 Des 2026.',
  keutamaan: ['m854', 'q62_9'].map(ambil),
  sunnah: sunnah.map((s) => ({ ...s, dalil: s.dalil.map((id) => (id === 'kahfi-jumat' ? KAHFI : id === 'kahfi-malam' ? KAHFI_MALAM : ambil(id))) })),
  peringatan: [
    { judul: 'Jangan puasa hari Jumat saja', isi: 'Boleh bila disertai puasa sehari sebelum atau sesudahnya, atau bertepatan dengan puasa yang biasa dilakukan.', dalil: [ambil('b1985')] },
    { judul: 'Jangan mengkhususkan malam Jumat untuk shalat malam', isi: 'Shalat malam tetap baik setiap malam, tetapi malam Jumat tidak dikhususkan dengan qiyam tertentu.', dalil: [ambil('m1144b')] },
  ],
  subuh: ambil('b891'),
};
const teks = JSON.stringify(out);
writeFileSync(new URL('../src/data/jumat.json', import.meta.url), teks);
const bot = new URL('../../telegram-bot-ibadah/src/data/jumat.json', import.meta.url);
if (existsSync(new URL('../../telegram-bot-ibadah/src/data/', import.meta.url))) writeFileSync(bot, teks);
console.log('jumat.json', out.sunnah.length, 'sunnah,', teks.length, 'byte');
