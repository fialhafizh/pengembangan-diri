import { Switch, Text, TouchableOpacity, View, ScrollView } from 'react-native';

import { formatHijriah, keHijriah } from '../../src/lib/hijriah';
import { SUNNAH, ubahPuasa, usePuasa, type PengaturanPuasa } from '../../src/lib/puasa';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { gaya, warna } from '../../src/ui';

const JAM = ['19:30', '20:30', '21:30', '22:00'];

export default function PengaturanPuasa() {
  const p = usePuasa();
  if (!p) return <View style={gaya.layar} />;
  const s = p.pengaturan;

  async function set(x: Partial<PengaturanPuasa>) {
    await ubahPuasa((y) => {
      y.pengaturan = { ...y.pengaturan, ...x };
    });
    jadwalkanPengingat();
  }

  const denganNotif = SUNNAH.filter((x) => x.notif);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Pengingat puasa sunnah</Text>
        <Text style={gaya.subjudul}>Dikirim malam sebelumnya, lengkap dengan dalil dan keutamaannya. Tidak dikirim pada hari terlarang berpuasa.</Text>
        {denganNotif.map((x) => (
          <View key={x.id} style={[gaya.baris, { marginTop: 10 }]}>
            <Text style={{ flex: 1, color: warna.teks, fontSize: 15 }}>
              {x.ikon} {x.nama}
            </Text>
            <Switch
              value={!!s.pengingat[x.id]}
              onValueChange={(v) => set({ pengingat: { ...s.pengingat, [x.id]: v } })}
              trackColor={{ true: warna.utama, false: '#DDD' }}
            />
          </View>
        ))}
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Jam pengingat</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {JAM.map((j) => (
            <TouchableOpacity key={j} onPress={() => set({ jam: j })} style={s.jam === j ? gaya.tombol : gaya.tombolSekunder}>
              <Text style={s.jam === j ? gaya.tombolTeks : gaya.tombolSekunderTeks}>{j}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={[gaya.baris, { marginTop: 14 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: warna.teks, fontWeight: '600' }}>Pengingat sahur puasa sunnah</Text>
            <Text style={gaya.label}>45 menit sebelum Subuh</Text>
          </View>
          <Switch value={s.sahur} onValueChange={(v) => set({ sahur: v })} trackColor={{ true: warna.utama, false: '#DDD' }} />
        </View>
        <View style={[gaya.baris, { marginTop: 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: warna.teks, fontWeight: '600' }}>Pengingat sahur Ramadhan</Text>
            <Text style={gaya.label}>Setiap hari di bulan Ramadhan</Text>
          </View>
          <Switch value={s.sahurRamadhan} onValueChange={(v) => set({ sahurRamadhan: v })} trackColor={{ true: warna.utama, false: '#DDD' }} />
        </View>
        <View style={[gaya.baris, { marginTop: 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: warna.teks, fontWeight: '600' }}>Malam ganjil 10 terakhir Ramadhan</Text>
            <Text style={gaya.label}>Pengingat mencari Lailatul Qadar beserta doanya</Text>
          </View>
          <Switch value={s.lailatulQadar} onValueChange={(v) => set({ lailatulQadar: v })} trackColor={{ true: warna.utama, false: '#DDD' }} />
        </View>
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Koreksi tanggal hijriah</Text>
        <Text style={gaya.subjudul}>
          Bila pemerintah menetapkan awal bulan berbeda dari hisab, geser di sini. Contoh: hisab menyebut 1 Ramadhan hari Kamis tetapi sidang isbat menetapkan Rabu, pilih −1.
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          {[-2, -1, 0, 1, 2].map((k) => (
            <TouchableOpacity key={k} onPress={() => set({ koreksiHijriah: k })} style={[s.koreksiHijriah === k ? gaya.tombol : gaya.tombolSekunder, { flex: 1 }]}>
              <Text style={s.koreksiHijriah === k ? gaya.tombolTeks : gaya.tombolSekunderTeks}>{k > 0 ? `+${k}` : k}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={[gaya.label, { marginTop: 8 }]}>Hari ini: {formatHijriah(keHijriah(new Date(), s.koreksiHijriah))}</Text>
      </View>
    </ScrollView>
  );
}
