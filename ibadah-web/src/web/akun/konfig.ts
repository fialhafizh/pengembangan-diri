// Alamat server akun (Cloudflare Worker), tanpa garis miring di akhir. Satu-satunya berkas akun yang beda antar proyek.
export const API_AKUN: string = process.env.EXPO_PUBLIC_AKUN_API || 'https://ibadah-pengingat.ibadah-pengingat.workers.dev';

/** Alamat halaman akun (situs Pengembangan Diri, HashRouter). */
export const HALAMAN_AKUN = '/pengembangan-diri/#/akun';
