import { useCallback, useMemo, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { ambilItem, ambilLog, kunciHari, type Item, type Log } from '../../src/lib/checklist';
import { AMBANG_KONSISTEN, hitungRangkuman, kalender, tanggalDari } from '../../src/lib/statistik';
import { hariUzur } from '../../src/lib/siklus/uzur';
import { BarProgres } from '../../src/components/bar-progres';
import { gaya, warna } from '../../src/ui';

const MINGGU = 6;
const NAMA_HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

// Warna sel kalender sesuai persentase selesai
function warnaSel(p: number | null): string {
  if (p === null) return 'transparent';
  if (p === 0) return '#ECEFEE';
  if (p < 50) return '#C7E5E0';
  if (p < AMBANG_KONSISTEN) return '#7CC4B9';
  if (p < 100) return '#2F9C8E';
  return warna.utama;
}

export default function StatistikChecklist() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [log, setLog] = useState<Log>({});
  const [semuaCapaian, setSemuaCapaian] = useState(false);
  const [uzur, setUzur] = useState<Set<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setItems(await ambilItem());
        setLog(await ambilLog());
        setUzur(await hariUzur());
      })();
    }, [])
  );

  const hariIni = kunciHari();
  const r = useMemo(() => hitungRangkuman(items, log, hariIni, uzur), [items, log, hariIni, uzur]);
  const kal = useMemo(() => kalender(items, log, MINGGU, hariIni, uzur), [items, log, hariIni, uzur]);

  if (!items.length) return <View style={gaya.layar} />;

  const tercapai = r.capaian.filter((c) => c.tercapai).length;
  const capaianTampil = semuaCapaian ? r.capaian : r.capaian.slice(0, 6);
  const perItem = [...r.perItem].sort((a, b) => b.persen30 - a.persen30);

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      {/* Ringkasan */}
      <View style={gaya.kartu}>
        <Text style={gaya.label}>Hari ini</Text>
        <View style={[gaya.baris, { marginTop: 2 }]}>
          <Text style={gaya.judul}>
            {r.hariIni.selesai} dari {r.hariIni.total} selesai
          </Text>
          <Text style={{ fontSize: 22, fontWeight: '700', color: warna.utama }}>{r.hariIni.persen}%</Text>
        </View>
        <View style={{ marginTop: 8 }}>
          <BarProgres nilai={r.hariIni.persen / 100} tinggi={10} />
        </View>
        <View style={{ flexDirection: 'row', marginTop: 14, gap: 8 }}>
          <Angka label="Rata-rata 7 hari" nilai={`${r.rata7}%`} />
          <Angka label="Rata-rata 30 hari" nilai={`${r.rata30}%`} />
          <Angka label="Hari sempurna" nilai={String(r.hariSempurna)} />
        </View>
      </View>

      {/* Rantai */}
      <View style={[gaya.kartu, { flexDirection: 'row', gap: 8 }]}>
        <Angka
          label={`Rantai istiqamah (≥${AMBANG_KONSISTEN}%)`}
          nilai={`🔥 ${r.rantaiKonsisten} hari`}
          catatan={`Terbaik ${r.rantaiKonsistenTerbaik} hari`}
        />
        <Angka
          label="Rantai hari sempurna"
          nilai={`⭐ ${r.rantaiSempurna} hari`}
          catatan={`Terbaik ${r.rantaiSempurnaTerbaik} hari`}
        />
      </View>

      {/* Kalender */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Riwayat {MINGGU} minggu</Text>
        <Text style={gaya.subjudul}>Ketuk tanggal untuk melihat atau melengkapi checklist hari itu.</Text>
        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          {NAMA_HARI.map((n) => (
            <Text key={n} style={[gaya.label, { flex: 1, textAlign: 'center', fontSize: 11 }]}>
              {n}
            </Text>
          ))}
        </View>
        {kal.map((baris, i) => (
          <View key={i} style={{ flexDirection: 'row', marginTop: 4 }}>
            {baris.map((sel, j) => (
              <View key={j} style={{ flex: 1, aspectRatio: 1, padding: 2 }}>
                {sel && (
                  <TouchableOpacity
                    disabled={sel.persen === null}
                    onPress={() => router.push({ pathname: '/checklist', params: { tanggal: sel.hari } })}
                    style={{
                      flex: 1,
                      borderRadius: 8,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: warnaSel(sel.persen),
                      borderWidth: sel.hariIni ? 2 : 0,
                      borderColor: warna.teks,
                    }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: sel.persen !== null && sel.persen >= 50 ? '#FFFFFF' : warna.teksLemah,
                      }}>
                      {tanggalDari(sel.hari).getDate()}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10, justifyContent: 'flex-end' }}>
          <Text style={gaya.label}>0%</Text>
          {[0, 30, 60, 90, 100].map((p) => (
            <View key={p} style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: warnaSel(p) }} />
          ))}
          <Text style={gaya.label}>100%</Text>
        </View>
      </View>

      {/* Papan capaian */}
      <View style={gaya.kartu}>
        <View style={gaya.baris}>
          <Text style={gaya.judul}>Papan Capaian</Text>
          <Text style={gaya.label}>
            {tercapai}/{r.capaian.length} terbuka
          </Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {capaianTampil.map((c) => (
            <View
              key={c.id}
              style={{
                width: '48.5%',
                borderRadius: 12,
                padding: 10,
                backgroundColor: c.tercapai ? warna.utamaTerang : warna.latar,
                borderWidth: 1,
                borderColor: c.tercapai ? warna.utama : warna.garis,
              }}>
              <Text style={{ fontSize: 26, opacity: c.tercapai ? 1 : 0.35 }}>{c.ikon}</Text>
              <Text style={{ fontSize: 14, fontWeight: '700', color: warna.teks, marginTop: 4 }}>{c.judul}</Text>
              <Text style={[gaya.label, { fontSize: 12, marginTop: 2 }]}>{c.syarat}</Text>
              <View style={{ marginTop: 8 }}>
                <BarProgres nilai={c.nilai / c.target} tinggi={6} />
              </View>
              <Text style={[gaya.label, { fontSize: 11, marginTop: 4 }]}>
                {c.tercapai ? 'Tercapai' : `${c.nilai.toLocaleString('id-ID')} / ${c.target.toLocaleString('id-ID')}`}
              </Text>
            </View>
          ))}
        </View>
        {r.capaian.length > 6 && (
          <TouchableOpacity style={[gaya.tombolSekunder, { marginTop: 12 }]} onPress={() => setSemuaCapaian(!semuaCapaian)}>
            <Text style={gaya.tombolSekunderTeks}>{semuaCapaian ? 'Tampilkan lebih sedikit' : 'Lihat semua capaian'}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Per item */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Konsistensi per item</Text>
        <Text style={gaya.subjudul}>
          Persentase hari selesai dalam {perItem[0]?.hari30 ?? 0} hari terakhir
        </Text>
        {perItem.map((s) => (
          <View key={s.item.id} style={{ marginTop: 12 }}>
            <View style={gaya.baris}>
              <Text style={{ fontSize: 15, color: warna.teks, flex: 1 }}>{s.item.judul}</Text>
              <Text style={{ fontSize: 14, fontWeight: '700', color: warna.utama }}>{s.persen30}%</Text>
            </View>
            <View style={{ marginTop: 4 }}>
              <BarProgres nilai={s.persen30 / 100} tinggi={6} />
            </View>
            <Text style={[gaya.label, { fontSize: 12, marginTop: 3 }]}>
              {s.rantai > 0 ? `🔥 ${s.rantai} hari berturut-turut · ` : ''}terbaik {s.rantaiTerbaik} hari
              {s.item.jenis === 'hitung' ? ` · total ${s.jumlah.toLocaleString('id-ID')} ${s.item.satuan ?? ''}` : ''}
            </Text>
          </View>
        ))}
      </View>

      <Text style={[gaya.label, { textAlign: 'center' }]}>
        Statistik memakai daftar item yang berlaku sekarang. Riwayat disimpan sekitar satu tahun.
      </Text>
    </ScrollView>
  );
}

function Angka({ label, nilai, catatan }: { label: string; nilai: string; catatan?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: warna.latar, borderRadius: 10, padding: 10 }}>
      <Text style={[gaya.label, { fontSize: 12 }]}>{label}</Text>
      <Text style={{ fontSize: 18, fontWeight: '700', color: warna.teks, marginTop: 2 }}>{nilai}</Text>
      {catatan && <Text style={[gaya.label, { fontSize: 11, marginTop: 2 }]}>{catatan}</Text>}
    </View>
  );
}
