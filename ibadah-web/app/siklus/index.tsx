import { useEffect } from 'react';
import { SUMBER, WAWASAN } from '../../src/lib/siklus/pustaka';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import edukasi from '../../src/data/siklus/edukasi.json';
import { kunciHari } from '../../src/lib/checklist';
import { geserHari, tanggalDari } from '../../src/lib/statistik';
import { ubahSiklus, useSiklus } from '../../src/lib/siklus/store';
import { mulaiHaid, petaKalender, prediksi, selesaiHaid, selisihHari } from '../../src/lib/siklus/prediksi';
import { infoPilihan, PENAFIAN, peringatan } from '../../src/lib/siklus/analisis';
import { soalHariIni } from '../../src/lib/siklus/kuis';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { CincinSiklus, GradasiAtas, WARNA_FASE, ws } from '../../src/components/siklus';

const fmt = (h: string) => tanggalDari(h).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' });
const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export default function BerandaSiklus() {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const s = useSiklus();
  const hariIni = kunciHari();

  useEffect(() => {
    if (s && !s.onboarding.selesai) router.push('/siklus/onboarding');
  }, [s?.onboarding.selesai]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!s) return <View style={{ flex: 1, backgroundColor: ws.latar }} />;

  const p = prediksi(s, hariIni);
  const peta = petaKalender(s, geserHari(hariIni, -3), geserHari(hariIni, 3), hariIni);
  const warning = peringatan(s, hariIni);
  const soal = soalHariIni(s, hariIni);
  const sudahJawab = soal ? !!s.kuis.dijawab[soal.id] : false;
  const fase = edukasi.fase.find((f) => f.id === p.fase);
  const catatanHariIni = s.catatan[hariIni];
  const jumlahCatat = catatanHariIni ? Object.values(catatanHariIni.pilih).reduce((a, x) => a + x.length, 0) + (catatanHariIni.aliran ? 1 : 0) : 0;

  // Teks utama di tengah cincin
  let atas = 'Belum ada data';
  let besar = 'Catat haid';
  let bawah = 'Tekan tombol di bawah saat haid mulai';
  if (p.mulaiTerakhir && p.haidBerikut) {
    if (p.sedangHaid) {
      atas = 'Haid';
      besar = `Hari ke-${p.hariSiklus}`;
      bawah = `Perkiraan selesai ${fmt(geserHari(p.mulaiTerakhir, p.est.lama - 1))}`;
    } else if (p.terlambat > 0) {
      atas = 'Haid terlambat';
      besar = `${p.terlambat} hari`;
      bawah = p.terlambat >= 7 ? 'Pertimbangkan tes kehamilan bila memungkinkan' : 'Siklus memang bisa bergeser beberapa hari';
    } else {
      const sisa = selisihHari(hariIni, p.haidBerikut);
      atas = 'Haid berikutnya';
      besar = sisa === 0 ? 'Hari ini' : `${sisa} hari lagi`;
      bawah = `${fmt(p.haidBerikut)} · hari ke-${p.hariSiklus} siklus`;
    }
  }
  const diSubur = p.suburBerlaku && p.subur && hariIni >= p.subur[0] && hariIni <= p.subur[1];
  const hariSubur: [number, number] | null =
    p.subur && p.mulaiTerakhir && p.suburBerlaku
      ? [selisihHari(p.mulaiTerakhir, p.subur[0]) + 1, selisihHari(p.mulaiTerakhir, p.subur[1]) + 1]
      : null;

  async function tekanHaid() {
    await ubahSiklus((x) => (p.sedangHaid ? selesaiHaid(x, hariIni) : mulaiHaid(x, hariIni)));
    jadwalkanPengingat();
  }

  return (
    <View style={{ flex: 1, backgroundColor: ws.latar }}>
      <Stack.Screen options={{ headerShown: false }} />
      <GradasiAtas tinggi={420} />
      <ScrollView contentContainerStyle={{ paddingTop: inset.top + 6, paddingHorizontal: 16, paddingBottom: 50, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
            <Text style={{ fontSize: 28, color: ws.teks }}>‹</Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 17, fontWeight: '700', color: ws.teks }}>
            {tanggalDari(hariIni).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
          </Text>
          <TouchableOpacity onPress={() => router.push('/siklus/pengaturan')} hitSlop={12}>
            <Text style={{ fontSize: 22 }}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Strip 7 hari */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {Array.from({ length: 7 }, (_, k) => geserHari(hariIni, k - 3)).map((h) => {
            const st = peta.get(h);
            const ini = h === hariIni;
            const latar = st?.haid === 'tercatat' ? ws.utama : st?.haid === 'prediksi' ? ws.terang : st?.subur ? ws.suburTerang : 'transparent';
            return (
              <TouchableOpacity
                key={h}
                onPress={() => router.push({ pathname: '/siklus/catat', params: { tanggal: h } })}
                style={{ alignItems: 'center', gap: 4, width: 42 }}>
                <Text style={{ fontSize: 12, color: ws.teksLemah }}>{HARI_PENDEK[tanggalDari(h).getDay()]}</Text>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: latar,
                    borderWidth: ini ? 2 : st?.haid === 'prediksi' ? 1.5 : 0,
                    borderColor: ini ? ws.teks : ws.utama,
                    borderStyle: st?.haid === 'prediksi' && !ini ? 'dashed' : 'solid',
                  }}>
                  <Text style={{ fontWeight: ini ? '800' : '500', color: st?.haid === 'tercatat' ? '#FFF' : ws.teks }}>{tanggalDari(h).getDate()}</Text>
                </View>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: st?.adaCatatan ? ws.utama : 'transparent' }} />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Cincin siklus */}
        <View style={{ alignItems: 'center' }}>
          <CincinSiklus panjang={p.est.panjang} lama={p.est.lama} hariIni={p.hariSiklus} subur={hariSubur}>
            <View style={{ alignItems: 'center', paddingHorizontal: 40 }}>
              <Text style={{ fontSize: 15, color: ws.teksLemah }}>{atas}</Text>
              <Text style={{ fontSize: 34, fontWeight: '800', color: ws.teks, textAlign: 'center' }}>{besar}</Text>
              <Text style={{ fontSize: 13, color: ws.teksLemah, textAlign: 'center', marginTop: 2 }}>{bawah}</Text>
              {diSubur && (
                <View style={{ marginTop: 8, backgroundColor: ws.suburTerang, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text style={{ color: ws.ovulasi, fontWeight: '700', fontSize: 12 }}>Perkiraan masa subur</Text>
                </View>
              )}
            </View>
          </CincinSiklus>
          {p.rentang && !p.sedangHaid && p.terlambat === 0 && (
            <Text style={{ color: ws.teksLemah, fontSize: 13, marginTop: 4 }}>
              Kemungkinan mulai {fmt(p.rentang[0])} – {fmt(p.rentang[1])}
              {p.est.sumber !== 'data' ? ' · perkiraan awal' : ` · dari ${p.est.jumlah} siklus`}
            </Text>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity onPress={tekanHaid} style={[tombol, { flex: 1, backgroundColor: ws.utama }]}>
            <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 16 }}>{p.sedangHaid ? 'Haid selesai' : 'Haid mulai hari ini'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/siklus/kalender')} style={[tombol, { backgroundColor: ws.kartu, borderWidth: 1, borderColor: ws.garis }]}>
            <Text style={{ color: ws.utama, fontWeight: '700', fontSize: 16 }}>Ubah tanggal</Text>
          </TouchableOpacity>
        </View>

        {/* Bagaimana harimu */}
        <TouchableOpacity onPress={() => router.push('/siklus/catat')} activeOpacity={0.85} style={[kartu, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
          <Text style={{ fontSize: 34 }}>📝</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: ws.teks }}>Bagaimana harimu?</Text>
            <Text style={{ color: ws.teksLemah, marginTop: 2 }}>
              {jumlahCatat ? `${jumlahCatat} hal sudah dicatat hari ini` : 'Catat gejala, suasana hati, tidur, dan energi'}
            </Text>
            {catatanHariIni && (
              <Text style={{ marginTop: 4, fontSize: 16 }} numberOfLines={1}>
                {Object.entries(catatanHariIni.pilih)
                  .flatMap(([k, ids]) => ids.map((id) => infoPilihan(k, id)?.ikon ?? ''))
                  .slice(0, 12)
                  .join(' ')}
              </Text>
            )}
          </View>
          <Text style={{ fontSize: 26, color: ws.utama }}>+</Text>
        </TouchableOpacity>

        {/* Peringatan */}
        {warning.length > 0 && (
          <TouchableOpacity onPress={() => router.push('/siklus/siklusku')} style={[kartu, { borderLeftWidth: 4, borderLeftColor: warning[0].segera ? ws.bahaya : ws.peringatan }]}>
            <Text style={{ fontWeight: '700', color: warning[0].segera ? ws.bahaya : ws.peringatan, fontSize: 15 }}>
              {warning[0].segera ? '⚠️ Perlu perhatian segera' : '🔎 Perlu diperhatikan'}
            </Text>
            <Text style={{ color: ws.teks, marginTop: 4, lineHeight: 20 }}>{warning[0].teks}</Text>
            <Text style={{ color: ws.teksLemah, marginTop: 4, fontSize: 13 }}>
              {warning.length > 1 ? `+${warning.length - 1} hal lain · ` : ''}Lihat di Siklusku
            </Text>
          </TouchableOpacity>
        )}

        {/* Fase hari ini */}
        {fase && (
          <View style={[kartu, { borderTopWidth: 4, borderTopColor: WARNA_FASE[fase.id] }]}>
            <Text style={{ color: WARNA_FASE[fase.id], fontWeight: '700' }}>Fase {fase.nama}</Text>
            <Text style={{ color: ws.teks, marginTop: 4, lineHeight: 20 }}>{fase.ringkas}</Text>
            <Text style={{ color: ws.teksLemah, marginTop: 6, lineHeight: 20 }}>{fase.tubuh}</Text>
            <View style={{ marginTop: 8, gap: 4 }}>
              {fase.tips.map((t) => (
                <Text key={t} style={{ color: ws.teks }}>• {t}</Text>
              ))}
            </View>
          </View>
        )}

        {/* Kuis harian */}
        {soal && (
          <TouchableOpacity onPress={() => router.push('/siklus/kuis')} style={[kartu, { backgroundColor: '#F5F0FF' }]}>
            <Text style={{ color: ws.folikular, fontWeight: '700' }}>🧠 Kuis hari ini {sudahJawab ? '· sudah dijawab ✓' : ''}</Text>
            <Text style={{ color: ws.teks, fontSize: 16, marginTop: 6, lineHeight: 22 }}>{soal.q}</Text>
            <Text style={{ color: ws.folikular, marginTop: 8, fontWeight: '600' }}>{sudahJawab ? 'Lihat penjelasan ›' : 'Jawab sekarang ›'}</Text>
          </TouchableOpacity>
        )}

        {/* Pustaka */}
        <TouchableOpacity onPress={() => router.push('/siklus/pustaka')} style={[kartu, { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#F2F7FF' }]}>
          <Text style={{ fontSize: 30 }}>🔬</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: ws.teks }}>Pustaka Ilmiah</Text>
            <Text style={{ color: ws.teksLemah, marginTop: 2 }}>{WAWASAN.length} wawasan dan {SUMBER.length} sumber: meta-analisis, uji klinis, pedoman FIGO, ACOG, WHO, NICE</Text>
          </View>
          <Text style={{ fontSize: 22, color: ws.utama }}>›</Text>
        </TouchableOpacity>

        {/* Menu */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {[
            ['📅', 'Kalender', '/siklus/kalender'],
            ['📈', 'Siklusku', '/siklus/siklusku'],
            ['🧩', 'Pola Gejala', '/siklus/pola'],
            ['🧠', 'Kuis', '/siklus/kuis'],
            ['📚', 'Edukasi', '/siklus/edukasi'],
            ['⚙️', 'Pengaturan', '/siklus/pengaturan'],
          ].map(([ikon, nama, rute]) => (
            <TouchableOpacity key={rute} onPress={() => router.push(rute as never)} style={[kartu, { width: '31.5%', alignItems: 'center', paddingVertical: 16 }]}>
              <Text style={{ fontSize: 26 }}>{ikon}</Text>
              <Text style={{ color: ws.teks, fontWeight: '600', marginTop: 6, fontSize: 13 }}>{nama}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={{ color: ws.teksLemah, fontSize: 12, textAlign: 'center', lineHeight: 17 }}>{PENAFIAN}</Text>
      </ScrollView>
    </View>
  );
}

const kartu = {
  backgroundColor: ws.kartu,
  borderRadius: 18,
  padding: 16,
  shadowColor: '#C2185B',
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
};

const tombol = {
  borderRadius: 26,
  paddingVertical: 14,
  paddingHorizontal: 18,
  alignItems: 'center' as const,
};
