import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { KartuDalil } from '../src/components/dalil';
import { BatangDatar, BatangProporsi, Chip, KartuViz, SERI, Ubin, useLebar } from '../src/components/viz/dasar';
import { MODUL, saring, semuaDalil, statistik, type Kelas, type Modul } from '../src/lib/dalil-indeks';
import { gaya, warna } from '../src/ui';

const KELAS: { id: Kelas; warna: string }[] = [
  { id: "Ayat Al-Qur'an", warna: '#0F766E' },
  { id: 'Shahih', warna: SERI[0] },
  { id: 'Hasan', warna: SERI[3] },
  { id: 'Lainnya', warna: '#CBD5E1' },
];
const PER_HALAMAN = 30;

export default function JelajahDalil() {
  const router = useRouter();
  const semua = useMemo(() => semuaDalil(), []);
  const [kata, setKata] = useState('');
  const [modul, setModul] = useState<Modul | null>(null);
  const [kitab, setKitab] = useState<string | null>(null);
  const [kelas, setKelas] = useState<Kelas | null>(null);
  const [tampil, setTampil] = useState(PER_HALAMAN);
  const [lebar, onLayout] = useLebar(360);
  const dua = lebar >= 700;

  const hasil = useMemo(() => saring(semua, { kata, modul, kitab, kelas }), [semua, kata, modul, kitab, kelas]);
  const st = useMemo(() => statistik(hasil), [hasil]);
  const stSemua = useMemo(() => statistik(semua), [semua]);
  const adaSaring = !!(kata || modul || kitab || kelas);
  const reset = () => { setKata(''); setModul(null); setKitab(null); setKelas(null); setTampil(PER_HALAMAN); };
  const ubah = <T,>(f: (v: T) => void) => (v: T) => { f(v); setTampil(PER_HALAMAN); };

  const persenQuran = Math.round(((stSemua.perKelas.find(([k]) => k === "Ayat Al-Qur'an")?.[1] ?? 0) / stSemua.total) * 100);
  const persenShahih = Math.round(((stSemua.perKelas.find(([k]) => k === 'Shahih')?.[1] ?? 0) / Math.max(1, stSemua.hadits)) * 100);

  const grafikKitab = (
    <KartuViz judul="Sumber per kitab" ket="Ketuk batang untuk menyaring daftar.">
      <BatangDatar data={st.perKitab.slice(0, 9).map(([k, n]) => ({ kunci: k, label: k, nilai: n }))} aktif={kitab}
        onPilih={(k) => ubah(setKitab)(kitab === k ? null : k)} />
    </KartuViz>
  );
  const grafikPerawi = (
    <KartuViz judul="Sahabat perawi terbanyak" ket={`Dari ${st.hadits} hadits pada hasil saat ini.`}>
      <BatangDatar data={st.perPerawi.slice(0, 8).map(([k, n]) => ({ kunci: k, label: k, nilai: n }))} warnaBatang={SERI[6]}
        onPilih={(k) => ubah(setKata)(k)} />
    </KartuViz>
  );

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View onLayout={onLayout} style={{ gap: 4 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: warna.teks }}>📚 Jelajah Dalil</Text>
        <Text style={gaya.subjudul}>Semua ayat dan hadits yang dipakai di aplikasi ini, dalam satu tempat: cari, saring, dan lihat dari mana sumbernya.</Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Ubin ikon="📖" label="Total dalil" nilai={String(stSemua.total)} ket={`${stSemua.unik} rujukan berbeda di ${MODUL.length} modul`} />
        <Ubin ikon="🕋" label="Ayat Al-Qur'an" nilai={`${persenQuran}%`} ket={`${stSemua.perSurah.length} surah dikutip; terbanyak ${stSemua.perSurah[0]?.[0] ?? '-'}`} aksen="#0F766E" />
        <Ubin ikon="✅" label="Hadits shahih" nilai={`${persenShahih}%`} ket={`dari ${stSemua.hadits} hadits; sisanya hasan atau berketerangan`} aksen={SERI[0]} />
        <Ubin ikon="👤" label="Perawi terbanyak" nilai={stSemua.perPerawi[0]?.[0] ?? '-'} ket={`${stSemua.perPerawi[0]?.[1] ?? 0} hadits`} aksen={SERI[6]} />
      </View>

      <View style={{ gap: 8 }}>
        <TextInput value={kata} onChangeText={ubah(setKata)} placeholder="Cari: niat, sedekah, Abu Hurairah, Al-Baqarah…" placeholderTextColor={warna.teksLemah}
          accessibilityLabel="Cari dalil" style={{ fontSize: 16, backgroundColor: warna.kartu, borderWidth: 1, borderColor: warna.garis, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: warna.teks }} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {MODUL.map((m) => <Chip key={m.id} teks={`${m.ikon} ${m.id}`} aktif={modul === m.id} onPress={() => ubah(setModul)(modul === m.id ? null : m.id)} />)}
        </ScrollView>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {KELAS.map((k) => <Chip key={k.id} teks={k.id} warnaTitik={k.warna} aktif={kelas === k.id} onPress={() => ubah(setKelas)(kelas === k.id ? null : k.id)} />)}
          {adaSaring && <Chip teks="✕ Hapus saringan" aktif={false} onPress={reset} />}
        </View>
      </View>

      <KartuViz judul={adaSaring ? `${hasil.length} dalil cocok` : 'Komposisi derajat'} ket="Proporsi ayat, hadits shahih, hasan, dan lainnya pada hasil saat ini.">
        <BatangProporsi bagian={KELAS.map((k) => ({ label: k.id, nilai: st.perKelas.find(([x]) => x === k.id)?.[1] ?? 0, warna: k.warna }))} />
        {!modul && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {st.perModul.map(([m, n]) => (
              <Pressable key={m} onPress={() => ubah(setModul)(m as Modul)} style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8, backgroundColor: warna.latar }}>
                <Text style={{ fontSize: 12, color: warna.teks }}>{MODUL.find((x) => x.id === m)?.ikon} {m} <Text style={{ fontWeight: '800' }}>{n}</Text></Text>
              </Pressable>
            ))}
          </View>
        )}
      </KartuViz>

      {dua ? (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>{grafikKitab}</View>
          <View style={{ flex: 1 }}>{grafikPerawi}</View>
        </View>
      ) : (
        <>
          {grafikKitab}
          {grafikPerawi}
        </>
      )}

      {st.perSurah.length > 0 && (
        <KartuViz judul="Surah yang paling sering dikutip" ket="Ketuk untuk melihat ayat-ayatnya.">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {st.perSurah.slice(0, 16).map(([s, n]) => (
              <Pressable key={s} onPress={() => ubah(setKata)(s)} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: warna.garis,
                backgroundColor: `rgba(15,118,110,${Math.min(0.35, 0.05 + n / (st.perSurah[0][1] * 3))})` }}>
                <Text style={{ fontSize: 12, color: warna.teks }}>{s} · <Text style={{ fontWeight: '800' }}>{n}</Text></Text>
              </Pressable>
            ))}
          </View>
        </KartuViz>
      )}

      <Text style={[gaya.label, { fontWeight: '700', marginTop: 4 }]}>
        {hasil.length ? `MENAMPILKAN ${Math.min(tampil, hasil.length)} DARI ${hasil.length}` : 'TIDAK ADA YANG COCOK'}
      </Text>
      {!hasil.length && <Text style={gaya.subjudul}>Coba kata lain atau hapus saringan. Pencarian melihat judul, terjemahan, perawi, dan rujukan.</Text>}
      {hasil.slice(0, tampil).map((e) => (
        <View key={e.kunci} style={{ gap: 4 }}>
          <KartuDalil d={e} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 6 }}>
            <Text style={{ fontSize: 11, color: warna.teksLemah }}>{MODUL.find((m) => m.id === e.modul)?.ikon} {e.modul} · {e.kitab}</Text>
            {e.bab && (
              <Pressable onPress={() => router.push(e.bab!.rute as never)} accessibilityRole="link">
                <Text style={{ fontSize: 11, fontWeight: '700', color: warna.utama }}>Bab: {e.bab.judul} ›</Text>
              </Pressable>
            )}
          </View>
        </View>
      ))}
      {tampil < hasil.length && (
        <Pressable onPress={() => setTampil((t) => t + PER_HALAMAN)} style={[gaya.tombol, { backgroundColor: warna.utamaTerang }]}>
          <Text style={[gaya.tombolTeks, { color: warna.utama }]}>Tampilkan {Math.min(PER_HALAMAN, hasil.length - tampil)} lagi</Text>
        </Pressable>
      )}
      <Text style={{ fontSize: 11, color: warna.teksLemah, lineHeight: 16 }}>
        Derajat mengikuti keterangan di tiap modul. Kelompok "Lainnya" berisi riwayat dengan keterangan khusus (misalnya diperselisihkan) yang dijelaskan pada kartunya.
      </Text>
    </ScrollView>
  );
}
