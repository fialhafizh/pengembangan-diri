import { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Alert } from '../../src/web/alert';
import { useFocusEffect, useRouter } from 'expo-router';

import dalilData from '../../src/data/dalil-hafalan.json';
import { SURAH, URUTAN_SURAH, labelSegmen, TOTAL_AYAT } from '../../src/lib/quran/data';
import {
  kunciSurah,
  ringkasTingkat,
  SEMUA_KUNCI,
  tandaiTuntas,
  useHafalan,
  harianDari,
} from '../../src/lib/quran/hafalan';
import { rencanaHari, type RencanaHari } from '../../src/lib/quran/rencana';
import { level, periksaCapaian, rantaiMurajaah } from '../../src/lib/quran/capaian';
import { BarTingkat, KeteranganTingkat, Pilihan, TeksArab } from '../../src/components/quran';
import { BarProgres } from '../../src/components/bar-progres';
import { gaya, warna } from '../../src/ui';

type Mode = 'hafalan' | 'baca';

export default function JuzAmma() {
  const router = useRouter();
  const s = useHafalan();
  const [mode, setMode] = useState<Mode>('hafalan');
  const [rencana, setRencana] = useState<RencanaHari | null>(null);
  const [dalilBuka, setDalilBuka] = useState(false);

  useEffect(() => {
    if (s) rencanaHari(s).then(setRencana);
  }, [s]);

  // Bonus tuntas dan capaian baru diumumkan saat kembali ke layar ini
  useFocusEffect(
    useCallback(() => {
      if (!s) return;
      (async () => {
        const r = await rencanaHari(s);
        const adaHafalan = ringkasTingkat(s, SEMUA_KUNCI).hafal > 0;
        if (r.tuntas && adaHafalan && !harianDari(s).tuntas) await tandaiTuntas();
        const baru = await periksaCapaian(s);
        if (baru.length) {
          Alert.alert('Capaian baru 🎉', baru.map((c) => `${c.ikon} ${c.judul}`).join('\n'));
        }
      })();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [s?.xp])
  );

  if (!s) return <View style={gaya.layar} />;

  const juz = ringkasTingkat(s, SEMUA_KUNCI);
  const lv = level(s.xp);
  const rantai = rantaiMurajaah(s);
  const hariIni = harianDari(s);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Pilihan<Mode>
        nilai={mode}
        pilihan={[
          { id: 'hafalan', nama: 'Hafalan' },
          { id: 'baca', nama: 'Baca' },
        ]}
        onUbah={setMode}
      />

      {mode === 'baca' ? (
        <View style={gaya.kartu}>
          <Text style={gaya.judul}>Juz 'Amma</Text>
          <Text style={gaya.subjudul}>37 surah, {TOTAL_AYAT} ayat. Latin dan terjemahan bisa dibuka per ayat.</Text>
          <TouchableOpacity style={[gaya.tombolSekunder, { marginTop: 10 }]} onPress={() => router.push('/quran/pengaturan')}>
            <Text style={gaya.tombolSekunderTeks}>⬇ Unduh audio & pilih qari</Text>
          </TouchableOpacity>
          {SURAH.map((x) => (
            <TouchableOpacity
              key={x.no}
              onPress={() => router.push({ pathname: '/quran/surah/[no]', params: { no: String(x.no), mode: 'baca' } })}
              style={[gaya.baris, { paddingVertical: 12, borderBottomWidth: 1, borderColor: warna.garis, gap: 10 }]}>
              <Text style={[gaya.label, { width: 30 }]}>{x.no}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: warna.teks }}>{x.latin}</Text>
                <Text style={gaya.label}>
                  {x.arti} · {x.jumlah} ayat
                </Text>
              </View>
              <TeksArab teks={x.nama} ukuran={20} style={{ lineHeight: 32 }} />
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <>
          {/* Kemajuan Juz 'Amma */}
          <View style={gaya.kartu}>
            <View style={gaya.baris}>
              <Text style={gaya.judul}>Hafalan Juz 'Amma</Text>
              <Text style={{ fontSize: 22, fontWeight: '700', color: warna.utama }}>
                {Math.floor((juz.hafal / juz.total) * 100)}%
              </Text>
            </View>
            <View style={{ marginTop: 8 }}>
              <BarTingkat r={juz} tinggi={14} />
            </View>
            <Text style={[gaya.subjudul, { marginTop: 6 }]}>
              {juz.hafal} dari {juz.total} ayat · {SURAH.filter((x) => ringkasTingkat(s, kunciSurah(x.no)).hafal === x.jumlah).length} dari 37 surah
            </Text>
            <KeteranganTingkat />
          </View>

          {/* Level dan XP */}
          <View style={gaya.kartu}>
            <View style={gaya.baris}>
              <Text style={gaya.judul}>Level {lv.level}</Text>
              <Text style={gaya.label}>
                {lv.xpLevel.toLocaleString('id-ID')} / {lv.xpButuh.toLocaleString('id-ID')} XP
              </Text>
            </View>
            <View style={{ marginTop: 8 }}>
              <BarProgres nilai={lv.kemajuan} tinggi={10} isi="#D4A017" />
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Kecil label="Rantai" nilai={`🔥 ${rantai.sekarang} hari`} />
              <Kecil label="XP hari ini" nilai={`⭐ ${hariIni.xp}`} />
              <Kecil label="Ayat baru hari ini" nilai={String(hariIni.baru)} />
            </View>
          </View>

          {/* Rencana hari ini */}
          {rencana && (
            <View style={gaya.kartu}>
              <View style={gaya.baris}>
                <Text style={gaya.judul}>Rencana Hari Ini</Text>
                {rencana.tuntas && juz.hafal > 0 && <Text style={{ color: warna.utama, fontWeight: '700' }}>✓ Tuntas</Text>}
              </View>
              {juz.hafal === 0 && juz.sedang === 0 && (
                <Text style={[gaya.subjudul, { marginTop: 4 }]}>
                  Hafalan dimulai dari An-Nas. Sudah punya hafalan sebelumnya? Buka surahnya di bawah lalu centang ayat yang sudah hafal.
                </Text>
              )}
              <BarisRencana
                no="1"
                judul="Murajaah 5 hari terakhir"
                ket={rencana.sabqi.length ? `${rencana.sabqi.length} potongan` : 'Belum ada'}
                selesai={rencana.sabqi.length > 0 && rencana.sabqiSelesai}
                aktif={rencana.sabqi.length > 0 && !rencana.sabqiSelesai}
                onPress={() => router.push({ pathname: '/quran/murajaah', params: { jenis: 'sabqi' } })}
              />
              <BarisRencana
                no="2"
                judul="Murajaah hafalan lama"
                ket={rencana.manzil.length ? `${rencana.manzil.length} potongan` : 'Belum ada'}
                selesai={rencana.manzil.length > 0 && rencana.manzilSelesai}
                aktif={rencana.manzil.length > 0 && !rencana.manzilSelesai}
                onPress={() => router.push({ pathname: '/quran/murajaah', params: { jenis: 'manzil' } })}
              />
              <BarisRencana
                no="3"
                judul="Hafalan baru"
                ket={
                  rencana.baruTerkunci
                    ? 'Selesaikan murajaah 5 hari terakhir dulu'
                    : rencana.targetTercapai
                      ? 'Target hari ini tercapai'
                      : rencana.baru.length
                        ? `Mulai ${labelSegmen(rencana.baru[0])}`
                        : "Juz 'Amma sudah hafal semua"
                }
                selesai={rencana.targetTercapai}
                aktif={!rencana.baruTerkunci && !rencana.targetTercapai && rencana.baru.length > 0}
                onPress={() => router.push('/quran/hafal')}
              />
            </View>
          )}

          <View style={[gaya.baris, { gap: 8 }]}>
            <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => router.push('/quran/statistik')}>
              <Text style={gaya.tombolSekunderTeks}>📊 Statistik & Capaian</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => router.push('/quran/pengaturan')}>
              <Text style={gaya.tombolSekunderTeks}>⬇ Unduh & Qari</Text>
            </TouchableOpacity>
          </View>

          {/* Dalil dan metode */}
          <TouchableOpacity style={gaya.kartu} onPress={() => setDalilBuka(!dalilBuka)} activeOpacity={0.8}>
            <View style={gaya.baris}>
              <Text style={gaya.judul}>Dalil & Metode</Text>
              <Text style={gaya.label}>{dalilBuka ? 'Tutup' : 'Buka'}</Text>
            </View>
            {dalilBuka && (
              <View style={{ marginTop: 8, gap: 14 }}>
                {dalilData.dalil.map((d) => (
                  <View key={d.id} style={{ gap: 4 }}>
                    <Text style={{ fontWeight: '700', color: warna.teks }}>{d.judul}</Text>
                    <TeksArab teks={d.arab} ukuran={22} />
                    <Text style={[gaya.subjudul, { fontStyle: 'italic' }]}>{d.latin}</Text>
                    <Text style={{ color: warna.teks, lineHeight: 20 }}>"{d.arti}"</Text>
                    <Text style={gaya.label}>
                      HR. dari {d.perawi}. {d.rujukan}. {d.derajat}.
                    </Text>
                  </View>
                ))}
                <View style={{ gap: 4 }}>
                  <Text style={{ fontWeight: '700', color: warna.teks }}>Metode yang dipakai aplikasi ini</Text>
                  {dalilData.metode.kaidah.map((k, i) => (
                    <Text key={i} style={[gaya.subjudul, { lineHeight: 20 }]}>
                      {i + 1}. {k}
                    </Text>
                  ))}
                  <Text style={[gaya.label, { marginTop: 4 }]}>Sumber: {dalilData.metode.sumber}</Text>
                </View>
              </View>
            )}
          </TouchableOpacity>

          {/* Daftar surah, dimulai dari An-Nas */}
          <View style={gaya.kartu}>
            <Text style={gaya.judul}>Surah</Text>
            <Text style={gaya.subjudul}>Urutan menghafal dari An-Nas menuju An-Naba'.</Text>
            {URUTAN_SURAH.map((x) => {
              const r = ringkasTingkat(s, kunciSurah(x.no));
              const disetor = !!s.disetor[String(x.no)];
              return (
                <TouchableOpacity
                  key={x.no}
                  onPress={() => router.push({ pathname: '/quran/surah/[no]', params: { no: String(x.no), mode: 'hafalan' } })}
                  style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: warna.garis }}>
                  <View style={[gaya.baris, { gap: 8 }]}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: warna.teks, flex: 1 }}>
                      {x.latin}
                      {r.hafal === r.total ? ' ✓' : ''}
                      {disetor ? ' 🤝' : ''}
                    </Text>
                    <Text style={gaya.label}>
                      {r.hafal}/{r.total}
                    </Text>
                    <TeksArab teks={x.nama} ukuran={18} style={{ lineHeight: 28, minWidth: 70 }} />
                  </View>
                  <View style={{ marginTop: 6 }}>
                    <BarTingkat r={r} tinggi={6} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Kecil({ label, nilai }: { label: string; nilai: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: warna.latar, borderRadius: 10, padding: 10 }}>
      <Text style={[gaya.label, { fontSize: 11 }]}>{label}</Text>
      <Text style={{ fontSize: 16, fontWeight: '700', color: warna.teks, marginTop: 2 }}>{nilai}</Text>
    </View>
  );
}

function BarisRencana({
  no,
  judul,
  ket,
  selesai,
  aktif,
  onPress,
}: {
  no: string;
  judul: string;
  ket: string;
  selesai: boolean;
  aktif: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      disabled={!aktif}
      onPress={onPress}
      style={[gaya.baris, { marginTop: 12, gap: 10, opacity: aktif || selesai ? 1 : 0.55 }]}>
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selesai ? warna.utama : warna.utamaTerang,
        }}>
        <Text style={{ color: selesai ? '#FFF' : warna.utama, fontWeight: '700' }}>{selesai ? '✓' : no}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: warna.teks }}>{judul}</Text>
        <Text style={gaya.label}>{ket}</Text>
      </View>
      {aktif && (
        <View style={[gaya.tombol, { paddingVertical: 8 }]}>
          <Text style={gaya.tombolTeks}>Mulai</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
