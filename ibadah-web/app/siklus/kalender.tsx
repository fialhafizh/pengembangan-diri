import { useMemo, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, useRouter } from 'expo-router';

import { kunciHari } from '../../src/lib/checklist';
import { geserHari, tanggalDari } from '../../src/lib/statistik';
import { ubahSiklus, useSiklus } from '../../src/lib/siklus/store';
import { haidPada, hapusHaid, mulaiHaid, petaKalender, prediksi, selesaiHaid } from '../../src/lib/siklus/prediksi';
import { infoPilihan } from '../../src/lib/siklus/analisis';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { ws } from '../../src/components/siklus';

const NAMA_HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export default function Kalender() {
  const router = useRouter();
  const s = useSiklus();
  const hariIni = kunciHari();
  const [bulan, setBulan] = useState(() => {
    const d = tanggalDari(hariIni);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [dipilih, setDipilih] = useState(hariIni);

  const sel = useMemo(() => {
    const awal = (bulan.getDay() + 6) % 7;
    const jumlah = new Date(bulan.getFullYear(), bulan.getMonth() + 1, 0).getDate();
    return [...Array(awal).fill(null), ...Array.from({ length: jumlah }, (_, k) => kunciHari(new Date(bulan.getFullYear(), bulan.getMonth(), k + 1)))] as (string | null)[];
  }, [bulan]);

  if (!s) return <View style={{ flex: 1, backgroundColor: ws.latar }} />;

  const hariAda = sel.filter(Boolean) as string[];
  const peta = petaKalender(s, hariAda[0], hariAda[hariAda.length - 1], hariIni);
  const st = petaKalender(s, dipilih, dipilih, hariIni).get(dipilih);
  const haid = haidPada(s, dipilih, hariIni);
  const p = prediksi(s, hariIni);
  const c = s.catatan[dipilih];
  const masaDepan = dipilih > hariIni;

  async function aksi(jenis: 'mulai' | 'selesai' | 'hapus') {
    await ubahSiklus((x) => {
      if (jenis === 'mulai') mulaiHaid(x, dipilih);
      else if (jenis === 'selesai') selesaiHaid(x, dipilih);
      else if (haid) hapusHaid(x, haid.mulai);
    });
    jadwalkanPengingat();
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: ws.latar }} contentContainerStyle={{ padding: 16, paddingBottom: 50, gap: 14 }}>
      <Stack.Screen options={{ title: 'Kalender', headerStyle: { backgroundColor: ws.latar }, headerTintColor: ws.utama }} />

      <View style={kartu}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={() => setBulan(new Date(bulan.getFullYear(), bulan.getMonth() - 1, 1))} hitSlop={10}>
            <Text style={{ fontSize: 26, color: ws.utama }}>‹</Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 18, fontWeight: '700', color: ws.teks }}>{bulan.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</Text>
          <TouchableOpacity onPress={() => setBulan(new Date(bulan.getFullYear(), bulan.getMonth() + 1, 1))} hitSlop={10}>
            <Text style={{ fontSize: 26, color: ws.utama }}>›</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          {NAMA_HARI.map((n) => (
            <Text key={n} style={{ flex: 1, textAlign: 'center', color: ws.teksLemah, fontSize: 12 }}>
              {n}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          {sel.map((h, k) => {
            if (!h) return <View key={k} style={{ width: `${100 / 7}%`, aspectRatio: 1 }} />;
            const x = peta.get(h);
            const pilih = h === dipilih;
            const tercatat = x?.haid === 'tercatat';
            const prediksiHaid = x?.haid === 'prediksi';
            return (
              <View key={k} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 3 }}>
                <TouchableOpacity
                  onPress={() => setDipilih(h)}
                  style={{
                    flex: 1,
                    borderRadius: 100,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: tercatat ? ws.utama : x?.subur ? ws.suburTerang : 'transparent',
                    borderWidth: pilih ? 2.5 : prediksiHaid ? 1.5 : 0,
                    borderColor: pilih ? ws.teks : ws.utama,
                    borderStyle: prediksiHaid && !pilih ? 'dashed' : 'solid',
                  }}>
                  <Text style={{ fontSize: 15, fontWeight: h === hariIni ? '800' : '500', color: tercatat ? '#FFF' : x?.ovulasi ? ws.ovulasi : ws.teks }}>
                    {tanggalDari(h).getDate()}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 2, position: 'absolute', bottom: 4 }}>
                    {x?.ovulasi && <View style={[titik, { backgroundColor: ws.ovulasi }]} />}
                    {x?.bercak && <View style={[titik, { backgroundColor: ws.utamaTua }]} />}
                    {x?.adaCatatan && <View style={[titik, { backgroundColor: tercatat ? '#FFF' : '#B7A9B3' }]} />}
                  </View>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
          <Legenda warna={ws.utama} teks="Haid" />
          <Legenda warna="transparent" garis teks="Perkiraan haid" />
          {p.suburBerlaku && <Legenda warna={ws.suburTerang} teks="Masa subur" />}
          {p.suburBerlaku && <Legenda warna={ws.ovulasi} titik teks="Ovulasi" />}
          <Legenda warna="#B7A9B3" titik teks="Ada catatan" />
        </View>
        {!p.suburBerlaku && (
          <Text style={{ color: ws.teksLemah, fontSize: 12, marginTop: 8 }}>Masa subur tidak ditampilkan karena kamu memakai kontrasepsi hormonal.</Text>
        )}
      </View>

      {/* Detail hari terpilih */}
      <View style={kartu}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: ws.teks }}>
          {tanggalDari(dipilih).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </Text>
        <Text style={{ color: ws.teksLemah, marginTop: 4 }}>
          {st?.haid === 'tercatat'
            ? 'Haid tercatat'
            : st?.haid === 'prediksi'
              ? 'Perkiraan haid'
              : st?.ovulasi
                ? 'Perkiraan ovulasi'
                : st?.subur
                  ? 'Perkiraan masa subur'
                  : 'Tidak ada penanda'}
        </Text>
        {c && (
          <Text style={{ marginTop: 8, fontSize: 18 }}>
            {Object.entries(c.pilih)
              .flatMap(([k, ids]) => ids.map((id) => infoPilihan(k, id)?.ikon ?? ''))
              .join(' ')}
          </Text>
        )}
        {!masaDepan && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            <Aksi teks={c ? 'Lihat / ubah catatan' : 'Catat hari ini'} onPress={() => router.push({ pathname: '/siklus/catat', params: { tanggal: dipilih } })} utama />
            {!haid && <Aksi teks="Haid mulai di tanggal ini" onPress={() => aksi('mulai')} />}
            {haid && <Aksi teks="Haid selesai di tanggal ini" onPress={() => aksi('selesai')} />}
            {haid && <Aksi teks="Hapus haid ini" onPress={() => aksi('hapus')} bahaya />}
          </View>
        )}
        {masaDepan && <Text style={{ color: ws.teksLemah, fontSize: 13, marginTop: 8 }}>Tanggal ini belum tiba. Perkiraan akan menyesuaikan setelah kamu mencatat.</Text>}
      </View>
    </ScrollView>
  );
}

function Legenda({ warna, teks, garis, titik: bulat }: { warna: string; teks: string; garis?: boolean; titik?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View
        style={{
          width: bulat ? 7 : 14,
          height: bulat ? 7 : 14,
          borderRadius: 7,
          backgroundColor: warna,
          borderWidth: garis ? 1.5 : 0,
          borderColor: ws.utama,
          borderStyle: garis ? 'dashed' : 'solid',
        }}
      />
      <Text style={{ fontSize: 12, color: ws.teksLemah }}>{teks}</Text>
    </View>
  );
}

function Aksi({ teks, onPress, utama, bahaya }: { teks: string; onPress: () => void; utama?: boolean; bahaya?: boolean }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 18, backgroundColor: utama ? ws.utama : bahaya ? '#FDECEC' : ws.terang }}>
      <Text style={{ color: utama ? '#FFF' : bahaya ? ws.bahaya : ws.utamaTua, fontWeight: '600' }}>{teks}</Text>
    </TouchableOpacity>
  );
}

const kartu = { backgroundColor: ws.kartu, borderRadius: 18, padding: 16 };
const titik = { width: 5, height: 5, borderRadius: 3 };
