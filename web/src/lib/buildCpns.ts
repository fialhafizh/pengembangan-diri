import type { Question } from "../types";
import { prepare } from "./buildQuiz";
import { shuffle, type Rand } from "./rng";
import { seen } from "./seen";
import { sessionStore } from "./sessionStore";

export type Section = "TWK" | "TIU" | "TKP";
export type TimedMode = "skd" | "twk" | "tiu" | "tkp";
/** topik = satu subtopik; ulang = antrean soal salah; fokus = 3 topik terlemah; favorit = soal bertanda. */
export type PracticeMode = "topik" | "ulang" | "fokus" | "favorit";
export type ExamMode = TimedMode | PracticeMode;
/** Mode latihan: tanpa batas waktu, pembahasan langsung terbuka. */
export const isPractice = (m: string): m is PracticeMode => m === "topik" || m === "ulang" || m === "fokus" || m === "favorit";

export const TWK_BLUEPRINT = { sejarah: 9, pilar_negara: 7, integritas: 4, nasionalisme: 4, bela_negara: 3, bahasa_negara: 3 };
/** TIU 35 soal; sandi & kecukupan data menambah porsi penalaran tingkat tinggi. */
export const TIU_BLUEPRINT = { analogi: 5, silogisme: 4, analitis: 4, sandi: 2, deret: 5, numerik: 6, perbandingan_kuantitatif: 2, kecukupan_data: 2, figural: 5 };
export const TKP_BLUEPRINT = { pelayanan_publik: 9, jejaring_kerja: 7, sosial_budaya: 7, tik: 7, profesionalisme: 8, anti_radikalisme: 7 };
export const BLUEPRINTS: Record<Section, Record<string, number>> = { TWK: TWK_BLUEPRINT, TIU: TIU_BLUEPRINT, TKP: TKP_BLUEPRINT };
/** SKD resmi: 110 soal dalam 100 menit. */
export const DURATION_MIN: Record<TimedMode, number> = { skd: 100, twk: 30, tiu: 35, tkp: 40 };
/** Porsi soal susunan sendiri (authored) yang didahulukan per subtopik. */
const AUTHORED_SHARE = 0.4;
/** TIU: porsi soal sulit yang didahulukan per subtopik (standar di atas rata-rata peserta). */
const SULIT_SHARE = 0.6;

export interface ExamSession {
  mode: ExamMode;
  title: string;
  questions: Question[];
  answers: (number | null)[];
  ragu: boolean[];
  revealed: boolean[];
  startedAt: number;
  deadline: number | null;
  current: number;
  finished: boolean;
}

export interface CpnsBanks { twk: Question[]; tiu: Question[]; figural: Question[]; tkp: Question[] }

const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/** Ambil sampai n soal dari daftar kandidat berurutan tanpa id/teks kembar. */
function takeUnique(cands: Question[], n: number, ids: Set<string>, prompts: Set<string>): Question[] {
  const out: Question[] = [];
  for (const q of cands) {
    if (out.length >= n) break;
    const p = norm(q.prompt) + (q.promptImage ?? "") + (q.optionsImage ?? "");
    if (ids.has(q.id) || prompts.has(p)) continue;
    ids.add(q.id);
    prompts.add(p);
    out.push(q);
  }
  return out;
}

/** n soal dari satu subtopik: authored-baru dulu (±40%), lalu baru, lalu lama. */
export function pickSub(pool: Question[], n: number, rand: Rand, ids: Set<string>, prompts: Set<string>, sulitShare = 0): Question[] {
  const fresh = shuffle(pool.filter((q) => !seen.has(q.id)), rand);
  const old = shuffle(pool.filter((q) => seen.has(q.id)), rand);
  const got = sulitShare > 0 ? takeUnique([...fresh, ...old].filter((q) => q.difficulty === "sulit"), Math.ceil(n * sulitShare), ids, prompts) : [];
  const authoredFresh = fresh.filter((q) => q.source === "authored");
  got.push(...takeUnique(authoredFresh, Math.ceil(n * AUTHORED_SHARE) - got.filter((q) => q.source === "authored").length, ids, prompts));
  got.push(...takeUnique([...fresh, ...old], n - got.length, ids, prompts));
  return got;
}

