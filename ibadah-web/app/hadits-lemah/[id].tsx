import { useEffect } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { cariHadits, dalilGantinya, kategoriDari, tandaiDibacaHL } from '../../src/lib/hadits-lemah';
import { cariBab } from '../../src/lib/shalat';
import { BAB_SYAHADAT } from '../../src/lib/syahadat';
import { ChipDerajat } from '../../src/components/hadits-lemah';
import { KartuDalil } from '../../src/components/dalil';
import { TeksArab } from '../../src/components/quran';
import { HurufUkuran } from '../../src/components/ukuran';
import { useUkuran } from '../../src/hooks/useUkuran';
import { gaya, warna } from '../../src/ui';
import haji from '../../src/data/haji.json';
import zakat from '../../src/data/zakat.json';

// Nama dan alamat layar untuk kaitan "shalat:<bab>", "haji:<bab>", dst.
function tautan(kunci: string): { judul: string; rute: string } | null {
  if (kunci === 'puasa') return { judul: 'Puasa & Ramadhan', rute: '/puasa' };
  if (kunci === 'siklus') return { judul: 'Siklus › Edukasi & fikih haid', rute: '/siklus/edukasi' };
  const [m, id] = kunci.split(':');
  if (m === 'shalat') {
    const b = cariBab(id);
    return b ? { judul: `Shalat: ${b.judul}`, rute: `/rukun/shalat/bab/${id}` } : null;
  }
  const kamus: Record<string, { id: string; judul: string }[]> = { syahadat: BAB_SYAHADAT, haji: haji.bab, zakat: zakat.bab };
  const b = kamus[m]?.find((x) => x.id === id);
  const nama: Record<string, string> = { syahadat: 'Akidah', haji: 'Haji', zakat: 'Zakat' };
  return b ? { judul: `${nama[m]}: ${b.judul}`, rute: `/rukun/${m}/bab?id=${id}` } : null;
}

export default function DetailHaditsLemah() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { skala, ubah } = useUkuran();
  const h = cariHadits(id);

  useEffect(() => {
    if (h) tandaiDibacaHL(h.id);
  }, [h]);

  if (!h) {
    return (
      <View style={gaya.layar}>
        <View style={[gaya.kartu, { margin: 16 }]}>
          <Text style={gaya.subjudul}>Hadits tidak ditemukan.</Text>
        </View>
      </View>
    );
  }
  const k = kategoriDari(h.kategori);
  const ganti = dalilGantinya(h);
  const kait = h.terkait.map(tautan).filter((x): x is { judul: string; rute: string } => !!x);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Stack.Screen options={{ title: k ? `${k.ikon} ${k.judul}` : 'Hadits Lemah' }} />
      <View style={gaya.baris}>
        <ChipDerajat derajat={h.derajat} />
        <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      </View>

      <View style={[gaya.kartu, { gap: 10 }]}>
        <Text style={[gaya.judul, { fontSize: 19 * skala, lineHeight: 26 * skala }]}>“{h.judul}”</Text>
        <TeksArab teks={h.arab} ukuran={24 * skala} />
        <Text style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>“{h.arti}”</Text>
        <View style={gaya.peringatan}>
          <Text style={[gaya.peringatanTeks, { fontSize: 13 * skala }]}>
            Jangan disandarkan kepada Nabi ﷺ. Bila ingin menyebutnya, jelaskan derajatnya.
          </Text>
        </View>
      </View>

      <View style={gaya.kartu}>
        <Text style={[gaya.judul, { fontSize: 16 * skala }]}>Penilaian ulama hadits</Text>
        {h.penilaian.map((p, i) => (
          <Text key={i} style={{ marginTop: 8, fontSize: 14 * skala, color: warna.teks, lineHeight: 20 * skala }}>
            • {p}
          </Text>
        ))}
      </View>

      {h.penjelasan ? (
        <View style={gaya.kartu}>
          <Text style={[gaya.judul, { fontSize: 16 * skala }]}>Penjelasan</Text>
          <Text style={{ marginTop: 8, fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>{h.penjelasan}</Text>
        </View>
      ) : null}

      {ganti.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={[gaya.label, { marginLeft: 4 }]}>GANTINYA YANG SHAHIH</Text>
          {ganti.map((d) => (
            <KartuDalil key={d.rujukan} d={d} skala={skala} terbukaAwal />
          ))}
        </View>
      )}

      {kait.length > 0 && (
        <View style={gaya.kartu}>
          <Text style={[gaya.judul, { fontSize: 16 * skala }]}>Bab terkait</Text>
          {kait.map((t) => (
            <TouchableOpacity key={t.rute} onPress={() => router.push(t.rute as never)} style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: warna.garis }}>
              <Text style={{ color: warna.utama, fontWeight: '600', fontSize: 14 * skala }}>{t.judul} ›</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
