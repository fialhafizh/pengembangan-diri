// Pembantu khusus versi web: unduh berkas dan pilih berkas dari perangkat.

/** Mengunduh teks sebagai berkas (CSV/JSON) lewat browser. */
export function unduhBerkas(nama: string, isi: string, mime = 'application/octet-stream'): void {
  const url = URL.createObjectURL(new Blob([isi], { type: `${mime};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Membuka pemilih berkas dan mengembalikan isinya sebagai teks (null bila dibatalkan). */
export function pilihBerkasTeks(accept = '.json,application/json'): Promise<string | null> {
  return new Promise((ok) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = async () => ok(input.files?.[0] ? await input.files[0].text() : null);
    input.oncancel = () => ok(null);
    input.click();
  });
}

/** SHA-256 heksadesimal (untuk PIN; PIN asli tidak pernah disimpan). */
export async function sha256(teks: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(teks));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const acak = (byte = 16) => [...crypto.getRandomValues(new Uint8Array(byte))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Bagikan teks: lembar bagikan bawaan HP bila ada, selain itu salin ke papan klip. */
export async function bagikanTeks(teks: string): Promise<void> {
  const { Alert } = await import('./alert');
  try {
    if (navigator.share) {
      await navigator.share({ text: teks });
      return;
    }
    await navigator.clipboard.writeText(teks);
    Alert.alert('Disalin', 'Teks sudah disalin. Tempelkan di WhatsApp, Telegram, atau catatan.');
  } catch (e) {
    if ((e as Error)?.name !== 'AbortError') Alert.alert('Gagal membagikan', 'Browser tidak mengizinkan membagikan atau menyalin teks.');
  }
}
