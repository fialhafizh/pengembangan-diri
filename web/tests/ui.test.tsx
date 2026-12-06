import { act, fireEvent, render, screen } from "@testing-library/react";
import { OptionButton } from "../src/ui/OptionButton";
import { Timer } from "../src/ui/Timer";
import { ThemeToggle } from "../src/ui/ThemeToggle";

test("OptionButton menampilkan huruf dan memanggil onSelect dengan indeks", () => {
  const onSelect = vi.fn();
  render(<OptionButton index={2} text="Jakarta" state="idle" onSelect={onSelect} />);
  expect(screen.getByText("C")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Jakarta/ }));
  expect(onSelect).toHaveBeenCalledWith(2);
});

test("OptionButton benar memberi label aksesibel 'jawaban benar'", () => {
  render(<OptionButton index={0} text="Bandung" state="correct" onSelect={() => {}} />);
  expect(screen.getByRole("button", { name: /jawaban benar/i })).toBeInTheDocument();
});

test("Timer dengan tenggat yang sudah lewat langsung memanggil onExpire sekali", () => {
  vi.useFakeTimers();
  const onExpire = vi.fn();
  render(<Timer deadline={Date.now() - 1000} onExpire={onExpire} />);
  act(() => { vi.advanceTimersByTime(3000); });
  expect(onExpire).toHaveBeenCalledTimes(1);
  vi.useRealTimers();
});

test("Timer hitung mundur detik lalu memanggil onExpire", () => {
  vi.useFakeTimers();
  const onExpire = vi.fn();
  render(<Timer seconds={2} onExpire={onExpire} />);
  act(() => { vi.advanceTimersByTime(1000); });
  expect(onExpire).not.toHaveBeenCalled();
  act(() => { vi.advanceTimersByTime(1500); });
  expect(onExpire).toHaveBeenCalledTimes(1);
  vi.useRealTimers();
});

test("ThemeToggle mengubah data-theme dan menyimpannya", () => {
  localStorage.clear();
  document.documentElement.dataset.theme = "light";
  render(<ThemeToggle />);
  fireEvent.click(screen.getByRole("button", { name: /tema/i }));
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(localStorage.getItem("pd.theme")).toBe("dark");
});

import { ErrorState } from "../src/ui/States";
import { Sheet } from "../src/ui/Sheet";
import { ProgressRing } from "../src/ui/ProgressRing";

test("ErrorState memanggil onRetry saat tombol Coba lagi ditekan", () => {
  const onRetry = vi.fn();
  render(<ErrorState onRetry={onRetry} />);
  fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test("Sheet tertutup saat Escape ditekan", () => {
  const onClose = vi.fn();
  render(<Sheet open title="Nomor soal" onClose={onClose}><p>isi</p></Sheet>);
  expect(screen.getByRole("dialog", { name: "Nomor soal" })).toBeInTheDocument();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(onClose).toHaveBeenCalled();
});

test("ProgressRing menampilkan persentase yang dibulatkan", () => {
  render(<ProgressRing value={66.6} />);
  expect(screen.getByText("67%")).toBeInTheDocument();
});
