import { useMemo } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';

import { kunciHari } from '../../src/lib/checklist';
import { geserHari, tanggalDari } from '../../src/lib/statistik';
import { dariHijriah } from '../../src/lib/hijriah';
import { useSiklus } from '../../src/lib/siklus/store';
import {
  hijriahDari,
  hitungFidyah,
  hitungUtang,
  laranganPada,
  NAMA_ALASAN,
  sunnahPada,
  ubahPuasa,
  usePuasa,
  type AlasanUtang,
  type JenisPuasa,
} from '../../src/lib/puasa';
import { BarProgres } from '../../src/components/bar-progres';
import { gaya, warna } from '../../src/ui';

const fmt = (h: string) => tanggalDari(h).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const JENIS: { id: JenisPuasa; nama: string }[] = [
  { id: 'ramadhan', nama: 'Ramadhan' },
  { id: 'qadha', nama: 'Qadha' },
  { id: 'sunnah', nama: 'Sunnah' },
  { id: 'nazar', nama: 'Nazar' },
  { id: 'kafarat', nama: 'Kafarat' },
];
const ALASAN_MANUAL: AlasanUtang[] = ['nifas', 'sakit', 'safar', 'hamil', 'menyusui', 'lain'];

export default function TrackerPuasa() {
  const p = usePuasa();
  const siklus = useSiklus();
  const hariIni = kunciHari();
  const koreksi = p?.pengaturan.koreksiHijriah ?? 0;

  const r = useMemo(() => {
    const h = hijriahDari(hariIni, koreksi);
    const tahun = h.bulan >= 9 ? h.tahun : h.tahun - 1;
    const awal = kunciHari(dariHijriah(tahun, 9, 1, koreksi));
    const akhir = geserHari(kunciHari(dariHijriah(tahun, 10, 1, koreksi)), -1);
    const batas = kunciHari(dariHijriah(tahun + 1, 9, 1, koreksi));
    return { h, tahun, awal, akhir, batas };
  }, [hariIni, koreksi]);

  if (!p) return <View style={gaya.layar} />;

  const utang = hitungUtang(p, siklus, r.tahun, r.awal, r.akhir, r.batas);
  const catatanIni = p.catatan[hariIni];
  const larangan = laranganPada(hariIni, r.h);
  const sunnahIni = sunnahPada(hariIni, r.h);
  const bulanIni = hariIni.slice(0, 7);
  const jumlahBulan = Object.keys(p.catatan).filter((d) => d.startsWith(bulanIni)).length;
  const jumlahTahun = Object.keys(p.catatan).filter((d) => d.startsWith(hariIni.slice(0, 4))).length;

  const ubahManual = (a: AlasanUtang, d: number) =>
    ubahPuasa((s) => {
      const t = String(r.tahun);
      s.utang[t] = { ...s.utang[t], [a]: Math.max(0, (s.utang[t]?.[a] ?? 0) + d) };
    });

  const catat = (j: JenisPuasa | null) =>
    ubahPuasa((s) => {
      if (!j || s.catatan[hariIni]?.jenis === j) delete s.catatan[hariIni];
      else s.catatan[hariIni] = { jenis: j, sunnah: j === 'sunnah' ? sunnahIni.map((x) => x.id) : undefined };
    });

  const fidyah = hitungFidyah(utang.sisa);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      {/* Catat hari ini */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Puasa hari ini</Text>
        {larangan?.haram ? (
          <Text style={{ color: '#B91C1C', marginTop: 6 }}>{larangan.nama}: haram berpuasa.</Text>
        ) : (
          <>
            {sunnahIni.length > 0 && <Text style={[gaya.subjudul, { marginTop: 4 }]}>Hari ini: {sunnahIni.map((s) => s.nama).join(', ')}</Text>}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {JENIS.map((j) => {
                const aktif = catatanIni?.jenis === j.id;
                return (
                  <TouchableOpacity key={j.id} onPress={() => catat(j.id)} style={aktif ? gaya.tombol : gaya.tombolSekunder}>
                    <Text style={aktif ? gaya.tombolTeks : gaya.tombolSekunderTeks}>{j.nama}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}
        <Text style={[gaya.label, { marginTop: 10 }]}>
          Bulan ini {jumlahBulan} hari puasa tercatat · tahun ini {jumlahTahun} hari
        </Text>
      </View>

      {/* Utang Ramadhan */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Utang puasa Ramadhan {r.tahun} H</Text>
        <Text style={gaya.subjudul}>
          Ramadhan {fmt(r.awal)} – {fmt(r.akhir)}
        </Text>
        <View style={[gaya.baris, { marginTop: 12 }]}>
          <Angka label="Total utang" nilai={utang.total} />
          <Angka label="Sudah qadha" nilai={utang.diqadha} />
          <Angka label="Sisa" nilai={utang.sisa} tegas />
        </View>
        <View style={{ marginTop: 10 }}>
          <BarProgres nilai={utang.total ? utang.diqadha / utang.total : 0} tinggi={10} />
        </View>
        <Text style={[gaya.label, { marginTop: 8 }]}>
          Selesaikan sebelum Ramadhan berikutnya (perkiraan {fmt(r.batas)}). Aisyah biasa mengqadha di bulan Sya'ban (HR. Bukhari 1950).
        </Text>

        <View style={{ marginTop: 14, padding: 12, backgroundColor: '#FFF1F4', borderRadius: 12 }}>
          <Text style={{ fontWeight: '700', color: '#B42350' }}>🌸 Haid saat Ramadhan: {utang.haid} hari</Text>
          <Text style={{ color: '#B42350', fontSize: 12, marginTop: 2 }}>
            {siklus?.onboarding.selesai ? 'Dihitung otomatis dari catatan haid di menu Siklus.' : 'Aktifkan menu Siklus untuk menghitung otomatis.'}
          </Text>
        </View>

        <Text style={[gaya.label, { marginTop: 14 }]}>Utang karena alasan lain</Text>
        {ALASAN_MANUAL.map((a) => (
          <View key={a} style={[gaya.baris, { marginTop: 8 }]}>
            <Text style={{ flex: 1, color: warna.teks }}>{NAMA_ALASAN[a]}</Text>
            <TouchableOpacity onPress={() => ubahManual(a, -1)} style={tombolKecil}>
              <Text style={{ color: warna.utama, fontSize: 18 }}>−</Text>
            </TouchableOpacity>
            <Text style={{ width: 40, textAlign: 'center', fontWeight: '700', color: warna.teks }}>{utang.manual[a] ?? 0}</Text>
            <TouchableOpacity onPress={() => ubahManual(a, 1)} style={tombolKecil}>
              <Text style={{ color: warna.utama, fontSize: 18 }}>+</Text>
            </TouchableOpacity>
          </View>
        ))}
        <Text style={[gaya.label, { marginTop: 10 }]}>
          Tandai "Qadha" di bagian atas pada hari kamu mengganti puasa; sisa utang berkurang otomatis.
        </Text>
      </View>

      {utang.sisa > 0 && (
        <View style={[gaya.kartu, { backgroundColor: warna.peringatanLatar }]}>
          <Text style={{ fontWeight: '700', color: warna.peringatan }}>Bila sampai Ramadhan berikutnya belum diqadha tanpa uzur</Text>
          <Text style={{ color: warna.peringatan, marginTop: 4, lineHeight: 20 }}>
            Jumhur ulama mewajibkan qadha disertai fidyah per hari, dan bertaubat. Untuk {utang.sisa} hari: ±{fidyah.mudKg.toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg beras (1 mud/hari) atau ±
            {fidyah.setengahShaKg.toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg (½ sha'/hari, Ibnu Baz). Bila menunda karena uzur yang terus berlanjut, cukup qadha.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function Angka({ label, nilai, tegas }: { label: string; nilai: number; tegas?: boolean }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: tegas ? warna.utama : warna.teks }}>{nilai}</Text>
      <Text style={gaya.label}>{label}</Text>
    </View>
  );
}

const tombolKecil = { width: 34, height: 34, borderRadius: 17, backgroundColor: warna.utamaTerang, alignItems: 'center' as const, justifyContent: 'center' as const };
