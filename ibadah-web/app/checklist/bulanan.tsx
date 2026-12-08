import { useCallback, useMemo, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { bagikanTeks } from '../../src/web/unduh';
import { useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';

import { ambilItem, ambilLog, kunciHari, type Item, type Log } from '../../src/lib/checklist';
import { AMBANG_KONSISTEN, tanggalDari } from '../../src/lib/statistik';
import { hariUzur } from '../../src/lib/siklus/uzur';
import { geserBulan, hitungLaporan, predikat } from '../../src/lib/laporan-bulanan';
import { usePuasa } from '../../src/lib/puasa';
import { BarProgres } from '../../src/components/bar-progres';
import { gaya, warna } from '../../src/ui';

const HARI_SINGKAT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function warnaSel(p: number | null): string {
  if (p === null) return '#F1F4F3';
  if (p === 0) return '#E3E8E7';
  if (p < 50) return '#C7E5E0';
  if (p < AMBANG_KONSISTEN) return '#7CC4B9';
  if (p < 100) return '#2F9C8E';
  return '#0B5F57';
}

function Cincin({ persen, ukuran = 132 }: { persen: number; ukuran?: number }) {
  const tebal = 12;
  const r = (ukuran - tebal) / 2;
  const kel = 2 * Math.PI * r;
  return (
    <View style={{ width: ukuran, height: ukuran, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={ukuran} height={ukuran} style={{ position: 'absolute' }}>
        <Circle cx={ukuran / 2} cy={ukuran / 2} r={r} stroke="rgba(255,255,255,0.25)" strokeWidth={tebal} fill="none" />
        <Circle
          cx={ukuran / 2}
          cy={ukuran / 2}
          r={r}
          stroke="#FFFFFF"
          strokeWidth={tebal}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(kel * Math.min(100, persen)) / 100} ${kel}`}
          transform={`rotate(-90 ${ukuran / 2} ${ukuran / 2})`}
        />
      </Svg>
      <Text style={{ color: '#FFF', fontSize: 34, fontWeight: '800' }}>{persen}%</Text>
      <Text style={{ color: '#D7F0EC', fontSize: 12 }}>rata-rata</Text>
    </View>
  );
}

function Grafik({ data, tinggi = 110 }: { data: { label: string; persen: number }[]; tinggi?: number }) {
  const maks = Math.max(1, ...data.map((d) => d.persen));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: tinggi + 34, marginTop: 10 }}>
      {data.map((d) => (
        <View key={d.label} style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontSize: 11, color: warna.teksLemah, marginBottom: 3 }}>{d.persen}%</Text>
          <View style={{ width: '70%', height: Math.max(4, (d.persen / maks) * tinggi), borderRadius: 6, overflow: 'hidden' }}>
            <LinearGradient colors={d.persen === maks ? ['#F59E0B', '#F97316'] : ['#5EC2B5', warna.utama]} style={{ flex: 1 }} />
          </View>
          <Text style={{ fontSize: 11, color: warna.teksLemah, marginTop: 4 }}>{d.label}</Text>
        </View>
      ))}
    </View>
  );
}

export default function LaporanBulanan() {
  const [items, setItems] = useState<Item[]>([]);
  const [log, setLog] = useState<Log>({});
  const [uzur, setUzur] = useState<Set<string>>(new Set());
  const hariIni = kunciHari();
  const [bulan, setBulan] = useState(hariIni.slice(0, 7));
  const puasa = usePuasa();

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setItems(await ambilItem());
        setLog(await ambilLog());
        setUzur(await hariUzur());
      })();
    }, [])
  );

  const hariPuasa = (b: string) => new Set(Object.keys(puasa?.catatan ?? {}).filter((d) => d.startsWith(b) && d <= hariIni));
  const lap = useMemo(() => hitungLaporan(items, log, bulan, hariIni, uzur, hariPuasa(bulan)), [items, log, bulan, hariIni, uzur, puasa]); // eslint-disable-line react-hooks/exhaustive-deps
  const lalu = useMemo(() => hitungLaporan(items, log, geserBulan(bulan, -1), hariIni, uzur), [items, log, bulan, hariIni, uzur]);

  if (!items.length) return <View style={gaya.layar} />;

  const pred = predikat(lap.rata);
  const selisih = lap.rata - lalu.rata;
  const adaLalu = lalu.hariTercatat > 0;
  const bulanIni = bulan === hariIni.slice(0, 7);
  const peringkat = [...lap.perItem].filter((x) => x.hariBerlaku > 0).sort((a, b) => b.persen - a.persen || b.rantaiTerbaik - a.rantaiTerbaik);
  const perhatian = peringkat.filter((x) => x.persen < 50).slice(-3).reverse();
  const tercapai = lap.capaian.filter((c) => c.tercapai).length;

  // Heatmap: baris per minggu (Senin pertama), sel kosong sebelum tanggal 1
  const [y, m] = bulan.split('-').map(Number);
  const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const jumlahHari = new Date(y, m, 0).getDate();
  const persenHari = new Map(lap.hari.map((h) => [h.hari, h.tercatat ? h.persen : null]));
  const sel: ({ tgl: number; p: number | null; kunci: string } | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= jumlahHari; d++) {
    const kunci = `${bulan}-${String(d).padStart(2, '0')}`;
    sel.push({ tgl: d, p: kunci <= hariIni ? (persenHari.get(kunci) ?? null) : null, kunci });
  }
  while (sel.length % 7) sel.push(null);
  const baris = Array.from({ length: sel.length / 7 }, (_, i) => sel.slice(i * 7, i * 7 + 7));

  const fmtHari = (h: string) => tanggalDari(h).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });

  function bagikan() {
    const teks = [
      `📊 Laporan Habit ${lap.namaBulan}`,
      `Rata-rata ${lap.rata}% · ${lap.hariSempurna} hari sempurna · rantai terbaik ${lap.rantaiKonsisten} hari`,
      ...lap.padanan.map((p) => `${p.ikon} ${p.nilai} ${p.label}`),
      peringkat[0] ? `🥇 Habit terbaik: ${peringkat[0].item.judul} (${peringkat[0].persen}%)` : '',
      `🏆 ${tercapai} capaian bulan ini`,
    ]
      .filter(Boolean)
      .join('\n');
    bagikanTeks(teks);
  }

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      {/* Pemilih bulan */}
      <View style={gaya.baris}>
        <TouchableOpacity style={gaya.tombolSekunder} onPress={() => setBulan(geserBulan(bulan, -1))}>
          <Text style={gaya.tombolSekunderTeks}>‹</Text>
        </TouchableOpacity>
        <Text style={[gaya.judul, { fontSize: 18, textTransform: 'capitalize' }]}>{lap.namaBulan}</Text>
        <TouchableOpacity style={[gaya.tombolSekunder, bulanIni && { opacity: 0.4 }]} disabled={bulanIni} onPress={() => setBulan(geserBulan(bulan, 1))}>
          <Text style={gaya.tombolSekunderTeks}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Hero */}
      <LinearGradient colors={['#0F766E', '#14B8A6', '#0EA5E9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Cincin persen={lap.rata} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#FFF', fontSize: 22, fontWeight: '800' }}>{pred.judul}</Text>
            <Text style={{ color: '#E0F7F4', marginTop: 4, lineHeight: 19, fontSize: 13 }}>{pred.ket}</Text>
            {adaLalu && (
              <View style={{ alignSelf: 'flex-start', marginTop: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}>
                  {selisih >= 0 ? '▲' : '▼'} {Math.abs(selisih)} poin dari bulan lalu
                </Text>
              </View>
            )}
          </View>
        </View>
        <View style={{ flexDirection: 'row', marginTop: 18 }}>
          {[
            [lap.hariTercatat, 'hari tercatat'],
            [lap.hariSempurna, 'hari 100%'],
            [lap.rantaiKonsisten, 'rantai ≥80%'],
            [lap.totalCentang, 'habit selesai'],
          ].map(([n, l]) => (
            <View key={l as string} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: '#FFF', fontSize: 22, fontWeight: '800' }}>{n}</Text>
              <Text style={{ color: '#D7F0EC', fontSize: 11, textAlign: 'center' }}>{l}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      {/* Padanan menarik */}
      {lap.padanan.length > 0 && (
        <View style={gaya.kartu}>
          <Text style={gaya.judul}>Bulan ini kamu sudah…</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
            {lap.padanan.map((p) => (
              <View key={p.label} style={{ width: '47%', flexGrow: 1, backgroundColor: warna.utamaTerang, borderRadius: 14, padding: 12 }}>
                <Text style={{ fontSize: 22 }}>{p.ikon}</Text>
                <Text style={{ fontSize: 24, fontWeight: '800', color: warna.utama, marginTop: 4 }}>{p.nilai}</Text>
                <Text style={{ color: warna.teks, fontWeight: '600' }}>{p.label}</Text>
                {p.ket && <Text style={[gaya.label, { fontSize: 11, marginTop: 2 }]}>{p.ket}</Text>}
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Heatmap */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Peta kebiasaan</Text>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          {HARI_SINGKAT.map((h) => (
            <Text key={h} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: warna.teksLemah }}>
              {h}
            </Text>
          ))}
        </View>
        {baris.map((b, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 5, marginTop: 5 }}>
            {b.map((s, j) => (
              <View
                key={j}
                style={{
                  flex: 1,
                  aspectRatio: 1,
                  borderRadius: 8,
                  backgroundColor: s ? warnaSel(s.p) : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: s?.kunci === hariIni ? 2 : 0,
                  borderColor: '#F59E0B',
                }}>
                {s && <Text style={{ fontSize: 11, fontWeight: '600', color: (s.p ?? 0) >= AMBANG_KONSISTEN ? '#FFF' : warna.teks }}>{s.tgl}</Text>}
                {s && uzur.has(s.kunci) && <Text style={{ fontSize: 7, position: 'absolute', top: 2, right: 3 }}>🌸</Text>}
                {s && lap.hariPuasa > 0 && puasa?.catatan[s.kunci] && <Text style={{ fontSize: 7, position: 'absolute', bottom: 1, right: 3 }}>🌙</Text>}
              </View>
            ))}
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10, justifyContent: 'center' }}>
          <Text style={gaya.label}>Sedikit</Text>
          {[0, 30, 60, 90, 100].map((p) => (
            <View key={p} style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: warnaSel(p) }} />
          ))}
          <Text style={gaya.label}>Penuh · 🌸 uzur · 🌙 puasa</Text>
        </View>
      </View>

      {/* Hari terbaik & tersulit */}
      {lap.terbaik && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={[gaya.kartu, { flex: 1, backgroundColor: '#ECFDF5' }]}>
            <Text style={{ fontSize: 22 }}>🌟</Text>
            <Text style={gaya.label}>Hari terbaik</Text>
            <Text style={{ fontWeight: '700', color: warna.teks, marginTop: 2 }}>{fmtHari(lap.terbaik.hari)}</Text>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#047857' }}>{lap.terbaik.persen}%</Text>
          </View>
          {lap.tersulit && (
            <View style={[gaya.kartu, { flex: 1, backgroundColor: '#FFF7ED' }]}>
              <Text style={{ fontSize: 22 }}>🧗</Text>
              <Text style={gaya.label}>Hari paling berat</Text>
              <Text style={{ fontWeight: '700', color: warna.teks, marginTop: 2 }}>{fmtHari(lap.tersulit.hari)}</Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#C2410C' }}>{lap.tersulit.persen}%</Text>
            </View>
          )}
        </View>
      )}

      {/* Grafik */}
      {lap.perMinggu.length > 0 && (
        <View style={gaya.kartu}>
          <Text style={gaya.judul}>Per minggu</Text>
          <Grafik data={lap.perMinggu} />
        </View>
      )}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Hari paling produktif</Text>
        <Text style={gaya.subjudul}>Rata-rata per hari dalam sepekan</Text>
        <Grafik data={lap.perHariMinggu.map((d) => ({ ...d, label: d.label.slice(0, 3) }))} tinggi={90} />
      </View>

      {/* Peringkat habit */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Peringkat habit</Text>
        {peringkat.map((x, i) => (
          <View key={x.item.id} style={{ marginTop: 12 }}>
            <View style={gaya.baris}>
              <Text style={{ flex: 1, color: warna.teks, fontWeight: i < 3 ? '700' : '400' }}>
                {['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`} {x.item.judul}
              </Text>
              <Text style={{ fontWeight: '700', color: warna.utama }}>{x.persen}%</Text>
            </View>
            <View style={{ marginTop: 4 }}>
              <BarProgres nilai={x.persen / 100} tinggi={6} isi={i < 3 ? '#F59E0B' : warna.utama} />
            </View>
            <Text style={[gaya.label, { fontSize: 11, marginTop: 2 }]}>
              {x.hariSelesai}/{x.hariBerlaku} hari · rantai terbaik {x.rantaiTerbaik}
              {x.item.jenis === 'hitung' && x.jumlah ? ` · total ${x.jumlah.toLocaleString('id-ID')} ${x.item.satuan ?? ''}` : ''}
              {x.item.jenis === 'rakaat' && x.jumlah ? ` · ${x.jumlah} rakaat` : ''}
            </Text>
          </View>
        ))}
      </View>

      {perhatian.length > 0 && (
        <View style={[gaya.kartu, { backgroundColor: warna.peringatanLatar }]}>
          <Text style={{ fontWeight: '700', color: warna.peringatan }}>🎯 Fokus bulan depan</Text>
          {perhatian.map((x) => (
            <Text key={x.item.id} style={{ color: warna.peringatan, marginTop: 4 }}>
              • {x.item.judul}: {x.persen}% — coba jadikan target lebih kecil atau pasang pengingat.
            </Text>
          ))}
        </View>
      )}

      {/* Capaian bulan */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>
          Capaian bulan ini · {tercapai}/{lap.capaian.length}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {lap.capaian.map((c) => (
            <View key={c.judul} style={{ width: '31%', flexGrow: 1, alignItems: 'center', padding: 10, borderRadius: 14, backgroundColor: c.tercapai ? '#FEF3C7' : '#F1F4F3', opacity: c.tercapai ? 1 : 0.55 }}>
              <Text style={{ fontSize: 26 }}>{c.tercapai ? c.ikon : '🔒'}</Text>
              <Text style={{ fontWeight: '700', fontSize: 12, color: warna.teks, textAlign: 'center', marginTop: 4 }}>{c.judul}</Text>
              <Text style={{ fontSize: 10, color: warna.teksLemah, textAlign: 'center', marginTop: 2 }}>{c.ket}</Text>
            </View>
          ))}
        </View>
      </View>

      <TouchableOpacity style={gaya.tombol} onPress={bagikan}>
        <Text style={gaya.tombolTeks}>📤 Bagikan laporan</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
