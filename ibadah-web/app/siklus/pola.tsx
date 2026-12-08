import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack } from 'expo-router';

import { kunciHari } from '../../src/lib/checklist';
import { useSiklus } from '../../src/lib/siklus/store';
import { daftarSiklus, type Fase } from '../../src/lib/siklus/prediksi';
import { NAMA_FASE_TAMPIL, polaGejala, polaTubuh, skriningPmdd } from '../../src/lib/siklus/analisis';
import { WARNA_FASE, ws } from '../../src/components/siklus';

const FASE: Fase[] = ['menstruasi', 'folikular', 'ovulasi', 'luteal'];
const NAMA_KATEGORI_PMDD: Record<string, string> = {
  labil: 'perasaan labil',
  marah: 'mudah marah',
  sedih: 'sedih / kritik diri',
  cemas: 'cemas / tegang',
  minat: 'minat menurun',
  konsentrasi: 'sulit konsentrasi',
  lesu: 'lesu / energi rendah',
  makan: 'nafsu makan berubah',
  tidur: 'gangguan tidur',
  kewalahan: 'merasa kewalahan',
  fisik: 'gejala fisik',
};

export default function PolaGejala() {
  const s = useSiklus();
  const [semua, setSemua] = useState(false);
  if (!s) return <View style={{ flex: 1, backgroundColor: ws.latar }} />;

  const hariIni = kunciHari();
  const pola = polaGejala(s, hariIni);
  const tubuh = polaTubuh(s, hariIni);
  const pmdd = skriningPmdd(s, hariIni);
  const pms = pola.filter((x) => x.premenstruasi);
  const siklusLengkap = daftarSiklus(s, hariIni).length;
  const hariTercatat = Object.keys(s.catatan).length;
  const tampil = semua ? pola : pola.slice(0, 8);
  const adaTubuh = Object.keys(tubuh.energiRata).length + Object.keys(tubuh.tidurRata).length + Object.keys(tubuh.tidurTerganggu).length > 0;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: ws.latar }} contentContainerStyle={{ padding: 16, paddingBottom: 50, gap: 14 }}>
      <Stack.Screen options={{ title: 'Pola Gejala', headerStyle: { backgroundColor: ws.latar }, headerTintColor: ws.utama }} />

      <View style={[kartu, { backgroundColor: ws.terang }]}>
        <Text style={{ color: ws.utamaTua, lineHeight: 20 }}>
          {hariTercatat} hari tercatat · {siklusLengkap} siklus lengkap. Pola makin jelas setelah 2–3 siklus dicatat setiap hari.
        </Text>
      </View>

      {/* Pola premenstruasi */}
      <View style={kartu}>
        <Text style={judul}>Pola menjelang haid</Text>
        <Text style={{ color: ws.teksLemah, marginTop: 2, fontSize: 13 }}>Gejala yang berulang di 7 hari sebelum haid pada minimal 2 siklus</Text>
        {pms.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {pms.map((x) => (
              <View key={x.kunci} style={{ backgroundColor: '#FFF4E5', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}>
                <Text style={{ color: ws.peringatan }}>
                  {x.ikon} {x.label}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={{ color: ws.teksLemah, marginTop: 8 }}>Belum terlihat pola yang berulang.</Text>
        )}
        {pms.length > 0 && (
          <Text style={{ color: ws.teksLemah, marginTop: 10, lineHeight: 19 }}>
            Ini mirip pola PMS. Olahraga teratur, tidur cukup, makan porsi kecil tapi sering, dan mengelola stres adalah langkah pertama yang dianjurkan. Bila mengganggu kegiatan, bawa catatan ini ke dokter.
          </Text>
        )}
      </View>

      {/* Skrining PMDD */}
      <View style={[kartu, pmdd.cocok && { borderLeftWidth: 4, borderLeftColor: ws.peringatan }]}>
        <Text style={judul}>Skrining pola PMDD</Text>
        <Text style={{ color: ws.teksLemah, marginTop: 2, fontSize: 13 }}>Disederhanakan dari kriteria DSM-5. Bukan diagnosis.</Text>
        {pmdd.cocok ? (
          <>
            <Text style={{ color: ws.peringatan, fontWeight: '700', marginTop: 10 }}>
              Pola gejala suasana hati berat menjelang haid tercatat pada {pmdd.siklusCocok} siklus.
            </Text>
            <Text style={{ color: ws.teks, marginTop: 6, lineHeight: 20 }}>
              Kategori: {pmdd.kategori.map((k) => NAMA_KATEGORI_PMDD[k] ?? k).join(', ')}.
            </Text>
            <Text style={{ color: ws.teksLemah, marginTop: 6, lineHeight: 19 }}>
              PMDD dialami sekitar 3% wanita dan ada penanganan yang efektif. Bagikan Laporan untuk dokter dari menu Siklusku saat berkonsultasi.
            </Text>
          </>
        ) : (
          <Text style={{ color: ws.teksLemah, marginTop: 8, lineHeight: 19 }}>
            {pmdd.siklusDinilai >= 2
              ? `Dari ${pmdd.siklusDinilai} siklus yang dinilai, belum terlihat pola yang memenuhi kriteria skrining.`
              : 'Butuh catatan suasana hati harian minimal 2 siklus (sesuai syarat DSM-5) untuk menilai pola ini.'}
          </Text>
        )}
      </View>

      {/* Energi & tidur per fase */}
      <View style={kartu}>
        <Text style={judul}>Energi & tidur per fase</Text>
        {adaTubuh ? (
          FASE.map((f) => {
            const e = tubuh.energiRata[f];
            const t = tubuh.tidurRata[f];
            const g = tubuh.tidurTerganggu[f];
            if (e === undefined && t === undefined && g === undefined) return null;
            return (
              <View key={f} style={{ marginTop: 12 }}>
                <Text style={{ color: WARNA_FASE[f], fontWeight: '700' }}>{NAMA_FASE_TAMPIL[f]}</Text>
                {e !== undefined && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <Text style={{ width: 70, color: ws.teksLemah, fontSize: 13 }}>Energi</Text>
                    <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: '#F2EAEE' }}>
                      <View style={{ width: `${(e / 4) * 100}%`, height: '100%', borderRadius: 4, backgroundColor: WARNA_FASE[f] }} />
                    </View>
                    <Text style={{ width: 70, fontSize: 12, color: ws.teks }}>{['', 'sangat rendah', 'rendah', 'normal', 'tinggi'][Math.round(e)]}</Text>
                  </View>
                )}
                {t !== undefined && <Text style={{ color: ws.teks, marginTop: 4, fontSize: 13 }}>Rata-rata tidur {t} jam</Text>}
                {g !== undefined && <Text style={{ color: g >= 50 ? ws.peringatan : ws.teks, marginTop: 2, fontSize: 13 }}>Tidur terganggu {g}% hari</Text>}
              </View>
            );
          })
        ) : (
          <Text style={{ color: ws.teksLemah, marginTop: 8 }}>Catat energi dan tidur setiap hari untuk melihat perbedaannya antarfase.</Text>
        )}
      </View>

      {/* Gejala tersering */}
      <View style={kartu}>
        <Text style={judul}>Gejala & suasana hati tersering</Text>
        {pola.length === 0 && <Text style={{ color: ws.teksLemah, marginTop: 8 }}>Belum ada catatan gejala.</Text>}
        {tampil.map((x) => {
          const total = FASE.reduce((a, f) => a + x.fase[f], 0) || 1;
          return (
            <View key={x.kunci} style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: ws.teks, fontWeight: '600' }}>
                  {x.ikon} {x.label}
                </Text>
                <Text style={{ color: ws.teksLemah }}>{x.jumlah} hari</Text>
              </View>
              <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 6, backgroundColor: '#F2EAEE' }}>
                {FASE.map((f) => (x.fase[f] ? <View key={f} style={{ width: `${(x.fase[f] / total) * 100}%`, backgroundColor: WARNA_FASE[f] }} /> : null))}
              </View>
              <Text style={{ color: ws.teksLemah, fontSize: 12, marginTop: 4 }}>
                Paling sering di fase {NAMA_FASE_TAMPIL[x.faseUtama].toLowerCase()} ({x.persenFaseUtama}%)
                {x.premenstruasi ? ' · berulang menjelang haid' : ''}
              </Text>
            </View>
          );
        })}
        {pola.length > 8 && (
          <TouchableOpacity onPress={() => setSemua(!semua)} style={{ marginTop: 12 }}>
            <Text style={{ color: ws.utama, fontWeight: '600' }}>{semua ? 'Tampilkan lebih sedikit' : `Lihat semua (${pola.length})`}</Text>
          </TouchableOpacity>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
          {FASE.map((f) => (
            <View key={f} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: WARNA_FASE[f] }} />
              <Text style={{ fontSize: 11, color: ws.teksLemah }}>{NAMA_FASE_TAMPIL[f]}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const kartu = { backgroundColor: ws.kartu, borderRadius: 18, padding: 16 };
const judul = { fontSize: 17, fontWeight: '700' as const, color: ws.teks };
