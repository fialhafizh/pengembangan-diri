import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "../src/App";
import { _resetCache } from "../src/lib/data";
import disc from "../public/data/personality/disc.json";
import mbti from "../public/data/personality/mbti.json";

const profiles = import.meta.glob("../public/data/personality/mbti/*.json", { eager: true, import: "default" });
const discProfiles = import.meta.glob("../public/data/personality/disc_profiles.json", { eager: true, import: "default" });

beforeEach(() => {
  localStorage.clear(); _resetCache();
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const m = url.match(/personality\/mbti\/(\w+)\.json$/);
    return { ok: true, json: async () => (m ? profiles[`../public/data/personality/mbti/${m[1]}.json`] : url.includes("mbti") ? mbti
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

test("DISC: mulai, bisa kembali, sampai hasil", async () => {
  window.location.hash = "#/disc";
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Mulai tes/ }));
  fireEvent.click((await screen.findAllByRole("radio"))[1]);
  await screen.findByText(/Pertanyaan 2 dari 20/);
  fireEvent.click(screen.getByRole("button", { name: /Kembali/ }));
  expect(await screen.findByText(/Pertanyaan 1 dari 20/)).toBeInTheDocument();
  expect(screen.getAllByRole("radio")[1]).toBeChecked();
  await answerAll(20);
  expect(await screen.findByTestId("disc-style")).toHaveTextContent(/^[DISC]{1,2}$/);
  expect(screen.getByRole("heading", { level: 1, name: /Sang / })).toBeInTheDocument();
  expect(screen.getByText("Cara terbaik bekerja denganmu")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /Peta gaya DISC/ })).toBeInTheDocument();
}, 20000);

test("MBTI: 60 pertanyaan sampai tipe 4 huruf dan catatan", async () => {
  window.location.hash = "#/mbti";
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Mulai tes/ }));
  await answerAll(60);
  expect(await screen.findByTestId("mbti-type")).toHaveTextContent(/^[EI][SN][TF][JP]$/);
  expect(screen.getByText(/BUKAN instrumen diagnostik/)).toBeInTheDocument();
}, 60000);
