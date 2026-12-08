import { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { hapusTemplat, simpanTemplat, useKeuangan } from '../../src/lib/keuangan/db';
import { HARI_PENDEK, NAMA_HARI, idBaru, keHari, rupiah } from '../../src/lib/keuangan/format';
import { jatuhBerikutnya, urutKategori } from '../../src/lib/keuangan/rencana';
import type { Berulang, JenisTransaksi, Templat } from '../../src/lib/keuangan/tipe';
import { Chip, IsianRupiah, MERAH, Pilihan } from '../../src/components/keuangan/ui';
import { Saklar } from '../../src/components/keuangan/pemilih';
import { gaya, warna } from '../../src/ui';

// Favorit (catat 1 ketukan dari beranda) dan transaksi rutin (gaji, langganan, cicilan, kos).
export default function KelolaTemplat() {
  const data = useKeuangan();
  const [form, setForm] = useState<Templat | null>(null);
  if (!data) return <View style={gaya.layar} />;
  const hariIni = keHari(new Date());
  const dompet = data.dompet.filter((d) => !d.arsip);
  const nama = (id: string | null) => data.kategori.find((k) => k.id === id)?.nama ?? '';

  const kosong = (): Templat => ({
    id: idBaru(), nama: '', jenis: 'keluar', jumlah: 0, dompetId: dompet[0]?.id ?? '', keDompetId: null, biayaAdmin: 0,
    kategoriId: urutKategori(data.kategori, data.transaksi, 'keluar')[0]?.id ?? null, catatan: '', label: [], favorit: true, berulang: null,
  });
  const sah = form && form.nama.trim() && form.jumlah > 0 && form.dompetId && (form.jenis === 'pindah' ? form.keDompetId && form.keDompetId !== form.dompetId : form.kategoriId);

  const keterangan = (t: Templat) => {
    const b = t.berulang;
    if (!b) return 'Favorit';
    const tiap = b.tiap === 'hari' ? 'setiap hari' : b.tiap === 'minggu' ? `setiap ${NAMA_HARI[b.tanggal]}` : `setiap tanggal ${b.tanggal}`;
    const berikut = jatuhBerikutnya(t, hariIni);
    return `Rutin ${tiap}${b.otomatis ? ' · otomatis' : ' · konfirmasi'}${berikut ? ` · berikutnya ${berikut.slice(8)}/${berikut.slice(5, 7)}` : ''}`;
  };

  async function simpan() {
    if (!form || !sah) return;
    await simpanTemplat({ ...form, nama: form.nama.trim(), catatan: form.catatan.trim() || form.nama.trim() });
    setForm(null);
  }

  const aturBerulang = (b: Partial<Berulang> | null) =>
    setForm(form && { ...form, berulang: b === null ? null : { tiap: 'bulan', tanggal: 1, mulai: hariIni, terakhir: null, otomatis: false, ...form.berulang, ...b } });

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      {!form && (
        <View style={gaya.kartu}>
          <Text style={gaya.subjudul}>⚡ <Text style={{ fontWeight: '700' }}>Favorit</Text> muncul di beranda: satu ketukan langsung tercatat (kopi pagi, parkir, ojek kantor).</Text>
          <Text style={[gaya.subjudul, { marginTop: 6 }]}>🔁 <Text style={{ fontWeight: '700' }}>Rutin</Text> dicatat otomatis atau minta konfirmasi saat jatuh tempo (gaji, kos, internet, langganan, cicilan).</Text>
        </View>
      )}

      {form ? (
        <View style={[gaya.kartu, { gap: 12, borderColor: warna.utama }]}>
          <Pilihan<JenisTransaksi> pilihan={[{ id: 'keluar', teks: 'Keluar' }, { id: 'masuk', teks: 'Masuk' }, { id: 'pindah', teks: 'Pindah' }]} nilai={form.jenis}
            ubah={(j) => setForm({ ...form, jenis: j, kategoriId: j === 'pindah' ? null : urutKategori(data.kategori, data.transaksi, j)[0]?.id ?? null })} />
          <TextInput value={form.nama} onChangeText={(s) => setForm({ ...form, nama: s })} placeholder="Nama (mis. Kopi pagi, Gaji, Internet rumah)" placeholderTextColor={warna.teksLemah}
            style={{ backgroundColor: warna.latar, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: warna.garis, fontSize: 16, color: warna.teks }} />
          <IsianRupiah label="Nominal" nilai={form.jumlah} ubah={(n) => setForm({ ...form, jumlah: n })} />
          {form.jenis !== 'pindah' && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {urutKategori(data.kategori, data.transaksi, form.jenis).map((k) => <Chip key={k.id} kecil teks={`${k.ikon} ${k.nama}`} aktif={form.kategoriId === k.id} onPress={() => setForm({ ...form, kategoriId: k.id })} />)}
            </View>
          )}
          <Text style={{ fontSize: 12, color: warna.teksLemah }}>{form.jenis === 'pindah' ? 'Dari' : form.jenis === 'masuk' ? 'Masuk ke' : 'Bayar pakai'}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {dompet.map((d) => <Chip key={d.id} kecil teks={`${d.ikon} ${d.nama}`} aktif={form.dompetId === d.id} onPress={() => setForm({ ...form, dompetId: d.id })} />)}
          </View>
          {form.jenis === 'pindah' && (
            <>
              <Text style={{ fontSize: 12, color: warna.teksLemah }}>Ke</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {dompet.filter((d) => d.id !== form.dompetId).map((d) => <Chip key={d.id} kecil teks={`${d.ikon} ${d.nama}`} aktif={form.keDompetId === d.id} onPress={() => setForm({ ...form, keDompetId: d.id })} />)}
              </View>
              <IsianRupiah label="Biaya admin" nilai={form.biayaAdmin} ubah={(n) => setForm({ ...form, biayaAdmin: n })} />
            </>
          )}
          <Saklar judul="⚡ Tampilkan sebagai favorit di beranda" nilai={form.favorit} ubah={(v) => setForm({ ...form, favorit: v })} />
          <Saklar judul="🔁 Transaksi rutin" nilai={!!form.berulang} ubah={(v) => aturBerulang(v ? {} : null)} />
          {form.berulang && (
            <View style={{ gap: 10 }}>
              <Pilihan pilihan={[{ id: 'hari', teks: 'Harian' }, { id: 'minggu', teks: 'Mingguan' }, { id: 'bulan', teks: 'Bulanan' }]} nilai={form.berulang.tiap}
                ubah={(t) => aturBerulang({ tiap: t, tanggal: t === 'minggu' ? 1 : t === 'bulan' ? 1 : 0 })} />
              {form.berulang.tiap === 'minggu' && (
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {[1, 2, 3, 4, 5, 6, 0].map((d) => <Chip key={d} kecil teks={HARI_PENDEK[d]} aktif={form.berulang!.tanggal === d} onPress={() => aturBerulang({ tanggal: d })} />)}
                </View>
              )}
              {form.berulang.tiap === 'bulan' && (
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => <Chip key={d} kecil teks={`${d}`} aktif={form.berulang!.tanggal === d} onPress={() => aturBerulang({ tanggal: d })} />)}
                </View>
              )}
              <Saklar judul="Catat otomatis" ket="Mati: muncul di beranda untuk dikonfirmasi dulu (disarankan bila nominal bisa berubah)" nilai={form.berulang.otomatis} ubah={(v) => aturBerulang({ otomatis: v })} />
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={[gaya.tombolSekunder, { flex: 1 }]} onPress={() => setForm(null)}><Text style={gaya.tombolSekunderTeks}>Batal</Text></TouchableOpacity>
            <TouchableOpacity style={[gaya.tombol, { flex: 2, opacity: sah ? 1 : 0.5 }]} disabled={!sah} onPress={simpan}><Text style={gaya.tombolTeks}>Simpan</Text></TouchableOpacity>
          </View>
          {data.templat.some((t) => t.id === form.id) && (
            <TouchableOpacity style={{ alignItems: 'center', padding: 8 }} onPress={async () => { await hapusTemplat(form.id); setForm(null); }}>
              <Text style={{ color: MERAH, fontWeight: '700' }}>Hapus</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <TouchableOpacity style={gaya.tombol} onPress={() => setForm(kosong())}>
          <Text style={gaya.tombolTeks}>+ Favorit / transaksi rutin</Text>
        </TouchableOpacity>
      )}

      {data.templat.map((t) => (
        <TouchableOpacity key={t.id} onPress={() => setForm(t)} style={[gaya.kartu, { padding: 12 }]}>
          <View style={gaya.baris}>
            <Text style={{ fontWeight: '700', fontSize: 15, color: warna.teks, flex: 1 }}>{t.favorit ? '⚡ ' : ''}{t.berulang ? '🔁 ' : ''}{t.nama}</Text>
            <Text style={{ fontWeight: '700', color: t.jenis === 'masuk' ? '#15803D' : warna.teks }}>{rupiah(t.jumlah)}</Text>
          </View>
          <Text style={{ fontSize: 12, color: warna.teksLemah, marginTop: 2 }}>
            {t.jenis === 'pindah' ? 'Pindah dana' : nama(t.kategoriId)} · {data.dompet.find((d) => d.id === t.dompetId)?.nama} · {keterangan(t)}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}
