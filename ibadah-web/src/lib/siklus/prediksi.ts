import { kunciHari } from '../checklist';
import { geserHari, tanggalDari } from '../statistik';
import type { Aliran, Haid, SimpananSiklus } from './store';

// Prediksi siklus. Dasar ilmiah: riset/siklus/01-riset-siklus-menstruasi.md bagian 3.
// - Rata-rata berbobot 6 siklus terakhir (yang terbaru lebih berat).
// - Siklus ≥ 1,8× median dibuang karena kemungkinan besar ada haid yang lupa dicatat (Li dkk. 2021).
// - Ovulasi = haid berikutnya − 12 hari (fase luteal rata-rata 12,4 hari pada Bull dkk. 2019
//   dan 11,7 hari pada Najmabadi dkk. 2020; lihat riset/siklus/03 bagian 1).
// - Masa subur = ovulasi −5 s/d ovulasi +1 (Wilcox 1995), dilebarkan bila siklus bervariasi.

export const LUTEAL = 12;
const MAKS_SIKLUS_DIHITUNG = 6;
const BATAS_LUPA = 1.8;
const BAWAAN_PANJANG = 28;
const BAWAAN_LAMA = 5;

export const selisihHari = (a: string, b: string) =>
  Math.round((tanggalDari(b).getTime() - tanggalDari(a).getTime()) / 86_400_000);

export const KONTRASEPSI_HORMONAL = ['pil', 'suntik', 'implan', 'iudHormonal'];

export function haidUrut(s: SimpananSiklus): Haid[] {
  return [...s.haid].sort((a, b) => (a.mulai < b.mulai ? -1 : 1));
}

// Hari terakhir sebuah haid. Bila belum ditandai selesai: hari terakhir yang ada catatan alirannya,
// minimal sepanjang perkiraan lama haid, dan tidak melewati hari ini.
export function akhirHaid(s: SimpananSiklus, h: Haid, lamaPerkiraan: number, hariIni = kunciHari()): string {
  if (h.selesai) return h.selesai;
  let akhir = geserHari(h.mulai, lamaPerkiraan - 1);
  for (let i = 0; i < 15; i++) {
    const hari = geserHari(h.mulai, i);
    const a = s.catatan[hari]?.aliran;
    if (a && a !== 'bercak' && hari > akhir) akhir = hari;
  }
  return akhir > hariIni ? hariIni : akhir;
}

export type Siklus = { mulai: string; panjang: number; lamaHaid: number; diabaikan?: boolean };

// Siklus lengkap = dari satu haid sampai haid berikutnya.
export function daftarSiklus(s: SimpananSiklus, hariIni = kunciHari()): Siklus[] {
  const h = haidUrut(s);
  const lamaKira = perkiraanLamaDasar(s);
  const hasil: Siklus[] = [];
  for (let i = 0; i + 1 < h.length; i++) {
    const akhir = akhirHaid(s, h[i], lamaKira, hariIni);
    hasil.push({
      mulai: h[i].mulai,
      panjang: selisihHari(h[i].mulai, h[i + 1].mulai),
      lamaHaid: selisihHari(h[i].mulai, akhir) + 1,
    });
  }
  // Tandai siklus yang kemungkinan akibat lupa mencatat
  if (hasil.length >= 3) {
    const med = median(hasil.map((x) => x.panjang));
    for (const x of hasil) if (x.panjang >= med * BATAS_LUPA) x.diabaikan = true;
  }
  return hasil;
}

