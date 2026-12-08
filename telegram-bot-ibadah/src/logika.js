// Logika murni layanan pengingat (tanpa jaringan/KV) supaya mudah diuji.

export const MENIT = 60_000;
const MAKS_PENGINGAT = 300;
const MAKS_KE_DEPAN = 16 * 24 * 60 * MENIT;

export const kodeSah = (k) => typeof k === 'string' && /^[a-f0-9]{32}$/.test(k);

/** Membersihkan jadwal kiriman situs: hanya bentuk yang dikenal, panjang teks dibatasi, waktu masuk akal. */
export function bersihkanJadwal(daftar, sekarang, alamatSitus) {
  if (!Array.isArray(daftar)) return [];
  const hasil = [];
  for (const p of daftar.slice(0, MAKS_PENGINGAT)) {
    if (!p || typeof p !== 'object') continue;
    const w = Number(p.w);
    if (!Number.isFinite(w) || w < sekarang - MENIT || w > sekarang + MAKS_KE_DEPAN) continue;
    if (typeof p.j !== 'string' || !p.j.trim()) continue;
    const x = { w, j: p.j.slice(0, 120), i: typeof p.i === 'string' ? p.i.slice(0, 600) : '' };
    if (typeof p.u === 'string' && p.u.startsWith(`${alamatSitus}/`) && p.u.length <= 300) x.u = p.u;
    const c = p.c;
    if (c && typeof c.id === 'string' && /^[\w-]{1,40}$/.test(c.id) && typeof c.hari === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.hari)
      && (typeof c.nilai === 'boolean' || (Number.isInteger(c.nilai) && c.nilai > 0 && c.nilai < 100))) {
      x.c = { id: c.id, hari: c.hari, nilai: c.nilai };
    }
    hasil.push(x);
  }
  return hasil.sort((a, b) => a.w - b.w);
}

const sudah = (selesai, c) => !!c && selesai.some((s) => s.id === c.id && s.hari === c.hari);

/**
 * Pengingat yang jatuh tempo pada menit cron `jadwalCron` (epoch ms, kelipatan menit):
 * waktu dalam (jadwalCron − 1 menit, jadwalCron]. Tiap pengingat masuk tepat satu menit,
 * jadi tidak perlu menulis "sudah terkirim" ke penyimpanan.
 */
export function jatuhTempo(jadwal, selesai, jadwalCron) {
  return (jadwal ?? []).filter((p) => p.w > jadwalCron - MENIT && p.w <= jadwalCron && !sudah(selesai ?? [], p.c));
}

export const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Data tombol "✅ Sudah": s|<8 huruf awal kode>|<id item>|<tanggal>. Batas Telegram 64 byte. */
export function dataTombol(kode, c) {
  const d = `s|${kode.slice(0, 8)}|${c.id}|${c.hari}`;
  return new TextEncoder().encode(d).length <= 64 ? d : null;
}

export function uraiTombol(data) {
  const m = /^s\|([a-f0-9]{8})\|([\w-]{1,40})\|(\d{4}-\d{2}-\d{2})$/.exec(data ?? '');
  return m ? { awalan: m[1], id: m[2], hari: m[3] } : null;
}

/** Isi pesan Telegram (HTML) dan tombolnya. */
export function susunPesan(kode, p) {
  const baris = [];
  if (p.c) {
    const d = dataTombol(kode, p.c);
    if (d) baris.push([{ text: '✅ Sudah', callback_data: d }]);
  }
  if (p.u) baris.push([{ text: 'Buka di situs', url: p.u }]);
  return {
    text: `<b>${escapeHtml(p.j)}</b>${p.i ? `\n${escapeHtml(p.i)}` : ''}`,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(baris.length ? { reply_markup: { inline_keyboard: baris } } : {}),
  };
}

/** Menambah tanda selesai (dari tombol) dengan batas 200 catatan terbaru. */
export function tambahSelesai(selesai, x) {
  const lain = (selesai ?? []).filter((s) => !(s.id === x.id && s.hari === x.hari));
  return [...lain, x].slice(-200);
}
