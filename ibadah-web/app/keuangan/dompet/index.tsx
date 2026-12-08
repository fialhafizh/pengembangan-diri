import { useMemo } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

import { aturUrutan, useKeuangan } from '../../../src/lib/keuangan/db';
import { NAMA_JENIS_DOMPET } from '../../../src/lib/keuangan/bawaan';
import { rupiah, waktuRelatif } from '../../../src/lib/keuangan/format';
import { hitungSaldo, saldoTotal } from '../../../src/lib/keuangan/saldo';
import { Ikon, MERAH } from '../../../src/components/keuangan/ui';
import { gaya, warna } from '../../../src/ui';

// Daftar dompet: saldo, kapan terakhir dicocokkan, dan urutan (geser naik/turun).
export default function DaftarDompet() {
  const router = useRouter();
  const data = useKeuangan();
  const saldo = useMemo(() => (data ? hitungSaldo(data.dompet, data.transaksi) : {}), [data]);
  if (!data) return <View style={gaya.layar} />;
  const aktif = data.dompet.filter((d) => !d.arsip);
  const arsip = data.dompet.filter((d) => d.arsip);

  const pindah = (i: number, arah: -1 | 1) => {
    const j = i + arah;
    if (j < 0 || j >= aktif.length) return;
    const baru = [...aktif];
    [baru[i], baru[j]] = [baru[j], baru[i]];
    aturUrutan('dompet', [...baru, ...arsip]);
  };

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={[gaya.kartu, { backgroundColor: '#134E4A', borderColor: '#134E4A' }]}>
        <Text style={{ color: '#CCFBF1', fontSize: 13 }}>Total (dompet yang dihitung)</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 26, fontWeight: '800' }}>{rupiah(saldoTotal(data.dompet, saldo))}</Text>
      </View>
      {aktif.map((d, i) => (
        <View key={d.id} style={[gaya.kartu, { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }]}>
          <TouchableOpacity onPress={() => router.push(`/keuangan/dompet/${d.id}` as never)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ikon ikon={d.ikon} latar={d.warna} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', fontSize: 15, color: warna.teks }}>{d.nama}</Text>
              <Text style={{ fontSize: 12, color: warna.teksLemah }}>
                {NAMA_JENIS_DOMPET[d.jenis]} · {d.dicocokkanPada ? `dicocokkan ${waktuRelatif(d.dicocokkanPada, new Date())}` : 'belum dicocokkan'}
                {!d.ikutStatistik ? ' · tidak masuk statistik' : ''}
              </Text>
            </View>
            <Text style={{ fontWeight: '700', color: (saldo[d.id] ?? 0) < 0 ? MERAH : warna.teks }}>{rupiah(saldo[d.id] ?? 0)}</Text>
          </TouchableOpacity>
          <View>
            <TouchableOpacity onPress={() => pindah(i, -1)} style={{ padding: 4 }} accessibilityLabel={`Naikkan ${d.nama}`}><Text style={{ color: warna.teksLemah }}>▲</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => pindah(i, 1)} style={{ padding: 4 }} accessibilityLabel={`Turunkan ${d.nama}`}><Text style={{ color: warna.teksLemah }}>▼</Text></TouchableOpacity>
          </View>
        </View>
      ))}
      <TouchableOpacity style={gaya.tombol} onPress={() => router.push('/keuangan/dompet/baru' as never)}>
        <Text style={gaya.tombolTeks}>+ Tambah dompet</Text>
      </TouchableOpacity>
      {arsip.length > 0 && (
        <View style={gaya.kartu}>
          <Text style={gaya.label}>DIARSIPKAN</Text>
          {arsip.map((d) => (
            <TouchableOpacity key={d.id} onPress={() => router.push(`/keuangan/dompet/${d.id}` as never)} style={{ paddingVertical: 8 }}>
              <Text style={{ color: warna.teksLemah }}>{d.ikon} {d.nama} · {rupiah(saldo[d.id] ?? 0)}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
