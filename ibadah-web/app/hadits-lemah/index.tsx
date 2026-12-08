import { useMemo, useState } from 'react';
import { ScrollView, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { aturPengingatHL, HADITS_LEMAH, JAM_HL, KATEGORI_HL, pilihHarian, saringHadits, useHL } from '../../src/lib/hadits-lemah';
import { hijriahDari } from '../../src/lib/puasa';
import { kunciHari } from '../../src/lib/checklist';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { BarisHL, ChipDerajat } from '../../src/components/hadits-lemah';
import { gaya, warna } from '../../src/ui';

// Menu Hadits Lemah & Palsu: hadits hari ini, pengingat harian, pencarian, dan daftar per kategori.
export default function MenuHaditsLemah() {
  const router = useRouter();
  const simpan = useHL();
  const [kata, setKata] = useState('');
  const { kategori: awal } = useLocalSearchParams<{ kategori?: string }>();
  const [kategori, setKategori] = useState(awal && KATEGORI_HL.some((k) => k.id === awal) ? awal : 'semua');
  const hariIni = useMemo(() => pilihHarian(new Date(), hijriahDari(kunciHari(new Date()), 0).bulan), []);
  const hasil = saringHadits(kata, kategori);
  const dibaca = new Set(simpan?.dibaca ?? []);
  const palsu = HADITS_LEMAH.filter((h) => /Palsu|Batil|Tidak ada asalnya|Bukan hadits/.test(h.derajat)).length;

  async function ubahPengingat(aktif: boolean, jam: string) {
    await aturPengingatHL(aktif, jam);
    jadwalkanPengingat();
  }

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      <LinearGradient colors={['#431407', '#9A3412', '#B45309']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 20 }}>
        <Text style={{ color: '#FED7AA', fontSize: 13 }}>⚠️ Waspada sebelum menyebarkan</Text>
        <Text style={{ color: '#FFF', fontSize: 26, fontWeight: '800', marginTop: 6 }}>Hadits Lemah & Palsu</Text>
        <Text style={{ color: '#FFEDD5', marginTop: 6, lineHeight: 20, fontStyle: 'italic' }}>
          “Siapa berdusta atas namaku dengan sengaja, hendaklah ia menyiapkan tempat duduknya di neraka.” — HR. Al-Bukhari 110
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          {[`${HADITS_LEMAH.length} hadits populer`, `${palsu} palsu / tanpa asal`, `${dibaca.size} sudah dibaca`].map((x) => (
            <View key={x} style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '600' }}>{x}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <TouchableOpacity style={gaya.kartu} onPress={() => router.push(`/hadits-lemah/${hariIni.id}` as never)}>
        <Text style={gaya.label}>HARI INI</Text>
        <Text style={[gaya.judul, { fontSize: 17, marginTop: 4 }]}>“{hariIni.judul}”</Text>
        <View style={{ marginTop: 8 }}>
          <ChipDerajat derajat={hariIni.derajat} />
        </View>
        <Text style={[gaya.label, { marginTop: 8, color: warna.utama }]}>Lihat penilaian ulama & gantinya yang shahih ›</Text>
      </TouchableOpacity>

      <View style={gaya.kartu}>
        <View style={gaya.baris}>
          <View style={{ flex: 1 }}>
            <Text style={[gaya.judul, { fontSize: 16 }]}>🔔 Pengingat harian</Text>
            <Text style={gaya.subjudul}>Satu hadits lemah per hari, menyesuaikan musim (Ramadhan, Rajab, Jumat, …)</Text>
          </View>
          <Switch value={simpan?.aktif ?? true} onValueChange={(v) => ubahPengingat(v, simpan?.jam ?? '20:00')} trackColor={{ true: warna.utama }} />
        </View>
        {(simpan?.aktif ?? true) && (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            {JAM_HL.map((j) => {
              const pilih = (simpan?.jam ?? '20:00') === j;
              return (
                <TouchableOpacity
                  key={j}
                  onPress={() => ubahPengingat(true, j)}
                  style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: pilih ? warna.utama : warna.utamaTerang }}>
                  <Text style={{ color: pilih ? '#FFF' : warna.utama, fontWeight: '600' }}>{j}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      <TextInput
        value={kata}
        onChangeText={setKata}
        placeholder="Cari: Cina, nisfu Sya'ban, Yasin, tarawih…"
        placeholderTextColor={warna.teksLemah}
        style={{ backgroundColor: warna.kartu, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: warna.garis, fontSize: 15, color: warna.teks }}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {[{ id: 'semua', judul: 'Semua', ikon: '📋' }, ...KATEGORI_HL].map((k) => {
          const pilih = kategori === k.id;
          return (
            <TouchableOpacity
              key={k.id}
              onPress={() => setKategori(k.id)}
              style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: pilih ? '#9A3412' : warna.kartu, borderWidth: 1, borderColor: pilih ? '#9A3412' : warna.garis }}>
              <Text style={{ color: pilih ? '#FFF' : warna.teks, fontWeight: '600', fontSize: 13 }}>
                {k.ikon} {k.judul}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {(kategori === 'semua' && !kata ? KATEGORI_HL : KATEGORI_HL.filter((k) => hasil.some((h) => h.kategori === k.id))).map((k) => {
        const isi = hasil.filter((h) => h.kategori === k.id);
        if (!isi.length) return null;
        return (
          <View key={k.id} style={gaya.kartu}>
            <Text style={[gaya.judul, { fontSize: 16 }]}>
              {k.ikon} {k.judul} <Text style={gaya.label}>({isi.length})</Text>
            </Text>
            {isi.map((h) => (
              <BarisHL key={h.id} h={h} dibaca={dibaca.has(h.id)} />
            ))}
          </View>
        );
      })}
      {!hasil.length && (
        <View style={gaya.kartu}>
          <Text style={gaya.subjudul}>Tidak ditemukan. Belum ada di daftar bukan berarti shahih — cek di dorar.net atau tanyakan ustadz.</Text>
        </View>
      )}

      <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.push('/hadits-lemah/panduan' as never)}>
        <Text style={gaya.tombolSekunderTeks}>📚 Panduan istilah, kaidah, sumber & kitab ›</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
