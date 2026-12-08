// Teks & potongan tampilan bersama.
import { esc } from '../inti/tg.js';

export const bilah = (persen, panjang = 10) => {
  const isi = Math.round((Math.max(0, Math.min(100, persen)) / 100) * panjang);
  return '▰'.repeat(isi) + '▱'.repeat(panjang - isi);
};

export const garis = '━━━━━━━━━━━━━━';

export function teksBantuan(env) {
  return `<b>📖 Cara pakai bot</b>
${garis}
<b>Catat uang cukup ketik:</b>
• <code>25rb makan siang</code>
• <code>+5jt gaji</code> (tanda + atau kata "gaji/terima" = pemasukan)
• <code>15k kopi pakai gopay</code> (sebut nama dompet)
• <code>1,5jt servis motor</code>
Kategori ditebak otomatis dan bisa diubah lewat tombol.

<b>Menu bawah:</b>
🏠 <b>Hari ini</b>: ringkasan jadwal, habit, uang, puasa
✅ <b>Habit</b>: centang kebiasaan hari ini
💸 <b>Keuangan</b>: saldo, ringkasan, riwayat
🕌 <b>Shalat</b>: jadwal & hitung mundur
📿 <b>Ibadah</b>: dzikir pagi-petang, doa, puasa sunnah, murajaah, hadits
📊 <b>Grafik</b>: gambar grafik habit & keuangan
⚙️ <b>Pengaturan</b>: lokasi, pengingat, privasi

<b>Perintah:</b> /hariini /habit /uang /shalat /ibadah /grafik /atur /privasi /hapusdata

Versi web lengkap: ${esc(env.ALAMAT_SITUS)}`;
}

export const TEKS_PRIVASI = `<b>🔒 Privasi & data</b>
${garis}
• Data habit, keuangan, dan ibadahmu disimpan di server bot dalam bentuk <b>terenkripsi</b> (AES-256), dengan kunci khusus untuk akunmu. Yang terlihat di basis data hanya sandi acak.
• Server tetap perlu membuka data sesaat untuk menghitung ringkasan dan membuat grafik. Tidak ada fitur untuk melihat data pengguna lain, dan data tidak dijual atau dibagikan.
• Lokasi hanya dipakai untuk jadwal shalat. Nama dan nomor HP tidak disimpan.
• Grafik dibuat di server bot sendiri, tanpa layanan pihak ketiga.
• Ketik /hapusdata untuk menghapus <b>semua</b> datamu dari server kapan saja.`;

export const sapaan = (jam) => (jam < 4 ? 'Selamat malam' : jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam');
