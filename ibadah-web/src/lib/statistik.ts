import { itemUzur, kunciHari, selesai, type Item, type Log, type LogHari } from './checklist';

// Statistik dihitung dari daftar item yang berlaku sekarang. Item yang sudah dihapus tidak ikut dihitung.

export type RingkasHari = { hari: string; selesai: number; total: number; persen: number; tercatat: boolean };

// Batas "hari konsisten": minimal 80% item selesai
export const AMBANG_KONSISTEN = 80;

// `uzur` = hari haid: item shalat dikeluarkan dari hitungan hari itu.
export function ringkasHari(items: Item[], hari: string, logHari: LogHari | undefined, uzur = false): RingkasHari {
  if (uzur) items = items.filter((it) => !itemUzur(it));
  const n = items.filter((it) => selesai(it, logHari?.[it.id])).length;
  return {
    hari,
    selesai: n,
    total: items.length,
    persen: items.length ? Math.round((n / items.length) * 100) : 0,
    tercatat: logHari !== undefined,
  };
}

export function geserHari(hari: string, delta: number): string {
  const [y, m, d] = hari.split('-').map((x) => parseInt(x, 10));
  return kunciHari(new Date(y, m - 1, d + delta));
}

export function tanggalDari(hari: string): Date {
  const [y, m, d] = hari.split('-').map((x) => parseInt(x, 10));
  return new Date(y, m - 1, d);
}

// Hari pertama yang punya catatan. Hari sebelum itu tidak dihitung sebagai "bolong".
export function hariPertama(log: Log, hariIni: string): string {
  const kunci = Object.keys(log).filter((k) => Object.keys(log[k] ?? {}).length > 0).sort();
  return kunci.length && kunci[0] < hariIni ? kunci[0] : hariIni;
}

// Daftar hari dari `awal` sampai `akhir` (inklusif).
function rentang(awal: string, akhir: string): string[] {
  const hasil: string[] = [];
  for (let h = awal; h <= akhir; h = geserHari(h, 1)) hasil.push(h);
  return hasil;
}

// Rantai berturut-turut yang berakhir hari ini. Hari ini yang belum memenuhi tidak memutus rantai,
// karena hari ini masih berjalan; rantai dihitung mulai kemarin.
function rantaiSekarang(hariUrut: string[], memenuhi: (h: string) => boolean): number {
  let i = hariUrut.length - 1;
  if (i >= 0 && !memenuhi(hariUrut[i])) i--;
  let n = 0;
  for (; i >= 0 && memenuhi(hariUrut[i]); i--) n++;
  return n;
}

function rantaiTerbaik(hariUrut: string[], memenuhi: (h: string) => boolean): number {
  let terbaik = 0;
  let n = 0;
  for (const h of hariUrut) {
    n = memenuhi(h) ? n + 1 : 0;
    terbaik = Math.max(terbaik, n);
  }
  return terbaik;
}

export type StatItem = {
  item: Item;
  persen30: number; // persentase hari selesai dalam 30 hari terakhir
  hari30: number; // jumlah hari yang dihitung (maksimal 30)
  rantai: number;
  rantaiTerbaik: number;
  totalSelesai: number; // jumlah hari selesai sepanjang catatan
  jumlah: number; // untuk item hitung: total nilai (misalnya total halaman)
};

export type Rangkuman = {
  hariIni: RingkasHari;
  rata7: number;
  rata30: number;
  hariSempurna: number;
  rantaiSempurna: number;
  rantaiSempurnaTerbaik: number;
  rantaiKonsisten: number;
  rantaiKonsistenTerbaik: number;
  totalCentang: number;
  hariTercatat: number;
  perItem: StatItem[];
  capaian: Capaian[];
};

const rata = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);

