import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import App from "../src/App";
import { _resetCache } from "../src/lib/data";
import { _resetSeenCache } from "../src/lib/seen";
import { bookmarks } from "../src/lib/bookmarks";
import { review } from "../src/lib/review";
import { loadSession, newSession, saveSession } from "../src/features/quiz/session";
import { Sheet } from "../src/ui/Sheet";
import type { ExamSession } from "../src/lib/buildCpns";
import type { Attempt } from "../src/lib/history";
import { makeBank } from "./helpers";

const twk = makeBank(12, "twk");
const files = import.meta.glob("../public/data/personality/**/*.json", { eager: true, import: "default" });

beforeEach(() => {
  localStorage.clear(); _resetSeenCache(); _resetCache();
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const m = url.match(/data\/(personality\/.+\.json)$/);
    if (m) return { ok: true, json: async () => files[`../public/data/${m[1]}`] };
    if (url.endsWith("cpns/twk.json")) return { ok: true, json: async () => ({ questions: twk }) };
    return { ok: true, json: async () => ({ questions: [], cards: [] }) };
  }));
});
afterEach(cleanup);

const finished = (answers: (number | null)[]): ExamSession => ({
  mode: "twk", title: "Simulasi TWK", questions: twk.slice(0, answers.length), answers, ragu: answers.map(() => false),
  revealed: answers.map(() => false), startedAt: 1, deadline: null, current: 0, finished: true,
});

test("beranda CPNS: ulang soal salah memulai sesi latihan dari antrean", async () => {
  review.recordSession(finished([1, 0, 1]), Date.now() - 1000);
  window.location.hash = "#/cpns";
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Ulang 2 soal/ }));
  await waitFor(() => expect(window.location.hash).toBe("#/cpns/ujian"));
  const s = JSON.parse(localStorage.getItem("pd.session.cpns")!) as ExamSession;
  expect(s.mode).toBe("ulang");
  expect(s.deadline).toBeNull();
  expect(s.questions.map((q) => q.id).sort()).toEqual(["twk-0", "twk-2"]);
});

test("beranda CPNS: latih kelemahanku dari 3 subtopik terlemah", async () => {
  const att: Attempt = { id: "cpns:9", kind: "cpns", mode: "twk", title: "x", at: 1, durationSec: 1, correct: 1, total: 3, percent: 30, sections: {},
    subs: [0, 1, 2].map((i) => ({ section: "TWK", sub: `sub${i}`, correct: i, total: 4, points: i * 5, max: 20 })) };
  localStorage.setItem("pd.history", JSON.stringify({ app: "pengembangan-diri", version: 1, attempts: [att] }));
  window.location.hash = "#/cpns";
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Mulai 15 soal/ }));
  await waitFor(() => expect(window.location.hash).toBe("#/cpns/ujian"));
  const s = JSON.parse(localStorage.getItem("pd.session.cpns")!) as ExamSession;
  expect(s.mode).toBe("fokus");
  expect(new Set(s.questions.map((q) => q.subcategory))).toEqual(new Set(["sub0", "sub1", "sub2"]));
});

test("ujian: tandai soal favorit, mode latihan membuka pembahasan langsung", async () => {
  const s: ExamSession = { ...finished([null, null]), mode: "ulang", finished: false };
  localStorage.setItem("pd.session.cpns", JSON.stringify(s));
  window.location.hash = "#/cpns/ujian";
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Simpan ke favorit" }));
  expect(bookmarks.has("twk-0")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: /Opsi [A-E]: salah1 0/ }));
  expect(await screen.findByText(/Kurang tepat/)).toBeInTheDocument();
});

test("halaman favorit: daftar, saring, dan latih", async () => {
  bookmarks.toggle(twk[0], 1);
  bookmarks.toggle({ ...twk[1], category: "tiu" }, 2);
  window.location.hash = "#/cpns/favorit";
  render(<App />);
  expect(await screen.findByText("2 soal tersimpan di perangkat ini, lengkap dengan pembahasannya.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /^TIU \(1\)/ }));
  expect(screen.queryByText("Soal twk 0")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Latih 1 soal ini/ }));
  await waitFor(() => expect(window.location.hash).toBe("#/cpns/ujian"));
});

