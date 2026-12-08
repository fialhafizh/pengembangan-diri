/** Simpan & lanjutkan sesi yang sedang berjalan (bertahan saat refresh). */
/** quiz:<bidang> = satu sesi kuis per bidang, supaya bidang lain tidak menimpa. */
type Key = "quiz" | `quiz:${string}` | "cpns" | "disc" | "disc2" | "mbti";
const k = (key: Key) => `pd.session.${key}`;

export const sessionStore = {
  /** false bila penyimpanan penuh (sesi tetap jalan, hanya tidak bisa dilanjutkan). */
  save(key: Key, value: unknown): boolean {
    try {
      localStorage.setItem(k(key), JSON.stringify(value));
      return true;
    } catch {
      return false;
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
