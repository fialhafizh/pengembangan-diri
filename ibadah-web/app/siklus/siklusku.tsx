import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { bagikanTeks } from '../../src/web/unduh';
import { Stack } from 'expo-router';

import edukasi from '../../src/data/siklus/edukasi.json';
import { kunciHari } from '../../src/lib/checklist';
import { tanggalDari } from '../../src/lib/statistik';
import { useSiklus } from '../../src/lib/siklus/store';
import { daftarSiklus, prediksi } from '../../src/lib/siklus/prediksi';
import {
  batasPanjang,
  kelompokUsia,
  laporanDokter,
  nilaiLama,
  nilaiPanjang,
  nilaiVariasi,
  peringatan,
  type Nilai,
} from '../../src/lib/siklus/analisis';
import { ws } from '../../src/components/siklus';

const fmt = (h: string) => tanggalDari(h).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Siklusku() {
  const s = useSiklus();
  const [semua, setSemua] = useState(false);
  const [daftarDokter, setDaftarDokter] = useState(false);
  if (!s) return <View style={{ flex: 1, backgroundColor: ws.latar }} />;

  const hariIni = kunciHari();
  const k = kelompokUsia(s);
  const siklus = daftarSiklus(s, hariIni);
  const p = prediksi(s, hariIni);
  const akhir = siklus[siklus.length - 1];
  const variasi = nilaiVariasi(siklus, k);
  const warning = peringatan(s, hariIni);
  const [min, maks] = batasPanjang(k);
  const riwayat = [...siklus].reverse();
  const tampil = semua ? riwayat : riwayat.slice(0, 3);
  const tren = siklus.slice(-12);
  const skalaMaks = Math.max(maks + 6, ...tren.map((x) => x.panjang));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: ws.latar }} contentContainerStyle={{ padding: 16, paddingBottom: 50, gap: 14 }}>
      <Stack.Screen options={{ title: 'Siklusku', headerStyle: { backgroundColor: ws.latar }, headerTintColor: ws.utama }} />

      {/* Siklus sebelumnya */}
      <View style={kartu}>
        <Text style={judul}>Siklus sebelumnya</Text>
        {akhir ? (
          <>
            <Text style={{ color: ws.teksLemah, marginTop: 2 }}>Mulai {fmt(akhir.mulai)}</Text>
            <BarisNilai judul="Panjang siklus sebelumnya" n={nilaiPanjang(akhir.panjang, k)} />
            <BarisNilai judul="Lama haid sebelumnya" n={nilaiLama(akhir.lamaHaid)} />
            {variasi ? (
              <BarisNilai judul="Variasi panjang siklus" n={variasi} />
            ) : (
              <Text style={{ color: ws.teksLemah, marginTop: 12, fontSize: 13 }}>
                Variasi siklus dinilai setelah minimal 3 siklus tercatat ({siklus.length} sekarang).
              </Text>
            )}
            {akhir.diabaikan && (
              <Text style={{ color: ws.peringatan, marginTop: 10, fontSize: 13 }}>
                Siklus ini jauh lebih panjang dari biasanya. Mungkin ada haid yang belum dicatat. Periksa kalender.
              </Text>
            )}
          </>
        ) : (
          <Text style={{ color: ws.teksLemah, marginTop: 6, lineHeight: 20 }}>
            Penilaian muncul setelah dua haid tercatat. Saat ini aplikasi memakai perkiraan {p.est.panjang} hari siklus dan {p.est.lama} hari haid.
          </Text>
        )}
      </View>

      {/* Kapan ke dokter */}
      <View style={[kartu, warning.length ? { borderLeftWidth: 4, borderLeftColor: warning.some((w) => w.segera) ? ws.bahaya : ws.peringatan } : null]}>
        <Text style={judul}>Kapan perlu ke dokter</Text>
        {warning.length ? (
          warning.map((w) => (
            <View key={w.id} style={{ marginTop: 12 }}>
              <Text style={{ fontWeight: '700', color: w.segera ? ws.bahaya : ws.peringatan }}>
                {w.segera ? '⚠️ ' : '🔎 '}
                {w.teks}
              </Text>
              <Text style={{ color: ws.teksLemah, marginTop: 2, lineHeight: 19 }}>{w.bukti}</Text>
            </View>
          ))
        ) : (
          <Text style={{ color: '#15803D', marginTop: 6 }}>✓ Dari data yang tercatat, belum ada tanda yang perlu diperiksakan.</Text>
        )}
        <TouchableOpacity onPress={() => setDaftarDokter(!daftarDokter)} style={{ marginTop: 12 }}>
          <Text style={{ color: ws.utama, fontWeight: '600' }}>{daftarDokter ? 'Tutup daftar ▴' : 'Lihat semua tanda yang perlu diperiksakan ▾'}</Text>
        </TouchableOpacity>
        {daftarDokter &&
          edukasi.keDokter.map((x) => (
            <Text key={x.id} style={{ color: x.segera ? ws.bahaya : ws.teks, marginTop: 6, lineHeight: 19 }}>
              • {x.teks}
              {x.segera ? ' (segera)' : ''}
            </Text>
          ))}
      </View>

      {/* Tren */}
      <View style={kartu}>
        <Text style={judul}>Tren panjang siklus</Text>
        <Text style={{ color: ws.teksLemah, marginTop: 2, fontSize: 13 }}>
          Area hijau = rentang normal {min}–{maks} hari ({k === 'remaja' ? 'remaja, ACOG' : 'FIGO 2018'})
        </Text>
        {tren.length >= 2 ? (
          <View style={{ height: 170, marginTop: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: (min / skalaMaks) * 150,
                height: ((maks - min) / skalaMaks) * 150,
                backgroundColor: '#E7F7EF',
                borderRadius: 6,
              }}
            />
            {tren.map((x) => {
              const normal = x.panjang >= min && x.panjang <= maks;
              return (
                <View key={x.mulai} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 11, color: normal ? ws.teks : ws.peringatan, fontWeight: '700' }}>{x.panjang}</Text>
                  <View
                    style={{
                      width: '70%',
                      height: (x.panjang / skalaMaks) * 150,
                      backgroundColor: x.diabaikan ? '#D9D2D6' : normal ? ws.utama : ws.peringatan,
                      borderRadius: 6,
                      marginTop: 2,
                    }}
                  />
                  <Text style={{ fontSize: 9, color: ws.teksLemah, marginTop: 3 }}>
                    {tanggalDari(x.mulai).toLocaleDateString('id-ID', { month: 'short' })}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={{ color: ws.teksLemah, marginTop: 10 }}>Grafik muncul setelah 2 siklus lengkap tercatat.</Text>
        )}
      </View>

      {/* Riwayat */}
      <View style={kartu}>
        <Text style={judul}>Riwayat siklus</Text>
        {riwayat.length === 0 && <Text style={{ color: ws.teksLemah, marginTop: 6 }}>Belum ada siklus lengkap.</Text>}
        {tampil.map((x) => {
          const skala = Math.max(45, x.panjang);
          return (
            <View key={x.mulai} style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: ws.teks, fontWeight: '600' }}>{fmt(x.mulai)}</Text>
                <Text style={{ color: ws.teksLemah }}>
                  {x.panjang} hari · haid {x.lamaHaid} hari
                </Text>
              </View>
              <View style={{ flexDirection: 'row', height: 12, marginTop: 6, borderRadius: 6, overflow: 'hidden', backgroundColor: '#F4EEF1' }}>
                <View style={{ width: `${(x.lamaHaid / skala) * 100}%`, backgroundColor: ws.utama }} />
                <View style={{ width: `${((x.panjang - x.lamaHaid) / skala) * 100}%`, backgroundColor: x.diabaikan ? '#D9D2D6' : '#F9C6D5' }} />
              </View>
            </View>
          );
        })}
        {riwayat.length > 3 && (
          <TouchableOpacity onPress={() => setSemua(!semua)} style={{ marginTop: 12 }}>
            <Text style={{ color: ws.utama, fontWeight: '600' }}>{semua ? 'Tampilkan 3 terakhir' : `Lihat semua (${riwayat.length})`}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Laporan */}
      <TouchableOpacity onPress={() => bagikanTeks(laporanDokter(s, hariIni))} style={[kartu, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
        <Text style={{ fontSize: 30 }}>📄</Text>
        <View style={{ flex: 1 }}>
          <Text style={judul}>Laporan untuk dokter</Text>
          <Text style={{ color: ws.teksLemah, marginTop: 2 }}>Ringkasan siklus, gejala tersering, dan hal yang ingin dikonsultasikan. Bagikan lewat WhatsApp, email, atau cetak.</Text>
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
}

function BarisNilai({ judul: j, n }: { judul: string; n: Nilai }) {
  const [buka, setBuka] = useState(false);
  const warna = n.status === 'normal' ? '#15803D' : n.status === 'perhatian' ? ws.peringatan : ws.utama;
  return (
    <TouchableOpacity onPress={() => setBuka(!buka)} activeOpacity={0.8} style={{ marginTop: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: ws.teksLemah, fontSize: 13 }}>{j}</Text>
          <Text style={{ color: ws.teks, fontSize: 22, fontWeight: '800' }}>{n.nilai}</Text>
        </View>
        <View style={{ backgroundColor: warna + '1A', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={{ color: warna, fontWeight: '700' }}>{n.label}</Text>
        </View>
        <Text style={{ marginLeft: 8, color: ws.teksLemah }}>ⓘ</Text>
      </View>
      {buka && <Text style={{ color: ws.teksLemah, marginTop: 6, lineHeight: 19 }}>{n.penjelasan}</Text>}
    </TouchableOpacity>
  );
}

const kartu = { backgroundColor: ws.kartu, borderRadius: 18, padding: 16 };
const judul = { fontSize: 17, fontWeight: '700' as const, color: ws.teks };
