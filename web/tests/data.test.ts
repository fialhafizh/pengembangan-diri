import { loadJson, _resetCache } from "../src/lib/data";

beforeEach(() => {
  _resetCache();
  vi.useRealTimers();
});

test("loadJson memanggil fetch dengan BASE_URL + data/ + path", async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ a: 1 }) });
  vi.stubGlobal("fetch", fetchMock);
  const r = await loadJson<{ a: number }>("bank/gk.json");
  expect(r.a).toBe(1);
  expect(fetchMock).toHaveBeenCalledWith(import.meta.env.BASE_URL + "data/bank/gk.json");
});

test("panggilan kedua memakai cache", async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
  vi.stubGlobal("fetch", fetchMock);
  await loadJson("manifest.json");
  await loadJson("manifest.json");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("setelah 3 kali gagal melempar 'Gagal memuat data'", async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 });
  vi.stubGlobal("fetch", fetchMock);
  await expect(loadJson("x.json", { retryDelayMs: 1 })).rejects.toThrow("Gagal memuat data");
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test("kegagalan tidak disimpan di cache sehingga bisa dicoba lagi", async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: false, status: 500 })
    .mockResolvedValueOnce({ ok: false, status: 500 })
    .mockResolvedValueOnce({ ok: false, status: 500 })
    .mockResolvedValue({ ok: true, json: async () => ({ ok: 1 }) });
  vi.stubGlobal("fetch", fetchMock);
  await expect(loadJson("y.json", { retryDelayMs: 1 })).rejects.toThrow();
  await expect(loadJson("y.json", { retryDelayMs: 1 })).resolves.toEqual({ ok: 1 });
});
