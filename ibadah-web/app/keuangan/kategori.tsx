import { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Alert } from '../../src/web/alert';

import { aturUrutan, hapusKategori, simpanKategori, useKeuangan } from '../../src/lib/keuangan/db';
import { idBaru } from '../../src/lib/keuangan/format';
import { semuaLabel } from '../../src/lib/keuangan/rencana';
import type { JenisKategori, Kategori } from '../../src/lib/keuangan/tipe';
import { Chip, Ikon, MERAH, Pilihan } from '../../src/components/keuangan/ui';
import { PemilihIkon, PemilihWarna } from '../../src/components/keuangan/pemilih';
import { gaya, warna } from '../../src/ui';

// Kelola kategori: tambah, ubah nama/ikon/warna, sub-kategori, urutkan, arsipkan atau hapus.
export default function KelolaKategori() {
  const data = useKeuangan();
  const [jenis, setJenis] = useState<JenisKategori>('keluar');
  const [form, setForm] = useState<Kategori | null>(null);
  if (!data) return <View style={gaya.layar} />;

  const akar = data.kategori.filter((k) => k.jenis === jenis && !k.indukId && !k.arsip && !k.sistem);
  const subDari = (id: string) => data.kategori.filter((k) => k.indukId === id && !k.arsip);
  const arsip = data.kategori.filter((k) => k.jenis === jenis && k.arsip);
  const pakai = (id: string) => data.transaksi.filter((t) => t.kategoriId === id).length;
  const label = semuaLabel(data.transaksi);

  const baru = (indukId: string | null) => {
    const induk = indukId ? data.kategori.find((k) => k.id === indukId) : null;
    setForm({ id: idBaru(), jenis, nama: '', ikon: induk?.ikon ?? '📦', warna: induk?.warna ?? '#0F766E', indukId, urutan: data.kategori.length, arsip: false, sistem: false });
  };

  const pindah = (i: number, arah: -1 | 1) => {
    const j = i + arah;
    if (j < 0 || j >= akar.length) return;
    const b = [...akar];
    [b[i], b[j]] = [b[j], b[i]];
    aturUrutan('kategori', b);
  };

  async function simpan() {
    if (!form || !form.nama.trim()) return;
    await simpanKategori({ ...form, nama: form.nama.trim() });
    setForm(null);
  }

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      <Pilihan pilihan={[{ id: 'keluar', teks: 'Pengeluaran' }, { id: 'masuk', teks: 'Pemasukan' }]} nilai={jenis} ubah={(j) => { setJenis(j); setForm(null); }} />

      {form && (
        <View style={[gaya.kartu, { gap: 12, borderColor: warna.utama }]}>
          <Text style={gaya.judul}>{data.kategori.some((k) => k.id === form.id) ? 'Ubah kategori' : form.indukId ? 'Sub-kategori baru' : 'Kategori baru'}</Text>
          {form.indukId && <Text style={gaya.subjudul}>di bawah {data.kategori.find((k) => k.id === form.indukId)?.nama}</Text>}
          <TextInput value={form.nama} onChangeText={(s) => setForm({ ...form, nama: s })} placeholder="Nama kategori" placeholderTextColor={warna.teksLemah} autoFocus
            style={{ backgroundColor: warna.latar, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: warna.garis, fontSize: 16, color: warna.teks }} />
          <PemilihIkon nilai={form.ikon} ubah={(s) => setForm({ ...form, ikon: s })} warnaLatar={form.warna} />
          <PemilihWarna nilai={form.warna} ubah={(s) => setForm({ ...form, warna: s })} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => setForm(null)}><Text style={gaya.tombolSekunderTeks}>Batal</Text></TouchableOpacity>
            <TouchableOpacity style={[gaya.tombol, { flex: 2, opacity: form.nama.trim() ? 1 : 0.5 }]} disabled={!form.nama.trim()} onPress={simpan}><Text style={gaya.tombolTeks}>Simpan</Text></TouchableOpacity>
          </View>
          {data.kategori.some((k) => k.id === form.id) && (
            <TouchableOpacity
              style={{ alignItems: 'center', padding: 8 }}
              onPress={() =>
                Alert.alert('Hapus kategori?', pakai(form.id) ? `Dipakai ${pakai(form.id)} transaksi, jadi akan diarsipkan (riwayat tetap aman).` : 'Kategori belum dipakai dan akan dihapus.', [
                  { text: 'Batal', style: 'cancel' },
                  { text: 'Lanjut', style: 'destructive', onPress: async () => { await hapusKategori(form.id); setForm(null); } },
                ])
              }>
              <Text style={{ color: MERAH, fontWeight: '700' }}>Hapus / arsipkan</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {akar.map((k, i) => (
        <View key={k.id} style={[gaya.kartu, { padding: 12, gap: 8 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TouchableOpacity onPress={() => setForm(k)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ikon ikon={k.ikon} latar={k.warna} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: warna.teks, fontSize: 15 }}>{k.nama}</Text>
                <Text style={{ fontSize: 12, color: warna.teksLemah }}>{pakai(k.id)} transaksi · ketuk untuk ubah</Text>
              </View>
            </TouchableOpacity>
            <View>
              <TouchableOpacity onPress={() => pindah(i, -1)} style={{ padding: 4 }} accessibilityLabel={`Naikkan ${k.nama}`}><Text style={{ color: warna.teksLemah }}>▲</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => pindah(i, 1)} style={{ padding: 4 }} accessibilityLabel={`Turunkan ${k.nama}`}><Text style={{ color: warna.teksLemah }}>▼</Text></TouchableOpacity>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {subDari(k.id).map((s) => <Chip key={s.id} kecil teks={`${s.ikon} ${s.nama}`} onPress={() => setForm(s)} />)}
            <Chip kecil teks="+ sub-kategori" onPress={() => baru(k.id)} />
          </View>
        </View>
      ))}

      <TouchableOpacity style={gaya.tombol} onPress={() => baru(null)}>
        <Text style={gaya.tombolTeks}>+ Kategori {jenis === 'keluar' ? 'pengeluaran' : 'pemasukan'}</Text>
      </TouchableOpacity>

      {arsip.length > 0 && (
        <View style={gaya.kartu}>
          <Text style={gaya.label}>DIARSIPKAN · ketuk untuk memulihkan</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {arsip.map((k) => <Chip key={k.id} kecil teks={`${k.ikon} ${k.nama}`} onPress={() => simpanKategori({ ...k, arsip: false })} />)}
          </View>
        </View>
      )}

      {label.length > 0 && (
        <View style={gaya.kartu}>
          <Text style={[gaya.judul, { fontSize: 16 }]}>Label yang dipakai</Text>
          <Text style={gaya.subjudul}>Label dibuat saat mencatat (bagian “Tempat, label”). Dipakai untuk filter dan anggaran, mis. #liburan, #kantor.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {label.map((l) => <Chip key={l} kecil teks={`#${l} · ${data.transaksi.filter((t) => t.label.includes(l)).length}`} onPress={() => {}} />)}
          </View>
        </View>
      )}
    </ScrollView>
  );
}
