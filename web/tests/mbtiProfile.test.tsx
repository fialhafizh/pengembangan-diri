import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import App from "../src/App";
import { _resetCache } from "../src/lib/data";
import { scoreMbti, type MbtiData } from "../src/lib/mbti";
import mbti from "../public/data/personality/mbti.json";

const files = import.meta.glob("../public/data/personality/**/*.json", { eager: true, import: "default" });
const read = (p: string) => files[`../public/data/${p}`];

beforeEach(() => {
  localStorage.clear(); _resetCache();
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const m = url.match(/data\/(personality\/.+\.json)$/);
    return m ? { ok: true, json: async () => read(m[1]) } : { ok: false, status: 404 };
  }));
});
afterEach(cleanup);

test("profil tipe: julukan, kekuatan super, tokoh, karier beserta alasan", async () => {
  window.location.hash = "#/mbti/tipe/INFJ";
  render(<App />);
  expect(await screen.findByRole("heading", { level: 1, name: /Sang Advokat/ })).toBeInTheDocument();
  expect(screen.getByText("Rela berkorban demi tujuan besar")).toBeInTheDocument();
  expect(screen.getByText("Uchiha Itachi")).toBeInTheDocument();
  expect(screen.getByText("Nelson Mandela")).toBeInTheDocument();
  expect(screen.getByText("Psikolog atau konselor")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /Sidik jari INFJ/ })).toBeInTheDocument();
  expect(screen.getByText(/1,5%/)).toBeInTheDocument();
});

test("filter tokoh: hanya anime", async () => {
  window.location.hash = "#/mbti/tipe/INFJ";
  render(<App />);
  const sec = await screen.findByRole("region", { name: /Tokoh/ });
  fireEvent.click(within(sec).getByRole("button", { name: /^Anime/ }));
  expect(within(sec).getByText("Uchiha Itachi")).toBeInTheDocument();
  expect(within(sec).queryByText("Nelson Mandela")).toBeNull();
});

test("bandingkan sidik jari dengan tipe lain", async () => {
  window.location.hash = "#/mbti/tipe/INTJ";
  render(<App />);
  const sel = await screen.findByLabelText(/Bandingkan dengan/);
  fireEvent.change(sel, { target: { value: "ENFP" } });
  expect(await screen.findByTestId("radar-legend")).toHaveTextContent("ENFP");
});

test("tema tiap tipe berbeda: warna aksen dari profil", async () => {
  window.location.hash = "#/mbti/tipe/ESFP";
  const { container } = render(<App />);
  await screen.findByRole("heading", { level: 1, name: /Sang Penghibur/ });
  const theme = container.querySelector(".mbti-theme") as HTMLElement;
  expect(theme.style.getPropertyValue("--acc-l")).toBe("#c2296b");
});

test("jelajah 16 tipe dan tipe tidak dikenal", async () => {
  window.location.hash = "#/mbti/tipe";
  render(<App />);
  expect(await screen.findByRole("link", { name: /INFJ.*Sang Advokat/ })).toHaveAttribute("href", "#/mbti/tipe/INFJ");
  expect(screen.getAllByRole("link", { name: /^[EI][SN][TF][JP]/ })).toHaveLength(16);
});

test("hasil tes: radar 8 kutub jawabanmu + profil lengkap tipe hasil", async () => {
  const data = mbti as unknown as MbtiData;
  const answers = data.items.map(() => 0);
  const type = scoreMbti(data.items, answers, data).type;
  localStorage.setItem("pd.session.mbti", JSON.stringify({ items: data.items, answers, index: 59, done: true }));
  window.location.hash = "#/mbti";
  render(<App />);
  expect(await screen.findByTestId("mbti-type")).toHaveTextContent(type);
  expect(await screen.findByRole("img", { name: /Peta 8 kutub jawabanmu/ })).toBeInTheDocument();
  expect(await screen.findByRole("img", { name: new RegExp(`Sidik jari ${type}`) })).toBeInTheDocument();
  expect(screen.getByText(/BUKAN instrumen diagnostik/)).toBeInTheDocument();
});
