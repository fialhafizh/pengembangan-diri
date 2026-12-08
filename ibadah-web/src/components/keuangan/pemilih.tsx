import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { IKON_PILIHAN, WARNA_PILIHAN } from '../../lib/keuangan/bawaan';
import { warna } from '../../ui';

// Pemilih ikon (emoji) dan warna untuk dompet & kategori; emoji lain bisa diketik sendiri.
export function PemilihIkon({ nilai, ubah, warnaLatar }: { nilai: string; ubah: (s: string) => void; warnaLatar: string }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: 13, color: warna.teksLemah, flex: 1 }}>Ikon (geser, atau ketik emoji sendiri)</Text>
        <TextInput value={nilai} onChangeText={(s) => s && ubah([...s].slice(-2).join(''))} style={{ width: 52, textAlign: 'center', fontSize: 22, borderWidth: 1, borderColor: warna.garis, borderRadius: 10, paddingVertical: 4 }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {IKON_PILIHAN.map((i) => (
          <TouchableOpacity key={i} onPress={() => ubah(i)} style={{ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: nilai === i ? warnaLatar : 'transparent', backgroundColor: warnaLatar + '18' }}>
            <Text style={{ fontSize: 20 }}>{i}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

export function PemilihWarna({ nilai, ubah }: { nilai: string; ubah: (s: string) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13, color: warna.teksLemah }}>Warna</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {WARNA_PILIHAN.map((w) => (
          <TouchableOpacity key={w} onPress={() => ubah(w)} accessibilityLabel={`Warna ${w}`} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: w, borderWidth: 3, borderColor: nilai === w ? '#1F2D2B' : '#FFFFFF' }} />
        ))}
      </View>
    </View>
  );
}

export function Saklar({ judul, ket, nilai, ubah }: { judul: string; ket?: string; nilai: boolean; ubah: (v: boolean) => void }) {
  return (
    <TouchableOpacity onPress={() => ubah(!nilai)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }} accessibilityRole="switch" accessibilityState={{ checked: nilai }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, color: warna.teks, fontWeight: '600' }}>{judul}</Text>
        {ket ? <Text style={{ fontSize: 12, color: warna.teksLemah, marginTop: 2 }}>{ket}</Text> : null}
      </View>
      <View style={{ width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: nilai ? warna.utama : '#CBD5E1', alignItems: nilai ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' }} />
      </View>
    </TouchableOpacity>
  );
}