function median(xs: number[]): number {
  const a = [...xs].sort((p, q) => p - q);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

function angkaJawaban(s: SimpananSiklus, id: string): number | null {
  const v = s.onboarding.jawaban[id];
  return typeof v === 'number' ? v : null;
}

function perkiraanLamaDasar(s: SimpananSiklus): number {
  return angkaJawaban(s, 'lamaHaid') ?? BAWAAN_LAMA;
}

export type Estimasi = {
  panjang: number;
  lama: number;
  sd: number; // simpangan baku panjang siklus
  jumlah: number; // banyaknya siklus yang dipakai
  sumber: 'data' | 'jawaban' | 'bawaan';
};

export function estimasi(s: SimpananSiklus, hariIni = kunciHari()): Estimasi {
  const siklus = daftarSiklus(s, hariIni)
    .filter((x) => !x.diabaikan)
    .slice(-MAKS_SIKLUS_DIHITUNG);
  const jawabPanjang = angkaJawaban(s, 'panjangSiklus');
  const jawabLama = angkaJawaban(s, 'lamaHaid');

  if (siklus.length >= 2) {
    const bobot = siklus.map((_, i) => i + 1);
    const total = bobot.reduce((a, b) => a + b, 0);
    const panjang = siklus.reduce((a, x, i) => a + x.panjang * bobot[i], 0) / total;
    const rata = siklus.reduce((a, x) => a + x.panjang, 0) / siklus.length;
    const sd = Math.sqrt(siklus.reduce((a, x) => a + (x.panjang - rata) ** 2, 0) / (siklus.length - 1));
    const lama = siklus.reduce((a, x) => a + x.lamaHaid, 0) / siklus.length;
    return { panjang: Math.round(panjang), lama: Math.round(lama), sd, jumlah: siklus.length, sumber: 'data' };
  }
  if (siklus.length === 1 || jawabPanjang) {
    // Satu siklus tercatat dan ada jawaban onboarding: rata-ratakan keduanya
    const panjang =
      siklus.length === 1 && jawabPanjang
        ? Math.round((siklus[0].panjang + jawabPanjang) / 2)
        : siklus.length === 1
          ? siklus[0].panjang
          : jawabPanjang!;
    return {
      panjang,
      lama: jawabLama ?? (siklus[0]?.lamaHaid || BAWAAN_LAMA),
      sd: 3,
      jumlah: siklus.length,
      sumber: siklus.length ? 'data' : 'jawaban',
    };
  }
  return { panjang: BAWAAN_PANJANG, lama: jawabLama ?? BAWAAN_LAMA, sd: 3, jumlah: 0, sumber: 'bawaan' };
}

export type Fase = 'menstruasi' | 'folikular' | 'ovulasi' | 'luteal';

export function faseDari(hariSiklus: number, panjang: number, lama: number): Fase {
  const ovulasi = panjang - LUTEAL;
  if (hariSiklus <= lama) return 'menstruasi';
  if (hariSiklus >= ovulasi - 1 && hariSiklus <= ovulasi + 1) return 'ovulasi';
  if (hariSiklus < ovulasi - 1) return 'folikular';
  return 'luteal';
}

export type Prediksi = {
  mulaiTerakhir: string | null;
  hariSiklus: number | null;
  fase: Fase | null;
  sedangHaid: boolean;
  haidBerikut: string | null; // perkiraan hari pertama haid berikutnya
  rentang: [string, string] | null; // kemungkinan mulai
  selesaiBerikut: string | null;
  terlambat: number; // hari terlambat dari perkiraan (0 bila belum)
  ovulasi: string | null;
  subur: [string, string] | null;
  suburBerlaku: boolean; // false bila memakai kontrasepsi hormonal
  est: Estimasi;
};

function mulaiTerakhir(s: SimpananSiklus): string | null {
  const h = haidUrut(s);
  if (h.length) return h[h.length - 1].mulai;
  const j = s.onboarding.jawaban.haidTerakhir;
  return typeof j === 'string' ? j : null;
}

export function prediksi(s: SimpananSiklus, hariIni = kunciHari()): Prediksi {
  const est = estimasi(s, hariIni);
  const terakhir = mulaiTerakhir(s);
  const kontra = s.onboarding.jawaban.kontrasepsi;
  const suburBerlaku = !(typeof kontra === 'string' && KONTRASEPSI_HORMONAL.includes(kontra));
  const kosong: Prediksi = {
    mulaiTerakhir: null,
    hariSiklus: null,
    fase: null,
    sedangHaid: false,
    haidBerikut: null,
    rentang: null,
    selesaiBerikut: null,
    terlambat: 0,
    ovulasi: null,
    subur: null,
    suburBerlaku,
    est,
  };
  if (!terakhir || terakhir > hariIni) return kosong;

  const hariSiklus = selisihHari(terakhir, hariIni) + 1;
  const haid = sedangHaid(s, hariIni);
  const berikut = geserHari(terakhir, est.panjang);
  const terlambat = berikut < hariIni && !haid ? selisihHari(berikut, hariIni) : 0;
  const margin = Math.max(1, Math.min(7, Math.round(est.sd)));
  const ovulasi = geserHari(berikut, -LUTEAL);
  const lebar = Math.max(0, Math.min(4, Math.round(est.sd) - 2)) + (est.jumlah < 3 ? 1 : 0);

  return {
    mulaiTerakhir: terakhir,
    hariSiklus,
    fase: haid ? 'menstruasi' : faseDari(hariSiklus, est.panjang, est.lama),
    sedangHaid: haid,
    haidBerikut: berikut,
    rentang: [geserHari(berikut, -margin), geserHari(berikut, margin)],
    selesaiBerikut: geserHari(berikut, est.lama - 1),
    terlambat,
    ovulasi,
    subur: [geserHari(ovulasi, -5 - lebar), geserHari(ovulasi, 1 + lebar)],
    suburBerlaku,
    est,
  };
}

// Apakah hari tertentu termasuk haid yang dicatat (dipakai juga untuk uzur checklist).
export function sedangHaid(s: SimpananSiklus, hari: string, hariIni = kunciHari()): boolean {
  const lama = perkiraanLamaDasar(s);
  return s.haid.some((h) => h.mulai <= hari && hari <= akhirHaid(s, h, lama, hariIni));
}

// Semua hari haid yang dicatat. Dipakai statistik checklist untuk hari uzur.
export function hariHaidTercatat(s: SimpananSiklus, hariIni = kunciHari()): Set<string> {
  const lama = perkiraanLamaDasar(s);
  const hasil = new Set<string>();
  for (const h of s.haid) {
    const akhir = akhirHaid(s, h, lama, hariIni);
    for (let d = h.mulai; d <= akhir; d = geserHari(d, 1)) hasil.add(d);
  }
  return hasil;
}

export type StatusHari = {
  haid: 'tercatat' | 'prediksi' | null;
  subur: boolean;
  ovulasi: boolean;
  bercak: boolean;
  adaCatatan: boolean;
};

// Status tiap hari untuk kalender: haid tercatat, perkiraan haid hingga 3 siklus ke depan, masa subur, ovulasi.
export function petaKalender(s: SimpananSiklus, dari: string, sampai: string, hariIni = kunciHari()): Map<string, StatusHari> {
  const peta = new Map<string, StatusHari>();
  const tercatat = hariHaidTercatat(s, hariIni);
  const p = prediksi(s, hariIni);

  const prediksiHaid = new Set<string>();
  const subur = new Set<string>();
  const ovul = new Set<string>();
  if (p.haidBerikut) {
    // Perkiraan haid berikutnya; bila sudah terlambat, perkiraan digeser ke besok
    let mulai = p.terlambat > 0 ? geserHari(hariIni, 1) : p.haidBerikut;
    // Masa subur siklus berjalan
    if (p.suburBerlaku && p.subur && p.ovulasi) {
      for (let d = p.subur[0]; d <= p.subur[1]; d = geserHari(d, 1)) subur.add(d);
      ovul.add(p.ovulasi);
    }
    for (let k = 0; k < 3; k++) {
      if (!p.sedangHaid || k > 0) {
        for (let i = 0; i < p.est.lama; i++) prediksiHaid.add(geserHari(mulai, i));
      }
      const berikut = geserHari(mulai, p.est.panjang);
      if (p.suburBerlaku) {
        const o = geserHari(berikut, -LUTEAL);
        ovul.add(o);
        for (let d = geserHari(o, -5); d <= geserHari(o, 1); d = geserHari(d, 1)) subur.add(d);
      }
      mulai = berikut;
    }
  }

  for (let d = dari; d <= sampai; d = geserHari(d, 1)) {
    const c = s.catatan[d];
    const haid = tercatat.has(d) ? 'tercatat' : prediksiHaid.has(d) && d > hariIni ? 'prediksi' : null;
    peta.set(d, {
      haid,
      subur: !haid && subur.has(d) && d >= (p.mulaiTerakhir ?? d),
      ovulasi: !haid && ovul.has(d),
      bercak: c?.aliran === 'bercak' && !tercatat.has(d),
      adaCatatan: !!c && (!!c.aliran || Object.values(c.pilih).some((x) => x.length > 0) || !!c.teks),
    });
  }
  return peta;
}

// ---------------------------------------------------------------------------
// Perubahan data haid

// Mencatat aliran pada hari tertentu. Aliran (selain bercak) di luar haid membuat haid baru,
// atau memperpanjang haid yang baru selesai ≤ 2 hari sebelumnya.
export function terapkanAliran(s: SimpananSiklus, hari: string, aliran: Aliran | undefined, hariIni = kunciHari()) {
  const c = s.catatan[hari] ?? { pilih: {} };
  s.catatan[hari] = { ...c, aliran };
  if (!aliran || aliran === 'bercak') return;
  const lama = perkiraanLamaDasar(s);
  const dalam = s.haid.find((h) => h.mulai <= hari && hari <= akhirHaid(s, h, lama, hariIni));
  if (dalam) return;
  const dekat = s.haid.find((h) => {
    const akhir = akhirHaid(s, h, lama, hariIni);
    return akhir < hari && selisihHari(akhir, hari) <= 2;
  });
  if (dekat) {
    dekat.selesai = hari > (dekat.selesai ?? '') ? hari : dekat.selesai;
    return;
  }
  // Haid yang dimulai 1–3 hari setelah hari ini dicatat → mundurkan mulainya
  const sesudah = s.haid.find((h) => h.mulai > hari && selisihHari(hari, h.mulai) <= 3);
  if (sesudah) {
    sesudah.mulai = hari;
    return;
  }
  s.haid.push({ mulai: hari, selesai: hari < hariIni ? hari : undefined });
}

export function mulaiHaid(s: SimpananSiklus, hari: string) {
  if (s.haid.some((h) => h.mulai === hari)) return;
  // Tutup haid sebelumnya yang masih terbuka, paling lambat sehari sebelum haid baru
  const lama = perkiraanLamaDasar(s);
  const kemarin = geserHari(hari, -1);
  for (const h of s.haid) {
    if (h.selesai || h.mulai >= hari) continue;
    const akhir = akhirHaid(s, h, lama, kemarin);
    h.selesai = akhir > kemarin ? kemarin : akhir;
  }
  s.haid.push({ mulai: hari });
  const c = s.catatan[hari] ?? { pilih: {} };
  if (!c.aliran) s.catatan[hari] = { ...c, aliran: 'sedang' };
}

export function selesaiHaid(s: SimpananSiklus, hari: string) {
  const h = haidUrut(s).filter((x) => x.mulai <= hari).pop();
  if (h) h.selesai = hari;
}

export function hapusHaid(s: SimpananSiklus, mulai: string) {
  s.haid = s.haid.filter((h) => h.mulai !== mulai);
}

// Haid yang mencakup hari tertentu (untuk tombol edit di catatan harian)
export function haidPada(s: SimpananSiklus, hari: string, hariIni = kunciHari()): Haid | undefined {
  const lama = perkiraanLamaDasar(s);
  return s.haid.find((h) => h.mulai <= hari && hari <= akhirHaid(s, h, lama, hariIni));
}
