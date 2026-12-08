import { kunciHari } from '../checklist';
import { geserHari, tanggalDari } from '../statistik';
import pilihanData from '../../data/siklus/catatan-pilihan.json';
import edukasi from '../../data/siklus/edukasi.json';
import { daftarSiklus, faseDari, haidUrut, prediksi, selisihHari, type Fase, type Siklus } from './prediksi';
import type { SimpananSiklus } from './store';

// Analisis siklus dan gejala. Batas normal: FIGO 2018 untuk dewasa, ACOG CO 651 untuk remaja.
// Lihat riset/siklus/01-riset-siklus-menstruasi.md bagian 2.

type Pilihan = { id: string; label: string; ikon: string; pmdd?: string; tunggal?: boolean; darurat?: boolean };
type Kelompok = { id: string; judul: string; ikon: string; pilihan: Pilihan[]; tunggal?: boolean; opsional?: boolean };

export const KELOMPOK = pilihanData.kelompok as Kelompok[];
export const ALIRAN = pilihanData.aliran;

const LABEL_PILIHAN = new Map<string, Pilihan & { kelompok: string }>();
for (const k of KELOMPOK) for (const p of k.pilihan) LABEL_PILIHAN.set(`${k.id}:${p.id}`, { ...p, kelompok: k.id });
export const infoPilihan = (kelompok: string, id: string) => LABEL_PILIHAN.get(`${kelompok}:${id}`);

// ---------------------------------------------------------------------------
// Kelompok usia

export type KelompokUsia = 'remaja' | 'dewasaMuda' | 'dewasa' | 'dewasaAkhir' | 'perimenopause';

export function kelompokUsia(s: SimpananSiklus): KelompokUsia {
  const usia = typeof s.onboarding.jawaban.usia === 'number' ? s.onboarding.jawaban.usia : 25;
  if (usia < 18) return 'remaja';
  if (usia <= 25) return 'dewasaMuda';
  if (usia <= 41) return 'dewasa';
  if (usia <= 45) return 'dewasaAkhir';
  return 'perimenopause';
}

export function batasPanjang(k: KelompokUsia): [number, number] {
  return k === 'remaja' ? [21, 45] : [24, 38];
}

// FIGO 2018: selisih terpendek–terpanjang ≤ 9 hari (18–25 & 42–45 th), ≤ 7 hari (26–41 th)
export function batasVariasi(k: KelompokUsia): number | null {
  if (k === 'dewasa') return 7;
  if (k === 'dewasaMuda' || k === 'dewasaAkhir') return 9;
  return null; // remaja & perimenopause: variasi tinggi masih wajar
}

export type Nilai = { nilai: string; status: 'normal' | 'perhatian' | 'info'; label: string; penjelasan: string };

export function nilaiPanjang(panjang: number, k: KelompokUsia): Nilai {
  const [min, maks] = batasPanjang(k);
  const sumber = k === 'remaja' ? 'Pada remaja, siklus 21–45 hari masih wajar (ACOG).' : 'Normal untuk dewasa: 24–38 hari (FIGO 2018). Rentang umum yang sering disebut: 21–35 hari.';
  if (panjang < min)
    return { nilai: `${panjang} hari`, status: 'perhatian', label: 'Lebih pendek dari normal', penjelasan: `${sumber} Bila siklus pendek berulang, bicarakan dengan dokter.` };
  if (panjang > maks)
    return { nilai: `${panjang} hari`, status: 'perhatian', label: 'Lebih panjang dari normal', penjelasan: `${sumber} Siklus panjang yang berulang bisa terkait stres, berat badan, tiroid, atau PMOS.` };
  return { nilai: `${panjang} hari`, status: 'normal', label: 'Normal', penjelasan: sumber };
}

