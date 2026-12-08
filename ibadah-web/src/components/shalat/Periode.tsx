import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { faktaTahun, formatDurasi, formatMenit, jadwalSebulan, jadwalSetahun, WAKTU } from '../../lib/jadwal-tahun';
import { keHijriah } from '../../lib/hijriah';
import type { Lokasi, MethodId } from '../../lib/prayer';
import { warna } from '../../ui';
import { SERI, Ubin, useLebar } from '../viz/dasar';
import { GarisTahun } from '../viz/waktu';
import { jam } from './HariIni';

const KOLOM = [['imsak', 'Imsak'], ['subuh', 'Subuh'], ['terbit', 'Terbit'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya']] as const;
const tglPendek = (d: Date) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

/** Tabel jadwal satu bulan, hari ini disorot, bisa geser bulan. */
export function JadwalBulan({ lokasi, metode, koreksiHijriah = 0 }: { lokasi: Lokasi; metode: MethodId; koreksiHijriah?: number }) {
  const kini = new Date();
  const [bulan, setBulan] = useState({ t: kini.getFullYear(), b: kini.getMonth() });
  const data = useMemo(() => jadwalSebulan(bulan.t, bulan.b, lokasi, metode), [bulan, lokasi, metode]);
  const geser = (d: number) => setBulan(({ t, b }) => ({ t: t + Math.floor((b + d) / 12), b: (((b + d) % 12) + 12) % 12 }));
  const judul = new Date(bulan.t, bulan.b, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const sel = { width: 56, textAlign: 'center' as const, fontSize: 13, fontVariant: ['tabular-nums' as const] };

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={() => geser(-1)} accessibilityLabel="Bulan sebelumnya" style={{ padding: 8 }}><Text style={{ fontSize: 20, color: warna.utama }}>‹</Text></Pressable>
        <Text style={{ fontSize: 16, fontWeight: '800', color: warna.teks }}>{judul}</Text>
        <Pressable onPress={() => geser(1)} accessibilityLabel="Bulan berikutnya" style={{ padding: 8 }}><Text style={{ fontSize: 20, color: warna.utama }}>›</Text></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View>
          <View style={{ flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1, borderColor: warna.garis }}>
            <Text style={[sel, { width: 96, textAlign: 'left', fontWeight: '700', color: warna.teksLemah }]}>Tanggal</Text>
            {KOLOM.map(([k, n]) => <Text key={k} style={[sel, { fontWeight: '700', color: warna.teksLemah }]}>{n}</Text>)}
          </View>
          {data.map(({ tanggal, j }) => {
            const hariIni = tanggal.toDateString() === kini.toDateString();
            const jumat = tanggal.getDay() === 5;
            const h = keHijriah(tanggal, koreksiHijriah);
            return (
              <View key={tanggal.getDate()} style={{ flexDirection: 'row', paddingVertical: 6, backgroundColor: hariIni ? warna.utamaTerang : jumat ? '#F8FAF9' : 'transparent', borderRadius: 6 }}>
                <View style={{ width: 96 }}>
                  <Text style={{ fontSize: 13, fontWeight: hariIni ? '800' : '600', color: hariIni ? warna.utama : warna.teks }}>
                    {tanggal.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' })}
                  </Text>
                  <Text style={{ fontSize: 10, color: warna.teksLemah }}>{h.hari} {h.namaBulan}</Text>
                </View>
                {KOLOM.map(([k]) => <Text key={k} style={[sel, { color: warna.teks, fontWeight: hariIni ? '800' : '400' }]}>{jam(j[k])}</Text>)}
              </View>
            );
          })}
        </View>
      </ScrollView>
      <Text style={{ fontSize: 11, color: warna.teksLemah }}>Baris hijau = hari ini, baris abu = hari Jumat. Tanggal hijriah perkiraan.</Text>
    </View>
  );
}

/** Pola setahun: fakta menarik, 6 grafik kecil serempak, panjang siang, dan lama puasa. */
export function JadwalTahun({ lokasi, metode }: { lokasi: Lokasi; metode: MethodId }) {
  const tahun = new Date().getFullYear();
  const data = useMemo(() => jadwalSetahun(tahun, lokasi, metode), [tahun, lokasi, metode]);
  const fakta = useMemo(() => faktaTahun(data), [data]);
  const tanggal = useMemo(() => data.map((d) => d.tanggal), [data]);
  const [idx, setIdx] = useState<number | null>(null);
  const [lebar, onLayout] = useLebar();
  const hariIni = data.findIndex((d) => d.tanggal.toDateString() === new Date().toDateString());
  const dua = lebar > 620;
  const lebarKecil = dua ? (lebar - 16) / 2 : lebar;
  const sb = fakta.rentang.subuh;
  const geserSubuh = Math.round(sb.maks.nilai - sb.min.nilai);

  return (
    <View style={{ gap: 14 }} onLayout={onLayout}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Ubin ikon="🌅" label="Subuh paling awal" nilai={formatMenit(sb.min.nilai)} ket={`${tglPendek(sb.min.tanggal)}; paling akhir ${formatMenit(sb.maks.nilai)} (${tglPendek(sb.maks.tanggal)}). Bergeser ${geserSubuh} menit setahun.`} aksen={SERI[0]} />
        <Ubin ikon="☀️" label="Siang terpanjang" nilai={formatDurasi(fakta.siang.maks.nilai)} ket={`${tglPendek(fakta.siang.maks.tanggal)}; terpendek ${formatDurasi(fakta.siang.min.nilai)} (${tglPendek(fakta.siang.min.tanggal)}).`} aksen={SERI[3]} />
        <Ubin ikon="🍽️" label="Puasa terlama" nilai={formatDurasi(fakta.puasa.maks.nilai)} ket={`Imsak sampai maghrib, ${tglPendek(fakta.puasa.maks.tanggal)}. Tersingkat ${formatDurasi(fakta.puasa.min.nilai)}.`} aksen={SERI[1]} />
        <Ubin ikon="🕰️" label="Rata-rata siang" nilai={formatDurasi(fakta.siang.rata)} ket={`Di ${lokasi.kabupaten} (lintang ${lokasi.lat.toFixed(2)}°). Makin jauh dari khatulistiwa, makin besar selisih musimnya.`} aksen={SERI[2]} />
      </View>

      <View style={{ minHeight: 18 }}>
        <Text style={{ fontSize: 13, color: idx !== null ? warna.teks : warna.teksLemah, fontWeight: idx !== null ? '700' : '400' }}>
          {idx !== null ? `📅 ${data[idx].tanggal.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}` : 'Arahkan kursor atau geser jari di grafik: keenam grafik bergerak bersama. Titik penuh = hari ini.'}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {WAKTU.map(([k, n], i) => (
          <View key={k} style={{ width: lebarKecil }}>
            <GarisTahun judul={n} nilai={data.map((d) => d.menit[k])} tanggal={tanggal} idx={idx} setIdx={setIdx} lebar={lebarKecil} warnaGaris={SERI[i]}
              hariIni={hariIni >= 0 ? hariIni : undefined} sumbuBulan={dua ? i >= 4 : i === 5} />
          </View>
        ))}
      </View>
      <Text style={{ fontSize: 11, color: warna.teksLemah, lineHeight: 16 }}>
        Tiap grafik memakai skalanya sendiri supaya pergeseran beberapa menit tetap terlihat. Angka di kanan judul = rentang setahun (paling awal – paling akhir).
      </Text>

      <GarisTahun judul="Panjang siang (terbit → maghrib)" nilai={data.map((d) => d.siang)} tanggal={tanggal} idx={idx} setIdx={setIdx} lebar={lebar} warnaGaris={SERI[3]}
        format={formatDurasi} tinggi={90} hariIni={hariIni >= 0 ? hariIni : undefined} sumbuBulan />
      <GarisTahun judul="Lama puasa (imsak → maghrib)" nilai={data.map((d) => d.puasa)} tanggal={tanggal} idx={idx} setIdx={setIdx} lebar={lebar} warnaGaris={SERI[1]}
        format={formatDurasi} tinggi={90} hariIni={hariIni >= 0 ? hariIni : undefined} sumbuBulan
        ket="Berguna untuk memperkirakan puasa sunnah (Senin-Kamis, Ayyamul Bidh) maupun Ramadhan di bulan mana pun." />
    </View>
  );
}
