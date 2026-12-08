// Konfigurasi versi web. Nilai di sini PUBLIK (ikut terbit bersama situs), jadi jangan menaruh token bot di sini.
// Token bot hanya disimpan sebagai rahasia di Cloudflare (lihat telegram-bot/README.md).

/** Alamat layanan pengingat (Cloudflare Worker), tanpa garis miring di akhir. Kosong = fitur Telegram belum aktif. */
export const TELEGRAM_API = process.env.EXPO_PUBLIC_TG_API || 'https://ibadah-pengingat.ibadah-pengingat.workers.dev';

/** Nama pengguna bot Telegram tanpa "@", misalnya IbadahProduktifBot. */
export const TELEGRAM_BOT = process.env.EXPO_PUBLIC_TG_BOT || 'up_grademe_bot';

export const telegramSiap = () => !!TELEGRAM_API && !!TELEGRAM_BOT;
