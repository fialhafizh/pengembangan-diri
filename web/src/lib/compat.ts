/** Kecocokan dua tipe MBTI: heuristik populer untuk refleksi & hiburan,
 * bukan ramalan. Bobot: kesamaan S/N paling menentukan kelancaran komunikasi. */

export interface CompatDim {
  key: "EI" | "SN" | "TF" | "JP";
  same: boolean;
  title: string;
  strength: string;
  friction: string;
  tip: string;
}
export interface CompatResult { score: number; label: string; dims: CompatDim[]; mutual: boolean; listedBy: ("a" | "b")[] }

type Txt = Omit<CompatDim, "key" | "same">;
const T: Record<CompatDim["key"], { same: Txt; diff: Txt }> = {
  EI: {
    same: { title: "Ritme energi yang sama", strength: "Kalian sepakat soal kapan bersosialisasi dan kapan menyendiri, jadi jarang ada yang merasa ditinggal atau dipaksa.", friction: "Bisa terjebak di zona yang sama: sama-sama terlalu ramai atau sama-sama terlalu diam.", tip: "Sesekali ajak satu sama lain keluar dari kebiasaan: acara baru atau malam tenang tanpa gawai." },
    diff: { title: "Saling melengkapi energi", strength: "Yang ekstrover membuka pintu ke dunia luar, yang introver membawa kedalaman dan ketenangan.", friction: "Satu butuh keramaian untuk mengisi energi, satu lagi butuh sepi. Mudah disalahartikan sebagai tidak peduli.", tip: "Sepakati 'kuota sosial' mingguan dan hargai waktu sendiri pasangan tanpa tersinggung." },
  },
  SN: {
    same: { title: "Satu bahasa dalam berpikir", strength: "Kalian melihat dunia dengan cara serupa, sama-sama konkret atau sama-sama penuh ide, sehingga obrolan mengalir tanpa banyak penjelasan.", friction: "Titik buta kalian juga sama. Detail praktis atau gambaran besar bisa sama-sama terlewat.", tip: "Ajak orang ketiga atau gunakan daftar periksa untuk menutup sisi yang sama-sama kalian lewatkan." },
    diff: { title: "Kaki di bumi, kepala di langit", strength: "Satu membawa ide dan kemungkinan, satu lagi memastikan ide itu benar-benar terwujud.", friction: "Ini perbedaan paling sering memicu salah paham: satu merasa lawan bicaranya mengawang, yang lain merasa dibatasi.", tip: "Mulai dari 'kenapa' (untuk N) lalu lanjut 'bagaimana' (untuk S). Keduanya sama penting." },
  },
  TF: {
    same: { title: "Cara memutuskan yang sejalan", strength: "Kalian menimbang keputusan dengan ukuran yang sama, logika atau perasaan, sehingga mudah sepakat.", friction: "Bila sama-sama T, hubungan bisa terasa dingin. Bila sama-sama F, konflik cenderung dihindari sampai menumpuk.", tip: "Biasakan menanyakan dua hal: 'masuk akal tidak?' dan 'bagaimana perasaan kita?'" },
    diff: { title: "Kepala dan hati dalam satu tim", strength: "Keputusan kalian lebih utuh: adil secara logika sekaligus manusiawi.", friction: "Kritik jujur si T bisa terasa menyakitkan bagi si F, dan emosi si F bisa terasa tidak rasional bagi si T.", tip: "T: sampaikan kritik dengan apresiasi lebih dulu. F: sebutkan kebutuhanmu secara jelas, bukan lewat sindiran." },
  },
  JP: {
    same: { title: "Gaya hidup yang seirama", strength: "Kalian sepakat soal rencana: sama-sama suka teratur, atau sama-sama santai dan fleksibel.", friction: "Dua J bisa kaku dan saling mengatur. Dua P bisa sama-sama menunda hal penting.", tip: "Bagi peran: siapa yang memegang jadwal, siapa yang menjaga ruang untuk kejutan." },
    diff: { title: "Rencana bertemu spontanitas", strength: "Si J memastikan semuanya beres, si P menjaga hidup tetap seru dan adaptif.", friction: "Rencana yang berubah mendadak bisa membuat si J stres, aturan ketat bisa membuat si P merasa terkekang.", tip: "Rencanakan hal-hal penting, dan sisakan satu hari tanpa agenda untuk spontanitas." },
  },
};

const ORDER: CompatDim["key"][] = ["EI", "SN", "TF", "JP"];
const WEIGHT = { EI: { same: 6, diff: 10 }, SN: { same: 22, diff: 2 }, TF: { same: 8, diff: 10 }, JP: { same: 8, diff: 6 } };

export function compatOf(a: string, b: string, aCompatible: string[] = [], bCompatible: string[] = []): CompatResult {
  let score = 44;
  const dims = ORDER.map((key, i) => {
    const same = a[i] === b[i];
    score += WEIGHT[key][same ? "same" : "diff"];
    return { key, same, ...T[key][same ? "same" : "diff"] };
  });
  const listedBy: ("a" | "b")[] = [];
  if (aCompatible.includes(b)) listedBy.push("a");
  if (bCompatible.includes(a)) listedBy.push("b");
  score += listedBy.length * 8;
  if (a === b) score -= 4; // terlalu mirip: nyaman, tapi minim pelengkap
  score = Math.max(40, Math.min(98, score));
  const label = score >= 85 ? "Sangat klop" : score >= 72 ? "Klop" : score >= 60 ? "Saling melengkapi" : "Butuh usaha ekstra, tapi bisa tumbuh bersama";
  return { score, label, dims, mutual: listedBy.length === 2, listedBy };
}
