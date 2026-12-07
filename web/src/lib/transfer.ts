import { history, type Attempt } from "./history";
import { review } from "./review";
import { bookmarks, type Bookmark } from "./bookmarks";
import { goal } from "./daily";

/** Paket pindah perangkat: riwayat, antrean ulang, favorit, dan target harian.
 * Dikompres lalu dipecah menjadi beberapa kode QR yang diputar bergantian. */
export const APP = "pengembangan-diri";
export interface Bundle {
  app: string;
  version: 2;
  exportedAt: string;
  attempts: Attempt[];
  review?: ReturnType<typeof review.raw>;
  bookmarks?: Bookmark[];
  goal?: number;
}

export function collectBundle(): Bundle {
  return {
    app: APP, version: 2, exportedAt: new Date().toISOString(), attempts: history.list(),
    review: review.raw(), bookmarks: bookmarks.list(), goal: goal.isSet() ? goal.get() : undefined,
  };
}

export interface ApplyResult { attempts: number; review: number; bookmarks: number }

/** Gabungkan paket (juga menerima cadangan versi 1 yang hanya berisi riwayat). */
export function applyBundle(text: string): ApplyResult {
  const data = JSON.parse(text);
  if (data?.app !== APP || !Array.isArray(data.attempts)) throw new Error("Bukan cadangan Pengembangan Diri.");
  const attempts = history.importJson(JSON.stringify({ app: APP, version: 1, attempts: data.attempts }));
  const r = review.merge(data.review);
  const b = bookmarks.merge(data.bookmarks);
  if (typeof data.goal === "number" && !goal.isSet()) goal.set(data.goal);
  return { attempts, review: r, bookmarks: b };
}

const toB64 = (bytes: Uint8Array) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** "Z" + base64 deflate bila browser mendukung, selain itu "R" + base64 mentah. */
export async function pack(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  if (typeof CompressionStream !== "undefined") {
    try { return "Z" + toB64(await pipe(bytes, new CompressionStream("deflate-raw"))); } catch { /* jatuh ke mentah */ }
  }
  return "R" + toB64(bytes);
}

export async function unpack(s: string): Promise<string> {
  const bytes = fromB64(s.slice(1));
  if (s[0] === "Z") return new TextDecoder().decode(await pipe(bytes, new DecompressionStream("deflate-raw")));
  if (s[0] === "R") return new TextDecoder().decode(bytes);
  throw new Error("Format tidak dikenal");
}

/** Pecah jadi bingkai "PD2|<id>|<i>|<n>|<data>". */
export function toFrames(packed: string, size = 700, id = Math.random().toString(36).slice(2, 6)): string[] {
  const n = Math.max(1, Math.ceil(packed.length / size));
  return Array.from({ length: n }, (_, i) => `PD2|${id}|${i}|${n}|${packed.slice(i * size, (i + 1) * size)}`);
}

/** Kumpulkan bingkai hasil pindai (urutan bebas, boleh berulang). */
export class FrameCollector {
  private id: string | null = null;
  private parts: string[] = [];
  total = 0;
  get received() { return this.parts.filter((p) => p != null).length; }
  get done() { return this.total > 0 && this.received === this.total; }
  /** true bila bingkai valid & baru. */
  add(text: string): boolean {
    const m = /^PD2\|(\w+)\|(\d+)\|(\d+)\|(.*)$/s.exec(text);
    if (!m) return false;
    const [, id, i, n, data] = m;
    if (this.id !== id) { this.id = id; this.parts = []; this.total = Number(n); }
    if (this.parts[Number(i)] != null) return false;
    this.parts[Number(i)] = data;
    return true;
  }
  joined(): string { return this.parts.join(""); }
}
