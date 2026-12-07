import { cleanup, render, screen } from "@testing-library/react";
import App from "../src/App";
import { _resetCache } from "../src/lib/data";
import type { ExamSession } from "../src/lib/buildCpns";
import { makeBank } from "./helpers";

beforeEach(() => {
  localStorage.clear(); _resetCache();
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ cards: [] }) })));
  const questions = makeBank(3, "tkp").map((q) => ({ ...q, subcategory: "tik", options: ["a", "b", "c", "d", "e"], scores: [5, 4, 3, 2, 1], answer: 0 }));
  const s: ExamSession = { mode: "tkp", title: "Simulasi TKP", questions, answers: [0, 1, null],
    ragu: [false, false, false], revealed: questions.map(() => false), startedAt: 0, deadline: 1, current: 0, finished: true };
  localStorage.setItem("pd.session.cpns", JSON.stringify(s));
  window.location.hash = "#/cpns/hasil";
});
afterEach(cleanup);

test("hasil TKP: skor berbobot, ambang terskala, dan skor tiap opsi", async () => {
  render(<App />);
  // 5 + 4 + 0 = 9 dari 15; ambang round(166*3/45) = 11
  expect(await screen.findByRole("img", { name: "Skor 9, ambang 11" })).toBeInTheDocument();
  expect(screen.getByText("Di bawah ambang")).toBeInTheDocument();
  expect(screen.getByText(/1 kali memilih sikap terbaik dari 3 soal/)).toBeInTheDocument();
  expect(screen.getAllByText("Skor 4").length).toBeGreaterThanOrEqual(2); // badge status + chip opsi
  expect(screen.getAllByText("Skor 5").length).toBeGreaterThan(0);
  expect(screen.getByText("60%")).toBeInTheDocument(); // peta topik memakai persen poin
});
