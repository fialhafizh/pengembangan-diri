import type { Question } from "../../types";
import { TIME_LIMITS } from "../../lib/labels";
import { sessionStore } from "../../lib/sessionStore";

export type Phase = "study" | "answer" | "feedback" | "done";

export interface QuizSession {
  /** Kunci rute: nama kategori atau "iq". */
  scope: string;
  title: string;
  questions: Question[];
  answers: (number | null)[];
  timedOut: boolean[];
  index: number;
  phase: Phase;
  /** Tenggat fase saat ini (epoch ms); null bila tanpa batas. */
  deadline: number | null;
  startedAt: number;
}

export function phaseStart(q: Question, now = Date.now()): Pick<QuizSession, "phase" | "deadline"> {
  if (q.kind === "study" && q.study) return { phase: "study", deadline: now + q.study.seconds * 1000 };
  return { phase: "answer", deadline: now + TIME_LIMITS[q.difficulty] * 1000 };
}

export function newSession(scope: string, title: string, questions: Question[]): QuizSession {
  return {
    scope, title, questions,
    answers: questions.map(() => null),
    timedOut: questions.map(() => false),
    index: 0, startedAt: Date.now(),
    ...phaseStart(questions[0]),
  };
}

/** Satu sesi tersimpan per bidang, jadi membuka bidang lain tidak menimpa sesi ini.
 * Sesi lama (kunci tunggal "quiz") tetap terbaca untuk bidangnya. */
export function loadSession(scope: string): QuizSession | null {
  const s = sessionStore.load<QuizSession>(`quiz:${scope}`) ?? sessionStore.load<QuizSession>("quiz");
  return s && s.scope === scope && s.phase !== "done" ? s : null;
}

export const saveSession = (s: QuizSession) => sessionStore.save(`quiz:${s.scope}`, s);
export const clearSession = (scope: string) => {
  sessionStore.clear(`quiz:${scope}`);
  const legacy = sessionStore.load<QuizSession>("quiz");
  if (legacy?.scope === scope) sessionStore.clear("quiz");
};