export function nilaiLama(lama: number): Nilai {
  if (lama > 8)
    return { nilai: `${lama} hari`, status: 'perhatian', label: 'Lebih lama dari normal', penjelasan: 'Haid normal paling lama 8 hari (FIGO 2018). NHS menyarankan ke dokter bila lebih dari 7 hari.' };
  if (lama > 7)
    return { nilai: `${lama} hari`, status: 'info', label: 'Batas atas normal', penjelasan: 'Umumnya 2–7 hari. Delapan hari masih termasuk batas FIGO, tetapi perhatikan bila terus memanjang.' };
  if (lama < 2)
    return { nilai: `${lama} hari`, status: 'info', label: 'Sangat singkat', penjelasan: 'Umumnya 2–7 hari. Haid sangat singkat bisa wajar, terutama dengan kontrasepsi hormonal. Pastikan semua hari haid sudah dicatat.' };
  return { nilai: `${lama} hari`, status: 'normal', label: 'Normal', penjelasan: 'Haid normal berlangsung 2–7 hari, rata-rata 5 hari, paling deras di dua hari pertama.' };
}

export function nilaiVariasi(siklus: Siklus[], k: KelompokUsia): Nilai | null {
  const pakai = siklus.filter((x) => !x.diabaikan).slice(-12);
  if (pakai.length < 3) return null;
  const min = Math.min(...pakai.map((x) => x.panjang));
  const maks = Math.max(...pakai.map((x) => x.panjang));
  const selisih = maks - min;
  const batas = batasVariasi(k);
  const nilai = `${min}–${maks} hari`;
  if (batas === null) {
    return {
      nilai,
      status: 'info',
      label: selisih <= 7 ? 'Teratur' : 'Bervariasi',
      penjelasan:
        k === 'remaja'
          ? 'Pada tahun-tahun awal setelah haid pertama, siklus sering bervariasi. Periksakan bila masih tidak teratur 2 tahun setelah haid pertama atau jeda lebih dari 90 hari.'
          : 'Menjelang menopause, siklus makin bervariasi. Variasi 7 hari atau lebih yang menetap menandai transisi menopause awal (STRAW+10).',
    };
  }
  if (selisih > batas)
    return {
      nilai,
      status: 'perhatian',
      label: 'Tidak teratur',
      penjelasan: `Selisih siklus terpendek dan terpanjang ${selisih} hari, di atas batas ${batas} hari untuk usiamu (FIGO 2018). Stres, perubahan berat badan, tiroid, atau PMOS bisa menjadi penyebab. Bicarakan bila berlanjut.`,
    };
  return { nilai, status: 'normal', label: 'Teratur', penjelasan: `Selisih ${selisih} hari, masih dalam batas ${batas} hari untuk usiamu (FIGO 2018).` };
}

// ---------------------------------------------------------------------------
// Fase setiap hari tercatat, memakai siklus nyata bila ada

export type InfoHari = { fase: Fase; hariSiklus: number; premenstruasi: boolean; pascaHaid: boolean; siklusKe: number };

export function petaFase(s: SimpananSiklus, hariIni = kunciHari()): Map<string, InfoHari> {
  const h = haidUrut(s);
  const p = prediksi(s, hariIni);
  const siklus = daftarSiklus(s, hariIni);
  const peta = new Map<string, InfoHari>();
  for (const hari of Object.keys(s.catatan)) {
    let i = -1;
    for (let k = 0; k < h.length; k++) if (h[k].mulai <= hari) i = k;
    if (i < 0) continue;
    const mulai = h[i].mulai;
    const berikut = h[i + 1]?.mulai;
    const panjang = berikut ? selisihHari(mulai, berikut) : p.est.panjang;
    const lama = siklus[i]?.lamaHaid ?? p.est.lama;
    const hs = selisihHari(mulai, hari) + 1;
    const keBerikut = berikut ? selisihHari(hari, berikut) : null;
    peta.set(hari, {
      fase: faseDari(hs, panjang, lama),
      hariSiklus: hs,
      // 7 hari sebelum haid berikutnya; hanya bila haid berikutnya benar-benar tercatat
      premenstruasi: keBerikut !== null && keBerikut >= 1 && keBerikut <= 7,
      // minggu setelah haid (hari ke-5 sampai 11), pembanding untuk PMDD
      pascaHaid: hs >= lama + 1 && hs <= lama + 7,
      siklusKe: i,
    });
  }
  return peta;
}

// ---------------------------------------------------------------------------
// Pola gejala

