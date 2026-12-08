import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';

import dalil from '../../src/data/dalil-keutamaan.json';
import { gaya, warna } from '../../src/ui';
import { HurufUkuran } from '../../src/components/ukuran';
import { useUkuran } from '../../src/hooks/useUkuran';

export default function DalilKeutamaan() {
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const { skala, ubah } = useUkuran();

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      {dalil.dalil.map((d) => {
        const buka = terbuka === d.id;
        return (
          <TouchableOpacity key={d.id} style={gaya.kartu} onPress={() => setTerbuka(buka ? null : d.id)}>
            <Text style={[gaya.judul, { fontSize: 16 * skala }]}>{d.judul}</Text>
            {buka && (
              <View style={{ marginTop: 10, gap: 10 }}>
                {d.arab ? <Text style={{ fontSize: 22 * skala, textAlign: 'right', lineHeight: 40 * skala, color: warna.teks }}>{d.arab}</Text> : null}
                {d.latin ? <Text style={{ fontSize: 14 * skala, fontStyle: 'italic', color: warna.utama }}>{d.latin}</Text> : null}
                <Text style={{ fontSize: 15 * skala, color: warna.teks }}>{d.arti}</Text>
                <Text style={{ fontSize: 14 * skala, color: warna.teksLemah }}>{d.keutamaan}</Text>
                {d.rujukan.map((r, i) => (
                  <Text key={i} style={{ fontSize: 13 * skala, color: warna.teksLemah }}>
                    {r.sumber} · {r.derajat}{'\n'}Dicek di: {r.cek}
                  </Text>
                ))}
                {d.catatan ? (
                  <View style={gaya.peringatan}>
                    <Text style={[gaya.peringatanTeks, { fontSize: 13 * skala }]}>{d.catatan}</Text>
                  </View>
                ) : null}
              </View>
            )}
            <Text style={[gaya.label, { marginTop: 8, color: warna.utama }]}>{buka ? 'Tutup' : 'Lihat detail'}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
