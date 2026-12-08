import { useCallback, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import { Alert } from '../../../src/web/alert';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';

import { ayatSurah, BASMALAH, kunciAyat, surah as cariSurah, type Ayat } from '../../../src/lib/quran/data';
import {
  kunciSurah,
  NAMA_TINGKAT,
  ringkasTingkat,
  simpanCatatan,
  tandaiManual,
  tandaiSetor,
  tingkat,
  useHafalan,
  WARNA_TINGKAT,
  type Simpanan,
} from '../../../src/lib/quran/hafalan';
import { hapusUnduhanSurah, jumlahTerunduh, QARI, siapkanUnduhan, unduhSurah, usePemutar } from '../../../src/lib/quran/audio';
import { BarTingkat, KeteranganTingkat, NomorAyat, TeksArab } from '../../../src/components/quran';
import { HurufUkuran } from '../../../src/components/ukuran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya, warna } from '../../../src/ui';

export default function DetailSurah() {
  const router = useRouter();
  const p = useLocalSearchParams<{ no: string; mode?: string }>();
  const no = parseInt(p.no, 10);
  const mode = p.mode === 'baca' ? 'baca' : 'hafalan';
  const info = cariSurah(no);
  const s = useHafalan();
  const { skala, ubah } = useUkuran();
  const pemutar = usePemutar(s?.pengaturan.qari ?? 'husary-muallim');
  const [terbuka, setTerbuka] = useState<Set<number>>(new Set());
  const [terunduh, setTerunduh] = useState(0);
  const [mengunduh, setMengunduh] = useState<string | null>(null);
  const qari = s?.pengaturan.qari ?? 'husary-muallim';

  useFocusEffect(
    useCallback(() => {
      siapkanUnduhan().then(() => setTerunduh(jumlahTerunduh(qari, no)));
    }, [qari, no])
  );

  async function unduhIni() {
    try {
      await unduhSurah(qari, no, (a, b) => setMengunduh(`${a}/${b}`));
    } catch {
      Alert.alert('Unduhan gagal', 'Periksa koneksi internet lalu coba lagi. Ayat yang sudah terunduh tetap tersimpan.');
    } finally {
      setMengunduh(null);
      setTerunduh(jumlahTerunduh(qari, no));
    }
  }

  function hapusIni() {
    Alert.alert('Hapus audio surah ini?', 'Audio akan diputar dari internet lagi.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await hapusUnduhanSurah(qari, no);
          setTerunduh(jumlahTerunduh(qari, no));
        },
      },
    ]);
  }

  if (!info || !s) return <View style={gaya.layar} />;

  const daftar = ayatSurah(no);
  const r = ringkasTingkat(s, kunciSurah(no));
  const halaman = [...new Set(daftar.map((x) => x.hal))];
  const sedangPutar = pemutar.info.aktif;
  const ukuranArab = 26 * skala;

  const bukaTutup = (a: number) => {
    const n = new Set(terbuka);
    if (n.has(a)) n.delete(a);
    else n.add(a);
    setTerbuka(n);
  };

  function putarDari(a: number) {
    pemutar.putar(
      daftar.filter((x) => x.a >= a).map((x) => ({ s: x.s, a: x.a })),
      1
    );
  }

  function centang(x: Ayat) {
    const k = kunciAyat(x.s, x.a);
    const t = tingkat(s!, k);
    if (t >= 2) {
      const lama = s!.ayat[k]?.mulai === 'lama';
      if (lama) return tandaiManual([k], false);
      Alert.alert('Hapus tanda hafal?', 'Riwayat hafalan ayat ini akan direset ke Belum.', [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => tandaiManual([k], false) },
      ]);
    } else {
      tandaiManual([k], true);
    }
  }

  function centangSemua() {
    if (r.hafal === r.total) {
      Alert.alert('Hapus semua tanda hafal?', `Semua ayat ${info!.latin} kembali ke Belum.`, [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => tandaiManual(kunciSurah(no), false) },
      ]);
    } else {
      tandaiManual(kunciSurah(no), true);
    }
  }

  const disetor = s.disetor[String(no)];

  return (
    <>
      <Stack.Screen options={{ title: info.latin }} />
      <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
        <View style={[gaya.kartu, { alignItems: 'center' }]}>
          <TeksArab teks={info.nama} ukuran={30} style={{ textAlign: 'center' }} />
          <Text style={gaya.judul}>{info.latin}</Text>
          <Text style={gaya.subjudul}>
            {info.arti} · {info.jumlah} ayat · {info.tempat}
          </Text>
          <Text style={gaya.label}>Mushaf Madinah halaman {halaman.join(', ')}</Text>

          {mode === 'hafalan' && (
            <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
              <View style={gaya.baris}>
                <Text style={gaya.label}>
                  {r.hafal} dari {r.total} ayat hafal
                </Text>
                <Text style={{ fontWeight: '700', color: warna.utama }}>{Math.floor((r.hafal / r.total) * 100)}%</Text>
              </View>
              <View style={{ marginTop: 6 }}>
                <BarTingkat r={r} />
              </View>
              <KeteranganTingkat />
            </View>
          )}
        </View>

        {mode === 'hafalan' ? (
          <View style={{ gap: 8 }}>
            <View style={[gaya.baris, { gap: 8 }]}>
              <TouchableOpacity
                style={[gaya.tombol, { flex: 1 }]}
                onPress={() => router.push({ pathname: '/quran/hafal', params: { s: String(no) } })}>
                <Text style={gaya.tombolTeks}>Hafalkan surah ini</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[gaya.tombolSekunder, { flex: 1, opacity: r.hafal + r.sedang > 0 ? 1 : 0.4 }]}
                disabled={r.hafal + r.sedang === 0}
                onPress={() => router.push({ pathname: '/quran/murajaah', params: { s: String(no) } })}>
                <Text style={gaya.tombolSekunderTeks}>Uji / murajaah</Text>
              </TouchableOpacity>
            </View>
            <View style={[gaya.baris, { gap: 8 }]}>
              <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={centangSemua}>
                <Text style={gaya.tombolSekunderTeks}>{r.hafal === r.total ? 'Hapus tanda semua' : '☑ Tandai semua sudah hafal'}</Text>
              </TouchableOpacity>
              {r.hafal === r.total && (
                <TouchableOpacity
                  style={[gaya.tombolSekunder, { flex: 1 }, disetor && { backgroundColor: warna.utama }]}
                  onPress={() => tandaiSetor(no, !disetor)}>
                  <Text style={[gaya.tombolSekunderTeks, disetor && { color: '#FFF' }]}>
                    {disetor ? '🤝 Sudah disetor' : 'Tandai disetor ke guru'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={[gaya.label, { textAlign: 'center' }]}>
              Centang = ayat yang sudah Anda hafal sebelumnya. Langsung dianggap Lancar dan masuk jadwal murajaah.
            </Text>
          </View>
        ) : (
          <View style={[gaya.baris, { gap: 8 }]}>
            <TouchableOpacity
              style={[gaya.tombol, { flex: 1 }]}
              onPress={() => (sedangPutar ? pemutar.berhenti() : putarDari(1))}>
              <Text style={gaya.tombolTeks}>{sedangPutar ? '■ Berhenti' : '▶ Putar surah'}</Text>
            </TouchableOpacity>
            <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
          </View>
        )}

        <View style={[gaya.kartu, gaya.baris, { gap: 8, paddingVertical: 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: warna.teks }}>
              {terunduh >= info.jumlah ? '✓ Audio tersimpan di iPhone' : terunduh > 0 ? `Audio tersimpan ${terunduh}/${info.jumlah} ayat` : 'Audio diputar dari internet'}
            </Text>
            <Text style={gaya.label}>{QARI.find((q) => q.id === qari)?.nama}</Text>
          </View>
          {mengunduh ? (
            <Text style={gaya.label}>Mengunduh {mengunduh}…</Text>
          ) : terunduh >= info.jumlah ? (
            <TouchableOpacity style={[gaya.tombolSekunder, { backgroundColor: warna.peringatanLatar }]} onPress={hapusIni}>
              <Text style={[gaya.tombolSekunderTeks, { color: warna.peringatan }]}>Hapus</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={gaya.tombolSekunder} onPress={unduhIni}>
              <Text style={gaya.tombolSekunderTeks}>⬇ Unduh</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={[gaya.kartu, { paddingVertical: 8 }]}>
          <TeksArab teks={BASMALAH} ukuran={ukuranArab * 0.9} style={{ textAlign: 'center' }} />
        </View>

        {daftar.map((x) => (
          <KartuAyat
            key={x.a}
            x={x}
            s={s}
            mode={mode}
            ukuranArab={ukuranArab}
            skala={skala}
            buka={terbuka.has(x.a)}
            diputar={pemutar.info.posisi?.a === x.a && pemutar.info.posisi?.s === x.s}
            onBuka={() => bukaTutup(x.a)}
            onPutar={() => (pemutar.info.posisi?.a === x.a ? pemutar.berhenti() : pemutar.putar([{ s: x.s, a: x.a }]))}
            onCentang={() => centang(x)}
          />
        ))}

        <Text style={[gaya.label, { textAlign: 'center' }]}>
          Teks Arab: Tanzil (tanzil.net). Latin dan terjemahan: Kementerian Agama RI.
        </Text>
      </ScrollView>
    </>
  );
}

function KartuAyat({
  x,
  s,
  mode,
  ukuranArab,
  skala,
  buka,
  diputar,
  onBuka,
  onPutar,
  onCentang,
}: {
  x: Ayat;
  s: Simpanan;
  mode: 'baca' | 'hafalan';
  ukuranArab: number;
  skala: number;
  buka: boolean;
  diputar: boolean;
  onBuka: () => void;
  onPutar: () => void;
  onCentang: () => void;
}) {
  const k = kunciAyat(x.s, x.a);
  const t = tingkat(s, k);
  const data = s.ayat[k];
  const [catatan, setCatatan] = useState(data?.catatan ?? '');
  const hafalan = mode === 'hafalan';

  return (
    <View
      style={[
        gaya.kartu,
        hafalan && { borderLeftWidth: 5, borderLeftColor: t > 0 ? WARNA_TINGKAT[t] : warna.garis },
        diputar && { backgroundColor: '#F1FAF8', borderColor: warna.utama },
      ]}>
      <View style={[gaya.baris, { gap: 8 }]}>
        <NomorAyat n={x.a} />
        {hafalan && (
          <Text style={[gaya.label, { flex: 1 }]}>
            {NAMA_TINGKAT[t]}
            {data?.ulang ? ' · perlu diulang' : ''}
            {data?.catatan ? ' · 📝' : ''}
          </Text>
        )}
        {!hafalan && <View style={{ flex: 1 }} />}
        <TouchableOpacity onPress={onPutar} hitSlop={8} style={gaya.tombolSekunder}>
          <Text style={gaya.tombolSekunderTeks}>{diputar ? '■' : '▶'}</Text>
        </TouchableOpacity>
        {hafalan && (
          <TouchableOpacity onPress={onCentang} hitSlop={8} style={[gaya.tombolSekunder, t >= 2 && { backgroundColor: warna.utama }]}>
            <Text style={[gaya.tombolSekunderTeks, t >= 2 && { color: '#FFF' }]}>{t >= 2 ? '☑' : '☐'}</Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity onPress={onBuka} activeOpacity={0.7} style={{ marginTop: 8 }}>
        <TeksArab teks={x.ar} ukuran={ukuranArab} />
        <Text style={[gaya.label, { color: warna.utama, marginTop: 4 }]}>
          {buka ? 'Tutup latin & arti ▴' : 'Latin & arti ▾'}
        </Text>
      </TouchableOpacity>

      {buka && (
        <View style={{ marginTop: 8, gap: 6 }}>
          <Text style={{ fontSize: 14 * skala, color: warna.utama, fontStyle: 'italic', lineHeight: 21 * skala }}>{x.lt}</Text>
          <Text style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>{x.id}</Text>
          {hafalan && (
            <View style={{ marginTop: 6 }}>
              <Text style={gaya.label}>Catatan ayat mirip (mutasyabihat)</Text>
              <TextInput
                value={catatan}
                onChangeText={setCatatan}
                onEndEditing={() => simpanCatatan(k, catatan)}
                placeholder="Misalnya: mirip dengan ayat … bedanya di kata …"
                multiline
                style={{
                  marginTop: 4,
                  minHeight: 44,
                  backgroundColor: warna.latar,
                  borderRadius: 10,
                  padding: 10,
                  borderWidth: 1,
                  borderColor: warna.garis,
                  color: warna.teks,
                }}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}
