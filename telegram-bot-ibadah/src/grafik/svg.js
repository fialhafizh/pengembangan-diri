// Grafik SVG untuk dikirim sebagai gambar Telegram. Satu sumbu, label langsung, warna teks tetap tinta teks.
// Palet kategorikal tervalidasi (sama dengan web): biru, oranye; satu warna utama teal untuk besaran.

const L = 800;
const TINTA = '#0F172A';
const LEMAH = '#64748B';
const GRID = '#E2E8F0';
const LATAR = '#FFFFFF';
export const UTAMA = '#0F766E';
export const SERI = ['#257de0', '#f47230', '#00b894', '#f2a600'];
const RAMP = ['#EEF3F2', '#B7E4DC', '#6CC5B6', '#2A9D8F', '#0F766E']; // berurutan satu hue: terang → gelap

// Emoji tidak ada di font grafik: dibuang supaya tidak tampil kotak kosong.
const x = (s) => String(s).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}]/gu, '').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const teks = (tx, ty, isi, o = {}) =>
  `<text x="${tx}" y="${ty}" font-size="${o.uk ?? 16}" font-weight="${o.tebal ? 700 : 400}" fill="${o.warna ?? TINTA}" text-anchor="${o.jangkar ?? 'start'}">${x(isi)}</text>`;
