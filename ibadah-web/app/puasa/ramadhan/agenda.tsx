import { useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';

import { kunciHari } from '../../../src/lib/checklist';
import { geserHari, tanggalDari } from '../../../src/lib/statistik';
import { DALIL } from '../../../src/lib/puasa';
import { AGENDA, JUMLAH_AMALAN, toggleAmalan, useRamadhan } from '../../../src/lib/ramadhan';
import { KartuDalil } from '../../../src/components/dalil';
import { BarProgres } from '../../../src/components/bar-progres';
import { gaya, warna } from '../../../src/ui';

// Agenda 24 jam Ramadhan (diringkas dari "24 Jam di Bulan Ramadhan", Abduh Tuasikal) sebagai ceklis harian.
export default function AgendaRamadhan() {
  const r = useRamadhan();
  const hariIni = kunciHari();
  const [hari, setHari] = useState(hariIni);
  const [dalilBuka, setDalilBuka] = useState<string | null>(null);
  const selesai = new Set(r?.agenda[hari] ?? []);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={gaya.baris}>
        <TouchableOpacity style={gaya.tombolSekunder} onPress={() => setHari(geserHari(hari, -1))}>
          <Text style={gaya.tombolSekunderTeks}>‹</Text>
        </TouchableOpacity>
        <Text style={gaya.judul}>{tanggalDari(hari).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}</Text>
        <TouchableOpacity style={[gaya.tombolSekunder, hari >= hariIni && { opacity: 0.4 }]} disabled={hari >= hariIni} onPress={() => setHari(geserHari(hari, 1))}>
          <Text style={gaya.tombolSekunderTeks}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={gaya.kartu}>
        <View style={gaya.baris}>
          <Text style={gaya.judul}>
            {selesai.size} dari {JUMLAH_AMALAN} amalan
          </Text>
          <Text style={{ fontSize: 20, fontWeight: '800', color: warna.utama }}>{Math.round((selesai.size / JUMLAH_AMALAN) * 100)}%</Text>
        </View>
        <View style={{ marginTop: 8 }}>
          <BarProgres nilai={selesai.size / JUMLAH_AMALAN} tinggi={10} />
        </View>
        <Text style={[gaya.label, { marginTop: 8 }]}>
          Bukan kewajiban harus semua; pilih yang mampu dijaga. Amal yang paling dicintai Allah adalah yang kontinu walau sedikit.
        </Text>
      </View>

      {AGENDA.map((g) => {
        const n = g.amalan.filter((a) => selesai.has(a.id)).length;
        return (
          <View key={g.waktu} style={gaya.kartu}>
            <View style={gaya.baris}>
              <Text style={[gaya.judul, { fontSize: 16 }]}>
                {g.ikon} {g.waktu}
              </Text>
              <Text style={gaya.label}>
                {n}/{g.amalan.length}
              </Text>
            </View>
            {g.amalan.map((a) => {
              const ok = selesai.has(a.id);
              return (
                <View key={a.id} style={{ marginTop: 10 }}>
                  <TouchableOpacity onPress={() => toggleAmalan(hari, a.id)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 7,
                        borderWidth: 2,
                        borderColor: ok ? warna.utama : warna.garis,
                        backgroundColor: ok ? warna.utama : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      {ok && <Text style={{ color: '#FFF', fontWeight: '800' }}>✓</Text>}
                    </View>
                    <Text style={{ flex: 1, color: ok ? warna.teksLemah : warna.teks, lineHeight: 21, textDecorationLine: ok ? 'line-through' : 'none' }}>{a.teks}</Text>
                    {a.dalil && DALIL[a.dalil] && (
                      <TouchableOpacity onPress={() => setDalilBuka(dalilBuka === a.id ? null : a.id)}>
                        <Text style={{ color: warna.utama, fontSize: 12, fontWeight: '700' }}>dalil</Text>
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                  {dalilBuka === a.id && a.dalil && DALIL[a.dalil] && (
                    <View style={{ marginTop: 8 }}>
                      <KartuDalil d={DALIL[a.dalil]} terbukaAwal />
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        );
      })}
      <Text style={[gaya.label, { textAlign: 'center' }]}>Diringkas dari e-book "24 Jam di Bulan Ramadhan" (Muhammad Abduh Tuasikal).</Text>
    </ScrollView>
  );
}
