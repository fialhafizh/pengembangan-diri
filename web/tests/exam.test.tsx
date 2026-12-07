import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "../src/App";
import { _resetCache } from "../src/lib/data";
import { _resetSeenCache } from "../src/lib/seen";
import type { ExamSession } from "../src/lib/buildCpns";
import { makeBank } from "./helpers";

const KEY = "pd.session.cpns";
function store(partial: Partial<ExamSession>) {
  const questions = makeBank(5, "twk");
  const s: ExamSession = {
    mode: "twk", title: "Simulasi TWK", questions,
    answers: questions.map(() => null), ragu: questions.map(() => false), revealed: questions.map(() => false),
    startedAt: Date.now(), deadline: Date.now() + 600_000, current: 0, finished: false, ...partial,
  };
  localStorage.setItem(KEY, JSON.stringify(s));
}
const stored = () => JSON.parse(localStorage.getItem(KEY)!) as ExamSession;

beforeEach(() => {
  localStorage.clear(); _resetSeenCache(); _resetCache();
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 })));
  window.location.hash = "#/cpns/ujian";
});
afterEach(cleanup);

test("tenggat lewat saat dibuka: ujian selesai, ke hasil, jawaban tetap terhitung", async () => {
  store({ deadline: Date.now() - 1000, answers: [0, 1, null, null, null] });
  render(<App />);
  await waitFor(() => expect(window.location.hash).toBe("#/cpns/hasil"), { timeout: 5000 });
  expect(stored().finished).toBe(true);
  expect(stored().answers).toEqual([0, 1, null, null, null]);
  const hist = JSON.parse(localStorage.getItem("pd.history")!).attempts;
  expect(hist).toHaveLength(1);
  expect(hist[0]).toMatchObject({ kind: "cpns", mode: "twk", correct: 1, total: 5 });
});

test("ujian dilanjutkan setelah reload dengan jawaban, ragu, nomor, dan tenggat yang sama", async () => {
  const deadline = Date.now() + 500_000;
  store({ deadline, current: 2, ragu: [false, true, false, false, false], answers: [1, null, null, null, null] });
  const { unmount } = render(<App />);
  expect(await screen.findByText(/Soal 3 dari 5/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /^Opsi B/ }));
  unmount();
  render(<App />);
  expect(await screen.findByText(/Soal 3 dari 5/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Opsi B.*dipilih/ })).toBeInTheDocument();
  const s = stored();
  expect(s.deadline).toBe(deadline);
  expect(s.ragu).toEqual([false, true, false, false, false]);
  expect(s.answers).toEqual([1, null, 1, null, null]);
});

test("tombol Ragu-ragu dan navigasi nomor", async () => {
  store({});
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Ragu-ragu/ }));
  expect(stored().ragu[0]).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: /Simpan & lanjut/ }));
  expect(await screen.findByText(/Soal 2 dari 5/)).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "ArrowLeft" });
  expect(await screen.findByText(/Soal 1 dari 5/)).toBeInTheDocument();
});

test("konfirmasi selesai menampilkan jumlah dijawab, kosong, ragu", async () => {
  store({ answers: [0, 1, null, null, null], ragu: [true, false, false, false, false] });
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Selesai ujian/ }));
  const dlg = await screen.findByRole("dialog");
  expect(dlg).toHaveTextContent("Dijawab2");
  expect(dlg).toHaveTextContent("Kosong3");
  expect(dlg).toHaveTextContent("Ragu-ragu1");
  fireEvent.click(screen.getByRole("button", { name: /Ya, selesaikan/ }));
  await waitFor(() => expect(window.location.hash).toBe("#/cpns/hasil"), { timeout: 5000 });
});

test("pilih opsi lalu langsung Ragu-ragu: keduanya tersimpan", async () => {
  store({});
  render(<App />);
  const opt = await screen.findByRole("button", { name: /^Opsi C/ });
  const ragu = screen.getByRole("button", { name: /Ragu-ragu/ });
  const { act } = await import("react");
  act(() => { opt.click(); ragu.click(); });
  expect(stored().answers[0]).toBe(2);
  expect(stored().ragu[0]).toBe(true);
});

test("pindah soal menggulir halaman kembali ke atas", async () => {
  const spy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  store({});
  render(<App />);
  const next = await screen.findByRole("button", { name: /Simpan & lanjut/ });
  await new Promise((r) => setTimeout(r, 50));
  spy.mockClear();
  fireEvent.click(next);
  await screen.findByText(/Soal 2 dari 5/);
  expect(spy).toHaveBeenCalled();
  spy.mockRestore();
});
