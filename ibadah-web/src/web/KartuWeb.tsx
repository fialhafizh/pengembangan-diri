import { useState } from 'react';
import { Linking, Text, TouchableOpacity, View } from 'react-native';

import { Saklar } from '../components/keuangan/pemilih';
import { jadwalkanPengingat } from '../lib/notifikasi';
import { gaya, warna } from '../ui';
import { Alert } from './alert';
import { buatCadangan, pulihkanCadangan } from './cadangan';
import { telegramSiap } from './konfigurasi';
import { aturIzin, cekTerhubung, putuskan, tautanHubung, ujiTelegram, useTelegram } from './telegram';
import { pilihBerkasTeks, unduhBerkas } from './unduh';

const jam = (t: number) => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Pengingat lewat bot Telegram: hubungkan, pilih yang dikirim, uji, putuskan. */
export function KartuTelegram() {
  const tg = useTelegram();
  const [menunggu, setMenunggu] = useState(false);

  if (!telegramSiap()) {
    return (
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Pengingat Telegram</Text>
        <Text style={gaya.subjudul}>Belum diaktifkan oleh pengelola situs. Semua fitur lain tetap bisa dipakai.</Text>
      </View>
    );
  }

  async function hubungkan() {
    await Linking.openURL(tautanHubung());
    setMenunggu(true);
  }

  async function periksa() {
    try {
      if (await cekTerhubung()) {
        setMenunggu(false);
        await jadwalkanPengingat();
        Alert.alert('Terhubung ✅', 'Pengingat akan dikirim ke Telegram-mu.');
      } else Alert.alert('Belum terhubung', 'Di Telegram, tekan tombol "Mulai" (Start) pada bot, lalu kembali ke sini.');
    } catch {
      Alert.alert('Gagal memeriksa', 'Periksa koneksi internet lalu coba lagi.');
    }
  }

  return (
    <View style={[gaya.kartu, { gap: 8 }]}>
      <Text style={gaya.judul}>Pengingat Telegram</Text>
      <Text style={gaya.subjudul}>
        Waktu shalat sunnah, dzikir, minum air, puasa sunnah, dan pengingat lain dikirim sebagai pesan dari bot, walau situs sedang tertutup.
      </Text>

      {tg.terhubung ? (
        <>
          <Text style={{ color: '#15803D', fontWeight: '700' }}>✅ Terhubung{tg.terkirimPada ? ` · jadwal terkirim ${jam(tg.terkirimPada)}` : ''}</Text>
          {tg.galat ? <Text style={{ color: '#B91C1C', fontSize: 13 }}>{tg.galat}</Text> : null}
          <Saklar judul="Sertakan pengingat Siklus" ket="Catat harian & perkiraan haid. Mati = tidak dikirim ke server." nilai={tg.izin.siklus} ubah={(v) => { aturIzin({ siklus: v }); jadwalkanPengingat(); }} />
          <Saklar judul="Sertakan pengingat Keuangan" ket="“Sudah dicatat?” & cocokkan saldo. Tanpa angka saldo." nilai={tg.izin.keuangan} ubah={(v) => { aturIzin({ keuangan: v }); jadwalkanPengingat(); }} />
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => ujiTelegram().then(() => Alert.alert('Terkirim', 'Cek pesan dari bot di Telegram.')).catch(() => Alert.alert('Gagal', 'Pesan uji tidak terkirim. Coba lagi nanti.'))}>
              <Text style={gaya.tombolSekunderTeks}>Kirim pesan uji</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[gaya.tombolSekunder, { flex: 1, backgroundColor: warna.peringatanLatar }]}
              onPress={() =>
                Alert.alert('Putuskan Telegram?', 'Jadwal pengingat perangkat ini dihapus dari server dan bot berhenti mengirim pesan.', [
                  { text: 'Batal', style: 'cancel' },
                  { text: 'Putuskan', style: 'destructive', onPress: putuskan },
                ])
              }>
              <Text style={[gaya.tombolSekunderTeks, { color: warna.peringatan }]}>Putuskan</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          <TouchableOpacity style={gaya.tombol} onPress={hubungkan}>
            <Text style={gaya.tombolTeks}>Hubungkan Telegram</Text>
          </TouchableOpacity>
          {menunggu && (
            <TouchableOpacity style={gaya.tombolSekunder} onPress={periksa}>
              <Text style={gaya.tombolSekunderTeks}>Sudah tekan “Mulai” di bot? Periksa</Text>
            </TouchableOpacity>
          )}
        </>
      )}

      <Text style={[gaya.label, { lineHeight: 18 }]}>
        Privasi: setelah terhubung, checklist habit dan catatan keuangan disinkronkan dengan bot supaya bisa dicentang, dicatat, dan dilihat grafiknya langsung dari Telegram. Di server bot data itu disimpan terenkripsi dengan kunci khusus per pengguna, dan bisa dihapus kapan saja dengan /hapusdata. Lokasi dan data siklus tidak dikirim. Pesan Telegram sendiri tidak terenkripsi ujung-ke-ujung. Tiap perangkat menghubungkan sendiri.
      </Text>
    </View>
  );
}

/** Unduh dan pulihkan cadangan semua data. */
export function KartuCadangan() {
  async function unduh() {
    const tgl = new Date().toISOString().slice(0, 10);
    unduhBerkas(`cadangan-ibadah-produktif-${tgl}.json`, await buatCadangan(), 'application/json');
  }
  async function pulihkan() {
    const teks = await pilihBerkasTeks();
    if (!teks) return;
    Alert.alert('Pulihkan cadangan?', 'Data di perangkat ini diganti dengan isi cadangan. Halaman akan dimuat ulang.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Pulihkan',
        style: 'destructive',
        onPress: async () => {
          try {
            await pulihkanCadangan(teks);
            location.reload();
          } catch (e) {
            Alert.alert('Gagal memulihkan', (e as Error).message);
          }
        },
      },
    ]);
  }
  return (
    <View style={[gaya.kartu, { gap: 8 }]}>
      <Text style={gaya.judul}>Cadangan data</Text>
      <Text style={gaya.subjudul}>
        Semua data tersimpan di browser perangkat ini. Unduh cadangan secara berkala, karena data hilang bila riwayat/data situs browser dihapus. Cadangan juga dipakai untuk pindah ke HP atau laptop lain.
      </Text>
      <TouchableOpacity style={gaya.tombolSekunder} onPress={unduh}>
        <Text style={gaya.tombolSekunderTeks}>💾 Unduh cadangan semua data</Text>
      </TouchableOpacity>
      <TouchableOpacity style={gaya.tombolSekunder} onPress={pulihkan}>
        <Text style={gaya.tombolSekunderTeks}>📂 Pulihkan dari berkas cadangan</Text>
      </TouchableOpacity>
    </View>
  );
}
