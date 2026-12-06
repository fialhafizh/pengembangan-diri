/** Riwayat id soal yang sudah pernah muncul, disimpan di perangkat ini. */
const KEY = "pd.seen";
const MAX = 20000;

let cacheList: string[] | null = null;
let cacheSet: Set<string> | null = null;

function load(): string[] {
  if (cacheList) return cacheList;
  try {
    cacheList = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    cacheList = [];
  }
  if (!Array.isArray(cacheList)) cacheList = [];
  cacheSet = new Set(cacheList);
  return cacheList;
}

function persist(list: string[]) {
  cacheList = list;
  cacheSet = new Set(list);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* penyimpanan penuh: abaikan, riwayat hanya bantuan */
  }
}

export const seen = {
  has(id: string): boolean {
    load();
    return cacheSet!.has(id);
  },
  add(ids: string[]) {
    const list = load().filter((x) => !ids.includes(x));
    list.push(...ids);
    persist(list.length > MAX ? list.slice(list.length - MAX) : list);
  },
  clear() {
    persist([]);
  },
  count(): number {
    return load().length;
  },
};

/** Hanya untuk tes: paksa baca ulang dari localStorage. */
export function _resetSeenCache() {
  cacheList = null;
  cacheSet = null;
}
