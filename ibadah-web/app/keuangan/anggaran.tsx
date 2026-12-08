import { useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { aturPengaturan, hapusAnggaran, simpanAnggaran, useKeuangan } from '../../src/lib/keuangan/db';
import { idBaru, keHari, rupiah } from '../../src/lib/keuangan/format';
import { judulPeriode, periodeDari } from '../../src/lib/keuangan/periode';
import { pemakaian, semuaLabel } from '../../src/lib/keuangan/rencana';
import { keArus, petaInduk } from '../../src/lib/keuangan/saldo';
import type { SasaranAnggaran } from '../../src/lib/keuangan/tipe';
import { Chip, IsianRupiah, MERAH, Pilihan } from '../../src/components/keuangan/ui';
import { gaya, warna } from '../../src/ui';

// Anggaran bulanan: total atau per kategori/label, dengan jatah harian sisa. Peringatan muncul di 80% dan 100%.
export default function KelolaAnggaran() {
  const data = useKeuangan();
  const [baru, setBaru] = useState(false);
  const [sasaran, setSasaran] = useState<SasaranAnggaran>({ jenis: 'total', nilai: '' });
  const [batas, setBatas] = useState(0);
  const hariIni = keHari(new Date());

  const daftar = useMemo(() => {
    if (!data) return [];
    const p = periodeDari('bulan', hariIni, data.pengaturan.awalBulan);
    const arus = keArus(data), induk = petaInduk(data.kategori);
    return data.anggaran.map((a) => pemakaian(a, arus, p, induk, hariIni));
  }, [data, hariIni]);

  if (!data) return <View style={gaya.layar} />;
  const p = periodeDari('bulan', hariIni, data.pengaturan.awalBulan);
  const nama = (s: SasaranAnggaran) => (s.jenis === 'total' ? 'Semua pengeluaran' : s.jenis === 'label' ? '#' + s.nilai : data.kategori.find((k) => k.id === s.nilai)?.nama ?? '?');
  const kat = data.kategori.filter((k) => k.jenis === 'keluar' && !k.arsip && !k.indukId && !k.sistem);
  const label = semuaLabel(data.transaksi);
  const sah = batas > 0 && (sasaran.jenis === 'total' || sasaran.nilai);

  async function simpan() {
    if (!sah) return;
    const ada = data!.anggaran.find((a) => a.sasaran.jenis === sasaran.jenis && a.sasaran.nilai === sasaran.nilai);
    await simpanAnggaran({ id: ada?.id ?? idBaru(), sasaran, batas });
    setBaru(false);
    setBatas(0);
  }

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Periode: {judulPeriode(p)}</Text>
        <Text style={gaya.subjudul}>Bulan anggaran dimulai tanggal {data.pengaturan.awalBulan}. Cocok diatur sesuai tanggal gajian.</Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          {[1, 5, 10, 15, 20, 25, 28].map((n) => <Chip key={n} kecil teks={`Tgl ${n}`} aktif={data.pengaturan.awalBulan === n} onPress={() => aturPengaturan({ awalBulan: n })} />)}
        </View>
      </View>

      {daftar.map((u) => (
        <View key={u.anggaran.id} style={[gaya.kartu, { gap: 6 }]}>
          <View style={gaya.baris}>
            <Text style={{ fontWeight: '700', fontSize: 15, color: warna.teks, flex: 1 }}>{nama(u.anggaran.sasaran)}</Text>
            <TouchableOpacity onPress={() => { setSasaran(u.anggaran.sasaran); setBatas(u.anggaran.batas); setBaru(true); }} style={{ padding: 4 }}><Text style={{ color: warna.utama, fontWeight: '700' }}>Ubah</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => hapusAnggaran(u.anggaran.id)} style={{ padding: 4, marginLeft: 6 }} accessibilityLabel="Hapus anggaran"><Text style={{ color: MERAH }}>✕</Text></TouchableOpacity>
          </View>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: '#EEF3F2' }}>
            <View style={{ height: 10, borderRadius: 5, width: `${Math.min(100, u.persen)}%`, backgroundColor: u.status === 'aman' ? warna.utama : u.status === 'waspada' ? '#D97706' : MERAH }} />
          </View>
          <Text style={{ fontSize: 13, color: warna.teks }}>{rupiah(u.terpakai)} dari {rupiah(u.anggaran.batas)} · {u.persen}%</Text>
          <Text style={{ fontSize: 12, color: u.sisa < 0 ? MERAH : warna.teksLemah }}>
            {u.sisa < 0 ? `Terlampaui ${rupiah(-u.sisa)}` : `Sisa ${rupiah(u.sisa)} · jatah sekitar ${rupiah(u.jatahHarian)} per hari`}
          </Text>
        </View>
      ))}

      {baru ? (
        <View style={[gaya.kartu, { gap: 12, borderColor: warna.utama }]}>
          <Pilihan pilihan={[{ id: 'total', teks: 'Total' }, { id: 'kategori', teks: 'Kategori' }, { id: 'label', teks: 'Label' }]} nilai={sasaran.jenis} ubah={(j) => setSasaran({ jenis: j, nilai: '' })} />
          {sasaran.jenis === 'kategori' && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {kat.map((k) => <Chip key={k.id} kecil teks={`${k.ikon} ${k.nama}`} aktif={sasaran.nilai === k.id} onPress={() => setSasaran({ jenis: 'kategori', nilai: k.id })} />)}
            </View>
          )}
          {sasaran.jenis === 'label' && (
            label.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {label.map((l) => <Chip key={l} kecil teks={'#' + l} aktif={sasaran.nilai === l} onPress={() => setSasaran({ jenis: 'label', nilai: l })} />)}
              </View>
            ) : <Text style={gaya.subjudul}>Belum ada label. Tambahkan label saat mencatat transaksi.</Text>
          )}
          <IsianRupiah label="Batas per bulan" nilai={batas} ubah={setBatas} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => setBaru(false)}><Text style={gaya.tombolSekunderTeks}>Batal</Text></TouchableOpacity>
            <TouchableOpacity style={[gaya.tombol, { flex: 2, opacity: sah ? 1 : 0.5 }]} disabled={!sah} onPress={simpan}><Text style={gaya.tombolTeks}>Simpan anggaran</Text></TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity style={gaya.tombol} onPress={() => { setSasaran({ jenis: data.anggaran.some((a) => a.sasaran.jenis === 'total') ? 'kategori' : 'total', nilai: '' }); setBatas(0); setBaru(true); }}>
          <Text style={gaya.tombolTeks}>+ Anggaran baru</Text>
        </TouchableOpacity>
      )}
      <Text style={[gaya.label, { textAlign: 'center' }]}>Saat mencatat, muncul peringatan bila anggaran mencapai 80% dan 100%.</Text>
    </ScrollView>
  );
}