export type Pola = {
  kunci: string; // kelompok:id
  label: string;
  ikon: string;
  jumlah: number;
  fase: Record<Fase, number>;
  faseUtama: Fase;
  persenFaseUtama: number;
  premenstruasi: boolean; // pola PMS: berulang di 7 hari sebelum haid pada ≥ 2 siklus
};

const KELOMPOK_POLA = ['gejala', 'mood', 'mental', 'tidur', 'energi', 'keputihan'];

export function polaGejala(s: SimpananSiklus, hariIni = kunciHari()): Pola[] {
  const fase = petaFase(s, hariIni);
  const kumpul = new Map<string, { jumlah: number; fase: Record<Fase, number>; siklusPms: Set<number>; diPms: number }>();
  for (const [hari, c] of Object.entries(s.catatan)) {
    const f = fase.get(hari);
    for (const k of KELOMPOK_POLA) {
      for (const id of c.pilih[k] ?? []) {
        if (id === 'baik' || id === 'normal' || id === 'tidakAda' || id === 'nyenyak') continue;
        const kunci = `${k}:${id}`;
        if (!kumpul.has(kunci)) kumpul.set(kunci, { jumlah: 0, fase: { menstruasi: 0, folikular: 0, ovulasi: 0, luteal: 0 }, siklusPms: new Set(), diPms: 0 });
        const x = kumpul.get(kunci)!;
        x.jumlah++;
        if (f) {
          x.fase[f.fase]++;
          if (f.premenstruasi) {
            x.siklusPms.add(f.siklusKe);
            x.diPms++;
          }
        }
      }
    }
  }
  const hasil: Pola[] = [];
  for (const [kunci, x] of kumpul) {
    const info = LABEL_PILIHAN.get(kunci);
    if (!info) continue;
    const totalFase = Object.values(x.fase).reduce((a, b) => a + b, 0);
    const utama = (Object.entries(x.fase) as [Fase, number][]).sort((a, b) => b[1] - a[1])[0];
    hasil.push({
      kunci,
      label: info.label,
      ikon: info.ikon,
      jumlah: x.jumlah,
      fase: x.fase,
      faseUtama: utama[0],
      persenFaseUtama: totalFase ? Math.round((utama[1] / totalFase) * 100) : 0,
      premenstruasi: x.siklusPms.size >= 2 && x.diPms / Math.max(1, x.jumlah) >= 0.5,
    });
  }
  return hasil.sort((a, b) => b.jumlah - a.jumlah);
}

// ---------------------------------------------------------------------------
// Skrining pola PMDD (bukan diagnosis). Kriteria DSM-5 disederhanakan:
// ≥ 5 dari 11 kategori gejala di 7 hari sebelum haid, termasuk ≥ 1 gejala suasana hati,
// berulang pada ≥ 2 siklus, dan sebagian besar mereda di minggu setelah haid.

const KATEGORI_MOOD = ['labil', 'marah', 'sedih', 'cemas'];

export type HasilPmdd = { siklusCocok: number; siklusDinilai: number; kategori: string[]; cocok: boolean };

export function skriningPmdd(s: SimpananSiklus, hariIni = kunciHari()): HasilPmdd {
  const fase = petaFase(s, hariIni);
  const perSiklus = new Map<number, { pms: Set<string>; pasca: Set<string> }>();
  for (const [hari, c] of Object.entries(s.catatan)) {
    const f = fase.get(hari);
    if (!f || (!f.premenstruasi && !f.pascaHaid)) continue;
    if (!perSiklus.has(f.siklusKe)) perSiklus.set(f.siklusKe, { pms: new Set(), pasca: new Set() });
    const x = perSiklus.get(f.siklusKe)!;
    for (const [k, ids] of Object.entries(c.pilih)) {
      for (const id of ids) {
        const kat = LABEL_PILIHAN.get(`${k}:${id}`)?.pmdd;
        if (!kat) continue;
        (f.premenstruasi ? x.pms : x.pasca).add(kat);
      }
    }
  }
  let cocok = 0;
  let dinilai = 0;
  const semua = new Set<string>();
  for (const x of perSiklus.values()) {
    if (x.pms.size === 0) continue;
    dinilai++;
    const adaMood = [...x.pms].some((k) => KATEGORI_MOOD.includes(k));
    const mereda = [...x.pms].filter((k) => x.pasca.has(k)).length <= 1;
    if (x.pms.size >= 5 && adaMood && mereda) {
      cocok++;
      x.pms.forEach((k) => semua.add(k));
    }
  }
  return { siklusCocok: cocok, siklusDinilai: dinilai, kategori: [...semua], cocok: cocok >= 2 };
}

