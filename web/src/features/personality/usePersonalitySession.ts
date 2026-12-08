import { useState } from "react";
import { sessionStore } from "../../lib/sessionStore";

export interface PSession<I> { items: I[]; answers: (number | null)[]; index: number; done: boolean }

/** Sesi tes kepribadian yang tersimpan di perangkat (bertahan saat refresh). */
export function usePersonalitySession<I>(key: "disc" | "disc2" | "mbti") {
  const [s, setS] = useState<PSession<I> | null>(() => sessionStore.load<PSession<I>>(key));
  const save = (next: PSession<I> | null) => {
    if (next) sessionStore.save(key, next); else sessionStore.clear(key);
    setS(next);
  };
  const start = (items: I[]) => save({ items, answers: items.map(() => null), index: 0, done: false });
  const choose = (cur: PSession<I>, i: number) => {
    const answers = cur.answers.slice();
    answers[cur.index] = i;
    const last = cur.index === cur.items.length - 1;
    save({ ...cur, answers, index: last ? cur.index : cur.index + 1, done: last });
  };
  const back = (cur: PSession<I>) => save({ ...cur, index: Math.max(0, cur.index - 1) });
  return { s, start, choose, back, reset: () => save(null) };
}
