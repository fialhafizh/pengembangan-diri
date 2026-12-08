import { Text, TouchableOpacity, View, type TextStyle } from 'react-native';

import { FONT_ARAB } from '../lib/quran/data';
import { WARNA_TINGKAT, type RingkasTingkat } from '../lib/quran/hafalan';
import { gaya, warna } from '../ui';

// Teks Al-Qur'an Utsmani. Font Amiri Quran supaya tanda waqaf dan huruf kecil Utsmani tampil benar.
export function TeksArab({ teks, ukuran = 26, style }: { teks: string; ukuran?: number; style?: TextStyle }) {
  return (
    <Text
      style={[
        {
          fontFamily: FONT_ARAB,
          fontSize: ukuran,
          lineHeight: ukuran * 2,
          color: warna.teks,
          textAlign: 'right',
          writingDirection: 'rtl',
        },
        style,
      ]}>
      {teks}
    </Text>
  );
}

// Nomor ayat dalam lingkaran
export function NomorAyat({ n, warnaLatar = warna.utamaTerang }: { n: number; warnaLatar?: string }) {
  return (
    <View
      style={{
        minWidth: 30,
        height: 30,
        borderRadius: 15,
        paddingHorizontal: 6,
        backgroundColor: warnaLatar,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: warna.utama }}>{n}</Text>
    </View>
  );
}

// Bar progres berlapis: Kokoh (gelap), Lancar, Hafal (terang), Sedang dihafal (kuning).
export function BarTingkat({ r, tinggi = 10 }: { r: RingkasTingkat; tinggi?: number }) {
  const bagian = [
    { n: r.kokoh, w: WARNA_TINGKAT[4] },
    { n: r.lancar - r.kokoh, w: WARNA_TINGKAT[3] },
    { n: r.hafal - r.lancar, w: WARNA_TINGKAT[2] },
    { n: r.sedang, w: WARNA_TINGKAT[1] },
  ];
  return (
    <View
      style={{
        height: tinggi,
        borderRadius: tinggi / 2,
        backgroundColor: warna.utamaTerang,
        overflow: 'hidden',
        flexDirection: 'row',
      }}>
      {r.total > 0 &&
        bagian.map((b, i) =>
          b.n > 0 ? <View key={i} style={{ width: `${(b.n / r.total) * 100}%`, backgroundColor: b.w }} /> : null
        )}
    </View>
  );
}

export function KeteranganTingkat() {
  const isi = [
    ['Kokoh', WARNA_TINGKAT[4]],
    ['Lancar', WARNA_TINGKAT[3]],
    ['Hafal', WARNA_TINGKAT[2]],
    ['Sedang', WARNA_TINGKAT[1]],
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
      {isi.map(([n, w]) => (
        <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: w }} />
          <Text style={[gaya.label, { fontSize: 11 }]}>{n}</Text>
        </View>
      ))}
    </View>
  );
}

// Pilihan dua atau lebih tombol (misalnya Hafalan / Baca)
export function Pilihan<T extends string>({
  nilai,
  pilihan,
  onUbah,
}: {
  nilai: T;
  pilihan: { id: T; nama: string }[];
  onUbah: (v: T) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: warna.utamaTerang, borderRadius: 12, padding: 4 }}>
      {pilihan.map((p) => {
        const aktif = p.id === nilai;
        return (
          <TouchableOpacity
            key={p.id}
            onPress={() => onUbah(p.id)}
            style={{
              flex: 1,
              paddingVertical: 9,
              borderRadius: 9,
              alignItems: 'center',
              backgroundColor: aktif ? warna.kartu : 'transparent',
            }}>
            <Text style={{ fontWeight: '600', fontSize: 14, color: aktif ? warna.utama : warna.teksLemah }}>{p.nama}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
