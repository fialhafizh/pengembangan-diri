import { Switch, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { Alert } from '../../src/web/alert';
import { Stack, useRouter } from 'expo-router';

import { hapusSemuaSiklus, ubahSiklus, useSiklus, type Pengaturan } from '../../src/lib/siklus/store';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { ws } from '../../src/components/siklus';

const JAM = ['08:00', '12:30', '20:00', '21:30'];

export default function PengaturanSiklus() {
  const router = useRouter();
  const s = useSiklus();
  if (!s) return <View style={{ flex: 1, backgroundColor: ws.latar }} />;
  const p = s.pengaturan;

  async function set(x: Partial<Pengaturan>) {
    await ubahSiklus((y) => {
      y.pengaturan = { ...y.pengaturan, ...x };
    });
    jadwalkanPengingat();
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: ws.latar }} contentContainerStyle={{ padding: 16, paddingBottom: 50, gap: 14 }}>
      <Stack.Screen options={{ title: 'Pengaturan Siklus', headerStyle: { backgroundColor: ws.latar }, headerTintColor: ws.utama }} />

      <View style={kartu}>
        <Baris
          judul="Uzur haid di checklist"
          sub="Hari haid yang dicatat menandai tahajud, rawatib, dhuha, dan witir sebagai uzur: tidak dihitung terlewat, tidak masuk statistik, pengingatnya tidak dikirim. Dzikir pagi & petang tetap berjalan. Dalil: HR. Muslim 335c."
          nilai={p.uzur}
          onUbah={(v) => set({ uzur: v })}
        />
        <Baris judul="Pengingat menjelang haid" sub="Notifikasi pukul 08.00, dua hari sebelum perkiraan haid." nilai={p.pengingatHaid} onUbah={(v) => set({ pengingatHaid: v })} />
        <Baris judul="Tampilkan kategori keintiman" sub="Bisa disembunyikan dari catatan harian." nilai={p.tampilkanIntim} onUbah={(v) => set({ tampilkanIntim: v })} />
      </View>

      <View style={kartu}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: ws.teks }}>Pengingat catat harian</Text>
        <Text style={{ color: ws.teksLemah, marginTop: 2, fontSize: 13 }}>Tidak dikirim bila hari itu sudah dicatat.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {[...JAM, null].map((j) => {
            const aktif = p.pengingat === j;
            return (
              <TouchableOpacity
                key={j ?? 'mati'}
                onPress={() => set({ pengingat: j })}
                style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 18, backgroundColor: aktif ? ws.utama : ws.terang }}>
                <Text style={{ color: aktif ? '#FFF' : ws.utamaTua, fontWeight: '600' }}>{j ?? 'Mati'}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={kartu}>
        <TouchableOpacity onPress={() => router.push('/siklus/onboarding')}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: ws.utama }}>Ubah profil (ulangi pertanyaan awal)</Text>
          <Text style={{ color: ws.teksLemah, marginTop: 2, fontSize: 13 }}>Usia, panjang siklus, kontrasepsi, kondisi kesehatan, tinggi & berat, tidur.</Text>
        </TouchableOpacity>
      </View>

      <View style={kartu}>
        <TouchableOpacity
          onPress={() =>
            Alert.alert('Hapus semua data siklus?', 'Catatan haid, gejala, jawaban, dan riwayat kuis akan dihapus permanen dari HP ini.', [
              { text: 'Batal', style: 'cancel' },
              {
                text: 'Hapus',
                style: 'destructive',
                onPress: async () => {
                  await hapusSemuaSiklus();
                  jadwalkanPengingat();
                  router.back();
                },
              },
            ])
          }>
          <Text style={{ fontSize: 16, fontWeight: '700', color: ws.bahaya }}>Hapus semua data siklus</Text>
          <Text style={{ color: ws.teksLemah, marginTop: 2, fontSize: 13 }}>Data hanya tersimpan di HP ini; tidak ada salinan di server.</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function Baris({ judul, sub, nilai, onUbah }: { judul: string; sub: string; nilai: boolean; onUbah: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: ws.teks }}>{judul}</Text>
        <Text style={{ color: ws.teksLemah, marginTop: 2, fontSize: 13, lineHeight: 18 }}>{sub}</Text>
      </View>
      <Switch value={nilai} onValueChange={onUbah} trackColor={{ true: ws.utama, false: '#DDD' }} />
    </View>
  );
}

const kartu = { backgroundColor: ws.kartu, borderRadius: 18, padding: 16 };
