/** Simpan & lanjutkan sesi yang sedang berjalan (bertahan saat refresh). */
type Key = "quiz" | "cpns" | "disc" | "mbti";
const k = (key: Key) => `pd.session.${key}`;

export const sessionStore = {
  save(key: Key, value: unknown) {
    try {
      localStorage.setItem(k(key), JSON.stringify(value));
    } catch {
      /* penyimpanan penuh: sesi tetap jalan, hanya tidak bisa dilanjutkan */
    }
  },
  load<T>(key: Key): T | null {
    try {
      const raw = localStorage.getItem(k(key));
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  clear(key: Key) {
    localStorage.removeItem(k(key));
  },
};
