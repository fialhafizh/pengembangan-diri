import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';

import { kunciHari } from '../../src/lib/checklist';
import { geserHari, tanggalDari } from '../../src/lib/statistik';
import { level, hitungCapaian, rantaiMurajaah, rekapPeriode, type Rekap } from '../../src/lib/quran/capaian';
import { ringkasTingkat, SEMUA_KUNCI, useHafalan } from '../../src/lib/quran/hafalan';
import { BarTingkat, KeteranganTingkat } from '../../src/components/quran';
import { BarProgres } from '../../src/components/bar-progres';
import { gaya, warna } from '../../src/ui';

const MINGGU = 6;
const NAMA_HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function warnaXp(xp: number | null): string {
  if (xp === null) return 'transparent';
  if (xp === 0) return '#ECEFEE';
  if (xp < 50) return '#C7E5E0';
  if (xp < 150) return '#7CC4B9';
  if (xp < 300) return '#2F9C8E';
  return warna.utama;
}

export default function StatistikHafalan() {
  const s = useHafalan();
  const [semua, setSemua] = useState(false);
  if (!s) return <View style={gaya.layar} />;

  const hariIni = kunciHari();
  const lv = level(s.xp);
  const rekap = rekapPeriode(s, hariIni);
  const rantai = rantaiMurajaah(s, hariIni);
  const juz = ringkasTingkat(s, SEMUA_KUNCI);
  const capaian = hitungCapaian(s).sort((a, b) => Number(b.tercapai) - Number(a.tercapai) || b.nilai / b.target - a.nilai / a.target);
  const terbuka = capaian.filter((c) => c.tercapai).length;
  const tampil = semua ? capaian : capaian.slice(0, 6);

  // Kalender: minggu dimulai Senin
  const hariKe = (tanggalDari(hariIni).getDay() + 6) % 7;
  const senin = geserHari(hariIni, -hariKe - (MINGGU - 1) * 7);
  const awalCatat = Object.keys(s.harian).sort()[0] ?? hariIni;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={gaya.kartu}>
        <View style={gaya.baris}>
          <Text style={gaya.judul}>Level {lv.level}</Text>
          <Text style={gaya.label}>Total {s.xp.toLocaleString('id-ID')} XP</Text>
        </View>
        <View style={{ marginTop: 8 }}>
          <BarProgres nilai={lv.kemajuan} tinggi={12} isi="#D4A017" />
        </View>
        <Text style={[gaya.label, { marginTop: 4 }]}>
          {(lv.xpButuh - lv.xpLevel).toLocaleString('id-ID')} XP lagi menuju level {lv.level + 1}
        </Text>
        <View style={{ marginTop: 12 }}>
          <View style={gaya.baris}>
            <Text style={gaya.label}>Juz 'Amma</Text>
            <Text style={gaya.label}>
              {juz.hafal}/{juz.total} ayat · {Math.floor((juz.hafal / juz.total) * 100)}%
            </Text>
          </View>
          <View style={{ marginTop: 4 }}>
            <BarTingkat r={juz} />
          </View>
          <KeteranganTingkat />
        </View>
      </View>

      <View style={[gaya.kartu, { gap: 8 }]}>
        <BarisRekap judul="Hari ini" r={rekap.hariIni} />
        <BarisRekap judul="Minggu ini" r={rekap.mingguIni} />
        <BarisRekap judul="Bulan ini" r={rekap.bulanIni} />
        <Text style={[gaya.label, { marginTop: 4 }]}>
          🔥 Rantai {rantai.sekarang} hari · terbaik {rantai.terbaik} hari
        </Text>
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Aktivitas {MINGGU} minggu</Text>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          {NAMA_HARI.map((n) => (
            <Text key={n} style={[gaya.label, { flex: 1, textAlign: 'center', fontSize: 11 }]}>
              {n}
            </Text>
          ))}
        </View>
        {Array.from({ length: MINGGU }, (_, w) => (
          <View key={w} style={{ flexDirection: 'row', marginTop: 4 }}>
            {Array.from({ length: 7 }, (_, d) => {
              const h = geserHari(senin, w * 7 + d);
              if (h > hariIni) return <View key={d} style={{ flex: 1, aspectRatio: 1 }} />;
              const xp = h < awalCatat ? null : s.harian[h]?.xp ?? 0;
              return (
                <View key={d} style={{ flex: 1, aspectRatio: 1, padding: 2 }}>
                  <View
                    style={{
                      flex: 1,
                      borderRadius: 8,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: warnaXp(xp),
                      borderWidth: h === hariIni ? 2 : 0,
                      borderColor: warna.teks,
                    }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: xp !== null && xp >= 150 ? '#FFF' : warna.teksLemah }}>
                      {tanggalDari(h).getDate()}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        ))}
        <Text style={[gaya.label, { marginTop: 8, textAlign: 'right' }]}>Warna makin gelap = XP makin banyak</Text>
      </View>

      <View style={gaya.kartu}>
        <View style={gaya.baris}>
          <Text style={gaya.judul}>Papan Capaian</Text>
          <Text style={gaya.label}>
            {terbuka}/{capaian.length} terbuka
          </Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {tampil.map((c) => (
            <View
              key={c.id}
              style={{
                width: '48.5%',
                borderRadius: 12,
                padding: 10,
                backgroundColor: c.tercapai ? warna.utamaTerang : warna.latar,
                borderWidth: 1,
                borderColor: c.tercapai ? warna.utama : warna.garis,
              }}>
              <Text style={{ fontSize: 26, opacity: c.tercapai ? 1 : 0.35 }}>{c.ikon}</Text>
              <Text style={{ fontSize: 14, fontWeight: '700', color: warna.teks, marginTop: 4 }}>{c.judul}</Text>
              <Text style={[gaya.label, { fontSize: 12, marginTop: 2 }]}>{c.syarat}</Text>
              <View style={{ marginTop: 8 }}>
                <BarProgres nilai={c.nilai / c.target} tinggi={6} />
              </View>
              <Text style={[gaya.label, { fontSize: 11, marginTop: 4 }]}>
                {c.tercapai
                  ? `Tercapai${c.tanggal ? ` ${tanggalDari(c.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}` : ''}`
                  : `${c.nilai} / ${c.target}`}
              </Text>
            </View>
          ))}
        </View>
        <TouchableOpacity style={[gaya.tombolSekunder, { marginTop: 12 }]} onPress={() => setSemua(!semua)}>
          <Text style={gaya.tombolSekunderTeks}>{semua ? 'Tampilkan lebih sedikit' : 'Lihat semua capaian'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={[gaya.label, { textAlign: 'center' }]}>
        Capaian bersifat pribadi dan hanya tersimpan di perangkat ini. Semoga menjadi penyemangat, bukan untuk dibanggakan.
      </Text>
    </ScrollView>
  );
}

function BarisRekap({ judul, r }: { judul: string; r: Rekap }) {
  return (
    <View style={[gaya.baris, { backgroundColor: warna.latar, borderRadius: 10, padding: 10 }]}>
      <Text style={{ fontWeight: '700', color: warna.teks, width: 90 }}>{judul}</Text>
      <Isi label="ayat baru" nilai={r.baru} />
      <Isi label="murajaah" nilai={r.murajaah} />
      <Isi label="XP" nilai={r.xp} />
    </View>
  );
}

function Isi({ label, nilai }: { label: string; nilai: number }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ fontSize: 17, fontWeight: '700', color: warna.utama }}>{nilai.toLocaleString('id-ID')}</Text>
      <Text style={[gaya.label, { fontSize: 11 }]}>{label}</Text>
    </View>
  );
}
