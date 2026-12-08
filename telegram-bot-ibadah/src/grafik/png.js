// Mengubah SVG grafik menjadi PNG di dalam Worker, tanpa layanan pihak ketiga.
// resvg menggambar piksel; pemampatan PNG memakai CompressionStream bawaan (jauh lebih hemat CPU daripada encoder resvg).
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import wasm from '@resvg/resvg-wasm/index_bg.wasm';
import fontBiasa from '../aset/inter-400Regular.ttf';
import fontTebal from '../aset/inter-700Bold.ttf';

let siap = null;
const FONT = [new Uint8Array(fontBiasa), new Uint8Array(fontTebal)];

const TABEL = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(u8) {
  let c = 0xffffffff;
  for (let i = 0; i < u8.length; i++) c = TABEL[(c ^ u8[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
async function mampatkan(u8) {
  const cs = new CompressionStream('deflate');
  const w = cs.writable.getWriter();
  w.write(u8);
  w.close();
  return new Uint8Array(await new Response(cs.readable).arrayBuffer());
}
function potongan(jenis, data) {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = jenis.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length)));
  return out;
}

/** RGBA → PNG RGB 8-bit. */
async function kePng(rgba, w, h) {
  const baris = w * 3 + 1;
  const mentah = new Uint8Array(baris * h);
  for (let y = 0, i = 0; y < h; y++) {
    let o = y * baris + 1;
    for (let x = 0; x < w; x++, i += 4) {
      mentah[o++] = rgba[i];
      mentah[o++] = rgba[i + 1];
      mentah[o++] = rgba[i + 2];
    }
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, w);
  dv.setUint32(4, h);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const bagian = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), potongan('IHDR', ihdr), potongan('IDAT', await mampatkan(mentah)), potongan('IEND', new Uint8Array())];
  const out = new Uint8Array(bagian.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of bagian) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export async function svgKePng(svg) {
  if (!siap) siap = initWasm(wasm);
  await siap;
  const r = new Resvg(svg, { font: { fontBuffers: FONT, loadSystemFonts: false, defaultFontFamily: 'Inter' } });
  const img = r.render();
  const png = await kePng(img.pixels, img.width, img.height);
  img.free?.();
  r.free?.();
  return png;
}
