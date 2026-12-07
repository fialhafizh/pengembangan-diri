import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import App from "../src/App";
import { _resetCache } from "../src/lib/data";
import { _resetSeenCache } from "../src/lib/seen";
import { makeBank } from "./helpers";

function mockBanks(banks: Record<string, unknown>) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const key = Object.keys(banks).find((k) => url.endsWith(k));
    return key ? { ok: true, json: async () => banks[key] } : { ok: false, status: 404 };
  }));
}

beforeEach(() => {
  localStorage.clear();
  _resetSeenCache();
  _resetCache();
  window.location.hash = "#/latihan/verbal";
  mockBanks({ "bank/verbal.json": { questions: makeBank(3) } });
});
afterEach(cleanup);

async function answerCurrent(correct: boolean) {
  const prompt = await screen.findByTestId("prompt");
  const n = prompt.textContent!.match(/(\d+)$/)![1];
  const label = correct ? `benar ${n}` : `salah1 ${n}`;
  fireEvent.click(screen.getByRole("button", { name: new RegExp(label) }));
}

test("alur kuis: mulai, jawab, pembahasan, sampai ringkasan", async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Mulai latihan/ }));
  await answerCurrent(true);
  expect(await screen.findByText("Benar!")).toBeInTheDocument();
  expect(screen.getByText(/^bahas \d+$/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Soal berikutnya/ }));
  await answerCurrent(false);
  expect(await screen.findByText("Kurang tepat")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Soal berikutnya/ }));
  await answerCurrent(true);
  fireEvent.click(screen.getByRole("button", { name: /Lihat hasil/ }));
  expect(await screen.findByText("2/3")).toBeInTheDocument();
  const hist = JSON.parse(localStorage.getItem("pd.history")!).attempts;
  expect(hist).toHaveLength(1);
  expect(hist[0]).toMatchObject({ kind: "quiz", mode: "verbal", correct: 2, total: 3, percent: 67 });
});

test("sesi dilanjutkan setelah halaman dimuat ulang", async () => {
  const { unmount } = render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Mulai latihan/ }));
  await answerCurrent(true);
  fireEvent.click(await screen.findByRole("button", { name: /Soal berikutnya/ }));
  expect(await screen.findByText(/Soal 2 dari 3/)).toBeInTheDocument();
  unmount();
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Lanjutkan/ }));
  expect(await screen.findByText(/Soal 2 dari 3/)).toBeInTheDocument();
});

test("soal hafalan menampilkan materi dulu lalu pindah ke pertanyaan", async () => {
  window.location.hash = "#/latihan/memori";
  mockBanks({ "bank/memori.json": { questions: makeBank(1, "memori", { kind: "study", study: { content: "7 - 3 - 9", seconds: 1 } }) } });
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Mulai latihan/ }));
  expect(await screen.findByText("7 - 3 - 9")).toBeInTheDocument();
  expect(await screen.findByTestId("prompt", {}, { timeout: 3000 })).toBeInTheDocument();
  expect(screen.queryByText("7 - 3 - 9")).not.toBeInTheDocument();
});

test("soal berikutnya pada kuis menggulir ke atas", async () => {
  const spy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Mulai latihan/ }));
  await answerCurrent(true);
  spy.mockClear();
  fireEvent.click(await screen.findByRole("button", { name: /Soal berikutnya/ }));
  await screen.findByText(/Soal 2 dari 3/);
  expect(spy).toHaveBeenCalled();
  spy.mockRestore();
});
