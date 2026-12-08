import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { kunciHari } from '../checklist';
import { geserHari } from '../statistik';
import { QARI_DEFAULT, type QariId } from './audio';
import { AYAT, ayatSurah, kunciAyat, SURAH } from './data';

// Tingkat hafalan per ayat
// 0 Belum · 1 Sedang dihafal · 2 Hafal · 3 Lancar · 4 Kokoh (mutqin)
export type Tingkat = 0 | 1 | 2 | 3 | 4;
export const NAMA_TINGKAT = ['Belum', 'Sedang dihafal', 'Hafal', 'Lancar', 'Kokoh'] as const;
export const WARNA_TINGKAT = ['#ECEFEE', '#F5D9A8', '#9FD8CE', '#2F9C8E', '#0B5D55'] as const;

export type Nilai = 'lancar' | 'ragu' | 'lupa';

export type DataAyat = {
  t: Tingkat;
  mulai?: string; // hari pertama dihafal (tingkat 1). 'lama' = hafalan sebelum memakai aplikasi
  hafal?: string; // hari pertama lulus uji (tingkat 2)
  lancar?: string[]; // hari-hari berbeda dengan nilai Lancar (maksimal 5 terakhir)
  lupa?: string; // terakhir dinilai Lupa
  ulang?: boolean; // perlu diulang segera (nilai Ragu atau Lupa)
  dinilai?: string; // hari terakhir dinilai
  catatan?: string; // catatan ayat mirip (mutasyabihat)
};

export type Harian = { baru: number; murajaah: number; xp: number; ketukan: number; tuntas?: boolean };

export type KuotaManzil = 'buku' | '5' | '2' | 'semua';

export type Pengaturan = {
  qari: QariId;
  dengar: number; // dengar berapa kali sebelum membaca
  baca: number; // baca sambil menghafal (buku: 20)
  gabung: number; // gabung dan setengah halaman (buku: 10)
  targetBaris: number; // hafalan baru per hari dalam baris mushaf (buku: 15 = 1 halaman, maks 30)
  kuota: KuotaManzil;
};

export type Simpanan = {
  versi: 1;
  ayat: Record<string, DataAyat>;
  disetor: Record<string, string>; // nomor surah -> tanggal disetor ke guru
  harian: Record<string, Harian>;
  xp: number;
  capaian: Record<string, string>; // id capaian -> tanggal terbuka
  manzil: { hari: string; segmen: string[]; penunjuk: number };
  pengaturan: Pengaturan;
};

export const PENGATURAN_DEFAULT: Pengaturan = {
  qari: QARI_DEFAULT,
  dengar: 10,
  baca: 20,
  gabung: 10,
  targetBaris: 15,
  kuota: 'buku',
};

export const XP = { ketuk: 1, hafal: 10, lancar: 5, kokoh: 10, murajaah: 1, tuntas: 20 };

const KUNCI = 'hafalan.v1';
const HARI_LANCAR = 3; // nilai Lancar di 3 hari berbeda -> tingkat Lancar
const HARI_KOKOH = 30; // 30 hari sejak hafal tanpa lupa -> Kokoh

function kosong(): Simpanan {
  return {
    versi: 1,
    ayat: {},
    disetor: {},
    harian: {},
    xp: 0,
    capaian: {},
    manzil: { hari: '', segmen: [], penunjuk: 0 },
    pengaturan: { ...PENGATURAN_DEFAULT },
  };
}

// ---------------------------------------------------------------------------
// Penyimpanan: satu salinan di memori, ditulis ke perangkat dengan jeda singkat.

let cache: Simpanan | null = null;
let memuat: Promise<Simpanan> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const pendengar = new Set<(s: Simpanan) => void>();

