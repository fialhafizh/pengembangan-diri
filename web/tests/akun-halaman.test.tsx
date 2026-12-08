import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { bacaAkun } from "../src/akun/klien";
import { tujuanKembali } from "../src/akun/kembali";

function fetchAkun(jawab: Record<string, unknown>) {
  return vi.fn(async (url: string) => {
    const jalur = new URL(url).pathname;
    if (jalur === "/akun/sinkron") return new Response(JSON.stringify({ versi: 0, catatan: [], tolak: [], diterima: [], lagi: false }));
    if (jalur in jawab) return new Response(JSON.stringify(jawab[jalur]));
    return new Response(JSON.stringify({ galat: "tidak ada" }), { status: 404 });
  });
}

describe("gerbang & halaman akun", () => {
  beforeEach(() => { localStorage.clear(); localStorage.removeItem("akun.v1"); });
  afterEach(() => { vi.unstubAllGlobals(); window.location.hash = ""; });

  it("tanpa akun membuka /cpns → diarahkan ke Masuk", async () => {
    window.location.hash = "#/cpns";
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Masuk" })).toBeInTheDocument();
    expect(window.location.hash).toContain("kembali=%2Fcpns");
  });

  it("validasi daftar: username terlalu pendek", async () => {
    window.location.hash = "#/akun/daftar";
    render(<App />);
    await userEvent.type(await screen.findByLabelText("Username"), "ab");
    await userEvent.type(screen.getByLabelText("Kata sandi"), "rahasia1");
    await userEvent.type(screen.getByLabelText("Ulangi kata sandi"), "rahasia1");
    await userEvent.click(screen.getByRole("button", { name: "Daftar" }));
    expect(await screen.findByText("Username minimal 3 karakter")).toBeInTheDocument();
  });

  it("masuk berhasil → token tersimpan dan kembali ke halaman semula", async () => {
    vi.stubGlobal("fetch", fetchAkun({ "/akun/masuk": { token: "c".repeat(64), akun: { username: "ani", telegram: false, wajibGanti: false, admin: false } } }));
    window.location.hash = "#/akun/masuk?kembali=%2Fkepribadian";
    render(<App />);
    await userEvent.type(await screen.findByLabelText("Username"), "ani");
    await userEvent.type(screen.getByLabelText("Kata sandi"), "rahasia1");
    await userEvent.click(screen.getByRole("button", { name: "Masuk" }));
    await waitFor(() => expect(window.location.hash).toBe("#/kepribadian"), { timeout: 4000 });
    expect(bacaAkun()).toMatchObject({ token: "c".repeat(64), username: "ani" });
  });

  it("tujuanKembali: hanya rute dalam atau alamat situs sendiri", () => {
    expect(tujuanKembali("/cpns")).toEqual({ jenis: "rute", ke: "/cpns" });
    expect(tujuanKembali("https://evil.com/x")).toEqual({ jenis: "rute", ke: "/" });
    expect(tujuanKembali("//evil.com")).toEqual({ jenis: "rute", ke: "/" });
    expect(tujuanKembali(`${location.origin}/pengembangan-diri/ibadah/checklist`)).toEqual({ jenis: "url", ke: `${location.origin}/pengembangan-diri/ibadah/checklist` });
    expect(tujuanKembali("/akun/masuk")).toEqual({ jenis: "rute", ke: "/" });
    expect(tujuanKembali(null)).toEqual({ jenis: "rute", ke: "/" });
  });
});
