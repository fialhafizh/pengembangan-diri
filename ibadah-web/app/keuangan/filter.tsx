import { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

import { aturPengaturan, useKeuangan } from '../../src/lib/keuangan/db';
import { filterKosong } from '../../src/lib/keuangan/bawaan';
import { idBaru } from '../../src/lib/keuangan/format';
import { semuaLabel } from '../../src/lib/keuangan/rencana';
import { jumlahFilterAktif, uraiFilter } from '../../src/lib/keuangan/saldo';
import type { Filter } from '../../src/lib/keuangan/tipe';
import { ChipTiga, IsianRupiah, putarStatus } from '../../src/components/keuangan/ui';
import { gaya, warna } from '../../src/ui';

// Filter statistik ikut/kecuali: ketuk sekali = ✓ hanya ini, dua kali = ✕ kecualikan, tiga kali = netral.
export default function FilterStatistik() {
  const router = useRouter();
  const data = useKeuangan();
  const [f, setF] = useState<Filter>(data?.pengaturan.filter ?? filterKosong());
  const [nama, setNama] = useState('');
  if (!data) return <View style={gaya.layar} />;

  const kat = (j: 'keluar' | 'masuk') => data.kategori.filter((k) => k.jenis === j && !k.arsip && !k.indukId && k.id !== 'sys-penyesuaian');
  const sub = data.kategori.filter((k) => k.indukId && !k.arsip);
  const label = semuaLabel(data.transaksi);
  const namaK = (id: string) => data.kategori.find((k) => k.id === id)?.nama ?? id;
  const namaD = (id: string) => data.dompet.find((d) => d.id === id)?.nama ?? id;

  async function terapkan() {
    await aturPengaturan({ filter: f });
    router.back();
  }
  async function simpanFilter() {
    if (!nama.trim() || !jumlahFilterAktif(f)) return;
    await aturPengaturan({ filterTersimpan: [...data!.pengaturan.filterTersimpan, { id: idBaru(), nama: nama.trim(), filter: f }] });
    setNama('');
  }

  const Grup = ({ judul, isi }: { judul: string; isi: { id: string; teks: string; dim: 'kategori' | 'dompet' | 'label' }[] }) =>
    isi.length ? (
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: warna.teks }}>{judul}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {isi.map((x) => (
            <ChipTiga key={x.dim + x.id} teks={x.teks} status={f[x.dim][x.id]} onPress={() => setF({ ...f, [x.dim]: putarStatus(f[x.dim], x.id) })} />
          ))}
        </View>
      </View>
    ) : null;

  return (
    <View style={[gaya.layar, { backgroundColor: warna.kartu }]}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <View style={gaya.baris}>
          <Text style={{ flex: 1, fontSize: 12, color: warna.teksLemah, lineHeight: 17 }}>
            Ketuk chip: <Text style={{ fontWeight: '700' }}>sekali</Text> = ✓ hanya ini · <Text style={{ fontWeight: '700' }}>dua kali</Text> = ✕ kecualikan · <Text style={{ fontWeight: '700' }}>tiga kali</Text> = netral. Berlaku untuk semua grafik.
          </Text>
          <TouchableOpacity onPress={() => setF(filterKosong())} style={{ padding: 8 }}>
            <Text style={{ color: warna.utama, fontWeight: '700' }}>Hapus semua</Text>
          </TouchableOpacity>
        </View>

        {data.pengaturan.filterTersimpan.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: warna.teks }}>Filter tersimpan</Text>
            {data.pengaturan.filterTersimpan.map((x) => (
              <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity onPress={() => setF(x.filter)} style={{ flex: 1, borderWidth: 1, borderStyle: 'dashed', borderColor: warna.utama, backgroundColor: warna.utamaTerang, borderRadius: 12, padding: 10 }}>
                  <Text style={{ color: warna.utama, fontWeight: '700' }}>★ {x.nama}</Text>
                  <Text style={{ color: warna.teksLemah, fontSize: 12 }} numberOfLines={1}>{uraiFilter(x.filter, namaK, namaD)}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => aturPengaturan({ filterTersimpan: data.pengaturan.filterTersimpan.filter((y) => y.id !== x.id) })} style={{ padding: 8 }} accessibilityLabel={`Hapus filter ${x.nama}`}>
                  <Text style={{ color: '#B91C1C', fontSize: 16 }}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <Grup judul="Kategori pengeluaran" isi={kat('keluar').map((k) => ({ id: k.id, teks: `${k.ikon} ${k.nama}`, dim: 'kategori' }))} />
        <Grup judul="Sub-kategori" isi={sub.map((k) => ({ id: k.id, teks: `${k.ikon} ${k.nama}`, dim: 'kategori' }))} />
        <Grup judul="Kategori pemasukan" isi={kat('masuk').map((k) => ({ id: k.id, teks: `${k.ikon} ${k.nama}`, dim: 'kategori' }))} />
        <Grup judul="Dompet / sumber dana" isi={data.dompet.map((d) => ({ id: d.id, teks: `${d.ikon} ${d.nama}${d.arsip ? ' (arsip)' : ''}`, dim: 'dompet' }))} />
        <Grup judul="Label" isi={label.map((l) => ({ id: l, teks: '#' + l, dim: 'label' }))} />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><IsianRupiah label="Nominal minimal" nilai={f.minimal ?? 0} ubah={(n) => setF({ ...f, minimal: n || null })} /></View>
          <View style={{ flex: 1 }}><IsianRupiah label="Nominal maksimal" nilai={f.maksimal ?? 0} ubah={(n) => setF({ ...f, maksimal: n || null })} /></View>
        </View>
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 13, color: warna.teksLemah }}>Kata di catatan atau tempat</Text>
          <TextInput value={f.kata} onChangeText={(s) => setF({ ...f, kata: s })} placeholder="mis. kopi" placeholderTextColor={warna.teksLemah}
            style={{ backgroundColor: warna.latar, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: warna.garis, fontSize: 15, color: warna.teks }} />
        </View>

        <View style={{ backgroundColor: warna.latar, borderRadius: 12, padding: 12 }}>
          <Text style={{ fontSize: 13, color: warna.teks, lineHeight: 19 }}>
            <Text style={{ fontWeight: '700' }}>Ringkasan: </Text>
            {jumlahFilterAktif(f) ? uraiFilter(f, namaK, namaD) : 'semua transaksi'}. Pindah dana & penyesuaian saldo tidak dihitung.
          </Text>
        </View>

        {jumlahFilterAktif(f) > 0 && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={nama} onChangeText={setNama} placeholder="Nama filter (mis. Tanpa tagihan)" placeholderTextColor={warna.teksLemah}
              style={{ flex: 1, backgroundColor: warna.latar, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: warna.garis, fontSize: 14, color: warna.teks }} />
            <TouchableOpacity onPress={simpanFilter} disabled={!nama.trim()} style={[gaya.tombolSekunder, { justifyContent: 'center', opacity: nama.trim() ? 1 : 0.5 }]}>
              <Text style={gaya.tombolSekunderTeks}>Simpan</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
      <View style={{ padding: 12, paddingBottom: 28, borderTopWidth: 1, borderColor: warna.garis }}>
        <TouchableOpacity style={[gaya.tombol, { paddingVertical: 14 }]} onPress={terapkan}>
          <Text style={gaya.tombolTeks}>Terapkan{jumlahFilterAktif(f) ? ` (${jumlahFilterAktif(f)})` : ''}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