export function muatHafalan(): Promise<Simpanan> {
  if (cache) return Promise.resolve(cache);
  if (!memuat) {
    memuat = (async () => {
      try {
        const raw = await AsyncStorage.getItem(KUNCI);
        const s = raw ? (JSON.parse(raw) as Simpanan) : kosong();
        s.pengaturan = { ...PENGATURAN_DEFAULT, ...s.pengaturan };
        cache = s;
      } catch {
        cache = kosong();
      }
      return cache;
    })();
  }
  return memuat;
}

function tulisNanti() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    if (cache) AsyncStorage.setItem(KUNCI, JSON.stringify(cache)).catch(() => {});
  }, 400);
}

// Mengubah data. Semua layar yang memakai useHafalan ikut diperbarui.
export async function ubahHafalan(fn: (s: Simpanan) => void): Promise<Simpanan> {
  const s = await muatHafalan();
  fn(s);
  cache = { ...s };
  tulisNanti();
  for (const p of pendengar) p(cache);
  return cache;
}

export function useHafalan(): Simpanan | null {
  const [s, setS] = useState<Simpanan | null>(cache);
  useEffect(() => {
    pendengar.add(setS);
    muatHafalan().then(setS);
    return () => {
      pendengar.delete(setS);
    };
  }, []);
  return s;
}

// ---------------------------------------------------------------------------
// Bacaan data

export const tingkat = (s: Simpanan, k: string): Tingkat => s.ayat[k]?.t ?? 0;

export function harianDari(s: Simpanan, hari = kunciHari()): Harian {
  return s.harian[hari] ?? { baru: 0, murajaah: 0, xp: 0, ketukan: 0 };
}

function harianUbah(s: Simpanan, hari: string): Harian {
  if (!s.harian[hari]) s.harian[hari] = { baru: 0, murajaah: 0, xp: 0, ketukan: 0 };
  return s.harian[hari];
}

function tambahXp(s: Simpanan, hari: string, n: number) {
  s.xp += n;
  harianUbah(s, hari).xp += n;
}

export type RingkasTingkat = { total: number; hafal: number; lancar: number; kokoh: number; sedang: number };

// Hitungan per tingkat untuk sekumpulan ayat. "hafal" = tingkat 2 ke atas.
export function ringkasTingkat(s: Simpanan, kunci: string[]): RingkasTingkat {
  const r = { total: kunci.length, hafal: 0, lancar: 0, kokoh: 0, sedang: 0 };
  for (const k of kunci) {
    const t = tingkat(s, k);
    if (t >= 2) r.hafal++;
    if (t >= 3) r.lancar++;
    if (t >= 4) r.kokoh++;
    if (t === 1) r.sedang++;
  }
  return r;
}

export const kunciSurah = (no: number) => ayatSurah(no).map((x) => kunciAyat(x.s, x.a));
export const SEMUA_KUNCI = AYAT.map((x) => kunciAyat(x.s, x.a));

export const surahHafal = (s: Simpanan, no: number) => kunciSurah(no).every((k) => tingkat(s, k) >= 2);

// ---------------------------------------------------------------------------
// Perubahan

// Centang manual: menandai ayat yang sudah dihafal sebelum memakai aplikasi.
// Langsung dianggap Lancar dan masuk murajaah (manzil). Hapus centang = kembali Belum.
export function tandaiManual(kunci: string[], hafal: boolean) {
  return ubahHafalan((s) => {
    for (const k of kunci) {
      if (hafal) {
        if (tingkat(s, k) >= 3) continue;
        s.ayat[k] = { ...s.ayat[k], t: 3, mulai: 'lama', hafal: 'lama', ulang: false };
      } else {
        const lama = s.ayat[k];
        s.ayat[k] = { t: 0, catatan: lama?.catatan };
      }
    }
  });
}

// Satu bacaan dalam Mode Hafal (ketukan penghitung).
export function catatKetukan(n = 1) {
  const hari = kunciHari();
  return ubahHafalan((s) => {
    harianUbah(s, hari).ketukan += n;
    tambahXp(s, hari, n * XP.ketuk);
  });
}