export function buildSection(section: Section, bank: Question[], figural: Question[], rand: Rand = Math.random): Question[] {
  const bp = BLUEPRINTS[section];
  const ids = new Set<string>();
  const prompts = new Set<string>();
  const out: Question[] = [];
  for (const [sub, n] of Object.entries(bp)) {
    if (section === "TIU" && sub === "figural") {
      const figs = pickSub(figural, n, rand, ids, prompts, SULIT_SHARE).map((q) => ({ ...q, category: "tiu", subcategory: "figural" }));
      out.push(...figs);
    } else {
      out.push(...pickSub(bank.filter((q) => q.subcategory === sub), n, rand, ids, prompts, section === "TIU" ? SULIT_SHARE : 0));
    }
  }
  // urutan seperti CAT: dikelompokkan per subtopik sesuai blueprint
  return out.map((q) => prepare(q, rand));
}

export function buildTopic(section: Section, subcategory: string, bank: Question[], count = 15, rand: Rand = Math.random): Question[] {
  void section;
  return pickSub(bank.filter((q) => q.subcategory === subcategory), count, rand, new Set(), new Set()).map((q) => prepare(q, rand));
}

export function topicPool(section: Section, subcategory: string, banks: CpnsBanks): Question[] {
  if (section === "TIU" && subcategory === "figural") return banks.figural.map((q) => ({ ...q, category: "tiu", subcategory: "figural" }));
  return section === "TWK" ? banks.twk : section === "TKP" ? banks.tkp : banks.tiu;
}

const TITLES: Record<TimedMode, string> = {
  skd: "Simulasi SKD (TWK + TIU + TKP)", twk: "Simulasi TWK", tiu: "Simulasi TIU", tkp: "Simulasi TKP",
};

export function startExam(
  mode: ExamMode,
  banks: CpnsBanks,
  opts: { section?: Section; subcategory?: string; title?: string; rand?: Rand; now?: number } = {},
): ExamSession {
  const rand = opts.rand ?? Math.random;
  const now = opts.now ?? Date.now();
  let questions: Question[];
  if (mode === "ulang" || mode === "fokus" || mode === "favorit") throw new Error("pakai startPractice");
  if (mode === "topik") {
    const section = opts.section ?? "TWK";
    const sub = opts.subcategory ?? "sejarah";
    questions = buildTopic(section, sub, topicPool(section, sub, banks), 15, rand);
  } else {
    questions = [
      ...(mode === "skd" || mode === "twk" ? buildSection("TWK", banks.twk, [], rand) : []),
      ...(mode === "skd" || mode === "tiu" ? buildSection("TIU", banks.tiu, banks.figural, rand) : []),
      ...(mode === "skd" || mode === "tkp" ? buildSection("TKP", banks.tkp ?? [], [], rand) : []),
    ];
  }
  const blank = <T,>(v: T) => questions.map(() => v);
  return {
    mode, title: opts.title ?? (mode === "topik" ? "Latihan per topik" : TITLES[mode]), questions,
    answers: blank<number | null>(null), ragu: blank(false), revealed: blank(false),
    startedAt: now, deadline: mode === "topik" ? null : now + DURATION_MIN[mode] * 60_000,
    current: 0, finished: false,
  };
}

/** Sesi latihan dari daftar soal yang sudah dipilih (ulang/fokus/favorit). */
export function startPractice(mode: PracticeMode, questions: Question[], title: string, opts: { rand?: Rand; now?: number } = {}): ExamSession {
  const rand = opts.rand ?? Math.random;
  const qs = questions.map((q) => prepare(q, rand));
  const blank = <T,>(v: T) => qs.map(() => v);
  return {
    mode, title, questions: qs, answers: blank<number | null>(null), ragu: blank(false), revealed: blank(false),
    startedAt: opts.now ?? Date.now(), deadline: null, current: 0, finished: false,
  };
}

/** Semua soal CPNS per id (figural memakai kategori TIU). */
export function questionIndex(banks: CpnsBanks): Map<string, Question> {
  const m = new Map<string, Question>();
  for (const q of [...banks.twk, ...banks.tiu, ...(banks.tkp ?? [])]) m.set(q.id, q);
  for (const q of banks.figural) m.set(q.id, { ...q, category: "tiu", subcategory: "figural" });
  return m;
}

/** Paket "latih kelemahanku": n soal dari tiap subtopik terlemah. */
export function buildFocus(subs: { section: Section; sub: string }[], banks: CpnsBanks, perSub = 5, rand: Rand = Math.random): Question[] {
  const ids = new Set<string>();
  const prompts = new Set<string>();
  return subs.flatMap(({ section, sub }) => {
    const pool = topicPool(section, sub, banks).filter((q) => q.subcategory === sub);
    return pickSub(pool, perSub, rand, ids, prompts);
  });
}

export const examStore = {
  load: () => sessionStore.load<ExamSession>("cpns"),
  /** false bila penyimpanan perangkat penuh. */
  save: (s: ExamSession) => sessionStore.save("cpns", s),
  clear: () => sessionStore.clear("cpns"),
};
