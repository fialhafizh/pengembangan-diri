import { Linking, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

import { KartuDalil, type DalilLengkap } from './dalil';
import { gaya, warna } from '../ui';
import type { Bab, Ebook, Sumber, Video } from '../lib/zakat';

// Komponen bersama untuk modul Zakat dan Haji: kepala bab, poin bernomor, dalil, video, sumber.

export function KepalaBab({ bab, skala }: { bab: Bab; skala: number }) {
  return (
    <View style={gaya.kartu}>
      <Text style={{ fontSize: 34 }}>{bab.ikon}</Text>
      <Text style={[gaya.judul, { fontSize: 19 * skala, marginTop: 4 }]}>{bab.judul}</Text>
      <Text style={{ fontSize: 15 * skala, color: warna.teksLemah, lineHeight: 22 * skala, marginTop: 4 }}>{bab.ringkas}</Text>
      <Poin daftar={bab.poin} skala={skala} />
    </View>
  );
}

export function Poin({ daftar, skala, tanda }: { daftar: string[]; skala: number; tanda?: string }) {
  return (
    <>
      {daftar.map((x, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <Text style={{ color: warna.utama, fontWeight: '800', fontSize: 14 * skala, minWidth: 18 }}>{tanda ?? `${i + 1}.`}</Text>
          <Text style={{ flex: 1, fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>{x}</Text>
        </View>
      ))}
    </>
  );
}

export function DaftarDalil({ ids, kamus, skala, judul = 'Dalil' }: { ids: string[]; kamus: Record<string, DalilLengkap>; skala: number; judul?: string }) {
  const ada = ids.filter((x) => kamus[x]);
  if (!ada.length) return null;
  return (
    <>
      <Text style={[gaya.judul, { marginTop: 4 }]}>
        {judul} ({ada.length})
      </Text>
      {ada.map((x) => (
        <KartuDalil key={x} d={kamus[x]} skala={skala} />
      ))}
    </>
  );
}

// Grid kartu bab dua kolom, dipakai di layar utama Zakat dan Haji.
export function GridBab({ daftar, rute }: { daftar: Bab[]; rute: string }) {
  const router = useRouter();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {daftar.map((b) => (
        <TouchableOpacity
          key={b.id}
          onPress={() => router.push(`${rute}?id=${b.id}` as never)}
          style={[gaya.kartu, { width: '47%', flexGrow: 1, minHeight: 120 }]}>
          <Text style={{ fontSize: 26 }}>{b.ikon}</Text>
          <Text style={[gaya.judul, { fontSize: 15, marginTop: 6 }]}>{b.judul}</Text>
          <Text style={[gaya.label, { fontSize: 12, marginTop: 2 }]} numberOfLines={3}>
            {b.ringkas}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// Tombol menu besar dengan ikon (baris dua kolom).
export function TombolMenu({ ikon, judul, ket, onPress }: { ikon: string; judul: string; ket: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={[gaya.kartu, { flex: 1, padding: 14 }]} onPress={onPress}>
      <Text style={{ fontSize: 24 }}>{ikon}</Text>
      <Text style={[gaya.judul, { fontSize: 15, marginTop: 4 }]}>{judul}</Text>
      <Text style={[gaya.label, { fontSize: 12 }]}>{ket}</Text>
    </TouchableOpacity>
  );
}

// Video dikelompokkan per bab; hanya judul yang diketuk (membuka YouTube).
export function DaftarVideo({ video, catatan }: { video: Video[]; catatan: string }) {
  const grup: { bab: string; isi: Video[] }[] = [];
  for (const v of video) {
    let g = grup.find((x) => x.bab === v.bab);
    if (!g) grup.push((g = { bab: v.bab, isi: [] }));
    g.isi.push(v);
  }
  return (
    <>
      <View style={gaya.peringatan}>
        <Text style={gaya.peringatanTeks}>{catatan}</Text>
      </View>
      {grup.map((g) => (
        <View key={g.bab} style={{ gap: 8 }}>
          <Text style={[gaya.judul, { fontSize: 16, marginTop: 6 }]}>{g.bab}</Text>
          {g.isi.map((v) => (
            <TouchableOpacity key={v.url} style={gaya.kartu} onPress={() => Linking.openURL(v.url)}>
              <Text style={[gaya.judul, { fontSize: 15, color: warna.utama }]}>▶ {v.judul}</Text>
              <Text style={gaya.subjudul}>
                {v.ustadz} · {v.kanal}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}
    </>
  );
}

export function DaftarSumber({ sumber, ebook }: { sumber: Sumber[]; ebook: Ebook[] }) {
  return (
    <View style={gaya.kartu}>
      <Text style={gaya.judul}>Artikel rujukan</Text>
      {sumber.map((s) => (
        <TouchableOpacity key={s.url} onPress={() => Linking.openURL(s.url)} style={{ paddingVertical: 8 }}>
          <Text style={{ color: warna.utama, fontWeight: '600' }}>{s.judul} ↗</Text>
          <Text style={gaya.label}>{s.situs}</Text>
        </TouchableOpacity>
      ))}
      <Text style={[gaya.judul, { marginTop: 16 }]}>Kitab & buku yang direkomendasikan</Text>
      <Text style={[gaya.label, { marginTop: 2 }]}>Dari rekomendasi ustadz-ustadz sunnah (Rumaysho, Bimbingan Islam) dan rujukan modul ini.</Text>
      {ebook.map((e) => (
        <View key={e.judul} style={{ paddingVertical: 6 }}>
          <Text style={{ color: warna.teks, fontWeight: '600' }}>{e.judul}</Text>
          <Text style={gaya.label}>
            {e.penulis} · {e.penerbit}
          </Text>
        </View>
      ))}
    </View>
  );
}

// Tabel sederhana dua/tiga kolom yang tetap terbaca di layar sempit.
export function Tabel({ kepala, baris, skala = 1 }: { kepala: string[]; baris: string[][]; skala?: number }) {
  return (
    <View style={{ borderWidth: 1, borderColor: warna.garis, borderRadius: 10, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', backgroundColor: warna.utamaTerang }}>
        {kepala.map((k, i) => (
          <Text key={i} style={{ flex: i === 0 ? 1 : 2, padding: 8, fontWeight: '700', color: warna.utama, fontSize: 13 * skala }}>
            {k}
          </Text>
        ))}
      </View>
      {baris.map((b, i) => (
        <View key={i} style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: warna.garis, backgroundColor: i % 2 ? warna.latar : warna.kartu }}>
          {b.map((x, j) => (
            <Text key={j} style={{ flex: j === 0 ? 1 : 2, padding: 8, color: warna.teks, fontSize: 13 * skala, lineHeight: 19 * skala }}>
              {x}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}
