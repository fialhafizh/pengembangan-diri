import AsyncStorage from '@react-native-async-storage/async-storage';

import { catatPerubahan } from '../web/kotak-keluar';

import defaultJson from '../data/checklist-default.json';
import { jadwalHari, METODE_DEFAULT, type JadwalHari, type Lokasi, type MethodId } from './prayer';

export type Jenis = 'centang' | 'hitung' | 'rakaat';

export type KunciWaktu =
  | 'subuh' | 'terbit' | 'dhuhaMulai' | 'dhuhaAkhir' | 'dzuhur' | 'ashar'
  | 'maghrib' | 'isya' | 'tengahMalam' | 'subuhBesok';

export type Jendela = { mulai: KunciWaktu; selesai: KunciWaktu; tambahMenit?: number };

export type Item = {
  id: string;
  judul: string;
  jenis: Jenis;
  target?: number;
  langkah?: number;
  satuan?: string;
  pilihan?: number[];
  jendela: Jendela | null;
  // Jam pengingat (HH:MM) untuk item tanpa jendela, misalnya baca buku atau olahraga.
  pengingat?: string[];
};

// Nilai per item per hari: centang = boolean, hitung = angka, rakaat = jumlah rakaat (0 = belum)
export type Nilai = boolean | number;
export type LogHari = Record<string, Nilai>;
export type Log = Record<string, LogHari>;

const KUNCI_ITEM = 'checklist.item.v1';
const KUNCI_LOG = 'checklist.log.v1';
// Sekitar satu tahun riwayat untuk statistik
const SIMPAN_HARI = 400;

export const DEFAULT_ITEM = defaultJson.item as Item[];

