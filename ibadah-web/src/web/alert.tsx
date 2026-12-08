import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';

import { warna } from '../ui';

// Pengganti Alert.alert untuk versi web. Alert bawaan React Native tidak melakukan apa-apa di browser,
// jadi dialog konfirmasi (misalnya "Hapus semua?") ditampilkan lewat jendela buatan sendiri.
// Antarmukanya sama dengan Alert bawaan supaya layar lain tidak perlu diubah selain baris import.

export type TombolAlert = { text?: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => unknown };
type Dialog = { judul: string; pesan?: string; tombol: TombolAlert[] };

let antrean: Dialog[] = [];
const pendengar = new Set<(d: Dialog | null) => void>();
const umumkan = () => pendengar.forEach((p) => p(antrean[0] ?? null));

export const Alert = {
  alert(judul: string, pesan?: string, tombol?: TombolAlert[]) {
    antrean = [...antrean, { judul, pesan, tombol: tombol?.length ? tombol : [{ text: 'OK' }] }];
    umumkan();
  },
};

function tutup(t?: TombolAlert) {
  antrean = antrean.slice(1);
  umumkan();
  void t?.onPress?.();
}

/** Dipasang sekali di tata letak utama. */
export function PenampungAlert() {
  const [d, setD] = useState<Dialog | null>(antrean[0] ?? null);
  useEffect(() => {
    pendengar.add(setD);
    return () => {
      pendengar.delete(setD);
    };
  }, []);
  if (!d) return null;
  const batal = d.tombol.find((t) => t.style === 'cancel');
  // Tombol batal di kiri, aksi utama di kanan.
  const urut = [...d.tombol].sort((a, b) => (a.style === 'cancel' ? -1 : 0) - (b.style === 'cancel' ? -1 : 0));
  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => tutup(batal)}>
      <Pressable onPress={() => batal && tutup(batal)} style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Pressable accessibilityRole="alert" style={{ width: '100%', maxWidth: 380, backgroundColor: warna.kartu, borderRadius: 16, padding: 20, gap: 10 }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: warna.teks }}>{d.judul}</Text>
          {d.pesan ? <Text style={{ fontSize: 14, lineHeight: 20, color: warna.teksLemah }}>{d.pesan}</Text> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
            {urut.map((t, i) => (
              <TouchableOpacity
                key={`${t.text}-${i}`}
                onPress={() => tutup(t)}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  borderRadius: 10,
                  backgroundColor: t.style === 'destructive' ? '#B91C1C' : t.style === 'cancel' ? warna.utamaTerang : warna.utama,
                }}>
                <Text style={{ fontWeight: '700', color: t.style === 'cancel' ? warna.utama : '#FFFFFF' }}>{t.text ?? 'OK'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