// ---------------------------------------------------------------------------
// Tidur dan energi per fase

const SKOR_ENERGI: Record<string, number> = { sangatRendah: 1, rendah: 2, normal: 3, tinggi: 4 };
const TIDUR_TERGANGGU = ['terbangun', 'sulitTidur', 'mimpiBuruk', 'bangunLelah'];

export type PolaTubuh = {
  tidurRata: Partial<Record<Fase, number>>;
  tidurTerganggu: Partial<Record<Fase, number>>; // persen hari dengan tidur terganggu
  energiRata: Partial<Record<Fase, number>>; // 1–4
};

export function polaTubuh(s: SimpananSiklus, hariIni = kunciHari()): PolaTubuh {
  const fase = petaFase(s, hariIni);
  const tidur: Record<string, number[]> = {};
  const ganggu: Record<string, [number, number]> = {};
  const energi: Record<string, number[]> = {};
  for (const [hari, c] of Object.entries(s.catatan)) {
    const f = fase.get(hari)?.fase;
    if (!f) continue;
    if (c.tidurJam) (tidur[f] ??= []).push(c.tidurJam);
    const t = c.pilih.tidur ?? [];
    if (t.length) {
      ganggu[f] ??= [0, 0];
      ganggu[f][1]++;
      if (t.some((x) => TIDUR_TERGANGGU.includes(x))) ganggu[f][0]++;
    }
    const e = c.pilih.energi?.[0];
    if (e && SKOR_ENERGI[e]) (energi[f] ??= []).push(SKOR_ENERGI[e]);
  }
  const rata = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10;
  const hasil: PolaTubuh = { tidurRata: {}, tidurTerganggu: {}, energiRata: {} };
  for (const [f, xs] of Object.entries(tidur)) hasil.tidurRata[f as Fase] = rata(xs);
  for (const [f, [a, b]] of Object.entries(ganggu)) hasil.tidurTerganggu[f as Fase] = Math.round((a / b) * 100);
  for (const [f, xs] of Object.entries(energi)) hasil.energiRata[f as Fase] = rata(xs);
  return hasil;
}

// ---------------------------------------------------------------------------
// Kapan ke dokter: dicocokkan dengan data yang dicatat

export type Peringatan = { id: string; teks: string; bukti: string; segera: boolean };

const TEKS_DOKTER = new Map(edukasi.keDokter.map((x) => [x.id, x]));

function adaPilihan(s: SimpananSiklus, kelompok: string, id: string, sejak: string): string[] {
  return Object.entries(s.catatan)
    .filter(([h, c]) => h >= sejak && (c.pilih[kelompok] ?? []).includes(id))
    .map(([h]) => h);
}

