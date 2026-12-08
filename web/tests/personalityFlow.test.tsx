import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "../src/App";
import { _resetCache } from "../src/lib/data";
import disc from "../public/data/personality/disc.json";
import mbti from "../public/data/personality/mbti.json";
import disc2 from "../public/data/personality/disc2.json";
import rujukan from "../public/data/personality/rujukan.json";

const profiles = import.meta.glob("../public/data/personality/mbti/*.json", { eager: true, import: "default" });
const discProfiles = import.meta.glob("../public/data/personality/disc_profiles.json", { eager: true, import: "default" });

beforeEach(() => {
  localStorage.clear(); _resetCache();
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const m = url.match(/personality\/mbti\/(\w+)\.json$/);
    return { ok: true, json: async () => (m ? profiles[`../public/data/personality/mbti/${m[1]}.json`] : url.includes("rujukan") ? rujukan
      : url.includes("disc2") ? disc2 : url.includes("mbti") ? mbti
      : url.includes("disc_profiles") ? discProfiles["../public/data/personality/disc_profiles.json"] : disc) };
  }));
});
afterEach(cleanup);

async function answerAll(n: number) {
  for (let i = 0; i < n; i++) {
    await screen.findByText(new RegExp(`Pertanyaan ${i + 1} dari ${n}`));
    const opts = screen.getAllByRole("radio");
    fireEvent.click(opts[0]);
    await act(async () => { await new Promise((r) => setTimeout(r, 260)); });
  }
}

async function jawabDisc(i: number, n: number, m = 0, l = 1) {
  await screen.findByText(new RegExp(`Pertanyaan ${i + 1} dari ${n}`));
  fireEvent.click(screen.getAllByRole("button", { name: /^Paling mirip:/ })[m]);
  fireEvent.click(screen.getAllByRole("button", { name: /^Paling tidak mirip:/ })[l]);
  await act(async () => { await new Promise((r) => setTimeout(r, 360)); });
}

test("DISC: paling/kurang, bisa kembali, sampai hasil lengkap dengan rujukan", async () => {
  window.location.hash = "#/disc";
  render(<App />);
  expect(await screen.findByText("Rujukan ilmiah")).toBeInTheDocument();
  fireEvent.click(await screen.findByRole("button", { name: /Mulai tes/ }));
  // memilih "kurang" pada opsi yang sama memindahkan pilihan, belum lanjut
  fireEvent.click(screen.getAllByRole("button", { name: /^Paling mirip:/ })[2]);
  fireEvent.click(screen.getAllByRole("button", { name: /^Paling tidak mirip:/ })[2]);
  expect(screen.getAllByRole("button", { name: /^Paling mirip:/ })[2]).toHaveAttribute("aria-pressed", "false");
  await jawabDisc(0, 32, 1, 2);
  await screen.findByText(/Pertanyaan 2 dari 32/);
  fireEvent.click(screen.getByRole("button", { name: /Kembali/ }));
  await screen.findByText(/Pertanyaan 1 dari 32/);
  expect(screen.getAllByRole("button", { name: /^Paling mirip:/ })[1]).toHaveAttribute("aria-pressed", "true");
  expect(screen.getAllByRole("button", { name: /^Paling tidak mirip:/ })[2]).toHaveAttribute("aria-pressed", "true");
  for (let i = 0; i < 32; i++) await jawabDisc(i, 32, i % 4, (i + 1) % 4);
  expect(await screen.findByTestId("disc-style")).toHaveTextContent(/^[DISC]{1,2}$/);
  expect(screen.getByRole("heading", { level: 1, name: /Sang / })).toBeInTheDocument();
  expect(screen.getByText("Tiga grafik DISC")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /Peta 12 gaya DISC/ })).toBeInTheDocument();
  expect(screen.getByText("Saat tertekan: sisi gelapmu")).toBeInTheDocument();
  expect(screen.getByText("Tiga hal yang paling kamu utamakan")).toBeInTheDocument();
  expect(screen.getByText("Rujukan ilmiah")).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: /Rujukan nomor/ }).length).toBeGreaterThan(3);
}, 60000);

test("DISC: hasil versi lama tetap bisa dibuka", async () => {
  const items = (disc as { items: unknown[] }).items;
  localStorage.setItem("pd.session.disc", JSON.stringify({ items, answers: items.map(() => 0), index: items.length - 1, done: true }));
  window.location.hash = "#/disc";
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Lihat hasil versi lama/ }));
  expect(await screen.findByText(/versi lama/)).toBeInTheDocument();
  expect(await screen.findByTestId("disc-style")).toHaveTextContent(/^[DISC]{1,2}$/);
});

test("MBTI: 60 pertanyaan sampai tipe 4 huruf dan catatan", async () => {
  window.location.hash = "#/mbti";
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Mulai tes/ }));
  await answerAll(60);
  expect(await screen.findByTestId("mbti-type")).toHaveTextContent(/^[EI][SN][TF][JP]$/);
  expect(screen.getByText(/BUKAN instrumen diagnostik/)).toBeInTheDocument();
  expect(screen.getByText("Rujukan ilmiah")).toBeInTheDocument();
}, 60000);
