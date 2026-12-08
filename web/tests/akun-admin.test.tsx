import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import App from "../src/App";
import { sandiAcak } from "../src/features/akun/BarisAdmin";

afterEach(() => { vi.unstubAllGlobals(); window.location.hash = ""; });

it("akun biasa membuka halaman owner → ditolak", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify(
    new URL(url).pathname === "/akun/saya" ? { akun: { username: "uji", telegram: false, wajibGanti: false, admin: false } } : { versi: 0, catatan: [], tolak: [], diterima: [], lagi: false }))));
  window.location.hash = "#/akun/admin";
  render(<App />);
  expect(await screen.findByRole("heading", { name: "Halaman ini khusus owner" })).toBeInTheDocument();
});

it("sandiAcak: 8 karakter tanpa huruf yang mirip", () => {
  for (let i = 0; i < 50; i++) expect(sandiAcak()).toMatch(/^[a-hjkmnp-z2-9]{8}$/);
});
