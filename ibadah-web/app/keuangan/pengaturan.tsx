import { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

import { aturPengaturan, hapusSemuaKeuangan, useKeuangan } from '../../src/lib/keuangan/db';
import { keHari } from '../../src/lib/keuangan/format';
import { keCsv } from '../../src/lib/keuangan/rencana';
import { Chip } from '../../src/components/keuangan/ui';
import { Saklar } from '../../src/components/keuangan/pemilih';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { gaya, warna } from '../../src/ui';
import { Alert } from '../../src/web/alert';
import { hashPin } from '../../src/components/keuangan/mulai';
import { acak, unduhBerkas } from '../../src/web/unduh';

// Pengaturan Catatan Keuangan: kelola data, pengingat, kunci PIN, ekspor & cadangan, hapus semua.
export default function PengaturanKeuangan() {
  const router = useRouter();
  const data = useKeuangan();
  const [aturPin, setAturPin] = useState(false);
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  if (!data) return <View style={gaya.layar} />;
  const p = data.pengaturan;

  async function ubahKunci(v: boolean) {
    if (v) setAturPin(true);
    else await aturPengaturan({ kunci: false, pin: null });
  }

  async function simpanPin() {
    if (pin1.length < 4 || pin1 !== pin2) {
      Alert.alert('PIN belum cocok', 'PIN minimal 4 angka dan kedua isian harus sama.');
      return;
    }
    const garam = acak();
    await aturPengaturan({ kunci: true, pin: { garam, hash: await hashPin(garam, pin1) } });
    setAturPin(false);
    setPin1('');
    setPin2('');
  }

  const bagikan = (nama: string, isi: string) => unduhBerkas(nama, isi, nama.endsWith('.csv') ? 'text/csv' : 'application/json');

  const namaDompet = (id: string | null) => data.dompet.find((d) => d.id === id)?.nama ?? '';
  const namaKategori = (id: string | null) => data.kategori.find((k) => k.id === id)?.nama ?? '';
  const pengingat = async (ubah: Parameters<typeof aturPengaturan>[0]) => {
    await aturPengaturan(ubah);
    jadwalkanPengingat();
  };

  const Menu = ({ ikon, judul, ket, rute }: { ikon: string; judul: string; ket: string; rute: string }) => (
    <TouchableOpacity onPress={() => router.push(rute as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderColor: warna.garis }}>
      <Text style={{ fontSize: 22 }}>{ikon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: warna.teks }}>{judul}</Text>
        <Text style={{ fontSize: 12, color: warna.teksLemah }}>{ket}</Text>
      </View>
      <Text style={{ color: warna.utama, fontSize: 18 }}>›</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={gaya.kartu}>
        <Text style={[gaya.label, { marginBottom: 4 }]}>DATA</Text>
        <Menu ikon="👛" judul="Dompet & cocokkan saldo" ket={`${data.dompet.filter((d) => !d.arsip).length} dompet aktif`} rute="/keuangan/dompet" />
        <Menu ikon="🏷️" judul="Kategori & label" ket="Tambah, ubah ikon/warna, sub-kategori, urutan" rute="/keuangan/kategori" />
        <Menu ikon="🎯" judul="Anggaran" ket={`${data.anggaran.length} anggaran · bulan mulai tgl ${p.awalBulan}`} rute="/keuangan/anggaran" />
        <Menu ikon="⚡" judul="Favorit & transaksi rutin" ket={`${data.templat.length} templat`} rute="/keuangan/templat" />
      </View>

      <View style={[gaya.kartu, { gap: 6 }]}>
        <Text style={gaya.label}>PENGINGAT</Text>
        <Text style={{ fontSize: 15, fontWeight: '600', color: warna.teks }}>Pengingat harian “sudah dicatat?”</Text>
        <Text style={{ fontSize: 12, color: warna.teksLemah }}>Hanya muncul bila hari itu belum ada transaksi.</Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
          {[null, '12:30', '19:00', '21:00', '22:00'].map((j) => <Chip key={j ?? 'mati'} kecil teks={j ?? 'Mati'} aktif={p.pengingatHarian === j} onPress={() => pengingat({ pengingatHarian: j })} />)}
        </View>
        <Saklar judul="Pengingat mingguan cocokkan saldo" ket="Setiap Minggu 19.00, agar catatan selalu sama dengan saldo asli" nilai={p.pengingatCocok} ubah={(v) => pengingat({ pengingatCocok: v })} />
      </View>

      <View style={[gaya.kartu, { gap: 6 }]}>
        <Text style={gaya.label}>PRIVASI</Text>
        <Saklar judul="Kunci dengan PIN" ket="Diminta setiap membuka Catatan Keuangan (sekali per kunjungan)" nilai={p.kunci || aturPin} ubah={ubahKunci} />
        {aturPin && (
          <View style={{ gap: 8, paddingVertical: 4 }}>
            {[['PIN baru (4–8 angka)', pin1, setPin1], ['Ulangi PIN', pin2, setPin2]].map(([label, nilai, ubah]) => (
              <TextInput key={label as string} value={nilai as string} onChangeText={(t) => (ubah as (x: string) => void)(t.replace(/\D/g, '').slice(0, 8))} secureTextEntry keyboardType="number-pad"
                placeholder={label as string} accessibilityLabel={label as string}
                style={{ borderWidth: 1, borderColor: warna.garis, borderRadius: 10, padding: 10, fontSize: 16, color: warna.teks, backgroundColor: warna.kartu }} />
            ))}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={[gaya.tombol, { flex: 1 }]} onPress={simpanPin}><Text style={gaya.tombolTeks}>Simpan PIN</Text></TouchableOpacity>
              <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1, justifyContent: 'center' }]} onPress={() => { setAturPin(false); setPin1(''); setPin2(''); }}><Text style={gaya.tombolSekunderTeks}>Batal</Text></TouchableOpacity>
            </View>
            <Text style={{ fontSize: 12, color: warna.teksLemah }}>PIN mencegah orang lain membuka menu ini di perangkatmu. Simpan PIN baik-baik: bila lupa, data keuangan harus dipulihkan dari cadangan.</Text>
          </View>
        )}
        <Saklar judul="Sembunyikan angka di beranda" ket="Saldo tampil sebagai Rp•••• (ketuk “Tampilkan” untuk melihat)" nilai={p.sembunyikan} ubah={(v) => aturPengaturan({ sembunyikan: v })} />
      </View>

      <View style={[gaya.kartu, { gap: 10 }]}>
        <Text style={gaya.label}>EKSPOR & CADANGAN</Text>
        <Text style={gaya.subjudul}>{data.transaksi.length} transaksi tersimpan di browser perangkat ini saja. Unduh cadangan secara berkala: bila data situs dihapus, catatan ikut hilang.</Text>
        <TouchableOpacity style={gaya.tombolSekunder} onPress={() => bagikan(`keuangan-${keHari(new Date())}.csv`, keCsv(data.transaksi, namaDompet, namaKategori))}>
          <Text style={gaya.tombolSekunderTeks}>📄 Ekspor CSV (buka di Excel / Google Sheets)</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={gaya.tombolSekunder}
          onPress={() => bagikan(`cadangan-keuangan-${keHari(new Date())}.json`, JSON.stringify({ versi: 1, dompet: data.dompet, kategori: data.kategori, transaksi: data.transaksi, anggaran: data.anggaran, templat: data.templat, pencocokan: data.pencocokan, pengaturan: p }))}>
          <Text style={gaya.tombolSekunderTeks}>💾 Unduh cadangan lengkap (JSON)</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={() =>
          Alert.alert('Hapus semua data keuangan?', 'Semua dompet, transaksi, kategori, dan anggaran akan dihapus permanen dari perangkat ini. Buat cadangan dulu bila perlu.', [
            { text: 'Batal', style: 'cancel' },
            { text: 'Hapus semua', style: 'destructive', onPress: async () => { await hapusSemuaKeuangan(); jadwalkanPengingat(); router.back(); } },
          ])
        }
        style={{ alignItems: 'center', padding: 12 }}>
        <Text style={{ color: '#B91C1C', fontWeight: '700' }}>Hapus semua data keuangan</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
