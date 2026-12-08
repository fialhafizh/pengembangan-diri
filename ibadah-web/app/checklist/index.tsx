import { useCallback, useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';

import { ambilLokasi, ambilMetode } from '../../src/lib/storage';
import { METODE_DEFAULT, type Lokasi, type MethodId } from '../../src/lib/prayer';
import { hariUzur } from '../../src/lib/siklus/uzur';
import {
  ambilItem,
  itemUzur,
  ambilLog,
  kunciHari,
  selesai as sudahSelesai,
  simpanNilai,
  statusJendela,
  type Item,
  type Log,
  type Nilai,
  type StatusJendela,
} from '../../src/lib/checklist';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { geserHari, tanggalDari } from '../../src/lib/statistik';
import { BarProgres } from '../../src/components/bar-progres';
import { gaya, warna } from '../../src/ui';

const jam = (d: Date) => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });

const LABEL_STATUS: Record<StatusJendela['tipe'], string> = {
  tanpa: '',
  aktif: 'Sedang berlaku',
  belum: 'Belum dibuka',
  lewat: 'Lewat jendela',
};

export default function ChecklistHari() {
  const router = useRouter();
  const param = useLocalSearchParams<{ tanggal?: string }>();
  const [items, setItems] = useState<Item[]>([]);
  const [log, setLog] = useState<Log>({});
  const [lokasi, setLokasi] = useState<Lokasi | null>(null);
  const [metode, setMetode] = useState<MethodId>(METODE_DEFAULT);
  const [sekarang, setSekarang] = useState(new Date());
  const [uzur, setUzur] = useState<Set<string>>(new Set());

  const hariIni = kunciHari(sekarang);
  // Hari yang sedang dilihat. Bisa digeser ke hari-hari sebelumnya untuk melihat atau melengkapi.
  // null = ikut hari ini, supaya tetap reset otomatis jam 00.00 walau layar dibiarkan terbuka.
  const [hariDipilih, setHariDipilih] = useState<string | null>(param.tanggal ?? null);
  const hari = !hariDipilih || hariDipilih >= hariIni ? hariIni : hariDipilih;
  const lihatHariIni = hari === hariIni;
  const nilaiHari = log[hari] ?? {};

  const muat = useCallback(async () => {
    setItems(await ambilItem());
    setLog(await ambilLog());
    setLokasi(await ambilLokasi());
    setMetode((await ambilMetode()) ?? METODE_DEFAULT);
    setUzur(await hariUzur());
  }, []);

  useFocusEffect(
    useCallback(() => {
      muat();
    }, [muat])
  );

  // Tombol "✅ Sudah" di Telegram diterapkan saat situs kembali dibuka: muat ulang daftar.
  useEffect(() => {
    window.addEventListener('checklist-berubah', muat);
    return () => window.removeEventListener('checklist-berubah', muat);
  }, [muat]);

  // Perbarui status jendela setiap menit.
  useEffect(() => {
    const t = setInterval(() => setSekarang(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  async function ubah(item: Item, nilai: Nilai) {
    const next = await simpanNilai(hari, item.id, nilai);
    setLog(next);
    jadwalkanPengingat();
  }

  // Hari haid (bila fitur uzur aktif): item shalat gugur dan tidak dihitung
  const hariUzurIni = uzur.has(hari);
  const wajib = hariUzurIni ? items.filter((it) => !itemUzur(it)) : items;
  const jumlahSelesai = wajib.filter((it) => sudahSelesai(it, nilaiHari[it.id])).length;
  const persen = wajib.length ? Math.round((jumlahSelesai / wajib.length) * 100) : 0;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={gaya.kartu}>
        <View style={gaya.baris}>
          <TouchableOpacity style={gaya.tombolSekunder} onPress={() => setHariDipilih(geserHari(hari, -1))}>
            <Text style={gaya.tombolSekunderTeks}>‹</Text>
          </TouchableOpacity>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={gaya.label}>{lihatHariIni ? 'Hari ini' : 'Riwayat'}</Text>
            <Text style={{ fontSize: 15, fontWeight: '600', color: warna.teks }}>
              {tanggalDari(hari).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
            </Text>
          </View>
          <TouchableOpacity
            style={[gaya.tombolSekunder, lihatHariIni && { opacity: 0.3 }]}
            disabled={lihatHariIni}
            onPress={() => setHariDipilih(geserHari(hari, 1))}>
            <Text style={gaya.tombolSekunderTeks}>›</Text>
          </TouchableOpacity>
        </View>
        <View style={[gaya.baris, { marginTop: 12 }]}>
          <Text style={gaya.judul}>
            {jumlahSelesai} dari {wajib.length} selesai
          </Text>
          <Text style={{ fontSize: 20, fontWeight: '700', color: warna.utama }}>{persen}%</Text>
        </View>
        <View style={{ marginTop: 8 }}>
          <BarProgres nilai={persen / 100} tinggi={10} />
        </View>
        <View style={[gaya.baris, { marginTop: 12, gap: 8 }]}>
          <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => router.push('/checklist/statistik')}>
            <Text style={gaya.tombolSekunderTeks}>📊 Statistik & Capaian</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => router.push('/checklist/bulanan')}>
            <Text style={gaya.tombolSekunderTeks}>🏆 Laporan Bulanan</Text>
          </TouchableOpacity>
          {!lihatHariIni && (
            <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => setHariDipilih(null)}>
              <Text style={gaya.tombolSekunderTeks}>Ke hari ini</Text>
            </TouchableOpacity>
          )}
        </View>
        {!lihatHariIni && (
          <Text style={[gaya.label, { marginTop: 8 }]}>Anda sedang melihat hari yang sudah lewat. Perubahan tetap disimpan untuk tanggal ini.</Text>
        )}
        {!lokasi && lihatHariIni && (
          <View style={[gaya.peringatan, { marginTop: 10 }]}>
            <Text style={gaya.peringatanTeks}>
              Pilih lokasi di menu Jadwal Shalat supaya jendela waktu shalat bisa dihitung.
            </Text>
          </View>
        )}
      </View>

      {hariUzurIni && (
        <View style={[gaya.kartu, { backgroundColor: '#FFE3EC', borderColor: '#F2577E' }]}>
          <Text style={{ color: '#B42350', fontWeight: '700' }}>🌸 Hari haid</Text>
          <Text style={{ color: '#B42350', marginTop: 2, lineHeight: 19 }}>
            Shalat ditandai uzur dan tidak dihitung. "Kami diperintahkan mengqadha puasa dan tidak diperintahkan mengqadha shalat." (HR. Muslim 335c)
          </Text>
        </View>
      )}

      {items.map((it) => {
        if (hariUzurIni && itemUzur(it)) {
          return (
            <View key={it.id} style={[gaya.kartu, gaya.baris, { opacity: 0.6, paddingVertical: 10 }]}>
              <Text style={[gaya.judul, { fontSize: 15, flex: 1 }]}>{it.judul}</Text>
              <Text style={{ color: '#B42350', fontWeight: '600' }}>Uzur haid</Text>
            </View>
          );
        }
        const nilai = nilaiHari[it.id];
        const sudah = sudahSelesai(it, nilai);
        // Jendela waktu hanya relevan untuk hari ini
        const status: StatusJendela = lihatHariIni ? statusJendela(it, lokasi, metode, sekarang) : { tipe: 'tanpa' };
        const keterangan =
          status.tipe === 'tanpa'
            ? null
            : `${LABEL_STATUS[status.tipe]} · ${jam(status.mulai)} sampai ${jam(status.selesai)}`;
        const terlewat = status.tipe === 'lewat' && !sudah;

        return (
          <View key={it.id} style={[gaya.kartu, terlewat && { borderColor: warna.peringatan }]}>
            <View style={gaya.baris}>
              <Text style={[gaya.judul, { fontSize: 16, flex: 1 }]}>{it.judul}</Text>
              {sudah && <Text style={{ color: warna.utama, fontWeight: '700' }}>✓</Text>}
            </View>
            {keterangan && (
              <Text style={[gaya.label, terlewat && { color: warna.peringatan }, { marginTop: 2 }]}>{keterangan}</Text>
            )}

            <View style={{ marginTop: 10 }}>
              {it.jenis === 'centang' && (
                <TouchableOpacity
                  style={sudah ? gaya.tombol : gaya.tombolSekunder}
                  onPress={() => ubah(it, !sudah)}>
                  <Text style={sudah ? gaya.tombolTeks : gaya.tombolSekunderTeks}>
                    {sudah ? 'Sudah dikerjakan' : 'Tandai selesai'}
                  </Text>
                </TouchableOpacity>
              )}

              {it.jenis === 'hitung' && (
                <HitungInput
                  item={it}
                  nilai={typeof nilai === 'number' ? nilai : 0}
                  onUbah={(n) => ubah(it, n)}
                />
              )}

              {it.jenis === 'rakaat' && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {(it.pilihan ?? []).map((r) => {
                    const aktif = nilai === r;
                    return (
                      <TouchableOpacity
                        key={r}
                        style={aktif ? gaya.tombol : gaya.tombolSekunder}
                        onPress={() => ubah(it, aktif ? 0 : r)}>
                        <Text style={aktif ? gaya.tombolTeks : gaya.tombolSekunderTeks}>{r} rakaat</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        );
      })}

      <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.push('/checklist/kelola')}>
        <Text style={gaya.tombolSekunderTeks}>Kelola daftar checklist</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function HitungInput({ item, nilai, onUbah }: { item: Item; nilai: number; onUbah: (n: number) => void }) {
  const target = item.target ?? 0;
  const langkah = item.langkah ?? 1;
  const [teks, setTeks] = useState(String(nilai));

  useEffect(() => setTeks(String(nilai)), [nilai]);

  return (
    <View style={{ gap: 8 }}>
      <View style={gaya.baris}>
        <TouchableOpacity style={gaya.tombolSekunder} onPress={() => onUbah(Math.max(0, nilai - langkah))}>
          <Text style={gaya.tombolSekunderTeks}>−{langkah}</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <TextInput
            value={teks}
            onChangeText={setTeks}
            onEndEditing={() => {
              const n = Math.max(0, Math.round(Number(teks.replace(',', '.')) || 0));
              onUbah(n);
            }}
            keyboardType="number-pad"
            style={{ fontSize: 22, fontWeight: '700', color: warna.teks, textAlign: 'center', minWidth: 90, padding: 0 }}
          />
          <Text style={gaya.label}>dari {target} {item.satuan}</Text>
        </View>
        <TouchableOpacity style={gaya.tombol} onPress={() => onUbah(nilai + langkah)}>
          <Text style={gaya.tombolTeks}>+{langkah}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
