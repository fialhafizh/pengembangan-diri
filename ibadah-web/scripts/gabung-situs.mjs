// Menggabungkan hasil ekspor Expo ke situs utama GitHub Pages:
//   <situs>/ibadah/   ← isi dist
//   <situs>/404.html  ← halaman aplikasi, supaya alamat dalam (mis. /ibadah/checklist) tetap terbuka saat dimuat ulang.
//                       Alamat lain di luar /ibadah diarahkan ke beranda situs utama.
import { cpSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [dist, situs] = process.argv.slice(2);
if (!dist || !situs || !existsSync(dist) || !existsSync(situs)) {
  console.error('Pakai: node scripts/gabung-situs.mjs <dist> <folder situs utama>');
  process.exit(1);
}
cpSync(dist, join(situs, 'ibadah'), { recursive: true });
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const alih = `<script>var p=location.pathname;if(p!=='/pengembangan-diri/ibadah'&&p.indexOf('/pengembangan-diri/ibadah/')!==0)location.replace('/pengembangan-diri/');</script>`;
writeFileSync(join(situs, '404.html'), html.replace('<head>', `<head>\n    ${alih}`));
console.log('Situs Ibadah digabung ke', join(situs, 'ibadah'));