export function peringatan(s: SimpananSiklus, hariIni = kunciHari()): Peringatan[] {
  const k = kelompokUsia(s);
  const [min, maks] = batasPanjang(k);
  const siklus = daftarSiklus(s, hariIni).filter((x) => !x.diabaikan);
  const tiga = siklus.slice(-3);
  const hasil: Peringatan[] = [];
  const tambah = (id: string, bukti: string) => {
    const t = TEKS_DOKTER.get(id);
    if (t) hasil.push({ id, teks: t.teks, bukti, segera: t.segera });
  };
  const sejak90 = geserHari(hariIni, -90);
  const sejak14 = geserHari(hariIni, -14);

  if (adaPilihan(s, 'mental', 'menyakitiDiri', sejak14).length)
    tambah('menyakitiDiri', 'Kamu mencatat pikiran menyakiti diri dalam 2 minggu terakhir. Kamu tidak sendirian, dan bantuan tersedia sekarang.');

  const pendek = tiga.filter((x) => x.panjang < min).length;
  if (pendek >= 2) tambah('siklusPendek', `${pendek} dari ${tiga.length} siklus terakhir lebih pendek dari ${min} hari.`);
  const panjang = tiga.filter((x) => x.panjang > maks).length;
  if (panjang >= 2) tambah('siklusPanjang', `${panjang} dari ${tiga.length} siklus terakhir lebih panjang dari ${maks} hari.`);

  const h = haidUrut(s);
  const terakhir = h[h.length - 1]?.mulai;
  const hamil = adaPilihan(s, 'tes', 'hamilPositif', geserHari(hariIni, -280)).length > 0;
  if (terakhir && !hamil && k !== 'perimenopause' && selisihHari(terakhir, hariIni) >= 90)
    tambah('tidakHaid', `Sudah ${selisihHari(terakhir, hariIni)} hari sejak haid terakhir tercatat.`);

  const lama = siklus.slice(-3).filter((x) => x.lamaHaid > 8).length;
  if (lama >= 1) tambah('haidLama', `${lama} haid terakhir berlangsung lebih dari 8 hari.`);

  // Haid berat: ≥ 3 hari deras dalam satu haid, atau sangat deras/gumpalan, di 90 hari terakhir
  const deras = Object.entries(s.catatan).filter(([hr, c]) => hr >= sejak90 && (c.aliran === 'deras' || c.aliran === 'sangatDeras'));
  const sangat = deras.filter(([, c]) => c.aliran === 'sangatDeras').length;
  if (deras.length >= 6 || sangat >= 2)
    tambah('haidBerat', `${deras.length} hari deras${sangat ? `, termasuk ${sangat} hari sangat deras/gumpalan` : ''} dalam 90 hari terakhir.`);

  const luar = adaPilihan(s, 'gejala', 'perdarahanLuar', sejak90).length;
  const bercak = Object.entries(s.catatan).filter(([hr, c]) => hr >= sejak90 && c.aliran === 'bercak').length;
  if (luar + bercak >= 2) tambah('perdarahanLuar', `Tercatat ${luar + bercak} hari bercak atau perdarahan di luar haid dalam 90 hari terakhir.`);

  const kram = adaPilihan(s, 'gejala', 'kram', sejak90).length + adaPilihan(s, 'gejala', 'nyeriPanggul', sejak90).length;
  const nyeriOnboarding = s.onboarding.jawaban.nyeri === 'berat';
  if (nyeriOnboarding || kram >= 12)
    tambah('nyeriBerat', nyeriOnboarding ? 'Kamu menyebut nyeri haidmu berat sampai tidak bisa beraktivitas.' : `Nyeri perut/panggul tercatat ${kram} hari dalam 90 hari terakhir.`);

  const nyeriLain = adaPilihan(s, 'intim', 'nyeriBerhubungan', sejak90).length + adaPilihan(s, 'gejala', 'nyeriBak', sejak90).length;
  if (nyeriLain >= 2) tambah('nyeriLain', `Nyeri saat berhubungan atau buang air kecil tercatat ${nyeriLain} kali.`);

  const keputihan = Object.entries(s.catatan).filter(([hr, c]) => hr >= geserHari(hariIni, -30) && (c.pilih.keputihan ?? []).includes('tidakBiasa')).length;
  const gatal = adaPilihan(s, 'gejala', 'gatal', geserHari(hariIni, -30)).length;
  if (keputihan >= 2 || (keputihan >= 1 && gatal >= 1)) tambah('keputihan', `Keputihan tidak biasa tercatat ${keputihan} kali dalam 30 hari terakhir.`);

  const pmdd = skriningPmdd(s, hariIni);
  if (pmdd.cocok) tambah('pmdd', `Pola gejala suasana hati berat menjelang haid tercatat pada ${pmdd.siklusCocok} siklus.`);

  return hasil.sort((a, b) => Number(b.segera) - Number(a.segera));
}

// ---------------------------------------------------------------------------
// Profil awal dari onboarding: IMT, aktivitas, tidur

export type Ringkasan = { judul: string; nilai: string; status: 'normal' | 'perhatian' | 'info'; teks: string }[];

