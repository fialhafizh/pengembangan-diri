import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import App from "../src/App";
import { _resetCache } from "../src/lib/data";
import type { ExamSession } from "../src/lib/buildCpns";
import { makeBank } from "./helpers";

beforeEach(() => {
  localStorage.clear(); _resetCache();
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ cards: [] }) })));
  const questions = makeBank(4, "twk");
  const s: ExamSession = { mode: "twk", title: "Simulasi TWK", questions, answers: [0, 1, null, 0],
    ragu: [false, true, false, false], revealed: questions.map(() => false), startedAt: 0, deadline: 1, current: 0, finished: true };
  localStorage.setItem("pd.session.cpns", JSON.stringify(s));
  window.location.hash = "#/cpns/hasil";
});
afterEach(cleanup);

test("hasil: skor, status ambang, dan filter pembahasan", async () => {
  render(<App />);
  expect(await screen.findByText("Memenuhi ambang")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Skor 10, ambang 9" })).toBeInTheDocument();
  const list = () => screen.getByRole("region", { name: "Pembahasan" });
  expect(within(list()).getAllByText(/^Soal /).length).toBe(4);
  fireEvent.click(screen.getByRole("button", { name: /Salah\/kosong \(2\)/ }));
  expect(within(list()).getAllByText(/^Soal /).length).toBe(2);
  fireEvent.click(screen.getByRole("button", { name: /Ragu \(1\)/ }));
  expect(within(list()).getAllByText(/^Soal /).length).toBe(1);
});
