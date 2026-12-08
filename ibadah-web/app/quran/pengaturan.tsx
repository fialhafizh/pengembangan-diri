import { useCallback, useState } from 'react';
import { Linking, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Alert } from '../../src/web/alert';
import { useFocusEffect } from 'expo-router';

import { SURAH, URUTAN_SURAH } from '../../src/lib/quran/data';
import { ubahPengaturan, useHafalan, type Pengaturan } from '../../src/lib/quran/hafalan';
import { PILIHAN_KUOTA } from '../../src/lib/quran/rencana';
import { hapusUnduhanSurah, jumlahTerunduh, QARI, siapkanUnduhan, unduhSurah, usePemutar } from '../../src/lib/quran/audio';
import { gaya, warna } from '../../src/ui';

const TARGET = [
  { baris: 3, nama: '3 baris' },
  { baris: 7.5, nama: 'Setengah halaman' },
  { baris: 15, nama: '1 halaman (sesuai buku)' },
  { baris: 30, nama: '2 halaman (batas maksimal)' },
];

export default function PengaturanHafalan() {
  const s = useHafalan();
  const pemutar = usePemutar(s?.pengaturan.qari ?? 'husary-muallim');
  const [terunduh, setTerunduh] = useState<Record<number, number>>({});
  const [proses, setProses] = useState<string | null>(null);

  const qari = s?.pengaturan.qari ?? 'husary-muallim';

  const hitungUnduhan = useCallback(() => {
    siapkanUnduhan().then(() => {
      const r: Record<number, number> = {};
      for (const x of SURAH) r[x.no] = jumlahTerunduh(qari, x.no);
      setTerunduh(r);
    });
  }, [qari]);

  useFocusEffect(
    useCallback(() => {
      hitungUnduhan();
    }, [hitungUnduhan])
  );

  if (!s) return <View style={gaya.layar} />;
  const p = s.pengaturan;
  const set = (x: Partial<Pengaturan>) => ubahPengaturan(x);

  async function unduh(nomor: number[]) {
    try {
      for (const no of nomor) {
        const nama = SURAH.find((x) => x.no === no)?.latin;
        await unduhSurah(qari, no, (a, b) => setProses(`${nama} ${a}/${b}`));
        setTerunduh((t) => ({ ...t, [no]: jumlahTerunduh(qari, no) }));
      }
    } catch {
      Alert.alert('Unduhan gagal', 'Periksa koneksi internet lalu coba lagi. Bagian yang sudah terunduh tetap tersimpan.');
    } finally {
      setProses(null);
      hitungUnduhan();
    }
  }

  const totalAyat = SURAH.reduce((a, x) => a + x.jumlah, 0);
  const totalTerunduh = Object.values(terunduh).reduce((a, b) => a + b, 0);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Text style={[gaya.label, { marginLeft: 4 }]}>QARI</Text>
      <View style={gaya.kartu}>
        {QARI.map((q) => {
          const aktif = q.id === p.qari;
          return (
            <TouchableOpacity
              key={q.id}
              onPress={() => set({ qari: q.id })}
              style={[gaya.baris, { paddingVertical: 10, gap: 10, borderBottomWidth: 1, borderColor: warna.garis }]}>
              <Text style={{ fontSize: 18, color: aktif ? warna.utama : warna.garis }}>{aktif ? '◉' : '○'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: warna.teks }}>{q.nama}</Text>
                <Text style={gaya.label}>{q.catatan}</Text>
              </View>
              {aktif && (
                <TouchableOpacity
                  style={gaya.tombolSekunder}
                  onPress={() => (pemutar.info.aktif ? pemutar.berhenti() : pemutar.putar([{ s: 114, a: 1 }, { s: 114, a: 2 }]))}>
                  <Text style={gaya.tombolSekunderTeks}>{pemutar.info.aktif ? '■' : '▶ Contoh'}</Text>
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          );
        })}
        <Text style={[gaya.label, { marginTop: 8 }]}>Audio diputar dari internet. Unduh di bawah supaya bisa dipakai tanpa internet.</Text>
      </View>

      <Text style={[gaya.label, { marginLeft: 4, marginTop: 8 }]}>CARA MENGHAFAL</Text>
      <View style={[gaya.kartu, { gap: 14 }]}>
        <Opsi
          judul="Dengarkan qari sebelum membaca"
          nilai={p.dengar}
          pilihan={[0, 3, 5, 10].map((n) => ({ v: n, nama: n === 0 ? 'Tidak' : `${n}×` }))}
          onUbah={(v) => set({ dengar: v })}
        />
        <Opsi
          judul="Baca tiap potongan (buku: 20×)"
          nilai={p.baca}
          pilihan={[10, 15, 20].map((n) => ({ v: n, nama: `${n}×` }))}
          onUbah={(v) => set({ baca: v })}
        />
        <Opsi
          judul="Gabung dan sambung (buku: 10×)"
          nilai={p.gabung}
          pilihan={[5, 10].map((n) => ({ v: n, nama: `${n}×` }))}
          onUbah={(v) => set({ gabung: v })}
        />
        <Opsi
          judul="Hafalan baru per hari"
          nilai={p.targetBaris}
          pilihan={TARGET.map((t) => ({ v: t.baris, nama: t.nama }))}
          onUbah={(v) => set({ targetBaris: v })}
          kolom
        />
      </View>

      <Text style={[gaya.label, { marginLeft: 4, marginTop: 8 }]}>MURAJAAH HAFALAN LAMA</Text>
      <View style={gaya.kartu}>
        <Text style={[gaya.subjudul, { lineHeight: 20 }]}>
          Hafalan yang sudah lewat lima hari diulang bergiliran setiap hari. Jika hafalan Anda masih lebih sedikit dari batas ini,
          semuanya diulang setiap hari. Jika lebih banyak, dibagi bergiliran: hari ini mulai dari An-Nas, besok melanjutkan.
        </Text>
        <View style={{ marginTop: 10 }}>
          <Opsi
            judul="Batas per hari"
            nilai={p.kuota}
            pilihan={PILIHAN_KUOTA.map((k) => ({ v: k.id, nama: k.nama }))}
            onUbah={(v) => set({ kuota: v })}
            kolom
          />
        </View>
      </View>

      <Text style={[gaya.label, { marginLeft: 4, marginTop: 8 }]}>UNDUHAN AUDIO ({QARI.find((q) => q.id === qari)?.nama})</Text>
      <View style={gaya.kartu}>
        <View style={gaya.baris}>
          <Text style={gaya.subjudul}>
            {totalTerunduh} dari {totalAyat} ayat tersimpan
          </Text>
          {proses && <Text style={gaya.label}>Mengunduh {proses}…</Text>}
        </View>
        <TouchableOpacity
          disabled={!!proses}
          style={[gaya.tombol, { marginTop: 10, opacity: proses ? 0.5 : 1 }]}
          onPress={() => unduh(URUTAN_SURAH.map((x) => x.no).filter((no) => (terunduh[no] ?? 0) < (SURAH.find((x) => x.no === no)?.jumlah ?? 0)))}>
          <Text style={gaya.tombolTeks}>Unduh semua Juz 'Amma</Text>
        </TouchableOpacity>
        <Text style={[gaya.label, { marginTop: 6 }]}>Perkiraan 40–80 MB per qari. Sebaiknya memakai Wi-Fi.</Text>

        {URUTAN_SURAH.map((x) => {
          const n = terunduh[x.no] ?? 0;
          const lengkap = n >= x.jumlah;
          return (
            <View key={x.no} style={[gaya.baris, { paddingVertical: 10, borderTopWidth: 1, borderColor: warna.garis, gap: 8 }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, color: warna.teks }}>{x.latin}</Text>
                <Text style={gaya.label}>{lengkap ? '✓ Tersimpan' : n > 0 ? `${n}/${x.jumlah} ayat` : 'Belum diunduh'}</Text>
              </View>
              {n > 0 && (
                <TouchableOpacity
                  disabled={!!proses}
                  style={[gaya.tombolSekunder, { backgroundColor: warna.peringatanLatar }]}
                  onPress={async () => {
                    await hapusUnduhanSurah(qari, x.no);
                    hitungUnduhan();
                  }}>
                  <Text style={[gaya.tombolSekunderTeks, { color: warna.peringatan }]}>Hapus</Text>
                </TouchableOpacity>
              )}
              {!lengkap && (
                <TouchableOpacity disabled={!!proses} style={[gaya.tombolSekunder, { opacity: proses ? 0.5 : 1 }]} onPress={() => unduh([x.no])}>
                  <Text style={gaya.tombolSekunderTeks}>Unduh</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>

      <Text style={[gaya.label, { marginLeft: 4, marginTop: 8 }]}>SUMBER</Text>
      <View style={[gaya.kartu, { gap: 8 }]}>
        <TouchableOpacity onPress={() => Linking.openURL('https://tanzil.net')}>
          <Text style={{ fontWeight: '600', color: warna.utama }}>Tanzil Project (tanzil.net)</Text>
        </TouchableOpacity>
        <Text style={gaya.subjudul}>Teks Al-Qur'an Utsmani dan nomor halaman Mushaf Madinah. Lisensi CC BY 3.0, teks tidak diubah.</Text>
        <TouchableOpacity onPress={() => Linking.openURL('https://quran.kemenag.go.id')}>
          <Text style={{ fontWeight: '600', color: warna.utama }}>Kementerian Agama RI</Text>
        </TouchableOpacity>
        <Text style={gaya.subjudul}>Teks latin dan terjemahan bahasa Indonesia, lewat equran.id.</Text>
        <TouchableOpacity onPress={() => Linking.openURL('https://everyayah.com')}>
          <Text style={{ fontWeight: '600', color: warna.utama }}>EveryAyah</Text>
        </TouchableOpacity>
        <Text style={gaya.subjudul}>Audio per ayat.</Text>
      </View>
    </ScrollView>
  );
}

function Opsi<T extends string | number>({
  judul,
  nilai,
  pilihan,
  onUbah,
  kolom,
}: {
  judul: string;
  nilai: T;
  pilihan: { v: T; nama: string }[];
  onUbah: (v: T) => void;
  kolom?: boolean;
}) {
  return (
    <View>
      <Text style={gaya.label}>{judul}</Text>
      <View style={{ flexDirection: kolom ? 'column' : 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        {pilihan.map((o) => {
          const aktif = o.v === nilai;
          return (
            <TouchableOpacity
              key={String(o.v)}
              onPress={() => onUbah(o.v)}
              style={[aktif ? gaya.tombol : gaya.tombolSekunder, { paddingVertical: 8 }, kolom && { alignItems: 'flex-start' }]}>
              <Text style={aktif ? gaya.tombolTeks : gaya.tombolSekunderTeks}>{o.nama}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
