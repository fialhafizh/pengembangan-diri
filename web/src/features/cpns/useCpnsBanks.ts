import type { Question } from "../../types";
import type { CpnsBanks } from "../../lib/buildCpns";
import { useData } from "../../lib/data";

type Bank = { questions: Question[] };

/** Muat bank TWK, TIU, TKP, dan figural (untuk soal figural TIU). */
export function useCpnsBanks() {
  const { data, error, retry } = useData<Bank[]>(["cpns/twk.json", "cpns/tiu.json", "bank/figural.json", "cpns/tkp.json"]);
  const banks: CpnsBanks | null = data ? { twk: data[0].questions, tiu: data[1].questions, figural: data[2].questions, tkp: data[3].questions } : null;
  return { banks, error, retry };
}
