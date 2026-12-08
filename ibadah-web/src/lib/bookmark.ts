import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const KUNCI = 'bookmark.v1';

// Bookmark disimpan per perangkat. Id bisa berupa bab, langkah, atau dalil.
async function ambil(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KUNCI);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

async function simpan(daftar: string[]) {
  try {
    await AsyncStorage.setItem(KUNCI, JSON.stringify(daftar));
  } catch {
    // diabaikan: bookmark hilang bukan masalah fatal
  }
}

export function useBookmark(id: string) {
  const [ditandai, setDitandai] = useState(false);

  useEffect(() => {
    ambil().then((d) => setDitandai(d.includes(id)));
  }, [id]);

  async function ubah() {
    const d = await ambil();
    const next = d.includes(id) ? d.filter((x) => x !== id) : [...d, id];
    await simpan(next);
    setDitandai(next.includes(id));
  }

  return { ditandai, ubah };
}

export async function semuaBookmark(): Promise<string[]> {
  return ambil();
}
