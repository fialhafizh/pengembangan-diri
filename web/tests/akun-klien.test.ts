import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bacaAkun, GalatAkun, hitungPra, panggil, tulisAkun } from "../src/akun/klien";

describe("klien akun", () => {
  beforeEach(() => { localStorage.clear(); localStorage.removeItem("akun.v1"); });
  afterEach(() => vi.unstubAllGlobals());

  it("hitungPra: 64 hex, stabil, tidak peka huruf besar username", async () => {
    const a = await hitungPra("Daffi", "rahasia");
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(await hitungPra("daffi ", "rahasia")).toBe(a);
    expect(await hitungPra("daffi", "rahasia2")).not.toBe(a);
  });

  it("401 → token dihapus, data lain di perangkat tetap", async () => {
    tulisAkun({ token: "t".repeat(64), username: "ani", pemilik: { pd: "ani" } });
    localStorage.setItem("pd.history", "[1]");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ galat: "Sesi berakhir" }), { status: 401 })));
    const keluar = vi.fn();
    window.addEventListener("akun-keluar", keluar);
    await expect(panggil("/akun/saya")).rejects.toBeInstanceOf(GalatAkun);
    expect(bacaAkun().token).toBeNull();
    expect(bacaAkun().pemilik).toEqual({ pd: "ani" });
    expect(localStorage.getItem("pd.history")).toBe("[1]");
    expect(keluar).toHaveBeenCalled();
  });

  it("galat jaringan → token tetap (situs jalan offline)", async () => {
    tulisAkun({ token: "t".repeat(64), username: "ani", pemilik: { pd: "ani" } });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    await expect(panggil("/akun/saya")).rejects.toMatchObject({ status: 0 });
    expect(bacaAkun().token).toBe("t".repeat(64));
  });
});
