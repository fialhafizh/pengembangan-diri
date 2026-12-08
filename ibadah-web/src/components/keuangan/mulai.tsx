import { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { PILIHAN_DOMPET } from '../../lib/keuangan/bawaan';
import { mulaiKeuangan, useKeuangan } from '../../lib/keuangan/db';
import type { PengaturanKeuangan } from '../../lib/keuangan/tipe';
import { sha256 } from '../../web/unduh';
import { gaya, warna } from '../../ui';
import { Chip, IsianRupiah } from './ui';

// Layar pertama: pilih dompet yang dipakai sehari-hari dan isi saldonya sekarang.
export function MulaiKeuangan() {
  const [pilih, setPilih] = useState<string[]>(['Tunai']);
  const [saldo, setSaldo] = useState<Record<string, number>>({});
  const [proses, setProses] = useState(false);

  const ubah = (nama: string) => setPilih((p) => (p.includes(nama) ? p.filter((x) => x !== nama) : [...p, nama]));

  async function mulai() {
    setProses(true);
    await mulaiKeuangan(PILIHAN_DOMPET.filter((d) => pilih.includes(d.nama)).map((d) => ({ ...d, saldoAwal: saldo[d.nama] ?? 0 })));
  }

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      <View style={[gaya.kartu, { backgroundColor: '#134E4A', borderColor: '#134E4A' }]}>
        <Text style={{ fontSize: 13, color: '#99F6E4' }}>Selamat datang</Text>
        <Text style={{ fontSize: 24, fontWeight: '800', color: '#FFFFFF', marginTop: 4 }}>Catatan Keuangan</Text>
        <Text style={{ color: '#CCFBF1', marginTop: 6, lineHeight: 20 }}>
          Catat pemasukan dan pengeluaran sekecil apa pun dalam 3 ketukan, tahu uang keluar lewat dompet mana, dan lihat statistiknya. Semua tersimpan di HP ini saja.
        </Text>
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>1. Dompet apa saja yang dipakai?</Text>
        <Text style={gaya.subjudul}>Bisa ditambah atau diubah kapan saja.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {PILIHAN_DOMPET.map((d) => (
            <Chip key={d.nama} teks={`${d.ikon} ${d.nama}`} aktif={pilih.includes(d.nama)} onPress={() => ubah(d.nama)} />
          ))}
        </View>
      </View>

      {pilih.length > 0 && (
        <View style={[gaya.kartu, { gap: 12 }]}>
          <Text style={gaya.judul}>2. Saldo sekarang</Text>
          <Text style={gaya.subjudul}>Lihat saldo di aplikasi bank/e-wallet. Boleh dikosongkan dan diisi nanti lewat “Cocokkan saldo”.</Text>
          {PILIHAN_DOMPET.filter((d) => pilih.includes(d.nama)).map((d) => (
            <IsianRupiah key={d.nama} label={`${d.ikon} ${d.nama}`} nilai={saldo[d.nama] ?? 0} ubah={(n) => setSaldo((s) => ({ ...s, [d.nama]: n }))} />
          ))}
        </View>
      )}

      <TouchableOpacity style={[gaya.tombol, { opacity: pilih.length && !proses ? 1 : 0.5 }]} disabled={!pilih.length || proses} onPress={mulai}>
        <Text style={gaya.tombolTeks}>Mulai mencatat</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// Kunci layar keuangan dengan PIN (versi web). Terbuka sekali per sesi (sampai halaman dimuat ulang).
// Catatan: PIN mencegah orang lain membuka menu ini di perangkatmu, bukan enkripsi data.
let terbukaSesi = false;
export const sudahTerbuka = () => terbukaSesi;

export const hashPin = (garam: string, pin: string) => sha256(`${garam}:${pin}`);

export async function cocokPin(pin: string, cfg: PengaturanKeuangan['pin']): Promise<boolean> {
  if (!cfg) return true;
  const ok = (await hashPin(cfg.garam, pin)) === cfg.hash;
  if (ok) terbukaSesi = true;
  return ok;
}

export function LayarKunci({ onBuka }: { onBuka: () => void }) {
  const data = useKeuangan();
  const [pin, setPin] = useState('');
  const [gagal, setGagal] = useState(false);
  async function coba() {
    if (await cocokPin(pin, data?.pengaturan.pin)) onBuka();
    else { setGagal(true); setPin(''); }
  }
  return (
    <View style={[gaya.layar, { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 }]}>
      <Text style={{ fontSize: 48 }}>🔒</Text>
      <Text style={gaya.judul}>Catatan Keuangan terkunci</Text>
      <Text style={[gaya.subjudul, { textAlign: 'center' }]}>{gagal ? 'PIN salah. Coba lagi.' : 'Masukkan PIN Catatan Keuangan.'}</Text>
      <TextInput
        value={pin}
        onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 8))}
        onSubmitEditing={coba}
        secureTextEntry
        keyboardType="number-pad"
        autoFocus
        accessibilityLabel="PIN"
        placeholder="••••"
        style={{ alignSelf: 'stretch', maxWidth: 260, textAlign: 'center', fontSize: 24, letterSpacing: 8, borderWidth: 1, borderColor: warna.garis, borderRadius: 12, padding: 12, backgroundColor: warna.kartu, color: warna.teks }}
      />
      <TouchableOpacity style={[gaya.tombol, { alignSelf: 'stretch', maxWidth: 260, opacity: pin.length >= 4 ? 1 : 0.5 }]} disabled={pin.length < 4} onPress={coba}>
        <Text style={gaya.tombolTeks}>Buka kunci</Text>
      </TouchableOpacity>
      <Text style={[gaya.label, { color: warna.teksLemah, textAlign: 'center' }]}>Lupa PIN? Hapus data situs di pengaturan browser (data keuangan ikut terhapus), lalu pulihkan dari cadangan.</Text>
    </View>
  );
}
