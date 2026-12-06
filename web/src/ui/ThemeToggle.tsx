import { useState } from "react";

const KEY = "pd.theme";

export function initTheme() {
  const saved = localStorage.getItem(KEY);
  const theme = saved ?? (matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
}

/** Tombol ganti tema terang/gelap; pilihan disimpan di localStorage. */
export function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? "light");
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        localStorage.setItem(KEY, next);
        setTheme(next);
      }}
      aria-label={next === "dark" ? "Ganti ke tema gelap" : "Ganti ke tema terang"}
      className="grid size-10 place-items-center rounded-full text-graphite-2 hover:bg-surface-2"
    >
      {theme === "dark" ? (
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      ) : (
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill="currentColor" /></svg>
      )}
    </button>
  );
}