export function imt(tinggiCm: number, beratKg: number) {
  const v = beratKg / (tinggiCm / 100) ** 2;
  let kategori = 'Normal';
  let status: 'normal' | 'perhatian' = 'normal';
  if (v < 17) [kategori, status] = ['Sangat kurus', 'perhatian'];
  else if (v < 18.5) [kategori, status] = ['Kurus', 'perhatian'];
  else if (v <= 25) [kategori, status] = ['Normal', 'normal'];
  else if (v <= 27) [kategori, status] = ['Gemuk', 'perhatian'];
  else [kategori, status] = ['Obesitas', 'perhatian'];
  return { nilai: Math.round(v * 10) / 10, kategori, status };
}

export function ringkasanProfil(s: SimpananSiklus): Ringkasan {
  const j = s.onboarding.jawaban;
  const r: Ringkasan = [];
  const p = prediksi(s);

  r.push({
    judul: 'Siklus',
    nilai: `${p.est.panjang} hari · haid ${p.est.lama} hari`,
    status: 'info',
    teks:
      p.est.sumber === 'bawaan'
        ? 'Memakai perkiraan umum dulu. Catat haidmu agar perkiraan menyesuaikan dengan tubuhmu.'
        : 'Perkiraan awal dari jawabanmu. Setelah 3 siklus tercatat, aplikasi menilai keteraturan secara otomatis.',
  });

  const tinggi = typeof j.tinggi === 'number' ? j.tinggi : null;
  const berat = typeof j.berat === 'number' ? j.berat : null;
  if (tinggi && berat) {
    const b = imt(tinggi, berat);
    r.push({
      judul: 'Indeks Massa Tubuh',
      nilai: `${b.nilai} · ${b.kategori}`,
      status: b.status,
      teks:
        b.status === 'normal'
          ? 'IMT normal menurut kategori Kemenkes (18,5–25,0).'
          : 'IMT di luar rentang normal Kemenkes (18,5–25,0) berkaitan dengan siklus yang lebih panjang dan bervariasi. Perubahan bertahap lebih aman daripada drastis.',
    });
  }

  const akt = j.aktivitas;
  if (typeof akt === 'string') {
    const map: Record<string, [string, 'normal' | 'perhatian' | 'info', string]> = {
      jarang: ['Rendah', 'perhatian', 'Di bawah anjuran WHO (150–300 menit/minggu). Mulai dari jalan kaki 10–15 menit sehari.'],
      ringan: ['Ringan', 'info', 'Sudah bergerak, belum mencapai 150 menit/minggu. Tambah sedikit demi sedikit.'],
      sedang: ['Cukup', 'normal', 'Memenuhi anjuran WHO. Tambahkan latihan kekuatan 2 kali seminggu.'],
      tinggi: ['Tinggi', 'info', 'Sangat aktif. Pastikan asupan makan cukup; olahraga berat dengan energi kurang bisa membuat haid berhenti.'],
    };
    const [nilai, status, teks] = map[akt] ?? ['–', 'info', ''];
    r.push({ judul: 'Tingkat aktivitas', nilai, status, teks });
  }

  const dur = j.durasiTidur;
  const kual = j.kualitasTidur;
  if (typeof dur === 'string') {
    const kurang = dur === '<5' || dur === '5-6';
    const pas = dur === '7-9';
    const kualitasTeks: Record<string, string> = {
      nyenyak: 'kualitas nyenyak',
      terbangun: 'sering terbangun',
      sulitTidur: 'sulit memulai tidur',
      tidakSegar: 'bangun tidak segar',
    };
    r.push({
      judul: 'Pola tidur',
      nilai: `${dur.replace('-', '–')} jam${typeof kual === 'string' ? ` · ${kualitasTeks[kual] ?? ''}` : ''}`,
      status: pas && kual === 'nyenyak' ? 'normal' : kurang || kual === 'terbangun' || kual === 'sulitTidur' ? 'perhatian' : 'info',
      teks: kurang
        ? 'Kurang dari anjuran 7 jam untuk dewasa. Kurang tidur bisa memperberat gejala PMS dan suasana hati.'
        : j.dampakTidur === 'ya'
          ? 'Kamu merasa siklus memengaruhi tidurmu. Catat jam tidur untuk melihat apakah tidurmu memburuk di fase luteal.'
          : 'Catat jam dan kualitas tidur agar pola tidurmu sepanjang siklus terlihat.',
    });
  }

  const dampak = ['dampakTidur', 'dampakKulit', 'dampakEnergi', 'dampakMakan'].filter((x) => j[x] === 'ya');
  const mental = Array.isArray(j.mental) ? j.mental.filter((x) => x !== 'tidakAda') : [];
  if (dampak.length || mental.length) {
    const nama: Record<string, string> = { dampakTidur: 'tidur', dampakKulit: 'kulit', dampakEnergi: 'energi', dampakMakan: 'pola makan' };
    r.push({
      judul: 'Yang akan dipantau',
      nilai: [...dampak.map((x) => nama[x]), mental.length ? 'kesehatan mental' : ''].filter(Boolean).join(', '),
      status: 'info',
      teks: 'Pola Gejala akan menunjukkan di fase mana keluhan ini biasanya muncul, setelah kamu mencatat beberapa siklus.',
    });
  }
  return r;
}

