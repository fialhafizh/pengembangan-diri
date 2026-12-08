import { useMemo, useState } from 'react';
import { SectionList, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { hapusTransaksi, pulihkanTransaksi, tampilkanPesan, useKeuangan } from '../../src/lib/keuangan/db';
import { judulHari, keHari, rupiah } from '../../src/lib/keuangan/format';
import { petaInduk } from '../../src/lib/keuangan/saldo';
import type { JenisTransaksi, Transaksi } from '../../src/lib/keuangan/tipe';
import { BarisTransaksi, Chip, getar, Kosong, Toast } from '../../src/components/keuangan/ui';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { gaya, warna } from '../../src/ui';

// Cari & telusuri transaksi. Bisa dibuka dari statistik dengan ?kategori= &dompet= &mulai= &akhir= &jenis=.
export default function DaftarTransaksi() {
  const router = useRouter();
  const q = useLocalSearchParams<{ kategori?: string; dompet?: string; mulai?: string; akhir?: string; jenis?: JenisTransaksi }>();
  const data = useKeuangan();
  const [kata, setKata] = useState('');
  const [jenis, setJenis] = useState<JenisTransaksi | 'semua'>(q.jenis ?? 'semua');
  const [belumCocok, setBelumCocok] = useState(false);

  const hasil = useMemo(() => {
    if (!data) return null;
    const induk = petaInduk(data.kategori);
    const k = kata.trim().toLowerCase();
    const isi = data.transaksi.filter((t) => {
      if (jenis !== 'semua' && t.jenis !== jenis && !(q.kategori === 'sys-admin' && t.jenis === 'pindah')) return false;
      if (q.kategori && t.kategoriId !== q.kategori && induk[t.kategoriId ?? ''] !== q.kategori && !(q.kategori === 'sys-admin' && t.biayaAdmin > 0)) return false;
      if (q.dompet && t.dompetId !== q.dompet && t.keDompetId !== q.dompet) return false;
      if (q.mulai && t.waktu.slice(0, 10) < q.mulai) return false;
      if (q.akhir && t.waktu.slice(0, 10) > q.akhir) return false;
      if (belumCocok && t.cocok) return false;
      if (k) {
        const kat = data.kategori.find((x) => x.id === t.kategoriId)?.nama ?? '';
        if (!`${t.catatan} ${t.tempat} ${kat} ${t.label.join(' ')} ${t.jumlah}`.toLowerCase().includes(k)) return false;
      }
      return true;
    });
    const hariIni = keHari(new Date());
    const g: Record<string, Transaksi[]> = {};
    for (const t of isi) (g[t.waktu.slice(0, 10)] ??= []).push(t);
    return {
      keluar: isi.filter((t) => t.jenis === 'keluar').reduce((s, t) => s + t.jumlah, 0),
      masuk: isi.filter((t) => t.jenis === 'masuk').reduce((s, t) => s + t.jumlah, 0),
      jumlah: isi.length,
      bagian: Object.keys(g).map((h) => ({ title: judulHari(h, hariIni), data: g[h] })),
      petaK: new Map(data.kategori.map((x) => [x.id, x])),
      petaD: new Map(data.dompet.map((x) => [x.id, x])),
    };
  }, [data, kata, jenis, belumCocok, q.kategori, q.dompet, q.mulai, q.akhir]);

  if (!data || !hasil) return <View style={gaya.layar} />;
  const judul = q.kategori ? data.kategori.find((k) => k.id === q.kategori)?.nama : q.dompet ? data.dompet.find((d) => d.id === q.dompet)?.nama : 'Cari transaksi';

  async function hapus(t: Transaksi) {
    getar();
    const lama = await hapusTransaksi(t.id);
    jadwalkanPengingat();
    if (lama) tampilkanPesan('Transaksi dihapus', { label: 'Batalkan', jalankan: () => pulihkanTransaksi(lama) });
  }

  return (
    <View style={gaya.layar}>
      <Stack.Screen options={{ title: judul ?? 'Transaksi' }} />
      <SectionList
        sections={hasil.bagian}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
            <TextInput value={kata} onChangeText={setKata} placeholder="Cari catatan, tempat, kategori, label, nominal…" placeholderTextColor={warna.teksLemah}
              style={{ backgroundColor: warna.kartu, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: warna.garis, fontSize: 15, color: warna.teks }} />
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {(['semua', 'keluar', 'masuk', 'pindah'] as const).map((j) => (
                <Chip key={j} kecil teks={{ semua: 'Semua', keluar: 'Keluar', masuk: 'Masuk', pindah: 'Pindah' }[j]} aktif={jenis === j} onPress={() => setJenis(j)} />
              ))}
              <Chip kecil teks="Belum dicocokkan" aktif={belumCocok} onPress={() => setBelumCocok(!belumCocok)} />
            </View>
            {(q.mulai || q.kategori || q.dompet) && (
              <Text style={gaya.label}>
                {q.mulai ? `${q.mulai === q.akhir ? q.mulai : `${q.mulai} s/d ${q.akhir}`}` : ''}
                {'  '}
                <Text onPress={() => router.setParams({ kategori: undefined, dompet: undefined, mulai: undefined, akhir: undefined })} style={{ color: warna.utama, fontWeight: '700' }}>Hapus batasan</Text>
              </Text>
            )}
            <Text style={{ fontSize: 13, color: warna.teksLemah }}>
              {hasil.jumlah} transaksi · keluar {rupiah(hasil.keluar)} · masuk {rupiah(hasil.masuk)}
            </Text>
          </View>
        }
        renderSectionHeader={({ section }) => <Text style={{ fontWeight: '700', color: warna.teks, marginTop: 14, marginBottom: 4 }}>{section.title}</Text>}
        renderItem={({ item }) => (
          <View style={{ backgroundColor: warna.kartu, paddingHorizontal: 12, borderLeftWidth: 1, borderRightWidth: 1, borderColor: warna.garis }}>
            <BarisTransaksi t={item} kategori={hasil.petaK} dompet={hasil.petaD} onPress={() => router.push(`/keuangan/catat?id=${item.id}` as never)} onLongPress={() => hapus(item)} />
          </View>
        )}
        ListEmptyComponent={<View style={{ marginTop: 12 }}><Kosong teks="Tidak ada transaksi yang cocok." /></View>}
        ListFooterComponent={hasil.jumlah ? (
          <TouchableOpacity onPress={() => router.push('/keuangan/catat' as never)} style={[gaya.tombolSekunder, { marginTop: 16 }]}>
            <Text style={gaya.tombolSekunderTeks}>+ Catat transaksi</Text>
          </TouchableOpacity>
        ) : null}
      />
      <Toast />
    </View>
  );
}
