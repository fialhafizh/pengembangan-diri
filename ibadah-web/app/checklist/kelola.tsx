import { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import { Alert } from '../../src/web/alert';

import { ambilItem, kembalikanRekomendasi, simpanItem, type Item, type Jenis } from '../../src/lib/checklist';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { uraiDaftarJam } from '../../src/lib/storage';
import { gaya, warna } from '../../src/ui';

// Form untuk menambah atau mengedit item. Jendela waktu tidak diubah di sini;
// item baru tanpa jendela, item lama mempertahankan jendelanya.
type Form = {
  id: string | null;
  judul: string;
  jenis: Jenis;
  target: string;
  langkah: string;
  satuan: string;
  pilihan: string;
  pengingat: string;
};

const KOSONG: Form = { id: null, judul: '', jenis: 'centang', target: '', langkah: '1', satuan: '', pilihan: '', pengingat: '' };

function keForm(it: Item): Form {
  return {
    id: it.id,
    judul: it.judul,
    jenis: it.jenis,
    target: it.target ? String(it.target) : '',
    langkah: it.langkah ? String(it.langkah) : '1',
    satuan: it.satuan ?? '',
    pilihan: (it.pilihan ?? []).join(','),
    pengingat: (it.pengingat ?? []).join(', '),
  };
}

export default function KelolaChecklist() {
  const [items, setItems] = useState<Item[]>([]);
  const [form, setForm] = useState<Form | null>(null);

  useEffect(() => {
    ambilItem().then(setItems);
  }, []);

  async function simpan(daftar: Item[]) {
    setItems(daftar);
    await simpanItem(daftar);
    jadwalkanPengingat();
  }

  function simpanForm() {
    if (!form) return;
    const judul = form.judul.trim();
    if (!judul) {
      Alert.alert('Judul belum diisi');
      return;
    }
    const pilihan = form.pilihan
      .split(',')
      .map((x) => parseInt(x.trim(), 10))
      .filter((x) => !Number.isNaN(x) && x > 0);

    if (form.jenis === 'rakaat' && pilihan.length === 0) {
      Alert.alert('Isi pilihan rakaat, misalnya 2 atau 2,4');
      return;
    }

    const baru: Item = {
      id: form.id ?? `c-${Date.now()}`,
      judul,
      jenis: form.jenis,
      jendela: form.id ? items.find((x) => x.id === form.id)?.jendela ?? null : null,
    };
    if (form.jenis === 'hitung') {
      baru.target = parseInt(form.target, 10) || 0;
      baru.langkah = parseInt(form.langkah, 10) || 1;
      baru.satuan = form.satuan.trim();
    }
    if (form.jenis === 'rakaat') baru.pilihan = pilihan;
    if (!baru.jendela && baru.id !== 'minum-air') {
      const jam = uraiDaftarJam(form.pengingat);
      if (form.pengingat.trim() && jam.length === 0) {
        Alert.alert('Format jam belum benar', 'Tulis seperti 07:00 atau 07:00, 21:00');
        return;
      }
      if (jam.length) baru.pengingat = jam;
    }

    const daftar = form.id ? items.map((x) => (x.id === form.id ? baru : x)) : [...items, baru];
    simpan(daftar);
    setForm(null);
  }

  function hapus(it: Item) {
    Alert.alert('Hapus item', `Hapus "${it.judul}" dari daftar?`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => simpan(items.filter((x) => x.id !== it.id)) },
    ]);
  }

  function kembali() {
    Alert.alert('Kembalikan ke rekomendasi awal', 'Semua perubahan daftar akan hilang.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Kembalikan',
        style: 'destructive',
        onPress: async () => {
          await kembalikanRekomendasi();
          setItems(await ambilItem());
          jadwalkanPengingat();
        },
      },
    ]);
  }

  if (form) {
    return (
      <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
        <View style={gaya.kartu}>
          <Text style={gaya.label}>Judul</Text>
          <TextInput
            value={form.judul}
            onChangeText={(v) => setForm({ ...form, judul: v })}
            style={inputStyle}
          />

          <Text style={[gaya.label, { marginTop: 12 }]}>Jenis</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            {(['centang', 'hitung', 'rakaat'] as Jenis[]).map((j) => (
              <TouchableOpacity
                key={j}
                style={form.jenis === j ? gaya.tombol : gaya.tombolSekunder}
                onPress={() => setForm({ ...form, jenis: j })}>
                <Text style={form.jenis === j ? gaya.tombolTeks : gaya.tombolSekunderTeks}>{j}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {form.jenis === 'hitung' && (
            <View style={{ gap: 8, marginTop: 12 }}>
              <Text style={gaya.label}>Target</Text>
              <TextInput value={form.target} onChangeText={(v) => setForm({ ...form, target: v })} keyboardType="number-pad" style={inputStyle} />
              <Text style={gaya.label}>Langkah tambah</Text>
              <TextInput value={form.langkah} onChangeText={(v) => setForm({ ...form, langkah: v })} keyboardType="number-pad" style={inputStyle} />
              <Text style={gaya.label}>Satuan (misalnya kali, halaman, ml)</Text>
              <TextInput value={form.satuan} onChangeText={(v) => setForm({ ...form, satuan: v })} style={inputStyle} />
            </View>
          )}

          {form.jenis === 'rakaat' && (
            <View style={{ gap: 8, marginTop: 12 }}>
              <Text style={gaya.label}>Pilihan rakaat, dipisahkan koma (misalnya 2,4)</Text>
              <TextInput value={form.pilihan} onChangeText={(v) => setForm({ ...form, pilihan: v })} keyboardType="numbers-and-punctuation" style={inputStyle} />
            </View>
          )}
        </View>

        {!(form.id && items.find((x) => x.id === form.id)?.jendela) && (
          <View style={gaya.kartu}>
            {form.id === 'minum-air' ? (
              <Text style={gaya.label}>Jam pengingat air diatur di layar Pengaturan.</Text>
            ) : (
              <>
                <Text style={gaya.label}>Jam pengingat, dipisahkan koma (kosongkan jika tidak perlu)</Text>
                <TextInput
                  value={form.pengingat}
                  onChangeText={(v) => setForm({ ...form, pengingat: v })}
                  placeholder="misalnya 07:00, 21:00"
                  keyboardType="numbers-and-punctuation"
                  style={[inputStyle, { marginTop: 6 }]}
                />
              </>
            )}
          </View>
        )}

        <TouchableOpacity style={gaya.tombol} onPress={simpanForm}>
          <Text style={gaya.tombolTeks}>Simpan</Text>
        </TouchableOpacity>
        <TouchableOpacity style={gaya.tombolSekunder} onPress={() => setForm(null)}>
          <Text style={gaya.tombolSekunderTeks}>Batal</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <TouchableOpacity style={gaya.tombol} onPress={() => setForm(KOSONG)}>
        <Text style={gaya.tombolTeks}>Tambah item</Text>
      </TouchableOpacity>

      {items.map((it) => (
        <View key={it.id} style={gaya.kartu}>
          <Text style={gaya.judul}>{it.judul}</Text>
          <Text style={gaya.label}>
            {it.jenis}
            {it.jendela ? ' · punya jendela waktu' : ''}
            {it.pengingat?.length ? ` · pengingat ${it.pengingat.join(', ')}` : ''}
          </Text>
          <View style={[gaya.baris, { marginTop: 10, gap: 8, justifyContent: 'flex-start' }]}>
            <TouchableOpacity style={gaya.tombolSekunder} onPress={() => setForm(keForm(it))}>
              <Text style={gaya.tombolSekunderTeks}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[gaya.tombolSekunder, { backgroundColor: warna.peringatanLatar }]} onPress={() => hapus(it)}>
              <Text style={[gaya.tombolSekunderTeks, { color: warna.peringatan }]}>Hapus</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <TouchableOpacity style={gaya.tombolSekunder} onPress={kembali}>
        <Text style={gaya.tombolSekunderTeks}>Kembalikan ke rekomendasi awal</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const inputStyle = {
  backgroundColor: warna.latar,
  borderRadius: 10,
  padding: 10,
  borderWidth: 1,
  borderColor: warna.garis,
  fontSize: 16,
  color: warna.teks,
};
