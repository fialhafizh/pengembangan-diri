import cases from "./fixtures/disc_cases.json";
import data from "../public/data/personality/disc.json";
import { discItems, scoreDisc, type DiscData } from "../src/lib/personality";
import { mulberry32 } from "../src/lib/rng";

test.each(cases.map((c, i) => [i, c] as const))("DISC kasus %i sama dengan Python", (_, c) => {
  expect(scoreDisc(c.items, c.chosen, data as unknown as DiscData)).toEqual(c.expected);
});

test("discItems mengacak opsi tanpa mengubah urutan item", () => {
  const items = discItems(data as unknown as DiscData, mulberry32(1));
  expect(items.map((i) => i.id)).toEqual((data as unknown as DiscData).items.map((i) => i.id));
  expect(items[0].options.map((o) => o.trait).sort()).toEqual(["C", "D", "I", "S"]);
});
