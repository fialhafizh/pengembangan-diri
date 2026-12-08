import { useMemo, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';

import { kunciHari } from '../src/lib/checklist';
import { geserHari, tanggalDari } from '../src/lib/statistik';
import { dariHijriah, dataHilal, keHijriah, NAMA_BULAN } from '../src/lib/hijriah';
import { hijriahDari, laranganPada, sunnahPada, usePuasa } from '../src/lib/puasa';
import { gaya, warna } from '../src/ui';

const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

// Kalender satu bulan hijriah: tanggal masehi kecil, penanda puasa sunnah dan hari terlarang.
export default function KalenderHijriah() {
  const router = useRouter();
  const p = usePuasa();
  const koreksi = p?.pengaturan.koreksiHijriah ?? 0;
  const hariIni = kunciHari();
  const sekarang = keHijriah(new Date(), koreksi);
  const [pos, setPos] = useState({ tahun: sekarang.tahun, bulan: sekarang.bulan });
  const [pilih, setPilih] = useState<string>(hariIni);

  const geser = (d: number) => {
    const i = pos.tahun * 12 + pos.bulan - 1 + d;
    setPos({ tahun: Math.floor(i / 12), bulan: (i % 12) + 1 });
  };

  const sel = useMemo(() => {
    const awal = kunciHari(dariHijriah(pos.tahun, pos.bulan, 1, koreksi));
    const akhir = kunciHari(dariHijriah(pos.tahun, pos.bulan + 1 > 12 ? 1 : pos.bulan + 1, 1, koreksi));
    const akhirSebenar = pos.bulan === 12 ? kunciHari(dariHijriah(pos.tahun + 1, 1, 1, koreksi)) : akhir;
    const hasil: ({ kunci: string; h: ReturnType<typeof hijriahDari> } | null)[] = Array((tanggalDari(awal).getDay() + 6) % 7).fill(null);
    for (let d = awal; d < akhirSebenar; d = geserHari(d, 1)) hasil.push({ kunci: d, h: hijriahDari(d, koreksi) });
    while (hasil.length % 7) hasil.push(null);
    return hasil;
  }, [pos, koreksi]);

  const hilal = dataHilal(pos.tahun, pos.bulan);
  const hPilih = hijriahDari(pilih, koreksi);
  const sunnahPilih = sunnahPada(pilih, hPilih);
  const laranganPilih = laranganPada(pilih, hPilih);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={gaya.baris}>
        <TouchableOpacity style={gaya.tombolSekunder} onPress={() => geser(-1)}>
          <Text style={gaya.tombolSekunderTeks}>‹</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={[gaya.judul, { fontSize: 19 }]}>
            {NAMA_BULAN[pos.bulan - 1]} {pos.tahun} H
          </Text>
          <Text style={gaya.label}>
            {sel.find(Boolean) && tanggalDari(sel.find(Boolean)!.kunci).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}
            {' – '}
            {tanggalDari([...sel].reverse().find(Boolean)!.kunci).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}
          </Text>
        </View>
        <TouchableOpacity style={gaya.tombolSekunder} onPress={() => geser(1)}>
          <Text style={gaya.tombolSekunderTeks}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={gaya.kartu}>
        <View style={{ flexDirection: 'row' }}>
          {HARI.map((h) => (
            <Text key={h} style={{ flex: 1, textAlign: 'center', fontSize: 12, color: h === 'Jum' ? warna.utama : warna.teksLemah, fontWeight: '600' }}>
              {h}
            </Text>
          ))}
        </View>
        {Array.from({ length: sel.length / 7 }, (_, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}>
            {sel.slice(i * 7, i * 7 + 7).map((s, j) => {
              if (!s) return <View key={j} style={{ flex: 1 }} />;
              const lar = laranganPada(s.kunci, s.h);
              const sun = sunnahPada(s.kunci, s.h);
              const ramadhan = s.h.bulan === 9;
              const latar = lar?.haram ? '#FEE2E2' : ramadhan ? '#E0E7FF' : sun.length ? warna.utamaTerang : 'transparent';
              const dipilih = s.kunci === pilih;
              return (
                <TouchableOpacity
                  key={j}
                  onPress={() => setPilih(s.kunci)}
                  style={{
                    flex: 1,
                    aspectRatio: 0.82,
                    borderRadius: 10,
                    backgroundColor: latar,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: dipilih ? 2 : s.kunci === hariIni ? 1.5 : 0,
                    borderColor: dipilih ? warna.utama : '#F59E0B',
                  }}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: lar?.haram ? '#B91C1C' : warna.teks }}>{s.h.hari}</Text>
                  <Text style={{ fontSize: 10, color: warna.teksLemah }}>{tanggalDari(s.kunci).getDate()}</Text>
                  {sun.length > 0 && !ramadhan && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: warna.utama, marginTop: 1 }} />}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
          <Legenda w={warna.utamaTerang} t="Puasa sunnah" />
          <Legenda w="#FEE2E2" t="Haram berpuasa" />
          <Legenda w="#E0E7FF" t="Ramadhan" />
        </View>
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>{tanggalDari(pilih).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</Text>
        <Text style={{ color: warna.utama, fontWeight: '600', marginTop: 2 }}>
          {hPilih.hari} {hPilih.namaBulan} {hPilih.tahun} H
        </Text>
        {laranganPilih && (
          <Text style={{ color: laranganPilih.haram ? '#B91C1C' : warna.peringatan, marginTop: 8 }}>
            ⛔ {laranganPilih.nama}: {laranganPilih.haram ? 'haram berpuasa' : 'dilarang mendahului Ramadhan, kecuali yang biasa berpuasa'}
          </Text>
        )}
        {hPilih.bulan === 9 && <Text style={{ marginTop: 8, color: warna.teks }}>🌙 Puasa Ramadhan (wajib)</Text>}
        {sunnahPilih.map((s) => (
          <Text key={s.id} style={{ marginTop: 8, color: warna.teks, lineHeight: 20 }}>
            {s.ikon} <Text style={{ fontWeight: '700' }}>{s.nama}</Text> — {s.ringkas}
          </Text>
        ))}
        {!laranganPilih && hPilih.bulan !== 9 && !sunnahPilih.length && <Text style={[gaya.subjudul, { marginTop: 8 }]}>Tidak ada puasa sunnah khusus.</Text>}
        {tanggalDari(pilih).getDay() === 5 && hPilih.bulan !== 9 && (
          <Text style={[gaya.label, { marginTop: 8 }]}>Jumat: makruh berpuasa bila hanya Jumat saja (HR. Bukhari 1985).</Text>
        )}
        <TouchableOpacity style={[gaya.tombolSekunder, { marginTop: 12 }]} onPress={() => router.push('/puasa/sunnah')}>
          <Text style={gaya.tombolSekunderTeks}>Dalil & keutamaan puasa sunnah</Text>
        </TouchableOpacity>
      </View>

      <View style={[gaya.kartu, { backgroundColor: warna.peringatanLatar }]}>
        <Text style={{ fontWeight: '700', color: warna.peringatan }}>Perkiraan hisab, bukan penetapan resmi</Text>
        <Text style={{ color: warna.peringatan, marginTop: 4, lineHeight: 20, fontSize: 13 }}>
          Kriteria MABIMS (tinggi hilal ≥ 3°, elongasi ≥ 6,4°) dihitung di {`Banda Aceh`}. Untuk awal {NAMA_BULAN[pos.bulan - 1]} {pos.tahun} H: tinggi hilal ±
          {hilal.tinggi.toFixed(1)}°, elongasi ±{hilal.elongasi.toFixed(1)}° pada {tanggalDari(hilal.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}{' '}
          ({hilal.memenuhi ? 'memenuhi' : 'belum memenuhi'} kriteria). Awal Ramadhan, Syawal, dan Dzulhijjah tetap mengikuti sidang isbat pemerintah. Koreksi ±hari ada di
          Puasa › Pengingat & Kalender.
        </Text>
      </View>
    </ScrollView>
  );
}

function Legenda({ w, t }: { w: string; t: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: w, borderWidth: 1, borderColor: warna.garis }} />
      <Text style={gaya.label}>{t}</Text>
    </View>
  );
}
