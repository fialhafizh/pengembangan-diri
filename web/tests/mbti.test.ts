import cases from "./fixtures/mbti_cases.json";
import data from "../public/data/personality/mbti.json";
import { mbtiItems, scoreMbti, type MbtiData } from "../src/lib/mbti";
import { mulberry32 } from "../src/lib/rng";

test.each(cases.map((c, i) => [i, c] as const))("MBTI kasus %i sama dengan Python", (_, c) => {
  expect(scoreMbti(c.items as never, c.chosen, data as unknown as MbtiData)).toEqual(c.expected);
});

test("mbtiItems: 60 soal, 5 opsi berjenjang tetap berurutan", () => {
  const items = mbtiItems(data as unknown as MbtiData, mulberry32(2));
  expect(items).toHaveLength(60);
  for (const it of items) {
    const e = it.options.map((o) => Object.values(o.weights)[0]);
    const asc = e.every((v, i) => i === 0 || v >= e[i - 1]);
    const desc = e.every((v, i) => i === 0 || v <= e[i - 1]);
    expect(asc || desc).toBe(true);
  }
});
