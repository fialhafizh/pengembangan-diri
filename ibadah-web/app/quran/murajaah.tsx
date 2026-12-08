import { useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { ayatSegmen, hurufAwal, kunciSegmen, segmenSurah, surah as cariSurah, type Segmen } from '../../src/lib/quran/data';
import { muatHafalan, nilaiAyat, tingkat, useHafalan, type Nilai } from '../../src/lib/quran/hafalan';
import { dinilaiHariIni, segmenSabqi, siapkanManzil } from '../../src/lib/quran/rencana';
import { periksaCapaian, type CapaianHafalan } from '../../src/lib/quran/capaian';
import { usePemutar } from '../../src/lib/quran/audio';
import { TeksArab } from '../../src/components/quran';
import { BarProgres } from '../../src/components/bar-progres';
import { gaya, warna } from '../../src/ui';

// Murajaah dinilai per blok (sekitar setengah halaman) supaya murajaah setengah juz tidak terlalu banyak ketukan.
type Bagian = { segmen: Segmen[] };

function kelompokkanBlok(daftar: Segmen[]): Bagian[] {
  const hasil: Bagian[] = [];
  for (const g of daftar) {
    const akhir = hasil[hasil.length - 1];
    if (akhir && akhir.segmen[0].blok === g.blok) akhir.segmen.push(g);
    else hasil.push({ segmen: [g] });
  }
  return hasil;
}

const JUDUL = {
  sabqi: 'Murajaah 5 Hari Terakhir',
  manzil: 'Murajaah Hafalan Lama',
  surah: 'Uji Hafalan Surah',
};

export default function Murajaah() {
  const router = useRouter();
  const p = useLocalSearchParams<{ jenis?: string; s?: string }>();
  const jenis: keyof typeof JUDUL = p.s ? 'surah' : p.jenis === 'manzil' ? 'manzil' : 'sabqi';
  const s = useHafalan();
  const pemutar = usePemutar(s?.pengaturan.qari ?? 'husary-muallim');

  const [bagian, setBagian] = useState<Bagian[] | null>(null);
  const [i, setI] = useState(0);
  const [lihat, setLihat] = useState(false);
  const [petunjuk, setPetunjuk] = useState(false);
  const [hasil, setHasil] = useState<Record<Nilai, number>>({ lancar: 0, ragu: 0, lupa: 0 });
  const [selesai, setSelesai] = useState<{ xp: number; capaian: CapaianHafalan[] } | null>(null);
  const xpAwal = useRef(0);

  useEffect(() => {
    (async () => {
      const awal = await muatHafalan();
      xpAwal.current = awal.xp;
      let daftar: Segmen[];
      if (jenis === 'surah') {
        const no = parseInt(p.s!, 10);
        daftar = segmenSurah(no).filter((g) => kunciSegmen(g).some((k) => tingkat(awal, k) >= 1));
      } else if (jenis === 'manzil') {
        daftar = await siapkanManzil(awal);
      } else {
        daftar = segmenSabqi(awal);
      }
      const b = kelompokkanBlok(daftar);
      setBagian(b);
      // Lanjutkan dari bagian pertama yang belum dinilai hari ini
      const mulai = b.findIndex((x) => !x.segmen.every((g) => dinilaiHariIni(awal, g)));
      setI(mulai < 0 ? b.length : mulai);
    })();
  }, [jenis, p.s]);

  useEffect(() => {
    if (bagian && i >= bagian.length && !selesai) {
      (async () => {
        const akhir = await muatHafalan();
        setSelesai({ xp: akhir.xp - xpAwal.current, capaian: await periksaCapaian(akhir) });
      })();
    }
  }, [bagian, i, selesai]);

  const judul = jenis === 'surah' ? `Uji ${cariSurah(parseInt(p.s!, 10))?.latin ?? ''}` : JUDUL[jenis];

  if (!s || !bagian) return <View style={gaya.layar} />;

  if (!bagian.length) {
    return (
      <View style={[gaya.layar, { padding: 16, gap: 12 }]}>
        <Stack.Screen options={{ title: judul }} />
        <View style={gaya.kartu}>
          <Text style={gaya.judul}>Belum ada yang perlu dimurajaah</Text>
          <Text style={[gaya.subjudul, { marginTop: 4 }]}>
            {jenis === 'sabqi'
              ? 'Belum ada hafalan baru dalam lima hari terakhir.'
              : 'Belum ada hafalan lama. Hafalan masuk ke sini setelah lulus uji dan lewat lima hari, atau setelah dicentang manual.'}
          </Text>
        </View>
        <TouchableOpacity style={gaya.tombol} onPress={() => router.back()}>
          <Text style={gaya.tombolTeks}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (i >= bagian.length) {
    const total = hasil.lancar + hasil.ragu + hasil.lupa;
    return (
      <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
        <Stack.Screen options={{ title: judul }} />
        <View style={[gaya.kartu, { alignItems: 'center', gap: 6 }]}>
          <Text style={{ fontSize: 44 }}>✅</Text>
          <Text style={gaya.judul}>Murajaah selesai</Text>
          {total > 0 ? (
            <Text style={gaya.subjudul}>
              Lancar {hasil.lancar} · Ragu {hasil.ragu} · Lupa {hasil.lupa}
            </Text>
          ) : (
            <Text style={gaya.subjudul}>Semua bagian sudah dinilai hari ini.</Text>
          )}
          {selesai && <Text style={gaya.subjudul}>+{selesai.xp} XP</Text>}
          {hasil.ragu + hasil.lupa > 0 && (
            <Text style={[gaya.label, { textAlign: 'center' }]}>Bagian yang ragu atau lupa didahulukan pada murajaah berikutnya.</Text>
          )}
        </View>
        {selesai && selesai.capaian.length > 0 && (
          <View style={gaya.kartu}>
            <Text style={gaya.judul}>Capaian baru</Text>
            {selesai.capaian.map((c) => (
              <Text key={c.id} style={[gaya.subjudul, { marginTop: 6 }]}>
                {c.ikon} {c.judul}
              </Text>
            ))}
          </View>
        )}
        <TouchableOpacity style={gaya.tombol} onPress={() => router.back()}>
          <Text style={gaya.tombolTeks}>Kembali</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  const b = bagian[i];
  const ayat = b.segmen.flatMap(ayatSegmen);
  const info = cariSurah(b.segmen[0].s);

  async function nilai(v: Nilai) {
    pemutar.berhenti();
    await nilaiAyat(b.segmen.flatMap(kunciSegmen), v, true);
    setHasil({ ...hasil, [v]: hasil[v] + 1 });
    setLihat(false);
    setPetunjuk(false);
    setI(i + 1);
  }

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Stack.Screen options={{ title: judul }} />
      <View style={gaya.kartu}>
        <View style={gaya.baris}>
          <Text style={gaya.label}>
            Bagian {i + 1} dari {bagian.length}
          </Text>
          <Text style={gaya.label}>
            {info?.latin} : {ayat[0].a}–{ayat[ayat.length - 1].a} · hal. {b.segmen[0].hal}
          </Text>
        </View>
        <View style={{ marginTop: 6 }}>
          <BarProgres nilai={i / bagian.length} />
        </View>
        <Text style={[gaya.subjudul, { marginTop: 8 }]}>
          Baca dari ingatan tanpa melihat. Setelah selesai, buka teks dan nilai dengan jujur.
        </Text>
      </View>

      <View style={[gaya.kartu, { minHeight: 140, justifyContent: 'center' }]}>
        {lihat ? (
          ayat.map((x) => <TeksArab key={x.a} teks={`${x.ar} ﴿${x.a.toLocaleString('ar-EG')}﴾`} ukuran={26} />)
        ) : petunjuk ? (
          ayat.map((x) => <TeksArab key={x.a} teks={hurufAwal(x.ar)} ukuran={24} style={{ color: warna.teksLemah }} />)
        ) : (
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Text style={gaya.subjudul}>Mulai dari ayat {ayat[0].a}:</Text>
            <TeksArab teks={ayat[0].ar.split(' ').slice(0, 2).join(' ') + ' …'} ukuran={24} style={{ textAlign: 'center' }} />
          </View>
        )}
      </View>

      {!lihat ? (
        <View style={{ gap: 8 }}>
          <TouchableOpacity style={gaya.tombolSekunder} onPress={() => setPetunjuk(!petunjuk)}>
            <Text style={gaya.tombolSekunderTeks}>{petunjuk ? 'Sembunyikan petunjuk' : 'Petunjuk: huruf awal tiap kata'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={gaya.tombol} onPress={() => setLihat(true)}>
            <Text style={gaya.tombolTeks}>Sudah membaca, buka teks</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <TouchableOpacity
            style={gaya.tombolSekunder}
            onPress={() => (pemutar.info.aktif ? pemutar.berhenti() : pemutar.putar(ayat.map((x) => ({ s: x.s, a: x.a }))))}>
            <Text style={gaya.tombolSekunderTeks}>{pemutar.info.aktif ? '■ Berhenti' : '▶ Cocokkan dengan qari'}</Text>
          </TouchableOpacity>
          <View style={[gaya.baris, { gap: 8 }]}>
            {(
              [
                ['lancar', 'Lancar', warna.utama],
                ['ragu', 'Ragu', '#B7791F'],
                ['lupa', 'Lupa', '#B91C1C'],
              ] as const
            ).map(([v, nama, w]) => (
              <TouchableOpacity
                key={v}
                onPress={() => nilai(v)}
                style={{ flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: w }}>
                <Text style={{ fontWeight: '700', color: w }}>{nama}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}
