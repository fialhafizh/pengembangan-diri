import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import data from '../../src/data/dzikir-pagi-petang.json';
import { gaya, warna } from '../../src/ui';
import { HurufUkuran } from '../../src/components/ukuran';
import { useUkuran } from '../../src/hooks/useUkuran';

type Dalil = { rujukan: string; derajat: string; sumber_cek: string };
type Item = {
  id: string;
  judul: string;
  jumlah_bacaan: number | string;
  faedah_singkat: string;
  catatan_kaki: string;
  arab?: string;
  latin?: string;
  arti?: string;
  dalil: Dalil[];
  status: string;
};

const SEMUA = data as unknown as {
  pagi: Item[];
  petang: Item[];
  catatan_akhir: { untuk: string; status: string; penjelasan: string }[];
};

// Dzikir petang yang teksnya sama dengan pagi memakai dalil dari pagi.
function dalilEfektif(item: Item, grup: Item[]): Dalil[] {
  const pertama = item.dalil[0]?.rujukan ?? '';
  const m = pertama.match(/^Sama dengan (pagi-\d+)/);
  if (m) {
    const sumber = grup.find((x) => x.id === m[1]) ?? SEMUA.pagi.find((x) => x.id === m[1]);
    if (sumber) return sumber.dalil;
  }
  return item.dalil;
}

function catatanStatus(id: string) {
  return SEMUA.catatan_akhir.find((c) => c.untuk === id);
}

export default function DzikirWaktu() {
  const { waktu } = useLocalSearchParams<{ waktu: string }>();
  const grup = waktu === 'petang' ? SEMUA.petang : SEMUA.pagi;
  const judulGrup = waktu === 'petang' ? 'Dzikir Petang' : 'Dzikir Pagi';
  const { skala, ubah } = useUkuran();
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const [dalilTerbuka, setDalilTerbuka] = useState<string | null>(null);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <Text style={[gaya.subjudul, { marginBottom: 4 }]}>{judulGrup} · {grup.length} dzikir</Text>

      {grup.map((it) => {
        const buka = terbuka === it.id;
        const dalil = dalilEfektif(it, grup);
        const catatan = catatanStatus(it.id);
        const bacaan = typeof it.jumlah_bacaan === 'number' ? `Dibaca ${it.jumlah_bacaan} x` : `Dibaca ${it.jumlah_bacaan}`;

        return (
          <TouchableOpacity key={it.id} style={gaya.kartu} onPress={() => setTerbuka(buka ? null : it.id)} activeOpacity={0.8}>
            <Text style={[gaya.judul, { fontSize: 16 * skala }]}>{it.judul}</Text>
            <Text style={[gaya.label, { marginTop: 4, color: warna.utama, fontSize: 13 * skala }]}>{bacaan}</Text>
            <Text style={{ marginTop: 6, fontSize: 14 * skala, color: warna.teks }}>{it.faedah_singkat}</Text>

            {buka && (
              <View style={{ marginTop: 12, gap: 12 }}>
                {it.arab ? (
                  <Text style={{ fontSize: 24 * skala, lineHeight: 44 * skala, textAlign: 'right', color: warna.teks }}>{it.arab}</Text>
                ) : null}
                {it.latin ? <Text style={{ fontSize: 15 * skala, fontStyle: 'italic', color: warna.utama }}>{it.latin}</Text> : null}
                {it.arti ? <Text style={{ fontSize: 15 * skala, color: warna.teks }}>{it.arti}</Text> : null}

                {it.catatan_kaki ? (
                  <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: warna.garis, paddingTop: 10 }}>
                    <Text style={{ fontSize: 13 * skala, color: warna.teksLemah }}>Catatan: {it.catatan_kaki}</Text>
                  </View>
                ) : null}

                {catatan && (
                  <View style={gaya.peringatan}>
                    <Text style={[gaya.peringatanTeks, { fontSize: 13 * skala }]}>{catatan.penjelasan}</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={gaya.tombolSekunder}
                  onPress={() => setDalilTerbuka(dalilTerbuka === it.id ? null : it.id)}>
                  <Text style={gaya.tombolSekunderTeks}>
                    {dalilTerbuka === it.id ? 'Tutup dalil' : `Lihat dalil (${dalil.length})`}
                  </Text>
                </TouchableOpacity>

                {dalilTerbuka === it.id &&
                  dalil.map((d, i) => (
                    <View key={i} style={{ backgroundColor: warna.latar, borderRadius: 10, padding: 10, gap: 4 }}>
                      <Text style={{ fontSize: 14 * skala, color: warna.teks, fontWeight: '600' }}>{d.rujukan}</Text>
                      <Text style={{ fontSize: 13 * skala, color: warna.teksLemah }}>Derajat: {d.derajat}</Text>
                      <Text style={{ fontSize: 12 * skala, color: warna.teksLemah }}>Dicek di: {d.sumber_cek}</Text>
                    </View>
                  ))}
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
