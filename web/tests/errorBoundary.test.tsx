import { render, screen } from "@testing-library/react";
import { PageBoundary } from "../src/ui/PageBoundary";

function Boom(): never { throw new Error("Failed to fetch dynamically imported module"); }

test("halaman yang gagal dimuat menampilkan pesan dan Coba lagi, bukan layar putih", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  render(<PageBoundary><Boom /></PageBoundary>);
  expect(screen.getByText("Gagal memuat halaman")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Coba lagi" })).toBeInTheDocument();
});
