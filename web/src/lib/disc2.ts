/** DISC versi 2: format paling/kurang mirip (Most/Least) dengan tiga grafik, peta 12 gaya,
 *  delapan prioritas, profil tekanan (sisi gelap), dan cek kualitas jawaban.
 *  Rujukan tiap bagian ada di public/data/personality/rujukan.json. */
import { shuffle, type Rand } from "./rng";
import { TRAITS, type DiscResult, type Trait } from "./personality";

export type JenisBlok = "kerja" | "sifat" | "tekanan" | "prioritas" | "ulangan";
export interface Disc2Option { text: string; trait?: Trait; prioritas?: string }
export interface Disc2Item { id: string; jenis: JenisBlok; context: string; options: Disc2Option[]; ulangan_dari?: string }
export interface Disc2Tekanan {
  takut: string; pemicu: string[]; tanda: { normal: string; sedang: string; ekstrem: string }; penawar: string[]; hogan: string;
}
export interface Disc2Data {
  type: string; versi: number; note: string; items: Disc2Item[];
  prioritas: Record<string, { nama: string; desc: string; gaya: string }>;
  tekanan: Record<Trait, Disc2Tekanan>;
  gaya12: Record<string, { judul: string; desc: string }>;
}
/** Indeks opsi (sesuai urutan tampil) untuk "paling mirip" (m) dan "paling tidak mirip" (l). */
export interface Jawaban { m: number; l: number }
type Skor = Record<Trait, number>;

export interface Disc2Hasil {
  /** Jumlah blok yang dihitung untuk grafik (kerja + sifat). */
  n: number;
  /** Porsi tiap gaya (jumlah 100): tampil = pilihan "paling", alami = kebalikan "kurang", diri = gabungan. */
  grafik: { tampil: Skor; alami: Skor; diri: Skor };
  kode: string;
  urut: [Trait, Trait | null];
  sudut: number;
  kekuatan: number;
  intensitas: "seimbang" | "sedang" | "kuat";
  /** cepat = (D+I) − (S+C); orang = (I+S) − (D+C), dari grafik diri. */
  sumbu: { cepat: number; orang: number };
  selisih: number;
  naik: Trait[];
  turun: Trait[];
  prioritas: { id: string; skor: number }[];
  gelap: Skor;
  gelapUrut: Trait[];
  gelapKuat: "ringan" | "sedang" | "kuat";
  konsisten: { cocok: number; dari: number };
  peringatan: string[];
}

const nol = (): Skor => ({ D: 0, I: 0, S: 0, C: 0 });
const bulat = (s: Skor): Skor => ({ D: Math.round(s.D), I: Math.round(s.I), S: Math.round(s.S), C: Math.round(s.C) });
const peta = (f: (t: Trait) => number): Skor => ({ D: f("D"), I: f("I"), S: f("S"), C: f("C") });

/** Sektor 30° searah putaran berlawanan jarum jam, mulai dari sumbu "orang" (kanan). */
const SEKTOR = ["IS", "I", "ID", "DI", "D", "DC", "CD", "C", "CS", "SC", "S", "SI"];
export function kodeDariSudut(derajat: number): string {
  const d = ((derajat % 360) + 360) % 360;
  return SEKTOR[Math.floor(d / 30) % 12];
}

export function disc2Items(data: Disc2Data, rand: Rand = Math.random): Disc2Item[] {
  return data.items.map((it) => ({ ...it, options: shuffle(it.options, rand) }));
}

/** Urutkan dari skor tertinggi; seri mengikuti urutan D-I-S-C. */
const urutkan = (s: Skor) => [...TRAITS].sort((a, b) => s[b] - s[a] || TRAITS.indexOf(a) - TRAITS.indexOf(b));

