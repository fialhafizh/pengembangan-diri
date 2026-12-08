import { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Alert } from '../../../src/web/alert';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { cocokkanSaldo, hapusDompet, simpanDompet, useKeuangan } from '../../../src/lib/keuangan/db';
import { NAMA_JENIS_DOMPET, dompetBaru } from '../../../src/lib/keuangan/bawaan';
import { idBaru, rupiah, waktuRelatif } from '../../../src/lib/keuangan/format';
import { hitungSaldo } from '../../../src/lib/keuangan/saldo';
import type { Dompet, JenisDompet } from '../../../src/lib/keuangan/tipe';
import { Chip, HIJAU, IsianRupiah, MERAH, getar } from '../../../src/components/keuangan/ui';
import { PemilihIkon, PemilihWarna, Saklar } from '../../../src/components/keuangan/pemilih';
import { jadwalkanPengingat } from '../../../src/lib/notifikasi';
import { gaya, warna } from '../../../src/ui';

// Detail dompet: saldo, Cocokkan Saldo (verifikasi dengan saldo asli), riwayat pencocokan, dan pengaturan dompet.
export default function DetailDompet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const data = useKeuangan();
  const baru = id === 'baru';
  const asal = data?.dompet.find((d) => d.id === id);
  const [form, setForm] = useState<Dompet>(asal ?? dompetBaru('', 'ewallet', '📱', '#0891B2', 0, data?.dompet.length ?? 0, idBaru()));
  const [ubah, setUbah] = useState(baru);
  const [asli, setAsli] = useState(0);
  const [diisi, setDiisi] = useState(false);

  const info = useMemo(() => {
    if (!data || baru) return null;
    const saldo = hitungSaldo(data.dompet, data.transaksi)[id] ?? 0;
    const terkait = data.transaksi.filter((t) => t.dompetId === id || t.keDompetId === id);
    return { saldo, belum: terkait.filter((t) => !t.cocok).length, jumlah: terkait.length, riwayat: data.pencocokan.filter((p) => p.dompetId === id).slice(0, 6) };
  }, [data, id, baru]);

  if (!data) return <View style={gaya.layar} />;
  if (!baru && !asal) return <View style={gaya.layar}><Text style={[gaya.subjudul, { margin: 16 }]}>Dompet tidak ditemukan.</Text></View>;

  async function simpan() {
    if (!form.nama.trim()) return;
    await simpanDompet({ ...form, nama: form.nama.trim() });
    if (baru) router.back();
    else setUbah(false);
  }

  async function cocokkan(penyesuaian: boolean) {
    getar();
    const r = await cocokkanSaldo(id, asli, penyesuaian);
    jadwalkanPengingat();
    setDiisi(false);
    Alert.alert('Saldo dicocokkan', r.selisih === 0 ? 'Saldo sama persis. Semua transaksi ditandai ✓.' : penyesuaian ? `Selisih ${rupiah(r.selisih)} dicatat sebagai penyesuaian saldo (tidak masuk statistik).` : 'Ditandai cocok.');
  }

  const selisih = info ? asli - info.saldo : 0;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: baru ? 'Dompet baru' : asal!.nama }} />

      {info && (
        <>
          <View style={[gaya.kartu, { backgroundColor: '#134E4A', borderColor: '#134E4A' }]}>
            <Text style={{ color: '#CCFBF1', fontSize: 13 }}>{asal!.ikon} Saldo menurut catatan</Text>
            <Text style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '800' }}>{rupiah(info.saldo)}</Text>
            <Text style={{ color: '#99F6E4', fontSize: 12, marginTop: 4 }}>
              {info.jumlah} transaksi · {info.belum} belum dicocokkan · terakhir dicocokkan {waktuRelatif(asal!.dicocokkanPada, new Date())}
            </Text>
          </View>

          <View style={[gaya.kartu, { gap: 12 }]}>
            <Text style={gaya.judul}>✓ Cocokkan saldo</Text>
            <Text style={gaya.subjudul}>Buka aplikasi {asal!.nama}, lihat saldonya, lalu ketik di sini. Selisih menandakan ada transaksi yang belum dicatat.</Text>
            <IsianRupiah label={`Saldo asli di ${asal!.nama}`} nilai={asli} bolehMinus={asal!.jenis === 'kartu_kredit' || asal!.jenis === 'paylater'} ubah={(n) => { setAsli(n); setDiisi(true); }} />
            {diisi && (
              <>
                <View style={{ borderRadius: 12, padding: 12, backgroundColor: selisih === 0 ? '#DCFCE7' : '#FEF2F2' }}>
                  <Text style={{ fontSize: 12, color: selisih === 0 ? HIJAU : MERAH }}>Selisih</Text>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: selisih === 0 ? HIJAU : MERAH }}>{selisih === 0 ? 'Cocok 👍' : rupiah(selisih, true)}</Text>
                  {selisih !== 0 && (
                    <Text style={{ fontSize: 12, color: MERAH, marginTop: 2 }}>
                      {selisih < 0 ? 'Ada pengeluaran yang belum tercatat (atau pemasukan tercatat dobel).' : 'Ada pemasukan yang belum tercatat (atau pengeluaran tercatat dobel).'}
                    </Text>
                  )}
                </View>
                {selisih === 0 ? (
                  <TouchableOpacity style={gaya.tombol} onPress={() => cocokkan(false)}><Text style={gaya.tombolTeks}>Tandai semua transaksi ✓ cocok</Text></TouchableOpacity>
                ) : (
                  <>
                    <TouchableOpacity style={gaya.tombol} onPress={() => router.push(`/keuangan/catat?jenis=${selisih < 0 ? 'keluar' : 'masuk'}&dompet=${id}` as never)}>
                      <Text style={gaya.tombolTeks}>+ Catat transaksi yang terlewat</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.push(`/keuangan/transaksi?dompet=${id}` as never)}>
                      <Text style={gaya.tombolSekunderTeks}>Periksa transaksi {asal!.nama}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[gaya.tombolSekunder, { backgroundColor: '#FFF6E0' }]} onPress={() => cocokkan(true)}>
                      <Text style={[gaya.tombolSekunderTeks, { color: warna.peringatan }]}>Catat selisih sebagai penyesuaian</Text>
                    </TouchableOpacity>
                  </>
                )}
              </>
            )}
          </View>

          {info.riwayat.length > 0 && (
            <View style={gaya.kartu}>
              <Text style={[gaya.judul, { fontSize: 16 }]}>Riwayat pencocokan</Text>
              {info.riwayat.map((p) => (
                <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 1, borderColor: warna.garis }}>
                  <Text style={{ color: warna.teks, fontSize: 13 }}>{p.waktu.slice(8, 10)}/{p.waktu.slice(5, 7)}/{p.waktu.slice(0, 4)} {p.waktu.slice(11, 16)}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: p.selisih === 0 ? HIJAU : MERAH }}>{p.selisih === 0 ? 'cocok' : `selisih ${rupiah(p.selisih, true)}`}</Text>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.push(`/keuangan/transaksi?dompet=${id}` as never)}>
            <Text style={gaya.tombolSekunderTeks}>Lihat semua transaksi {asal!.nama}</Text>
          </TouchableOpacity>
        </>
      )}

      {!ubah ? (
        <TouchableOpacity style={gaya.tombolSekunder} onPress={() => setUbah(true)}>
          <Text style={gaya.tombolSekunderTeks}>Ubah nama, ikon, saldo awal…</Text>
        </TouchableOpacity>
      ) : (
        <View style={[gaya.kartu, { gap: 12 }]}>
          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 13, color: warna.teksLemah }}>Nama</Text>
            <TextInput value={form.nama} onChangeText={(s) => setForm({ ...form, nama: s })} placeholder="mis. GoPay, BRI, Dompet saku" placeholderTextColor={warna.teksLemah}
              style={{ backgroundColor: warna.latar, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: warna.garis, fontSize: 16, color: warna.teks }} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {(Object.keys(NAMA_JENIS_DOMPET) as JenisDompet[]).map((j) => <Chip key={j} kecil teks={NAMA_JENIS_DOMPET[j]} aktif={form.jenis === j} onPress={() => setForm({ ...form, jenis: j })} />)}
          </View>
          <PemilihIkon nilai={form.ikon} ubah={(s) => setForm({ ...form, ikon: s })} warnaLatar={form.warna} />
          <PemilihWarna nilai={form.warna} ubah={(s) => setForm({ ...form, warna: s })} />
          <IsianRupiah label="Saldo awal (sebelum transaksi pertama dicatat)" nilai={form.saldoAwal} bolehMinus ubah={(n) => setForm({ ...form, saldoAwal: n })} />
          <Saklar judul="Masuk statistik" ket="Matikan untuk dompet titipan/arisan agar tidak mengacaukan statistik" nilai={form.ikutStatistik} ubah={(v) => setForm({ ...form, ikutStatistik: v })} />
          <Saklar judul="Masuk saldo total" ket="Matikan untuk tabungan yang tidak ingin terlihat di saldo harian" nilai={form.ikutTotal} ubah={(v) => setForm({ ...form, ikutTotal: v })} />
          {form.arsip && <Saklar judul="Diarsipkan" ket="Dompet arsip tidak muncul saat mencatat" nilai={form.arsip} ubah={(v) => setForm({ ...form, arsip: v })} />}
          <TouchableOpacity style={[gaya.tombol, { opacity: form.nama.trim() ? 1 : 0.5 }]} disabled={!form.nama.trim()} onPress={simpan}>
            <Text style={gaya.tombolTeks}>{baru ? 'Tambah dompet' : 'Simpan'}</Text>
          </TouchableOpacity>
          {!baru && (
            <TouchableOpacity
              onPress={() =>
                Alert.alert('Hapus dompet?', 'Dompet yang sudah punya transaksi akan diarsipkan, bukan dihapus.', [
                  { text: 'Batal', style: 'cancel' },
                  { text: 'Hapus', style: 'destructive', onPress: async () => { await hapusDompet(id); router.back(); } },
                ])
              }
              style={{ alignItems: 'center', padding: 10 }}>
              <Text style={{ color: MERAH, fontWeight: '700' }}>Hapus / arsipkan dompet</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </ScrollView>
  );
}
