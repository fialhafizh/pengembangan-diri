import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import App from "../src/App";
import { _resetCache } from "../src/lib/data";
import type { Attempt } from "../src/lib/history";

const sec = (skor: number, maks: number, ambang: number) => ({ skor, maks, ambang, lulus: skor >= ambang, benar: skor / 5, total: maks / 5 });
const sub = (section: string, s: string, points: number, max: number) => ({ section, sub: s, correct: points / 5, total: max / 5, points, max });
const attempt = (at: number, twk: number, extra: Partial<Attempt> = {}): Attempt => ({
  id: `cpns:${at}`, kind: "cpns", mode: "twk", title: "Simulasi TWK", at, durationSec: 1200, correct: twk / 5, total: 30,
  percent: Math.round((twk / 150) * 100), sections: { TWK: sec(twk, 150, 65) },
  subs: [sub("TWK", "sejarah", at === 1 ? 5 : 20, 45), sub("TWK", "pilar_negara", 30, 35)], ...extra,
});

function seed(list: Attempt[]) {
  localStorage.setItem("pd.history", JSON.stringify({ app: "pengembangan-diri", version: 1, attempts: list }));
}

beforeEach(() => {
  localStorage.clear(); _resetCache();
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 })));
  window.location.hash = "#/perkembangan";
});
afterEach(cleanup);

test("menu Perkembangan ada di navigasi", async () => {
  window.location.hash = "#/";
  render(<App />);
  expect((await screen.findAllByRole("link", { name: /Perkembangan/ })).length).toBeGreaterThan(0);
});

test("belum ada riwayat: ajakan mulai latihan", async () => {
  render(<App />);
  expect(await screen.findByText(/Belum ada hasil latihan/)).toBeInTheDocument();
});

test("grafik tren TWK, topik terlemah, dan daftar riwayat", async () => {
  seed([attempt(1, 50), attempt(2, 80), attempt(3, 95, { mode: "skd", title: "Simulasi SKD" })]);
  render(<App />);
  expect(await screen.findByRole("img", { name: /TWK: 3 percobaan, terakhir 95 dari 150, ambang 65/ })).toBeInTheDocument();
  const weak = screen.getByRole("region", { name: /Topik yang perlu dilatih/ });
  const rows = within(weak).getAllByRole("listitem");
  expect(rows[0]).toHaveTextContent("Sejarah Indonesia");
  expect(rows[0]).toHaveTextContent("33%"); // (5+20+20)/135
  expect(rows[0]).toHaveTextContent("naik");
  expect(within(rows[0]).getByRole("link", { name: /Latih/ })).toHaveAttribute("href", "#/cpns/topik?s=TWK&t=sejarah");
  const list = screen.getByRole("region", { name: /Riwayat latihan/ });
  expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent("Simulasi SKD");
  // tabel data tersedia tanpa hover
  expect(screen.getAllByRole("table").length).toBeGreaterThan(0);
});

test("hapus riwayat perlu konfirmasi", async () => {
  seed([attempt(1, 50)]);
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Hapus riwayat/ }));
  fireEvent.click(screen.getByRole("button", { name: /Ya, hapus/ }));
  await waitFor(() => expect(screen.getByText(/Belum ada hasil latihan/)).toBeInTheDocument());
  expect(localStorage.getItem("pd.history")).toBeNull();
});

test("impor cadangan dari berkas", async () => {
  render(<App />);
  const file = new File([JSON.stringify({ app: "pengembangan-diri", version: 1, attempts: [attempt(1, 50)] })], "cadangan.json", { type: "application/json" });
  Object.defineProperty(file, "text", { value: async () => JSON.stringify({ app: "pengembangan-diri", version: 1, attempts: [attempt(1, 50)] }) });
  fireEvent.change(await screen.findByLabelText(/Impor cadangan/), { target: { files: [file] } });
  expect(await screen.findByText(/Ditambahkan dari cadangan: 1 hasil latihan/)).toBeInTheDocument();
});

test("tautan Latih langsung memulai latihan topik TKP", async () => {
  const tkp = Array.from({ length: 20 }, (_, i) => ({ id: `tkp:${i}`, kind: "text", category: "tkp", subcategory: "tik", difficulty: "sedang",
    prompt: `Soal tkp ${i}`, options: ["a", "b", "c", "d", "e"], scores: [5, 4, 3, 2, 1], answer: 0, explanation: { inti: "x" } }));
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: async () => ({ questions: url.endsWith("cpns/tkp.json") ? tkp : [] }) })));
  window.location.hash = "#/cpns/topik?s=TKP&t=tik";
  render(<App />);
  await waitFor(() => expect(window.location.hash).toBe("#/cpns/ujian"), { timeout: 5000 });
  const s = JSON.parse(localStorage.getItem("pd.session.cpns")!);
  expect(s).toMatchObject({ mode: "topik", title: "TKP: Teknologi informasi & komunikasi" });
  expect(s.questions).toHaveLength(15);
});
