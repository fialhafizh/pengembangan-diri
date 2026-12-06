import { render, screen } from "@testing-library/react";
import App from "../src/App";
import { _resetCache } from "../src/lib/data";

const manifest = {
  version: "x", generatedAt: "x",
  counts: { "bank/gk.json": 681, "bank/math.json": 929, "cpns/twk.json": 1241, "cpns/tiu.json": 2166 },
};

beforeEach(() => {
  _resetCache();
  window.location.hash = "#/";
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => manifest }));
});

test("beranda menampilkan kartu SKD, kategori, dan jumlah soal dari manifest", async () => {
  render(<App />);
  expect(await screen.findByRole("heading", { name: /Simulasi SKD/i })).toBeInTheDocument();
  expect(screen.getByText("Pengetahuan Umum")).toBeInTheDocument();
  expect(await screen.findByText(/681 soal/)).toBeInTheDocument();
  expect(screen.getAllByRole("link", { name: /CPNS/i }).length).toBeGreaterThan(0);
});

test("data gagal dimuat menampilkan tombol Coba lagi", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
  render(<App />);
  expect(await screen.findByRole("button", { name: "Coba lagi" }, { timeout: 5000 })).toBeInTheDocument();
});
