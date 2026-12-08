import { readFileSync, writeFileSync } from 'node:fs';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
const dir = process.argv[2];
await initWasm(readFileSync(dir + '/node_modules/@resvg/resvg-wasm/index_bg.wasm'));
const f1 = readFileSync(dir + '/src/aset/inter-400Regular.ttf'), f2 = readFileSync(dir + '/src/aset/inter-700Bold.ttf');
let bars = ''; for (let i = 0; i < 7; i++) bars += `<rect x="${60 + i * 95}" y="${300 - i * 30}" width="60" height="${i * 30 + 20}" rx="6" fill="#0F766E"/><text x="${90 + i * 95}" y="350" font-size="18" text-anchor="middle" fill="#475569">Sen ${i}</text>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420"><rect width="800" height="420" fill="#F5F8F7"/><text x="30" y="45" font-family="Inter" font-weight="700" font-size="26" fill="#0F172A">Habit 7 hari terakhir</text>${bars}</svg>`;
for (let k = 0; k < 6; k++) {
  const t = performance.now();
  const png = new Resvg(svg, { font: { fontBuffers: [f1, f2], loadSystemFonts: false, defaultFontFamily: 'Inter' }, fitTo: { mode: 'width', value: 800 } }).render().asPng();
  console.log(`render ${k}: ${(performance.now() - t).toFixed(1)} ms, ${png.length} byte`);
  if (k === 0) writeFileSync(process.argv[3], png);
}