test("hasil latihan: tanpa status ambang, ada ajakan antrean ulang", async () => {
  localStorage.setItem("pd.session.cpns", JSON.stringify({ ...finished([1, 0, 1]), mode: "topik" }));
  window.location.hash = "#/cpns/hasil";
  render(<App />);
  expect(await screen.findByText(/2 soal dari sesi ini masuk antrean ulang/)).toBeInTheDocument();
  expect(screen.queryByText("Di bawah ambang")).toBeNull();
  expect(screen.getByText(/ambang batas hanya berlaku untuk simulasi/)).toBeInTheDocument();
});

test("perkembangan: target harian, kalender, dan prediksi", async () => {
  const mk = (i: number, skor: number): Attempt => ({ id: `cpns:${i}`, kind: "cpns", mode: "skd", title: "SKD", at: Date.now() - (3 - i) * 3600_000, durationSec: 60,
    correct: 0, total: 110, percent: 50, subs: [],
    sections: { TWK: { benar: 0, total: 30, skor, maks: 150, ambang: 65, lulus: skor >= 65 }, TIU: { benar: 0, total: 35, skor: 100, maks: 175, ambang: 80, lulus: true }, TKP: { benar: 0, total: 45, skor: 180, maks: 225, ambang: 166, lulus: true } } });
  localStorage.setItem("pd.history", JSON.stringify({ app: "pengembangan-diri", version: 1, attempts: [mk(0, 60), mk(1, 70), mk(2, 80)] }));
  window.location.hash = "#/perkembangan";
  render(<App />);
  expect(await screen.findByText("Target hari ini")).toBeInTheDocument();
  expect(screen.getByLabelText(/Runtunan 1 hari/)).toBeInTheDocument();
  expect(screen.getByText("Kalender belajar")).toBeInTheDocument();
  const pred = screen.getByRole("region", { name: /Prediksi peluang lulus/ });
  expect(within(pred).getByText(/Peluang lolos SKD/)).toBeInTheDocument();
  expect(within(pred).getAllByText(/±\d+/)).toHaveLength(3);
});

test("cek kecocokan MBTI dari tautan", async () => {
  window.location.hash = "#/mbti/cocok?a=INFJ&b=ENFP";
  render(<App />);
  expect(await screen.findByTestId("compat-label")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /Skor kecocokan \d+%/ })).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /Sidik jari INFJ dan ENFP/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Tukar kedua tipe" }));
  await waitFor(() => expect(window.location.hash).toContain("a=ENFP"));
});

test("panel: fokus masuk & berputar di dalam, kembali ke pemicu saat ditutup", async () => {
  const { rerender } = render(<><button>buka</button><Sheet open={false} title="Panel" onClose={() => {}}><button>satu</button><button>dua</button></Sheet></>);
  const opener = screen.getByRole("button", { name: "buka" });
  opener.focus();
  rerender(<><button>buka</button><Sheet open title="Panel" onClose={() => {}}><button>satu</button><button>dua</button></Sheet></>);
  await act(async () => { await new Promise((r) => requestAnimationFrame(() => r(null))); });
  expect(screen.getByRole("button", { name: "Tutup" })).toHaveFocus();
  screen.getByRole("button", { name: "dua" }).focus();
  fireEvent.keyDown(document, { key: "Tab" });
  expect(screen.getByRole("button", { name: "Tutup" })).toHaveFocus();
  fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
  expect(screen.getByRole("button", { name: "dua" })).toHaveFocus();
  rerender(<><button>buka</button><Sheet open={false} title="Panel" onClose={() => {}}><button>satu</button><button>dua</button></Sheet></>);
  expect(screen.getByRole("button", { name: "buka" })).toHaveFocus();
});

test("sesi kuis tersimpan per bidang", () => {
  saveSession(newSession("verbal", "Verbal", makeBank(3, "verbal")));
  saveSession(newSession("math", "Math", makeBank(3, "math")));
  expect(loadSession("verbal")?.title).toBe("Verbal");
  expect(loadSession("math")?.title).toBe("Math");
});
