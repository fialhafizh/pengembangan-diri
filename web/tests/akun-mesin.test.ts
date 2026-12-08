import { beforeEach, describe, expect, it, vi } from "vitest";
import { bacaAkun, tulisAkun } from "../src/akun/klien";
import { buatMesin, dasarMemori, type Adaptor, type Catatan } from "../src/akun/mesin";

/** Server tiruan dengan aturan sama seperti /akun/sinkron (versi per catatan, tolak dasar usang). */
function serverTiruan() {
  const data = new Map<string, { isi: unknown; versi: number }>();
  let v = 0;
  const fetchTiruan = vi.fn(async (_url: string, init: RequestInit) => {
    const b = JSON.parse(String(init.body));
    const tolak: string[] = [], diterima: { kunci: string; versi: number }[] = [];
    for (const t of b.tulis ?? []) {
      if ((data.get(t.kunci)?.versi ?? 0) !== t.dasar) { tolak.push(t.kunci); continue; }
      data.set(t.kunci, { isi: t.isi, versi: ++v });
      diterima.push({ kunci: t.kunci, versi: v });
    }
    const catatan = [...data].filter(([, x]) => x.versi > b.sejak).sort((a, c) => a[1].versi - c[1].versi).map(([kunci, x]) => ({ kunci, ...x }));
    const versi = catatan.length ? catatan[catatan.length - 1].versi : b.sejak;
    return new Response(JSON.stringify({ versi, catatan, tolak, diterima, lagi: false }));
  });
  return { data, fetchTiruan };
}

function adaptorMemori(awal: Record<string, unknown>): Adaptor & { isi: Record<string, unknown> } {
  const isi = { ...awal };
  return {
    situs: "pd",
    isi,
    aturan: (k) => (k.startsWith("pd.") && k !== "pd.theme" ? (k === "pd.goal" ? "terbaru" : "gabung") : null),
    baca: async () => Object.entries(isi).map(([kunci, v]) => ({ kunci, isi: v })),
    tulis: async (cs: Catatan[]) => { for (const c of cs) { if (c.isi === null) delete isi[c.kunci]; else isi[c.kunci] = c.isi; } },
  };
}

describe("mesin sinkron", () => {
  beforeEach(() => { localStorage.clear(); localStorage.removeItem("akun.v1"); });

  it("pengguna lama daftar: semua data lokal terunggah, preferensi perangkat tidak", async () => {
    const srv = serverTiruan();
    vi.stubGlobal("fetch", srv.fetchTiruan);
    tulisAkun({ token: "a".repeat(64), username: "ani", pemilik: {} });
    const ad = adaptorMemori({ "pd.history": { app: "pd", attempts: [{ id: "1" }] }, "pd.goal": 20, "pd.theme": "dark" });
    await buatMesin(ad, { dasar: dasarMemori() }).pertamaMasuk("ani");
    expect(srv.data.get("pd.history")?.isi).toEqual({ app: "pd", attempts: [{ id: "1" }] });
    expect(srv.data.get("pd.goal")?.isi).toBe(20);
    expect(srv.data.has("pd.theme")).toBe(false);
  });

  it("perangkat kedua menerima data; hapus di satu perangkat terhapus di yang lain", async () => {
    const srv = serverTiruan();
    vi.stubGlobal("fetch", srv.fetchTiruan);
    tulisAkun({ token: "a".repeat(64), username: "ani", pemilik: {} });
    const hp = adaptorMemori({ "pd.bookmarks": { items: [{ id: "q1" }, { id: "q2" }] } });
    const mHp = buatMesin(hp, { dasar: dasarMemori() });
    await mHp.pertamaMasuk("ani");

    const laptop = adaptorMemori({});
    const mLaptop = buatMesin(laptop, { dasar: dasarMemori() });
    await mLaptop.pertamaMasuk("ani");
    expect(laptop.isi["pd.bookmarks"]).toEqual({ items: [{ id: "q1" }, { id: "q2" }] });

    hp.isi["pd.bookmarks"] = { items: [{ id: "q2" }] };
    await mHp.sinkron();
    await mLaptop.sinkron();
    expect(laptop.isi["pd.bookmarks"]).toEqual({ items: [{ id: "q2" }] });
  });

  it("akun lain masuk di perangkat yang sama: data lama tidak tercampur", async () => {
    const srv = serverTiruan();
    vi.stubGlobal("fetch", srv.fetchTiruan);
    tulisAkun({ token: "b".repeat(64), username: "budi", pemilik: { pd: "ani", ibadah: "ani" } });
    const ad = adaptorMemori({ "pd.history": { app: "pd", attempts: [{ id: "milik-ani" }] } });
    await buatMesin(ad, { dasar: dasarMemori() }).pertamaMasuk("budi");
    expect(srv.data.size).toBe(0);
    expect(ad.isi["pd.history"]).toBeUndefined();
    // Situs lain di perangkat ini belum disinkron untuk budi: penandanya tetap milik ani sampai situs itu dibuka.
    expect(bacaAkun().pemilik).toEqual({ pd: "budi", ibadah: "ani" });
  });

  it("mulai(): pemilik situs beda dari username → pertamaMasuk; sama → sinkron biasa", async () => {
    const srv = serverTiruan();
    vi.stubGlobal("fetch", srv.fetchTiruan);
    tulisAkun({ token: "a".repeat(64), username: "ani", pemilik: { pd: "ani" } });
    const ad = adaptorMemori({ "pd.goal": 5 });
    (ad as { situs: string }).situs = "ibadah";
    ad.aturan = () => "terbaru";
    await buatMesin(ad, { dasar: dasarMemori() }).mulai();
    expect(srv.data.get("pd.goal")?.isi).toBe(5);
    expect(bacaAkun().pemilik).toEqual({ pd: "ani", ibadah: "ani" });
  });

  it("tanpa token: sinkron diam, tidak memanggil server", async () => {
    const srv = serverTiruan();
    vi.stubGlobal("fetch", srv.fetchTiruan);
    const r = await buatMesin(adaptorMemori({ "pd.goal": 1 }), { dasar: dasarMemori() }).sinkron();
    expect(r.berubah).toBe(0);
    expect(srv.fetchTiruan).not.toHaveBeenCalled();
  });
});
