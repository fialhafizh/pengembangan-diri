import { useState } from 'react';
import { Switch, Text, TouchableOpacity, View } from 'react-native';

import { gaya, warna } from '../../ui';
import { jadwalkanPengingat } from '../../lib/notifikasi';
import { aktifkanPush, keadaanPush, matikanPush, ubahAturPush, usePush } from '../push';

const BARIS: [keyof ReturnType<typeof usePush> & ('shalat' | 'sebelum' | 'jumat' | 'pelita' | 'kalender'), string][] = [
  ['shalat', 'Waktu shalat wajib'],
  ['sebelum', '15 menit sebelum shalat'],
  ['jumat', 'Hari Jumat (Kamis Maghrib, pagi, sebelum Dzuhur, menjelang Maghrib)'],
  ['pelita', 'Pelita pagi (sunnah kecil hari ini)'],
  ['kalender', 'H-1 hari besar Kalender Ibadah (Ramadhan, Idul Fitri/Adha, 10 malam terakhir, Tasyriq)'],
];

/** Notifikasi langsung dari situs, tanpa Telegram. Per perangkat. */
export function KartuPush() {
  const s = usePush();
  const keadaan = keadaanPush();
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);

  async function nyalakan() {
    setSibuk(true);
    setPesan(null);
    try {
      const g = await aktifkanPush();
      if (g) setPesan(g);
      else {
        await jadwalkanPengingat();
        setPesan('Notifikasi aktif di perangkat ini. ✅');
      }
    } catch {
      setPesan('Gagal mengaktifkan. Periksa koneksi lalu coba lagi.');
    } finally {
      setSibuk(false);
    }
  }

  return (
    <View style={[gaya.kartu, { gap: 10 }]}>
      <Text style={gaya.judul}>🔔 Notifikasi di perangkat ini</Text>
      <Text style={gaya.subjudul}>Pengingat shalat, habit, puasa, Jumat, dan Pelita langsung dari situs, tanpa Telegram. Pengingat siklus & keuangan tidak dikirim lewat notifikasi web.</Text>
      {keadaan === 'perlu-pasang-ios' && (
        <View style={gaya.peringatan}>
          <Text style={gaya.peringatanTeks}>
            iPhone/iPad: buka situs ini di Safari → tombol Bagikan (kotak dengan panah) → “Tambahkan ke Layar Utama”. Buka dari ikon di Layar Utama, lalu kembali ke sini untuk menyalakan notifikasi. Butuh iOS 16.4 atau lebih baru.
          </Text>
        </View>
      )}
      {keadaan === 'tidak-didukung' && <Text style={gaya.subjudul}>Peramban ini belum mendukung notifikasi web. Coba Chrome, Edge, Firefox, atau Safari terbaru — atau pakai pengingat Telegram.</Text>}
      {keadaan === 'diblokir' && <Text style={[gaya.subjudul, { color: warna.peringatan }]}>Notifikasi diblokir untuk situs ini. Izinkan lewat ikon gembok di bilah alamat peramban, lalu muat ulang.</Text>}
      {keadaan === 'didukung' && !s.id && (
        <TouchableOpacity style={gaya.tombol} disabled={sibuk} onPress={nyalakan}>
          <Text style={gaya.tombolTeks}>{sibuk ? 'Menyalakan…' : 'Nyalakan notifikasi'}</Text>
        </TouchableOpacity>
      )}
      {s.id && (
        <>
          {BARIS.map(([k, label]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ flex: 1, color: warna.teks }}>{label}</Text>
              <Switch value={s[k] !== false} onValueChange={(v) => { ubahAturPush({ [k]: v }); void jadwalkanPengingat(); }} />
            </View>
          ))}
          <TouchableOpacity style={gaya.tombolSekunder} onPress={() => void matikanPush().then(() => setPesan('Notifikasi dimatikan di perangkat ini.'))}>
            <Text style={gaya.tombolSekunderTeks}>Matikan notifikasi di perangkat ini</Text>
          </TouchableOpacity>
        </>
      )}
      {pesan && <Text style={{ color: warna.utama }}>{pesan}</Text>}
    </View>
  );
}