export function hitungRangkuman(items: Item[], log: Log, hariIni: string = kunciHari(), uzur: Set<string> = new Set()): Rangkuman {
  const semuaHari = rentang(hariPertama(log, hariIni), hariIni);
  const ringkas = new Map(semuaHari.map((h) => [h, ringkasHari(items, h, log[h], uzur.has(h))]));
  const persen = (h: string) => ringkas.get(h)?.persen ?? 0;

  // Rata-rata 7 dan 30 hari tidak memasukkan hari ini (masih berjalan) kecuali hanya hari ini yang ada.
  const lampau = semuaHari.length > 1 ? semuaHari.slice(0, -1) : semuaHari;
  const sempurna = (h: string) => persen(h) === 100;
  const konsisten = (h: string) => persen(h) >= AMBANG_KONSISTEN;

  const perItem: StatItem[] = items.map((it) => {
    const done = (h: string) => selesai(it, log[h]?.[it.id]);
    // Hari uzur dilewati untuk item shalat: tidak dihitung terlewat dan tidak memutus rantai
    const berlaku = itemUzur(it) && uzur.size ? semuaHari.filter((h) => !uzur.has(h)) : semuaHari;
    const hari30 = berlaku.filter((h) => h >= (semuaHari.slice(-30)[0] ?? h));
    const jumlah =
      it.jenis === 'hitung'
        ? semuaHari.reduce((acc, h) => {
            const v = log[h]?.[it.id];
            return acc + (typeof v === 'number' ? v : 0);
          }, 0)
        : 0;
    return {
      item: it,
      persen30: hari30.length ? Math.round((hari30.filter(done).length / hari30.length) * 100) : 0,
      hari30: hari30.length,
      rantai: rantaiSekarang(berlaku, done),
      rantaiTerbaik: rantaiTerbaik(berlaku, done),
      totalSelesai: berlaku.filter(done).length,
      jumlah,
    };
  });

  const r: Omit<Rangkuman, 'capaian'> = {
    hariIni: ringkas.get(hariIni)!,
    rata7: rata(lampau.slice(-7).map(persen)),
    rata30: rata(lampau.slice(-30).map(persen)),
    hariSempurna: semuaHari.filter(sempurna).length,
    rantaiSempurna: rantaiSekarang(semuaHari, sempurna),
    rantaiSempurnaTerbaik: rantaiTerbaik(semuaHari, sempurna),
    rantaiKonsisten: rantaiSekarang(semuaHari, konsisten),
    rantaiKonsistenTerbaik: rantaiTerbaik(semuaHari, konsisten),
    totalCentang: [...ringkas.values()].reduce((a, x) => a + x.selesai, 0),
    hariTercatat: semuaHari.length,
    perItem,
  };
  return { ...r, capaian: hitungCapaian(r, items, log, semuaHari.filter((h) => !uzur.has(h))) };
}

// ---------------------------------------------------------------------------
// Papan capaian

export type Capaian = {
  id: string;
  ikon: string;
  judul: string;
  syarat: string;
  nilai: number; // kemajuan sekarang (pakai yang terbaik, supaya capaian tidak hilang lagi)
  target: number;
  tercapai: boolean;
};

function capaian(id: string, ikon: string, judul: string, syarat: string, nilai: number, target: number): Capaian {
  return { id, ikon, judul, syarat, nilai: Math.min(nilai, target), target, tercapai: nilai >= target };
}

