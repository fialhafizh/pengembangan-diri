import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';

import { DALIL, DATA, hitungFidyah } from '../../src/lib/puasa';
import { KartuDalil, Disclaimer } from '../../src/components/dalil';
import { gaya, warna } from '../../src/ui';

const WARNA_WAJIB: Record<string, string> = {
  Qadha: '#0F766E',
  Fidyah: '#2563EB',
  Diperselisihkan: '#B45309',
};

export default function QadhaFidyah() {
  const [buka, setBuka] = useState<string | null>(null);
  const [hari, setHari] = useState('7');
  const n = Math.max(0, parseInt(hari, 10) || 0);
  const f = hitungFidyah(n);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      <Disclaimer teks={DATA.udzur.catatan} />

      {/* Ringkasan tabel */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Tabel ringkas</Text>
        <View style={{ flexDirection: 'row', marginTop: 10, paddingBottom: 6, borderBottomWidth: 1, borderColor: warna.garis }}>
          <Text style={[gaya.label, { flex: 1.4, fontWeight: '700' }]}>Kondisi</Text>
          <Text style={[gaya.label, { flex: 1, fontWeight: '700' }]}>Kewajiban</Text>
          <Text style={[gaya.label, { flex: 1, fontWeight: '700' }]}>Paling hati-hati</Text>
        </View>
        {DATA.udzur.baris.map((b) => (
          <TouchableOpacity key={b.id} onPress={() => setBuka(buka === b.id ? null : b.id)} style={{ flexDirection: 'row', paddingVertical: 9, borderBottomWidth: 1, borderColor: warna.garis }}>
            <Text style={{ flex: 1.4, color: warna.teks, fontSize: 13 }}>{b.kondisi}</Text>
            <Text style={{ flex: 1, color: WARNA_WAJIB[b.wajib] ?? warna.teks, fontWeight: '700', fontSize: 13 }}>{b.wajib}</Text>
            <Text style={{ flex: 1, color: warna.teks, fontSize: 13 }}>{b.hatiHati}</Text>
          </TouchableOpacity>
        ))}
        <Text style={[gaya.label, { marginTop: 8 }]}>Ketuk baris untuk melihat pendapat ulama dan dalilnya di bawah.</Text>
      </View>

      {/* Rincian per kondisi */}
      {DATA.udzur.baris.map((b) => {
        const terbuka = buka === b.id;
        return (
          <View key={b.id} style={[gaya.kartu, terbuka && { borderColor: warna.utama, borderWidth: 1.5 }]}>
            <TouchableOpacity onPress={() => setBuka(terbuka ? null : b.id)} style={gaya.baris}>
              <View style={{ flex: 1 }}>
                <Text style={gaya.judul}>{b.kondisi}</Text>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  <Lencana teks={b.wajib} warna={WARNA_WAJIB[b.wajib] ?? warna.teks} />
                  <Lencana teks={`Hati-hati: ${b.hatiHati}`} warna={warna.teksLemah} />
                </View>
              </View>
              <Text style={{ color: warna.utama }}>{terbuka ? '▴' : '▾'}</Text>
            </TouchableOpacity>
            {terbuka && (
              <View style={{ marginTop: 10, gap: 8 }}>
                {b.pendapat.map((x, i) => (
                  <Text key={i} style={{ color: warna.teks, lineHeight: 21 }}>
                    • {x}
                  </Text>
                ))}
                {b.dalil.filter((x) => DALIL[x]).map((x) => (
                  <KartuDalil key={x} d={DALIL[x]} />
                ))}
              </View>
            )}
          </View>
        );
      })}

      {/* Fidyah */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Fidyah</Text>
        {DATA.fidyah.poin.map((x, i) => (
          <Text key={i} style={{ color: warna.teks, lineHeight: 21, marginTop: 6 }}>
            • {x}
          </Text>
        ))}
        <View style={{ backgroundColor: warna.utamaTerang, borderRadius: 12, padding: 12, marginTop: 12 }}>
          <Text style={{ fontWeight: '700', color: warna.utama }}>Kalkulator fidyah</Text>
          <View style={[gaya.baris, { marginTop: 8, gap: 8 }]}>
            <TextInput
              value={hari}
              onChangeText={setHari}
              keyboardType="number-pad"
              style={{ backgroundColor: warna.kartu, borderRadius: 10, padding: 10, width: 80, fontSize: 18, fontWeight: '700', textAlign: 'center', color: warna.teks }}
            />
            <Text style={{ flex: 1, color: warna.teks }}>hari tidak berpuasa</Text>
          </View>
          <Text style={{ marginTop: 10, color: warna.teks, lineHeight: 22 }}>
            • 1 mud per hari (jumhur): <Text style={{ fontWeight: '800' }}>{f.mudKg.toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg</Text> beras, untuk {n} orang miskin (atau lebih sedikit orang).
          </Text>
          <Text style={{ marginTop: 4, color: warna.teks, lineHeight: 22 }}>
            • ½ sha' per hari (Ibnu Baz, lebih hati-hati): <Text style={{ fontWeight: '800' }}>{f.setengahShaKg.toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg</Text> beras.
          </Text>
          <Text style={[gaya.label, { marginTop: 6 }]}>Atau {n} porsi makanan matang yang mengenyangkan.</Text>
        </View>
      </View>
    </ScrollView>
  );
}

function Lencana({ teks, warna: w }: { teks: string; warna: string }) {
  return (
    <View style={{ borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: w + '1A' }}>
      <Text style={{ color: w, fontSize: 12, fontWeight: '700' }}>{teks}</Text>
    </View>
  );
}
