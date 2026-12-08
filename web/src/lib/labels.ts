import type { Difficulty } from "../types";

export const TIME_LIMITS: Record<Difficulty, number> = { mudah: 30, sedang: 45, sulit: 60 };

const SUB_LABELS: Record<string, string> = {
  // TWK / TIU
  sejarah: "Sejarah Indonesia", pilar_negara: "Pilar negara", integritas: "Integritas & antikorupsi",
  nasionalisme: "Nasionalisme", bela_negara: "Bela negara", bahasa_negara: "Bahasa negara",
  analogi: "Analogi & verbal", silogisme: "Silogisme", analitis: "Penalaran analitis", deret: "Deret",
  numerik: "Berhitung & soal cerita", perbandingan_kuantitatif: "Perbandingan kuantitatif", figural: "Figural",
  sandi: "Persandian", kecukupan_data: "Kecukupan data",
  seri_gambar: "Seri gambar (sulit)", matriks_gambar: "Matriks gambar (sulit)", analogi_gambar: "Analogi gambar (sulit)", cermin_gambar: "Gambar cermin (sulit)", serial_gambar: "Serial gambar CAT (sulit)",
  // TKP
  pelayanan_publik: "Pelayanan publik", jejaring_kerja: "Jejaring kerja", sosial_budaya: "Sosial budaya",
  tik: "Teknologi informasi & komunikasi", profesionalisme: "Profesionalisme", anti_radikalisme: "Anti radikalisme",
  // umum
  ibu_kota_dunia: "Ibu kota dunia", tebak_bendera: "Tebak bendera", provinsi_indonesia: "Provinsi Indonesia",
  kota_terbesar: "Kota terbesar", plat_nomor: "Plat nomor", deret_angka: "Deret angka", aritmatika_cerita: "Soal cerita",
  logika_cerita: "Logika cerita", logika_perbandingan: "Logika perbandingan", ganjil_beda: "Gambar berbeda",
  pola_jumlah: "Pola jumlah", rotasi: "Rotasi", rentang_angka: "Rentang angka", daftar_kata: "Daftar kata",
  pasangan_kata: "Pasangan kata", rentang_warna: "Urutan warna", pola_spasial: "Pola spasial",
  urutan_terkini: "Urutan terkini", memori_cerita: "Memori cerita", profil_berlapis: "Profil berlapis",
  pengelompokan_kata: "Pengelompokan kata", analitika: "Analitika", nama_latin_hewan: "Nama latin hewan",
  nama_latin_tumbuhan: "Nama latin tumbuhan", nomor_atom: "Nomor atom", rumus_kimia: "Rumus kimia",
  biologi_umum: "Biologi umum", pkn: "PKN", orde_lama: "Orde Lama", orde_baru: "Orde Baru",
  jepang_proklamasi: "Jepang & proklamasi", kolonial_kebangkitan: "Kolonial & kebangkitan",
  prasejarah_kerajaan: "Prasejarah & kerajaan", reformasi_modern: "Reformasi",
};

export function subLabel(sub: string): string {
  if (SUB_LABELS[sub]) return SUB_LABELS[sub];
  const s = sub.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const DIFF_LABEL: Record<Difficulty, string> = { mudah: "Mudah", sedang: "Sedang", sulit: "Sulit" };