function hitungCapaian(r: Omit<Rangkuman, 'capaian'>, items: Item[], log: Log, semuaHari: string[]): Capaian[] {
  const stat = (id: string) => r.perItem.find((x) => x.item.id === id);
  const ada = (...ids: string[]) => ids.every((id) => items.some((x) => x.id === id));
  const hasil: Capaian[] = [
    capaian('langkah-pertama', '🌱', 'Langkah Pertama', 'Selesaikan satu item checklist', r.totalCentang, 1),
    capaian('hari-sempurna', '⭐', 'Hari Sempurna', 'Selesaikan semua item dalam sehari', r.hariSempurna, 1),
    capaian('konsisten-7', '🔥', 'Sepekan Istiqamah', `7 hari berturut-turut minimal ${AMBANG_KONSISTEN}%`, r.rantaiKonsistenTerbaik, 7),
    capaian('konsisten-30', '🏆', 'Sebulan Istiqamah', `30 hari berturut-turut minimal ${AMBANG_KONSISTEN}%`, r.rantaiKonsistenTerbaik, 30),
    capaian('sempurna-7', '💎', 'Sepekan Sempurna', '7 hari sempurna berturut-turut', r.rantaiSempurnaTerbaik, 7),
    capaian('centang-100', '✅', '100 Kebaikan', 'Total 100 item selesai', r.totalCentang, 100),
    capaian('centang-1000', '🌳', '1.000 Kebaikan', 'Total 1.000 item selesai', r.totalCentang, 1000),
  ];

  if (ada('tahajud')) {
    hasil.push(capaian('tahajud-7', '🌙', 'Pejuang Malam', 'Tahajud 7 malam berturut-turut', stat('tahajud')!.rantaiTerbaik, 7));
  }
  if (ada('dzikir-pagi', 'dzikir-petang')) {
    const keduanya = (h: string) =>
      selesai(items.find((x) => x.id === 'dzikir-pagi')!, log[h]?.['dzikir-pagi']) &&
      selesai(items.find((x) => x.id === 'dzikir-petang')!, log[h]?.['dzikir-petang']);
    hasil.push(
      capaian('dzikir-7', '📿', 'Penjaga Pagi Petang', 'Dzikir pagi dan petang 7 hari berturut-turut', rantaiTerbaik(semuaHari, keduanya), 7)
    );
  }
  if (ada('dhuha')) {
    hasil.push(capaian('dhuha-30', '☀️', 'Sahabat Dhuha', 'Shalat Dhuha 30 hari', stat('dhuha')!.totalSelesai, 30));
  }
  const rawatib = items.filter((x) => x.id.startsWith('qabliyah-') || x.id.startsWith('badiyah-'));
  if (rawatib.length) {
    const lengkap = (h: string) => rawatib.every((it) => selesai(it, log[h]?.[it.id]));
    hasil.push(
      capaian('rawatib', '🕌', 'Rawatib Lengkap', 'Semua qabliyah dan badiyah dalam sehari', semuaHari.filter(lengkap).length, 1)
    );
  }
  if (ada('minum-air')) {
    hasil.push(capaian('air-7', '💧', 'Terhidrasi', 'Target air 7 hari berturut-turut', stat('minum-air')!.rantaiTerbaik, 7));
  }
  if (ada('baca-buku')) {
    hasil.push(capaian('buku-500', '📚', 'Kutu Buku', 'Total 500 halaman buku', stat('baca-buku')!.jumlah, 500));
  }
  if (ada('ngaji')) {
    hasil.push(capaian('ngaji-100', '📖', 'Akrab dengan Al-Qur\'an', 'Total 100 halaman mengaji', stat('ngaji')!.jumlah, 100));
  }
  if (ada('push-up')) {
    hasil.push(capaian('pushup-1000', '💪', 'Seribu Push Up', 'Total 1.000 push up', stat('push-up')!.jumlah, 1000));
  }
  // Yang sudah tercapai di atas, lalu yang paling dekat tercapai
  return hasil.sort((a, b) => Number(b.tercapai) - Number(a.tercapai) || b.nilai / b.target - a.nilai / a.target);
}

// ---------------------------------------------------------------------------
// Kalender: beberapa minggu terakhir, minggu dimulai Senin

export type SelKalender = { hari: string; persen: number | null; hariIni: boolean } | null;

export function kalender(items: Item[], log: Log, minggu: number, hariIni: string = kunciHari(), uzur: Set<string> = new Set()): SelKalender[][] {
  const awalCatat = hariPertama(log, hariIni);
  const tglIni = tanggalDari(hariIni);
  const hariKe = (tglIni.getDay() + 6) % 7; // Senin = 0
  const senin = geserHari(hariIni, -hariKe - (minggu - 1) * 7);

  const baris: SelKalender[][] = [];
  for (let w = 0; w < minggu; w++) {
    const b: SelKalender[] = [];
    for (let d = 0; d < 7; d++) {
      const h = geserHari(senin, w * 7 + d);
      if (h > hariIni) b.push(null);
      else
        b.push({
          hari: h,
          persen: h < awalCatat ? null : ringkasHari(items, h, log[h], uzur.has(h)).persen,
          hariIni: h === hariIni,
        });
    }
    baris.push(b);
  }
  return baris;
}
