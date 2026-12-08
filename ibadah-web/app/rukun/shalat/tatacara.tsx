import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { SvgXml } from 'react-native-svg';

import data from '../../../src/data/tata-cara-shalat.json';
import { ILUSTRASI_SHALAT, type PoseShalat } from '../../../src/data/ilustrasi-shalat';
import { gaya, warna } from '../../../src/ui';
import { Disclaimer, BarisDalil, KartuDalil } from '../../../src/components/dalil';
import { DALIL_SHALAT } from '../../../src/lib/shalat';
import { HurufUkuran } from '../../../src/components/ukuran';
import { useUkuran } from '../../../src/hooks/useUkuran';

type Variasi = { judul: string; isi: string; dalil?: string };
type Dalil = { rujukan: string; status: string; catatan?: string };
type Langkah = {
  no: number;
  judul: string;
  ilustrasi: PoseShalat;
  ringkasan: string;
  variasi: Variasi[];
  dalil: Dalil[];
  kunci: string[];
};

const LANGKAH = data.langkah as Langkah[];

export default function TataCara() {
  const [terbuka, setTerbuka] = useState<number | null>(null);
  const { skala, ubah } = useUkuran();

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Disclaimer teks={data.disclaimer} />
      <View style={gaya.baris}>
        <Text style={gaya.label}>18 langkah</Text>
        <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      </View>

      {LANGKAH.map((l) => {
        const buka = terbuka === l.no;
        return (
          <TouchableOpacity
            key={l.no}
            style={gaya.kartu}
            activeOpacity={0.85}
            onPress={() => setTerbuka(buka ? null : l.no)}>
            <View style={gaya.baris}>
              <Text style={[gaya.judul, { fontSize: 16 * skala, flex: 1 }]}>
                {l.no}. {l.judul}
              </Text>
            </View>

            {buka && (
              <View style={{ marginTop: 12, gap: 14 }}>
                <View style={{ alignItems: 'center', backgroundColor: warna.latar, borderRadius: 12, padding: 12 }}>
                  <View style={{ width: 180, height: 180 }}>
                    <SvgXml xml={ILUSTRASI_SHALAT[l.ilustrasi]} width="100%" height="100%" />
                  </View>
                </View>

                <Text style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>{l.ringkasan}</Text>

                {l.variasi.length > 0 && (
                  <View style={{ gap: 10 }}>
                    <Text style={[gaya.label, { fontSize: 13 * skala }]}>Variasi yang dibolehkan</Text>
                    {l.variasi.map((v, i) => (
                      <View key={i} style={{ backgroundColor: warna.latar, borderRadius: 10, padding: 12, gap: 4 }}>
                        <Text style={{ fontSize: 14 * skala, fontWeight: '600', color: warna.teks }}>{v.judul}</Text>
                        <Text style={{ fontSize: 14 * skala, color: warna.teks, lineHeight: 20 * skala }}>{v.isi}</Text>
                        {v.dalil ? <Text style={{ fontSize: 12 * skala, color: warna.teksLemah }}>Dalil: {v.dalil}</Text> : null}
                      </View>
                    ))}
                  </View>
                )}

                {l.kunci.length > 0 && (
                  <View style={{ gap: 8 }}>
                    <Text style={[gaya.label, { fontSize: 13 * skala }]}>Dalil (teks Arab dari sunnah.com)</Text>
                    {l.kunci.filter((k) => DALIL_SHALAT[k]).map((k) => (
                      <KartuDalil key={k} d={DALIL_SHALAT[k]} skala={skala} />
                    ))}
                  </View>
                )}

                {l.dalil.length > 0 && (
                  <View style={{ gap: 8 }}>
                    <Text style={[gaya.label, { fontSize: 13 * skala }]}>Catatan rujukan dari buku</Text>
                    {l.dalil.map((d, i) => (
                      <BarisDalil key={i} rujukan={d.rujukan} status={d.status} catatan={d.catatan} skala={skala} />
                    ))}
                  </View>
                )}
              </View>
            )}

            <Text style={[gaya.label, { marginTop: 8, color: warna.utama }]}>{buka ? 'Tutup' : 'Lihat langkah'}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
