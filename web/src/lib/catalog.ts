import type { LucideIcon } from "lucide-react";
import { Brain, BookOpenText, Earth, FlaskConical, Puzzle, Sigma, MessagesSquare, Landmark, Compass, Fingerprint, ScrollText } from "lucide-react";

export interface CategoryMeta {
  key: string;
  label: string;
  desc: string;
  icon: LucideIcon;
  /** Warna aksen ikon (cukup kontras di tema terang & gelap). */
  hue: string;
  file: string;
}

/** Kategori kuis umum (masing-masing 30 soal, kesulitan campuran). */
export const CATEGORIES: CategoryMeta[] = [
  { key: "verbal", label: "Verbal", desc: "Sinonim, antonim, analogi, silogisme, dan penalaran analitis.", icon: MessagesSquare, hue: "#7c5cf0", file: "bank/verbal.json" },
  { key: "math", label: "Matematika & Logika", desc: "Aritmatika, deret angka, sandi, dan soal cerita.", icon: Sigma, hue: "#e2722b", file: "bank/math.json" },
  { key: "figural", label: "Figural", desc: "Rotasi bentuk, gambar yang berbeda, dan pola jumlah.", icon: Puzzle, hue: "#d6336c", file: "bank/figural.json" },
  { key: "memori", label: "Memori", desc: "Hafalkan dulu, baru jawab. Delapan cara melatih daya ingat.", icon: Brain, hue: "#0e93a8", file: "bank/memori.json" },
  { key: "sejarah_pkn", label: "Sejarah & PKN", desc: "Dari kerajaan kuno sampai reformasi, plus materi kewarganegaraan.", icon: ScrollText, hue: "#b7791f", file: "bank/sejarah_pkn.json" },
  { key: "gk", label: "Pengetahuan Umum", desc: "Ibu kota, bendera, provinsi, dan wawasan dunia.", icon: Earth, hue: "#2f7fd8", file: "bank/gk.json" },
  { key: "ipa", label: "IPA Dasar", desc: "Biologi, kimia, nama latin, dan tabel periodik.", icon: FlaskConical, hue: "#18a06b", file: "bank/ipa.json" },
];

export const SPECIAL = {
  cpns: { label: "Latihan CPNS", icon: Landmark },
  iq: { label: "Tes IQ", desc: "35 soal verbal, numerik, dan figural seperti TIU. Hasilnya berupa peta kekuatan per bidang.", icon: BookOpenText },
  disc: { label: "Tes DISC", desc: "32 kelompok pernyataan paling/kurang mirip tentang gaya kerjamu, termasuk saat tertekan. Tidak ada jawaban benar atau salah.", icon: Compass },
  mbti: { label: "Tes MBTI", desc: "60 pertanyaan untuk menemukan tipe kepribadian 4 huruf dan saran karier.", icon: Fingerprint },
};

export function categoryByKey(key: string) {
  return CATEGORIES.find((c) => c.key === key);
}
