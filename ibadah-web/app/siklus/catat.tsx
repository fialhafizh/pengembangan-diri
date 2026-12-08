import { useState } from 'react';
import { Linking, Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import { Alert } from '../../src/web/alert';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { kunciHari } from '../../src/lib/checklist';
import { geserHari, tanggalDari } from '../../src/lib/statistik';
import { ubahSiklus, useSiklus, type Aliran, type CatatanHari } from '../../src/lib/siklus/store';
import { haidPada, hapusHaid, mulaiHaid, selesaiHaid, terapkanAliran } from '../../src/lib/siklus/prediksi';
import { ALIRAN, KELOMPOK } from '../../src/lib/siklus/analisis';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { Chip, ws } from '../../src/components/siklus';

export default function CatatHarian() {
  const router = useRouter();
  const p = useLocalSearchParams<{ tanggal?: string }>();
  const hariIni = kunciHari();
  const [hari, setHari] = useState(p.tanggal && p.tanggal <= hariIni ? p.tanggal : hariIni);
  const s = useSiklus();
  if (!s) return <View style={{ flex: 1, backgroundColor: ws.latar }} />;

  const c: CatatanHari = s.catatan[hari] ?? { pilih: {} };
  const haid = haidPada(s, hari, hariIni);

  const ubahCatatan = (fn: (x: CatatanHari) => void) =>
    ubahSiklus((x) => {
      const lama = x.catatan[hari] ?? { pilih: {} };
      const baru: CatatanHari = { ...lama, pilih: { ...lama.pilih } };
      fn(baru);
      x.catatan[hari] = baru;
    });

  async function pilihAliran(a: Aliran) {
    await ubahSiklus((x) => terapkanAliran(x, hari, c.aliran === a ? undefined : a, hariIni));
    jadwalkanPengingat();
  }

  function pilih(kelompok: string, id: string, tunggalKelompok?: boolean, tunggalPilihan?: boolean, darurat?: boolean) {
    const sekarang = c.pilih[kelompok] ?? [];
    const ada = sekarang.includes(id);
    const k = KELOMPOK.find((x) => x.id === kelompok)!;
    const idTunggal = k.pilihan.filter((x) => x.tunggal).map((x) => x.id);
    let baru: string[];
    if (ada) baru = sekarang.filter((x) => x !== id);
    else if (tunggalKelompok || tunggalPilihan) baru = [id];
    else baru = [...sekarang.filter((x) => !idTunggal.includes(x)), id];
    ubahCatatan((x) => {
      x.pilih[kelompok] = baru;
    });
    if (darurat && !ada) {
      Alert.alert(
        'Kamu tidak sendirian',
        'Bila kamu memikirkan untuk menyakiti diri, segera hubungi nomor darurat 112 atau datang ke IGD terdekat, dan beri tahu orang yang kamu percaya. Bantuan tersedia sekarang.',
        [
          { text: 'Telepon 112', onPress: () => Linking.openURL('tel:112') },
          { text: 'Tutup', style: 'cancel' },
        ]
      );
    }
  }

  async function aksiHaid(aksi: 'mulai' | 'selesai' | 'hapus') {
    await ubahSiklus((x) => {
      if (aksi === 'mulai') mulaiHaid(x, hari);
      else if (aksi === 'selesai') selesaiHaid(x, hari);
      else if (haid) hapusHaid(x, haid.mulai);
    });
    jadwalkanPengingat();
  }

  const judulHari =
    hari === hariIni ? 'Hari ini' : hari === geserHari(hariIni, -1) ? 'Kemarin' : tanggalDari(hari).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: ws.latar }} contentContainerStyle={{ padding: 16, paddingBottom: 60, gap: 14 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Catat', headerStyle: { backgroundColor: ws.latar }, headerTintColor: ws.utama }} />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <TouchableOpacity onPress={() => setHari(geserHari(hari, -1))} style={panah}>
          <Text style={{ fontSize: 22, color: ws.utama }}>‹</Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 18, fontWeight: '700', color: ws.teks }}>{judulHari}</Text>
        <TouchableOpacity disabled={hari >= hariIni} onPress={() => setHari(geserHari(hari, 1))} style={[panah, hari >= hariIni && { opacity: 0.3 }]}>
          <Text style={{ fontSize: 22, color: ws.utama }}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Haid */}
      <View style={kartu}>
        <Text style={judul}>🩸 Haid</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {ALIRAN.map((a) => (
            <Chip key={a.id} label={a.label} ikon={a.ikon} dipilih={c.aliran === a.id} onPress={() => pilihAliran(a.id as Aliran)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {!haid && <TombolKecil teks="Haid mulai di hari ini" onPress={() => aksiHaid('mulai')} />}
          {haid && <TombolKecil teks="Haid selesai di hari ini" onPress={() => aksiHaid('selesai')} />}
          {haid && (
            <TombolKecil
              teks="Hapus haid ini"
              bahaya
              onPress={() =>
                Alert.alert('Hapus catatan haid?', `Haid mulai ${tanggalDari(haid.mulai).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })} akan dihapus.`, [
                  { text: 'Batal', style: 'cancel' },
                  { text: 'Hapus', style: 'destructive', onPress: () => aksiHaid('hapus') },
                ])
              }
            />
          )}
        </View>
        <Text style={{ color: ws.teksLemah, fontSize: 12, marginTop: 8 }}>
          {haid ? 'Hari ini termasuk haid yang tercatat.' : 'Bercak tidak dihitung sebagai haid. Pilih ringan/sedang/deras untuk menandai haid.'}
        </Text>
      </View>

      {KELOMPOK.filter((k) => k.id !== 'intim' || s.pengaturan.tampilkanIntim).map((k) => (
        <View key={k.id} style={kartu}>
          <Text style={judul}>
            {k.ikon} {k.judul}
          </Text>
          {k.id === 'intim' && haid && (
            <Text style={{ color: ws.teksLemah, fontSize: 12, marginTop: 4 }}>Dalam Islam, hubungan intim saat haid dilarang sampai suci (QS Al-Baqarah: 222).</Text>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {k.pilihan.map((x) => (
              <Chip
                key={x.id}
                label={x.label}
                ikon={x.ikon}
                dipilih={(c.pilih[k.id] ?? []).includes(x.id)}
                onPress={() => pilih(k.id, x.id, k.tunggal, x.tunggal, x.darurat)}
              />
            ))}
          </View>
          {k.id === 'tidur' && (
            <Angka
              label="Lama tidur semalam"
              satuan="jam"
              nilai={c.tidurJam}
              langkah={0.5}
              awal={7}
              min={0}
              maks={16}
              onUbah={(v) => ubahCatatan((x) => {
                x.tidurJam = v;
              })}
            />
          )}
        </View>
      ))}

      <View style={kartu}>
        <Text style={judul}>📏 Pengukuran</Text>
        <Angka label="Berat badan" satuan="kg" nilai={c.berat} langkah={0.1} awal={typeof s.onboarding.jawaban.berat === 'number' ? s.onboarding.jawaban.berat : 50} min={25} maks={200} onUbah={(v) => ubahCatatan((x) => { x.berat = v; })} />
        <Angka label="Suhu basal (bangun tidur)" satuan="°C" nilai={c.suhu} langkah={0.05} awal={36.4} min={34} maks={40} onUbah={(v) => ubahCatatan((x) => { x.suhu = v; })} />
      </View>

      <View style={kartu}>
        <Text style={judul}>✍️ Catatan</Text>
        <TextInput
          key={hari}
          defaultValue={c.teks}
          onEndEditing={(e) => ubahCatatan((x) => { x.teks = e.nativeEvent.text.trim() || undefined; })}
          placeholder="Apa pun yang ingin kamu ingat tentang hari ini"
          placeholderTextColor="#B8AEB6"
          multiline
          style={{ minHeight: 80, marginTop: 10, backgroundColor: ws.latar, borderRadius: 12, padding: 12, fontSize: 15, color: ws.teks, textAlignVertical: 'top' }}
        />
      </View>

      <TouchableOpacity onPress={() => router.back()} style={{ backgroundColor: ws.utama, borderRadius: 26, paddingVertical: 15, alignItems: 'center' }}>
        <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 16 }}>Selesai</Text>
      </TouchableOpacity>
      <Text style={{ textAlign: 'center', color: ws.teksLemah, fontSize: 12 }}>Tersimpan otomatis</Text>
    </ScrollView>
  );
}

function Angka({
  label,
  satuan,
  nilai,
  langkah,
  awal,
  min,
  maks,
  onUbah,
}: {
  label: string;
  satuan: string;
  nilai?: number;
  langkah: number;
  awal: number;
  min: number;
  maks: number;
  onUbah: (v: number | undefined) => void;
}) {
  const desimal = langkah < 0.1 ? 2 : langkah < 1 ? 1 : 0;
  const ubah = (d: number) => onUbah(Math.round(Math.max(min, Math.min(maks, (nilai ?? awal) + d)) * 100) / 100);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 10 }}>
      <Text style={{ flex: 1, color: ws.teks }}>{label}</Text>
      <TouchableOpacity onPress={() => ubah(-langkah)} style={kecil}>
        <Text style={{ color: ws.utama, fontSize: 18 }}>−</Text>
      </TouchableOpacity>
      <TouchableOpacity onLongPress={() => onUbah(undefined)} onPress={() => nilai === undefined && onUbah(awal)}>
        <Text style={{ minWidth: 76, textAlign: 'center', fontWeight: '700', fontSize: 16, color: nilai === undefined ? '#B8AEB6' : ws.teks }}>
          {nilai === undefined ? 'Isi' : `${nilai.toFixed(desimal)} ${satuan}`}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => ubah(langkah)} style={kecil}>
        <Text style={{ color: ws.utama, fontSize: 18 }}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

function TombolKecil({ teks, onPress, bahaya }: { teks: string; onPress: () => void; bahaya?: boolean }) {
  return (
    <TouchableOpacity onPress={onPress} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, backgroundColor: bahaya ? '#FDECEC' : ws.terang }}>
      <Text style={{ color: bahaya ? ws.bahaya : ws.utamaTua, fontWeight: '600', fontSize: 13 }}>{teks}</Text>
    </TouchableOpacity>
  );
}

const kartu = { backgroundColor: ws.kartu, borderRadius: 18, padding: 16 };
const judul = { fontSize: 16, fontWeight: '700' as const, color: ws.teks };
const panah = { width: 40, height: 40, borderRadius: 20, backgroundColor: ws.terang, alignItems: 'center' as const, justifyContent: 'center' as const };
const kecil = { width: 34, height: 34, borderRadius: 17, backgroundColor: ws.terang, alignItems: 'center' as const, justifyContent: 'center' as const };
