import { Text, TouchableOpacity, View } from 'react-native';

import { gaya, warna } from '../../ui';
import { Alert } from '../alert';
import { bacaAkun, hapusToken, panggil } from './klien';
import { alamatAkun, jalankanSinkron, useStatusSinkron } from './gerbang';

const jam = (t: number) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

/** Akun yang sedang masuk + sinkron. Pengaturan akun lengkap ada di situs Pengembangan Diri (akun yang sama). */
export function KartuAkun() {
  const { username } = bacaAkun();
  const s = useStatusSinkron();
  const ket =
    s.keadaan === 'menyinkron' ? 'Menyinkron…' : s.keadaan === 'gagal' ? 'Sinkron terakhir gagal (mungkin sedang offline).' : s.terakhir ? `Terakhir sinkron pukul ${jam(s.terakhir)}.` : '';

  async function keluar() {
    try {
      await jalankanSinkron(false);
      await panggil('/akun/keluar', {});
    } catch {
      // tetap keluar di perangkat ini
    }
    hapusToken();
    location.replace(alamatAkun('/masuk'));
  }

  return (
    <View style={[gaya.kartu, { gap: 8 }]}>
      <Text style={gaya.judul}>Akun</Text>
      <Text style={{ fontSize: 18, fontWeight: '800', color: warna.teks }}>@{username}</Text>
      <Text style={gaya.subjudul}>
        Habit, siklus, puasa, hafalan, keuangan, dan pengaturan tersimpan aman di akunmu dan otomatis sama di semua perangkat. {ket}
      </Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} disabled={s.keadaan === 'menyinkron'} onPress={() => void jalankanSinkron(false)}>
          <Text style={gaya.tombolSekunderTeks}>🔄 Sinkron sekarang</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => location.assign(alamatAkun())}>
          <Text style={gaya.tombolSekunderTeks}>⚙️ Kelola akun</Text>
        </TouchableOpacity>
      </View>
      <Text style={[gaya.label, { lineHeight: 18 }]}>
        Kelola akun: ganti kata sandi, tautkan Telegram untuk pemulihan (opsional), kode pemulihan, keluar dari semua perangkat.
      </Text>
      <TouchableOpacity
        style={[gaya.tombolSekunder, { backgroundColor: warna.peringatanLatar }]}
        onPress={() =>
          Alert.alert('Keluar dari akun?', 'Data tetap tersimpan di akunmu. Untuk menghapus data dari perangkat orang lain, pakai "Kelola akun".', [
            { text: 'Batal', style: 'cancel' },
            { text: 'Keluar', style: 'destructive', onPress: keluar },
          ])
        }>
        <Text style={[gaya.tombolSekunderTeks, { color: warna.peringatan }]}>Keluar</Text>
      </TouchableOpacity>
    </View>
  );
}
