import { useMemo, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';

import { kunciHari } from '../../src/lib/checklist';
import { tanggalDari } from '../../src/lib/statistik';
import { DALIL, DATA, SUNNAH, tanggalBerikut, usePuasa } from '../../src/lib/puasa';
import { KartuDalil } from '../../src/components/dalil';
import { HurufUkuran } from '../../src/components/ukuran';
import { useUkuran } from '../../src/hooks/useUkuran';
import { gaya, warna } from '../../src/ui';

const fmt = (h: string) => tanggalDari(h).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function PuasaSunnah() {
  const p = usePuasa();
  const { skala, ubah } = useUkuran();
  const [buka, setBuka] = useState<string | null>(null);
  const koreksi = p?.pengaturan.koreksiHijriah ?? 0;

  const berikut = useMemo(() => {
    const hasil: Record<string, string | null> = {};
    for (const s of SUNNAH) hasil[s.id] = s.kapan.selang || s.kapan.bebas || (!s.kapan.tanggal && !s.kapan.hari && !s.kapan.dari) ? null : tanggalBerikut(s.id, koreksi, kunciHari());
    return hasil;
  }, [koreksi]);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      {SUNNAH.map((s) => {
        const terbuka = buka === s.id;
        return (
          <View key={s.id} style={gaya.kartu}>
            <TouchableOpacity onPress={() => setBuka(terbuka ? null : s.id)} activeOpacity={0.8}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Text style={{ fontSize: 26 }}>{s.ikon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[gaya.judul, { fontSize: 17 * skala }]}>{s.nama}</Text>
                  <Text style={{ fontSize: 14 * skala, color: warna.teksLemah, lineHeight: 20 * skala, marginTop: 2 }}>{s.ringkas}</Text>
                  {berikut[s.id] && <Text style={{ color: warna.utama, fontWeight: '600', marginTop: 6 }}>Berikutnya: {fmt(berikut[s.id]!)}</Text>}
                </View>
                <Text style={{ color: warna.utama }}>{terbuka ? '▴' : '▾'}</Text>
              </View>
            </TouchableOpacity>
            {terbuka && (
              <View style={{ marginTop: 12, gap: 8 }}>
                {s.fikih.map((f, i) => (
                  <Text key={i} style={{ fontSize: 14 * skala, color: warna.teks, lineHeight: 21 * skala }}>
                    • {f}
                  </Text>
                ))}
                {s.dalil.filter((x) => DALIL[x]).map((x) => (
                  <KartuDalil key={x} d={DALIL[x]} skala={skala} />
                ))}
              </View>
            )}
          </View>
        );
      })}
      <View style={gaya.kartu}>
        <Text style={[gaya.judul, { fontSize: 17 * skala }]}>Aturan umum puasa sunnah</Text>
        {DATA.sunnahUmum.map((u) => (
          <View key={u.judul} style={{ marginTop: 12, gap: 6 }}>
            <Text style={{ fontWeight: '700', color: warna.teks, fontSize: 15 * skala }}>{u.judul}</Text>
            {u.poin.map((x, i) => (
              <Text key={i} style={{ color: warna.teks, fontSize: 14 * skala, lineHeight: 21 * skala }}>
                • {x}
              </Text>
            ))}
            {u.dalil.filter((x) => DALIL[x]).map((x) => (
              <KartuDalil key={x} d={DALIL[x]} skala={skala} />
            ))}
          </View>
        ))}
      </View>
      <Text style={[gaya.label, { textAlign: 'center' }]}>
        Tanggal dihitung dari kalender hijriah perkiraan (hisab MABIMS). Untuk Arafah, Asyura, dan Syawal, ikuti penetapan pemerintah.
      </Text>
    </ScrollView>
  );
}