// Segmen selesai dibaca 20 kali: ayatnya masuk tingkat "Sedang dihafal".
export function mulaiDihafal(kunci: string[]) {
  const hari = kunciHari();
  return ubahHafalan((s) => {
    for (const k of kunci) {
      const d = s.ayat[k];
      if (d && d.t >= 1) continue;
      s.ayat[k] = { ...d, t: 1, mulai: hari };
    }
  });
}

// Penilaian setelah membaca dari ingatan. Dipakai saat uji hafalan baru maupun murajaah.
export function nilaiAyat(kunci: string[], nilai: Nilai, murajaah: boolean) {
  const hari = kunciHari();
  return ubahHafalan((s) => {
    const h = harianUbah(s, hari);
    for (const k of kunci) {
      const d: DataAyat = { ...(s.ayat[k] ?? { t: 0 }) };
      d.dinilai = hari;
      if (murajaah) {
        h.murajaah++;
        tambahXp(s, hari, XP.murajaah);
      }

      if (nilai === 'lancar') {
        d.ulang = false;
        const hariLancar = new Set(d.lancar ?? []);
        hariLancar.add(hari);
        d.lancar = [...hariLancar].sort().slice(-5);
        if (d.t < 2) {
          d.t = 2;
          d.mulai = d.mulai ?? hari;
          if (!d.hafal) {
            d.hafal = hari;
            h.baru++;
            tambahXp(s, hari, XP.hafal);
          }
        } else if (d.t === 2 && d.lancar.length >= HARI_LANCAR) {
          d.t = 3;
          tambahXp(s, hari, XP.lancar);
        } else if (
          d.t === 3 &&
          d.lancar.length >= HARI_LANCAR &&
          cukupLama(d.hafal, hari, HARI_KOKOH) &&
          cukupLama(d.lupa, hari, HARI_KOKOH)
        ) {
          // Hafalan lama (centang manual) juga perlu 3 hari Lancar di aplikasi sebelum Kokoh
          d.t = 4;
          tambahXp(s, hari, XP.kokoh);
        }
      } else if (nilai === 'ragu') {
        d.ulang = true;
      } else {
        // Lupa: turun satu tingkat (minimal Sedang dihafal) dan perlu tiga hari Lancar lagi
        d.ulang = true;
        d.lupa = hari;
        d.lancar = [];
        if (d.t > 1) d.t = (d.t - 1) as Tingkat;
        if (d.t === 0) d.t = 1;
      }
      s.ayat[k] = d;
    }
  });
}

// true jika `sejak` kosong, hafalan lama, atau sudah lewat `hari` hari.
function cukupLama(sejak: string | undefined, hariIni: string, hari: number): boolean {
  if (!sejak || sejak === 'lama') return true;
  return sejak <= geserHari(hariIni, -hari);
}

export function simpanCatatan(k: string, catatan: string) {
  return ubahHafalan((s) => {
    s.ayat[k] = { ...(s.ayat[k] ?? { t: 0 }), catatan: catatan.trim() || undefined };
  });
}

export function tandaiSetor(no: number, sudah: boolean) {
  return ubahHafalan((s) => {
    if (sudah) s.disetor[String(no)] = kunciHari();
    else delete s.disetor[String(no)];
  });
}

export function ubahPengaturan(p: Partial<Pengaturan>) {
  return ubahHafalan((s) => {
    s.pengaturan = { ...s.pengaturan, ...p };
    // Kuota berubah: giliran murajaah hari ini disusun ulang
    if (p.kuota) s.manzil = { ...s.manzil, hari: '' };
  });
}

// Rencana hari ini tuntas: bonus sekali sehari.
export function tandaiTuntas() {
  const hari = kunciHari();
  return ubahHafalan((s) => {
    const h = harianUbah(s, hari);
    if (h.tuntas) return;
    h.tuntas = true;
    tambahXp(s, hari, XP.tuntas);
  });
}

export const jumlahSurah = SURAH.length;