// ---------------------------------------------------------------------------
// Laporan untuk dokter (teks yang bisa dibagikan)

const NAMA_FASE: Record<Fase, string> = { menstruasi: 'haid', folikular: 'folikular', ovulasi: 'sekitar ovulasi', luteal: 'luteal' };

export function laporanDokter(s: SimpananSiklus, hariIni = kunciHari()): string {
  const k = kelompokUsia(s);
  const siklus = daftarSiklus(s, hariIni);
  const p = prediksi(s, hariIni);
  const j = s.onboarding.jawaban;
  const tgl = (h: string) => tanggalDari(h).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const baris: string[] = [];
  baris.push(`LAPORAN SIKLUS — dibuat ${tgl(hariIni)}`);
  if (typeof j.usia === 'number') baris.push(`Usia: ${j.usia} tahun`);
  if (typeof j.kontrasepsi === 'string') baris.push(`Kontrasepsi: ${j.kontrasepsi}`);
  if (Array.isArray(j.kondisi) && j.kondisi.length) baris.push(`Kondisi yang disebutkan: ${j.kondisi.join(', ')}`);
  baris.push('');
  baris.push(`Haid terakhir mulai: ${p.mulaiTerakhir ? tgl(p.mulaiTerakhir) : '-'}`);
  baris.push(`Perkiraan panjang siklus: ${p.est.panjang} hari (dari ${p.est.jumlah} siklus) · lama haid ${p.est.lama} hari`);
  const v = nilaiVariasi(siklus, k);
  if (v) baris.push(`Rentang panjang siklus: ${v.nilai} (${v.label})`);
  baris.push('');
  baris.push('Riwayat siklus (mulai · panjang · lama haid):');
  for (const x of siklus.slice(-12)) baris.push(`- ${tgl(x.mulai)} · ${x.panjang} hari · ${x.lamaHaid} hari${x.diabaikan ? ' (mungkin ada haid tidak tercatat)' : ''}`);
  if (!siklus.length) baris.push('- belum ada siklus lengkap');
  baris.push('');
  const pola = polaGejala(s, hariIni).slice(0, 10);
  if (pola.length) {
    baris.push('Gejala tersering:');
    for (const x of pola) baris.push(`- ${x.label}: ${x.jumlah} hari, terutama fase ${NAMA_FASE[x.faseUtama]} (${x.persenFaseUtama}%)${x.premenstruasi ? ', berulang menjelang haid' : ''}`);
    baris.push('');
  }
  const w = peringatan(s, hariIni);
  if (w.length) {
    baris.push('Hal yang ingin dikonsultasikan:');
    for (const x of w) baris.push(`- ${x.teks}. ${x.bukti}`);
  }
  baris.push('');
  baris.push('Dicatat dengan aplikasi Ibadah & Produktif. Bukan diagnosis.');
  return baris.join('\n');
}

export const PENAFIAN = edukasi.penafian;
export const NAMA_FASE_TAMPIL: Record<Fase, string> = { menstruasi: 'Menstruasi', folikular: 'Folikular', ovulasi: 'Ovulasi', luteal: 'Luteal' };