/** Batang dengan ujung data membulat 4px dan dasar rata. */
function batang(bx, by, w, h, warna, arah = 'atas') {
  if (h <= 0 || w <= 0) return '';
  const r = Math.min(4, w / 2, h);
  if (arah === 'atas') return `<path d="M${bx} ${by + h}V${by + r}Q${bx} ${by} ${bx + r} ${by}H${bx + w - r}Q${bx + w} ${by} ${bx + w} ${by + r}V${by + h}Z" fill="${warna}"/>`;
  return `<path d="M${bx} ${by}H${bx + w - r}Q${bx + w} ${by} ${bx + w} ${by + r}V${by + h - r}Q${bx + w} ${by + h} ${bx + w - r} ${by + h}H${bx}Z" fill="${warna}"/>`;
}
function bingkai(tinggi, judul, sub, isi) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${tinggi}" viewBox="0 0 ${L} ${tinggi}">
<rect width="${L}" height="${tinggi}" fill="${LATAR}"/>
${teks(32, 46, judul, { uk: 26, tebal: true })}
${sub ? teks(32, 74, sub, { uk: 16, warna: LEMAH }) : ''}
${isi}
${teks(L - 32, tinggi - 16, 'Ibadah & Produktif', { uk: 12, warna: '#94A3B8', jangkar: 'end' })}
</svg>`;
}
const skalaBulat = (maks) => {
  if (maks <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(maks));
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((v) => v >= maks) ?? maks;
};

/** Batang tegak dengan garis bantu horizontal. data: [{ label, nilai, sorot?, ket? }]. */
export function batangTegak({ judul, sub, data, format = String, maks, garisTarget, labelTarget, warna = UTAMA, labelSetiap = 1 }) {
  const T = 440;
  const atas = 110;
  const bawah = T - 70;
  const kiri = 70;
  const kanan = L - 32;
  const n = data.length;
  const m = maks ?? skalaBulat(Math.max(1, ...data.map((d) => d.nilai)));
  const y = (v) => bawah - (v / m) * (bawah - atas);
  const lebarSlot = (kanan - kiri) / n;
  const w = Math.max(3, Math.min(56, lebarSlot * 0.62));
  let s = '';
  for (let i = 0; i <= 4; i++) {
    const v = (m * i) / 4;
    s += `<line x1="${kiri}" x2="${kanan}" y1="${y(v)}" y2="${y(v)}" stroke="${GRID}" stroke-width="1"/>`;
    s += teks(kiri - 10, y(v) + 5, format(v), { uk: 13, warna: LEMAH, jangkar: 'end' });
  }
  if (garisTarget !== undefined) {
    s += `<line x1="${kiri}" x2="${kanan}" y1="${y(garisTarget)}" y2="${y(garisTarget)}" stroke="${SERI[1]}" stroke-width="2" stroke-dasharray="6 5"/>`;
    if (labelTarget) s += teks(kanan, y(garisTarget) - 8, labelTarget, { uk: 13, warna: TINTA, jangkar: 'end' });
  }
  const tertinggi = data.reduce((a, d, i) => (d.nilai > data[a].nilai ? i : a), 0);
  data.forEach((d, i) => {
    const cx = kiri + lebarSlot * i + lebarSlot / 2;
    const tinggi = Math.max(0, bawah - y(d.nilai));
    s += batang(cx - w / 2, y(d.nilai), w, tinggi, d.sorot ? warna : n > 12 ? warna : `${warna}CC`);
    if (d.sorot) s += `<rect x="${cx - w / 2 - 3}" y="${bawah + 4}" width="${w + 6}" height="3" rx="1.5" fill="${TINTA}"/>`;
    if (n <= 12 || d.sorot || i === tertinggi) s += teks(cx, y(d.nilai) - 8, format(d.nilai), { uk: n > 12 ? 11 : 14, tebal: d.sorot, jangkar: 'middle' });
    if (i % labelSetiap === 0 || d.sorot) s += teks(cx, bawah + 26, d.label, { uk: n > 12 ? 11 : 14, warna: d.sorot ? TINTA : LEMAH, tebal: d.sorot, jangkar: 'middle' });
  });
  s += `<line x1="${kiri}" x2="${kanan}" y1="${bawah}" y2="${bawah}" stroke="#CBD5E1" stroke-width="1.5"/>`;
  return bingkai(T, judul, sub, s);
}

/** Batang mendatar berlabel. data: [{ label, nilai, ket? }], urut sudah ditentukan pemanggil. */
export function batangDatar({ judul, sub, data, format = String, warna = UTAMA, maks }) {
  const baris = Math.min(data.length, 25);
  const tinggiBaris = 38;
  const atas = 104;
  const T = atas + baris * tinggiBaris + 50;
  const kiriLabel = 32;
  const kiri = 290;
  const kanan = L - 150;
  const m = maks ?? Math.max(1, ...data.map((d) => d.nilai));
  let s = '';
  data.slice(0, baris).forEach((d, i) => {
    const y = atas + i * tinggiBaris;
    const w = ((kanan - kiri) * d.nilai) / m;
    s += teks(kiriLabel, y + 20, d.label.length > 30 ? `${d.label.slice(0, 29)}…` : d.label, { uk: 15 });
    s += `<rect x="${kiri}" y="${y + 6}" width="${kanan - kiri}" height="20" rx="4" fill="#F1F5F9"/>`;
    s += batang(kiri, y + 6, Math.max(2, w), 20, d.warna ?? warna, 'kanan');
    s += teks(kanan + 12, y + 21, format(d.nilai), { uk: 15, tebal: true });
    if (d.ket) s += teks(L - 32, y + 21, d.ket, { uk: 13, warna: LEMAH, jangkar: 'end' });
  });
  if (data.length > baris) s += teks(kiriLabel, atas + baris * tinggiBaris + 14, `+${data.length - baris} lainnya`, { uk: 13, warna: LEMAH });
  return bingkai(T, judul, sub, s);
}

/** Dua seri berdampingan per kelompok (misal masuk vs keluar per bulan), legenda + label langsung. */
export function batangBerpasangan({ judul, sub, kelompok, seri, format = String }) {
  const T = 470;
  const atas = 130;
  const bawah = T - 70;
  const kiri = 80;
  const kanan = L - 32;
  const m = skalaBulat(Math.max(1, ...kelompok.flatMap((k) => k.nilai)));
  const y = (v) => bawah - (v / m) * (bawah - atas);
  const slot = (kanan - kiri) / kelompok.length;
  const w = Math.min(34, (slot - 18) / 2);
  let s = '';
  seri.forEach((nama, i) => {
    s += `<rect x="${32 + i * 150}" y="92" width="14" height="14" rx="3" fill="${SERI[i]}"/>` + teks(52 + i * 150, 104, nama, { uk: 14 });
  });
  for (let i = 0; i <= 4; i++) {
    const v = (m * i) / 4;
    s += `<line x1="${kiri}" x2="${kanan}" y1="${y(v)}" y2="${y(v)}" stroke="${GRID}"/>` + teks(kiri - 10, y(v) + 5, format(v), { uk: 12, warna: LEMAH, jangkar: 'end' });
  }
  kelompok.forEach((k, i) => {
    const cx = kiri + slot * i + slot / 2;
    k.nilai.forEach((v, j) => {
      const bx = cx - w - 1 + j * (w + 2);
      s += batang(bx, y(v), w, bawah - y(v), SERI[j]);
      if (kelompok.length <= 6 && v > 0) s += teks(bx + w / 2, y(v) - 6, format(v), { uk: 11, jangkar: 'middle' });
    });
    s += teks(cx, bawah + 24, k.label, { uk: 13, warna: k.sorot ? TINTA : LEMAH, tebal: k.sorot, jangkar: 'middle' });
  });
  s += `<line x1="${kiri}" x2="${kanan}" y1="${bawah}" y2="${bawah}" stroke="#CBD5E1" stroke-width="1.5"/>`;
  return bingkai(T, judul, sub, s);
}

/** Kalender panas (heatmap) per minggu: kolom = minggu, baris = Senin..Minggu. hari: [{ hari, persen, tercatat }]. */
export function kalenderPanas({ judul, sub, hari, hariPendek }) {
  const sel = 22;
  const jarak = 4;
  const atas = 112;
  const kiri = 80;
  const awalDow = (new Date(`${hari[0].hari}T00:00:00Z`).getUTCDay() + 6) % 7; // Senin = 0
  const minggu = Math.ceil((awalDow + hari.length) / 7);
  const T = atas + 7 * (sel + jarak) + 90;
  let s = '';
  ['Sen', '', 'Rab', '', 'Jum', '', 'Min'].forEach((n, i) => {
    if (n) s += teks(kiri - 12, atas + i * (sel + jarak) + 16, n, { uk: 12, warna: LEMAH, jangkar: 'end' });
  });
  hari.forEach((h, i) => {
    const k = Math.floor((awalDow + i) / 7);
    const b = (awalDow + i) % 7;
    const tingkat = !h.tercatat ? -1 : h.persen >= 100 ? 4 : h.persen >= 80 ? 3 : h.persen >= 50 ? 2 : h.persen > 0 ? 1 : 0;
    const warna = tingkat < 0 ? '#F8FAFC' : RAMP[tingkat];
    s += `<rect x="${kiri + k * (sel + jarak)}" y="${atas + b * (sel + jarak)}" width="${sel}" height="${sel}" rx="4" fill="${warna}" stroke="${tingkat < 0 ? GRID : 'none'}"/>`;
    if (Number(h.hari.slice(8)) === 1 || i === 0) s += teks(kiri + k * (sel + jarak), atas - 10, hariPendek(h.hari), { uk: 12, warna: LEMAH });
  });
  const ly = atas + 7 * (sel + jarak) + 30;
  s += teks(kiri, ly + 15, 'Kurang', { uk: 13, warna: LEMAH });
  RAMP.forEach((w, i) => (s += `<rect x="${kiri + 60 + i * 26}" y="${ly}" width="20" height="20" rx="4" fill="${w}"/>`));
  s += teks(kiri + 60 + 5 * 26 + 6, ly + 15, '100%', { uk: 13, warna: LEMAH });
  s += `<rect x="${kiri + 250}" y="${ly}" width="20" height="20" rx="4" fill="#F8FAFC" stroke="${GRID}"/>` + teks(kiri + 278, ly + 15, 'belum dicatat', { uk: 13, warna: LEMAH });
  const lebarIsi = kiri + minggu * (sel + jarak);
  return bingkai(T, judul, sub, `<g transform="translate(${Math.max(0, (L - lebarIsi - 40) / 2)},0)">${s}</g>`);
}
