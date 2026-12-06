import { useCallback, useEffect, useState } from "react";

const cache = new Map<string, Promise<unknown>>();

export function _resetCache() {
  cache.clear();
}

/** URL penuh untuk file di folder data/ (gambar, JSON). */
export function dataUrl(path: string): string {
  return import.meta.env.BASE_URL + "data/" + path;
}

async function fetchWithRetry<T>(path: string, attempts: number, retryDelayMs: number): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(dataUrl(path));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (e) {
      lastErr = e;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, retryDelayMs));
    }
  }
  throw new Error(`Gagal memuat data (${path}): ${String(lastErr)}`);
}

/** Muat JSON dari data/, dengan cache memori dan 3 kali percobaan. */
export function loadJson<T>(path: string, opts: { retryDelayMs?: number } = {}): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined;
  if (!p) {
    p = fetchWithRetry<T>(path, 3, opts.retryDelayMs ?? 800);
    cache.set(path, p);
    p.catch(() => cache.delete(path));
  }
  return p;
}

/** Hook React: muat satu atau beberapa file JSON. */
export function useData<T>(paths: string | string[]) {
  const key = Array.isArray(paths) ? paths.join("|") : paths;
  const [state, setState] = useState<{ data: T | null; error: Error | null }>({ data: null, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setState({ data: null, error: null });
    const list = key.split("|");
    Promise.all(list.map((p) => loadJson(p)))
      .then((res) => alive && setState({ data: (Array.isArray(paths) ? res : res[0]) as T, error: null }))
      .catch((e: Error) => alive && setState({ data: null, error: e }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);
  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  return { ...state, retry };
}