export function kunciHari(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const h = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${h}`;
}

// Reset otomatis jam 00.00: hari baru berarti kunci hari baru. Tidak ada tombol tidur.

export async function ambilItem(): Promise<Item[]> {
  try {
    const raw = await AsyncStorage.getItem(KUNCI_ITEM);
    if (raw) return JSON.parse(raw) as Item[];
  } catch {
    // jatuh ke rekomendasi awal
  }
  return DEFAULT_ITEM;
}

export async function simpanItem(items: Item[]): Promise<void> {
  catatPerubahan({ t: 'item', items });
  try {
    await AsyncStorage.setItem(KUNCI_ITEM, JSON.stringify(items));
  } catch {
    // diabaikan
  }
}

// Mengembalikan daftar ke rekomendasi awal.
export async function kembalikanRekomendasi(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KUNCI_ITEM);
  } catch {
    // diabaikan
  }
}

export async function ambilLog(): Promise<Log> {
  try {
    const raw = await AsyncStorage.getItem(KUNCI_LOG);
    if (raw) return JSON.parse(raw) as Log;
  } catch {
    // kosong
  }
  return {};
}

export async function simpanNilai(hari: string, itemId: string, nilai: Nilai): Promise<Log> {
  const log = await ambilLog();
  catatPerubahan({ t: 'nilai', hari, id: itemId, nilai });
  const harian = { ...(log[hari] ?? {}), [itemId]: nilai };
  const next: Log = { ...log, [hari]: harian };

  // Simpan hanya beberapa hari terakhir supaya penyimpanan tidak membesar.
  const hariTersimpan = Object.keys(next).sort().slice(-SIMPAN_HARI);
  const dipangkas: Log = {};
  for (const h of hariTersimpan) dipangkas[h] = next[h];

  try {
    await AsyncStorage.setItem(KUNCI_LOG, JSON.stringify(dipangkas));
  } catch {
    // diabaikan
  }
  return dipangkas;
}

// Item shalat yang gugur saat haid (uzur). Dzikir pagi/petang tidak termasuk.
// Dalil: HR. Muslim 335c — wanita haid diperintahkan mengqadha puasa, tidak shalat.
export const itemUzur = (it: Pick<Item, 'id'>) =>
  it.id === 'tahajud' || it.id === 'dhuha' || it.id === 'witir' || it.id.startsWith('qabliyah-') || it.id.startsWith('badiyah-');

export function selesai(item: Item, nilai: Nilai | undefined): boolean {
  if (nilai === undefined) return false;
  if (item.jenis === 'centang') return nilai === true;
  if (item.jenis === 'hitung') return typeof nilai === 'number' && nilai >= (item.target ?? 0);
  return typeof nilai === 'number' && nilai > 0;
}

// Waktu absolut untuk satu kunci dari jadwal hari tertentu.
function waktuDari(kunci: KunciWaktu, j: JadwalHari, besok?: JadwalHari): Date {
  if (kunci === 'tengahMalam') {
    const d = new Date(j.isya);
    d.setHours(24, 0, 0, 0);
    return d;
  }
  if (kunci === 'subuhBesok') return (besok ?? j).subuh;
  if (kunci === 'dhuhaMulai') return j.dhuhaMulai;
  if (kunci === 'dhuhaAkhir') return j.dhuhaAkhir;
  return j[kunci];
}

// Jendela satu item pada tanggal tertentu. Dipakai untuk menjadwalkan pengingat.
export function jendelaPadaTanggal(
  item: Item,
  lokasi: Lokasi,
  metode: MethodId,
  tanggal: Date
): { mulai: Date; selesai: Date } | null {
  if (!item.jendela) return null;
  const j = item.jendela;
  const hariIni = jadwalHari(tanggal, lokasi, metode);
  const besok = new Date(tanggal);
  besok.setDate(besok.getDate() + 1);
  const hariBesok = jadwalHari(besok, lokasi, metode);
  const mulai = waktuDari(j.mulai, hariIni, hariBesok);
  let selesai = waktuDari(j.selesai, hariIni, hariBesok);
  if (j.tambahMenit) selesai = new Date(selesai.getTime() + j.tambahMenit * 60_000);
  return { mulai, selesai };
}

export type StatusJendela =
  | { tipe: 'tanpa' }
  | { tipe: 'aktif'; mulai: Date; selesai: Date }
  | { tipe: 'belum'; mulai: Date; selesai: Date }
  | { tipe: 'lewat'; mulai: Date; selesai: Date };

// Menentukan jendela untuk sebuah item pada waktu sekarang.
// Jendela dihitung untuk kemarin, hari ini, dan besok supaya shalat setelah tengah malam tetap tercakup.
export function statusJendela(
  item: Item,
  lokasi: Lokasi | null,
  metode: MethodId,
  sekarang: Date = new Date()
): StatusJendela {
  if (!item.jendela || !lokasi) return { tipe: 'tanpa' };

  const kemarin = new Date(sekarang);
  kemarin.setDate(kemarin.getDate() - 1);
  const besokD = new Date(sekarang);
  besokD.setDate(besokD.getDate() + 1);

  const jKemarin = jadwalHari(kemarin, lokasi, metode);
  const jHari = jadwalHari(sekarang, lokasi, metode);
  const jBesok = jadwalHari(besokD, lokasi, metode);

  const j = item.jendela;
  const instansi: { mulai: Date; selesai: Date }[] = [];
  for (const [jd, besok] of [[jKemarin, jHari], [jHari, jBesok]] as const) {
    const mulai = waktuDari(j.mulai, jd, besok);
    let selesai = waktuDari(j.selesai, jd, besok);
    if (j.tambahMenit) selesai = new Date(selesai.getTime() + j.tambahMenit * 60_000);
    instansi.push({ mulai, selesai });
  }

  // Aktif jika sekarang berada di salah satu instansi.
  const aktif = instansi.find((x) => sekarang >= x.mulai && sekarang < x.selesai);
  if (aktif) return { tipe: 'aktif', mulai: aktif.mulai, selesai: aktif.selesai };

  // Berikutnya: instansi yang belum mulai, dipilih yang paling dekat.
  const akan = instansi.filter((x) => x.mulai > sekarang).sort((a, b) => a.mulai.getTime() - b.mulai.getTime());
  if (akan.length) return { tipe: 'belum', mulai: akan[0].mulai, selesai: akan[0].selesai };

  const lewat = instansi.filter((x) => x.selesai <= sekarang).sort((a, b) => b.selesai.getTime() - a.selesai.getTime());
  return { tipe: 'lewat', mulai: lewat[0].mulai, selesai: lewat[0].selesai };
}

/** Gabungkan log dari bot Telegram (sinkron): nilai yang sudah ada di perangkat tidak ditimpa nilai kosong. */
export async function gabungLog(dari: Log): Promise<number> {
  const log = await ambilLog();
  let n = 0;
  for (const [hari, isi] of Object.entries(dari)) {
    for (const [id, v] of Object.entries(isi ?? {})) {
      const ada = log[hari]?.[id];
      if (v !== false && v !== 0 && ada !== v && (ada === undefined || ada === false || ada === 0)) {
        log[hari] = { ...(log[hari] ?? {}), [id]: v };
        n++;
      }
    }
  }
  if (!n) return 0;
  const dipangkas: Log = {};
  for (const h of Object.keys(log).sort().slice(-SIMPAN_HARI)) dipangkas[h] = log[h];
  try {
    await AsyncStorage.setItem(KUNCI_LOG, JSON.stringify(dipangkas));
  } catch {
    // diabaikan
  }
  return n;
}
