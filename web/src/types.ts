export type Difficulty = "mudah" | "sedang" | "sulit";

export interface Explanation {
  inti: string;
  langkah?: string[];
  analisis?: string[];
  kunciIngat?: string;
  materi?: string[];
}

export interface Question {
  id: string;
  kind: "text" | "image" | "study";
  category: string;
  subcategory: string;
  difficulty: Difficulty;
  prompt: string;
  options: string[];
  /** Indeks opsi yang benar. */
  answer: number;
  promptImage?: string;
  optionsImage?: string;
  /** Pembahasan menyebut huruf opsi: urutan opsi tidak boleh diacak. */
  fixedOrder?: boolean;
  optionImages?: string[];
  /** TKP: bobot 1–5 per opsi (sejajar dengan options). */
  scores?: number[];
  study?: { content: string; seconds: number };
  explanation: Explanation;
  source?: "authored" | "imported" | "legacy" | "generated";
}

export interface MateriCard {
  id: string;
  section: "TWK" | "TIU" | "TKP";
  title: string;
  keywords: string[];
  points: string[];
  jebakan: string[];
}

export interface Manifest {
  version: string;
  generatedAt: string;
  counts: Record<string, number>;
}
