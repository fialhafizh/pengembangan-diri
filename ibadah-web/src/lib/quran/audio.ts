import { useCallback, useEffect, useRef, useState } from 'react';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { ayatSurah } from './data';

// Audio per ayat dari everyayah.com. Diputar dari internet; bisa diunduh per surah ke cache browser untuk dipakai offline.
export const QARI = [
  { id: 'husary-muallim', nama: "Mahmud Khalil Al-Husary (Mu'allim)", folder: 'Husary_Muallim_128kbps', catatan: 'Bacaan pengajaran, pelan. Cocok untuk menghafal.' },
  { id: 'alafasy', nama: 'Misyari Rasyid Al-Afasy', folder: 'Alafasy_128kbps', catatan: 'Murattal, tempo sedang.' },
  { id: 'bukhatir', nama: 'Salah Bukhatir', folder: 'Salaah_AbdulRahman_Bukhatir_128kbps', catatan: 'Murattal, tempo tenang.' },
] as const;

export type QariId = (typeof QARI)[number]['id'];
export const QARI_DEFAULT: QariId = 'husary-muallim';

const tiga = (n: number) => String(n).padStart(3, '0');
const namaBerkas = (s: number, a: number) => `${tiga(s)}${tiga(a)}.mp3`;
const folderQari = (q: QariId) => QARI.find((x) => x.id === q)!.folder;

export const urlAyat = (q: QariId, s: number, a: number) =>
  `https://everyayah.com/data/${folderQari(q)}/${namaBerkas(s, a)}`;

// ---------- Unduhan offline (versi web: Cache Storage browser) ----------
// Berkas disimpan utuh di cache "audio-quran-v1". Daftar alamat yang sudah tersimpan disimpan di memori
// supaya hitungan "n ayat tersimpan" bisa dibaca seketika; daftar dimuat sekali lewat siapkanUnduhan().
const CACHE = 'audio-quran-v1';
const tersimpan = new Set<string>();
let siap: Promise<void> | null = null;
const adaCache = () => typeof caches !== 'undefined';

export function siapkanUnduhan(): Promise<void> {
  if (!siap) {
    siap = (async () => {
      if (!adaCache()) return;
      const c = await caches.open(CACHE);
      for (const r of await c.keys()) tersimpan.add(r.url);
    })().catch(() => {});
  }
  return siap;
}

// Sumber putar: salinan di cache bila sudah diunduh (jalan tanpa internet), jika belum dari internet.
let urlBlobTerakhir: string | null = null;
export async function sumberAyat(q: QariId, s: number, a: number): Promise<string> {
  const url = urlAyat(q, s, a);
  try {
    await siapkanUnduhan();
    if (tersimpan.has(url)) {
      const r = await (await caches.open(CACHE)).match(url);
      if (r) {
        if (urlBlobTerakhir) URL.revokeObjectURL(urlBlobTerakhir);
        urlBlobTerakhir = URL.createObjectURL(await r.blob());
        return urlBlobTerakhir;
      }
      tersimpan.delete(url);
    }
  } catch {
    // jatuh ke internet
  }
  return url;
}

export function jumlahTerunduh(q: QariId, surahNo: number): number {
  return ayatSurah(surahNo).filter((x) => tersimpan.has(urlAyat(q, x.s, x.a))).length;
}

export async function unduhSurah(q: QariId, surahNo: number, kemajuan?: (selesai: number, total: number) => void) {
  if (!adaCache()) throw new Error('Browser ini tidak mendukung penyimpanan offline');
  await siapkanUnduhan();
  const c = await caches.open(CACHE);
  const daftar = ayatSurah(surahNo);
  let n = 0;
  for (const x of daftar) {
    const url = urlAyat(q, x.s, x.a);
    if (!tersimpan.has(url)) {
      const r = await fetch(url, { mode: 'cors' });
      if (!r.ok) throw new Error(`Gagal mengunduh ${url}`);
      await c.put(url, r);
      tersimpan.add(url);
    }
    n++;
    kemajuan?.(n, daftar.length);
  }
}

export async function hapusUnduhanSurah(q: QariId, surahNo: number) {
  if (!adaCache()) return;
  const c = await caches.open(CACHE);
  for (const x of ayatSurah(surahNo)) {
    const url = urlAyat(q, x.s, x.a);
    tersimpan.delete(url);
    await c.delete(url).catch(() => false);
  }
}

export type Putar = { s: number; a: number };
export type InfoPutar = { aktif: boolean; posisi: Putar | null; putaran: number; totalPutaran: number };

let modeDisetel = false;

// Pemutar dengan antrean. `daftar` diputar berurutan, diulang `ulang` kali.
// `selesai` dipanggil setelah semua putaran habis (tidak dipanggil jika dihentikan).
export function usePemutar(qari: QariId) {
  const player = useRef<AudioPlayer | null>(null);
  const antre = useRef<Putar[]>([]);
  const indeks = useRef(0);
  const putaran = useRef(1);
  const total = useRef(1);
  const saatSelesai = useRef<(() => void) | null>(null);
  const [info, setInfo] = useState<InfoPutar>({ aktif: false, posisi: null, putaran: 0, totalPutaran: 0 });

  const mainkan = useCallback(async () => {
    const p = player.current;
    const it = antre.current[indeks.current];
    if (!p || !it) return;
    setInfo({ aktif: true, posisi: it, putaran: putaran.current, totalPutaran: total.current });
    const uri = await sumberAyat(qari, it.s, it.a);
    // Dihentikan atau berganti ayat selama menunggu: jangan putar.
    if (player.current !== p || antre.current[indeks.current] !== it) return;
    p.replace({ uri });
    p.play();
  }, [qari]);

  const lanjut = useCallback(() => {
    indeks.current++;
    if (indeks.current >= antre.current.length) {
      if (putaran.current >= total.current) {
        setInfo({ aktif: false, posisi: null, putaran: total.current, totalPutaran: total.current });
        const cb = saatSelesai.current;
        saatSelesai.current = null;
        cb?.();
        return;
      }
      putaran.current++;
      indeks.current = 0;
    }
    mainkan();
  }, [mainkan]);

  useEffect(() => {
    if (!modeDisetel) {
      modeDisetel = true;
      void siapkanUnduhan();
      // Tetap berbunyi walau sakelar senyap iPhone aktif (diabaikan di browser)
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    }
    const p = createAudioPlayer(null);
    player.current = p;
    const sub = p.addListener('playbackStatusUpdate', (st) => {
      if (st.didJustFinish) lanjut();
    });
    return () => {
      sub.remove();
      p.remove();
      player.current = null;
    };
  }, [lanjut]);

  const putar = useCallback(
    (daftar: Putar[], ulang = 1, selesai?: () => void) => {
      if (!daftar.length) return;
      antre.current = daftar;
      indeks.current = 0;
      putaran.current = 1;
      total.current = Math.max(1, ulang);
      saatSelesai.current = selesai ?? null;
      mainkan();
    },
    [mainkan]
  );

  const berhenti = useCallback(() => {
    saatSelesai.current = null;
    antre.current = [];
    player.current?.pause();
    setInfo({ aktif: false, posisi: null, putaran: 0, totalPutaran: 0 });
  }, []);

  return { info, putar, berhenti };
}