export function scoreDisc2(items: Disc2Item[], jawaban: Jawaban[], data: Disc2Data): Disc2Hasil {
  if (jawaban.length !== items.length) throw new Error("Jumlah jawaban tidak sesuai jumlah blok");
  jawaban.forEach((j, i) => {
    const n = items[i].options.length;
    if (j.m === j.l || j.m < 0 || j.l < 0 || j.m >= n || j.l >= n) throw new Error(`Jawaban blok ${i + 1} tidak sah`);
  });

  const M = nol(), L = nol(), gelap = nol();
  const pri: Record<string, number> = Object.fromEntries(Object.keys(data.prioritas).map((k) => [k, 0]));
  const pilihan = new Map<string, { m?: Trait; l?: Trait }>();
  let n = 0;
  items.forEach((it, i) => {
    const om = it.options[jawaban[i].m], ol = it.options[jawaban[i].l];
    if (it.jenis === "prioritas") { pri[om.prioritas!] += 1; pri[ol.prioritas!] -= 1; return; }
    pilihan.set(it.id, { m: om.trait, l: ol.trait });
    if (it.jenis === "tekanan") { gelap[om.trait!] += 1; gelap[ol.trait!] -= 1; return; }
    if (it.jenis === "ulangan") return;
    M[om.trait!] += 1; L[ol.trait!] += 1; n += 1;
  });

  const tampil = peta((t) => (M[t] / n) * 100);
  const alami = peta((t) => ((n - L[t]) / (3 * n)) * 100);
  const diri = peta((t) => ((M[t] - L[t] + n) / (4 * n)) * 100);
  const orang = diri.I + diri.S - (diri.D + diri.C);
  const cepat = diri.D + diri.I - (diri.S + diri.C);
  const jarak = Math.hypot(orang, cepat);
  const kekuatan = Math.min(1, jarak / (50 * Math.SQRT2));
  const sudut = ((Math.atan2(cepat, orang) * 180) / Math.PI + 360) % 360;
  const kode = jarak < 1 ? urutkan(diri)[0] : kodeDariSudut(sudut);

  const selisih = TRAITS.reduce((a, t) => a + Math.abs(tampil[t] - alami[t]), 0) / 2;
  const naik = TRAITS.filter((t) => tampil[t] - alami[t] >= 8);
  const turun = TRAITS.filter((t) => alami[t] - tampil[t] >= 8);

  const gelapUrut = urutkan(gelap);
  const puncak = gelap[gelapUrut[0]];

  let cocok = 0, dari = 0;
  for (const it of items) {
    if (it.jenis !== "ulangan" || !it.ulangan_dari) continue;
    const a = pilihan.get(it.id), b = pilihan.get(it.ulangan_dari);
    if (!a || !b) continue;
    dari += 2;
    cocok += Number(a.m === b.m) + Number(a.l === b.l);
  }

  const peringatan: string[] = [];
  if (dari && cocok < dari / 2) peringatan.push("Jawabanmu pada pertanyaan ulangan kurang konsisten dengan jawaban sebelumnya. Coba ulangi tes saat lebih santai dan jawab apa adanya.");
  if (Math.max(...TRAITS.map((t) => diri[t])) - Math.min(...TRAITS.map((t) => diri[t])) < 8) peringatan.push("Profilmu cukup datar: keempat gaya muncul hampir sama kuat. Bisa berarti kamu sangat fleksibel, atau kesulitan memilih. Baca hasil ini dengan hati-hati.");
  const posisi = [0, 1, 2, 3].map((k) => jawaban.filter((j) => j.m === k).length);
  if (Math.max(...posisi) >= jawaban.length * 0.8) peringatan.push("Kamu hampir selalu memilih posisi jawaban yang sama. Hasil ini kemungkinan tidak menggambarkan dirimu.");

  const kodeU = kode.toUpperCase();
  return {
    n,
    grafik: { tampil: bulat(tampil), alami: bulat(alami), diri: bulat(diri) },
    kode: kodeU,
    urut: [kodeU[0] as Trait, (kodeU[1] as Trait) ?? null],
    sudut,
    kekuatan,
    intensitas: kekuatan < 0.2 ? "seimbang" : kekuatan < 0.5 ? "sedang" : "kuat",
    sumbu: { cepat: Math.round(cepat), orang: Math.round(orang) },
    selisih: Math.round(selisih * 10) / 10,
    naik, turun,
    prioritas: Object.entries(pri).map(([id, skor]) => ({ id, skor })).sort((a, b) => b.skor - a.skor),
    gelap, gelapUrut,
    gelapKuat: puncak >= 5 ? "kuat" : puncak >= 2 ? "sedang" : "ringan",
    konsisten: { cocok, dari },
    peringatan,
  };
}

/** Bentuk hasil lama, supaya profil lengkap (DiscProfileView) bisa dipakai ulang. */
export function keHasilLama(h: Disc2Hasil): DiscResult {
  return { counts: h.grafik.diri, percentages: h.grafik.diri, dominant_traits: [h.urut[0]], dominant_descriptions: [], all_descriptions: {} };
}

/** Jawaban disimpan sebagai satu angka di sesi: m*4 + l. */
export const kodekan = (j: Jawaban) => j.m * 4 + j.l;
export const urai = (x: number): Jawaban => ({ m: Math.floor(x / 4), l: x % 4 });
