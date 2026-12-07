import QRCode from "qrcode";
import jsQR from "jsqr";
import { FrameCollector, pack, toFrames, unpack } from "../src/lib/transfer";

/** Gambar matriks QR ke RGBA (4 px per modul + margin) lalu baca dengan jsQR. */
function decode(text: string): string | null {
  const qr = QRCode.create(text, { errorCorrectionLevel: "L" });
  const n = qr.modules.size;
  const s = 4;
  const m = 4;
  const w = (n + 2 * m) * s;
  const px = new Uint8ClampedArray(w * w * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!qr.modules.get(y, x)) continue;
    for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) {
      const i = (((y + m) * s + dy) * w + (x + m) * s + dx) * 4;
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
  }
  return jsQR(px, w, w)?.data ?? null;
}

test("bingkai QR 500 karakter terbaca utuh dan data kembali sama", async () => {
  const data = JSON.stringify({ app: "pengembangan-diri", attempts: Array.from({ length: 40 }, (_, i) => ({ id: `cpns:${i}`, title: "Simulasi SKD", percent: i })) });
  const frames = toFrames(await pack(data), 500);
  const col = new FrameCollector();
  for (const f of frames) {
    const got = decode(f);
    expect(got).toBe(f);
    col.add(got!);
  }
  expect(col.done).toBe(true);
  expect(await unpack(col.joined())).toBe(data);
}, 30000);
