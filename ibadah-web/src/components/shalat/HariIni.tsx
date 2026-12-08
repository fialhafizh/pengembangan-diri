import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { formatDurasi, jedaHarian } from '../../lib/jadwal-tahun';
import type { JadwalHari } from '../../lib/prayer';
import { warna } from '../../ui';
import { BatangDatar, useLebar } from '../viz/dasar';
import { BusurHari } from '../viz/waktu';

export const URUTAN = [
  ['subuh', 'Subuh'],
  ['terbit', 'Terbit'],
  ['dzuhur', 'Dzuhur'],
  ['ashar', 'Ashar'],
  ['maghrib', 'Maghrib'],
  ['isya', 'Isya'],
] as const;

export const jam = (d: Date) => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });

/** Detik sekarang, diperbarui tiap detik (hanya saat layar tampil). */
export function useDetik(): Date {
  const [t, setT] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setT(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return t;
}

/** Shalat berikutnya (melewati Terbit) dan sisa waktunya. Setelah Isya → Subuh besok. */
export function berikutnya(j: JadwalHari, besok: JadwalHari | null, sekarang: Date): { nama: string; waktu: Date; sebelum: { nama: string; waktu: Date } | null } {
  const daftar = URUTAN.filter(([k]) => k !== 'terbit').map(([k, n]) => ({ nama: n, waktu: j[k] }));
  const i = daftar.findIndex((x) => x.waktu > sekarang);
  if (i >= 0) return { ...daftar[i], sebelum: i > 0 ? daftar[i - 1] : null };
  return { nama: 'Subuh', waktu: besok?.subuh ?? new Date(j.subuh.getTime() + 86400_000), sebelum: daftar[daftar.length - 1] };
}

const dua = (n: number) => String(n).padStart(2, '0');
export function sisa(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${dua(Math.floor(s / 3600))}:${dua(Math.floor((s % 3600) / 60))}:${dua(s % 60)}`;
}

/** Kartu utama: hitung mundur, progres menuju shalat berikutnya, busur hari, dan 6 waktu. */
export function KartuHariIni({ j, besok, judulLokasi }: { j: JadwalHari; besok: JadwalHari | null; judulLokasi?: string }) {
  const sekarang = useDetik();
  const [lebar, onLayout] = useLebar();
  const [sorot, setSorot] = useState<string | null>(null);
  const b = berikutnya(j, besok, sekarang);
  const total = b.sebelum ? b.waktu.getTime() - b.sebelum.waktu.getTime() : 0;
  const jalan = b.sebelum ? (sekarang.getTime() - b.sebelum.waktu.getTime()) / total : 0;

  return (
    <View style={{ backgroundColor: warna.kartu, borderRadius: 18, borderWidth: 1, borderColor: warna.garis, overflow: 'hidden' }}>
      <View style={{ backgroundColor: '#134E4A', padding: 18, gap: 4 }}>
        {judulLokasi ? <Text style={{ color: '#99F6E4', fontSize: 12 }}>📍 {judulLokasi}</Text> : null}
        <Text style={{ color: '#CCFBF1', fontSize: 14 }}>Menuju {b.nama} · {jam(b.waktu)}</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 40, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: 1 }} accessibilityLiveRegion="polite">
          {sisa(b.waktu.getTime() - sekarang.getTime())}
        </Text>
        {b.sebelum && (
          <View style={{ marginTop: 6 }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}>
              <View style={{ width: `${Math.min(100, Math.max(0, jalan * 100))}%`, height: '100%', backgroundColor: '#5EEAD4', borderRadius: 3 }} />
            </View>
            <Text style={{ color: '#99F6E4', fontSize: 11, marginTop: 4 }}>
              {Math.round(jalan * 100)}% perjalanan dari {b.sebelum.nama} ({jam(b.sebelum.waktu)}) ke {b.nama}
            </Text>
          </View>
        )}
      </View>
      <View style={{ padding: 14, gap: 10 }} onLayout={onLayout}>
        <BusurHari j={j} sekarang={sekarang} lebar={lebar - 28} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {URUTAN.map(([k, n]) => {
            const lewat = j[k] <= sekarang;
            const aktif = n === b.nama && b.waktu === j[k];
            return (
              <Pressable key={k} onHoverIn={() => setSorot(k)} onHoverOut={() => setSorot(null)}
                style={{ flexGrow: 1, flexBasis: 90, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, borderWidth: aktif ? 2 : 1,
                  borderColor: aktif ? warna.utama : sorot === k ? '#94A3B8' : warna.garis, backgroundColor: aktif ? warna.utamaTerang : warna.kartu, opacity: lewat && !aktif ? 0.6 : 1 }}>
                <Text style={{ fontSize: 12, color: warna.teksLemah }}>{lewat ? '✓ ' : ''}{n}</Text>
                <Text style={{ fontSize: 18, fontWeight: '800', color: aktif ? warna.utama : warna.teks, fontVariant: ['tabular-nums'] }}>{jam(j[k])}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** Jeda antarshalat hari ini sebagai batang berlabel. */
export function KartuJeda({ j }: { j: JadwalHari }) {
  const data = jedaHarian(j).map((x) => ({ kunci: x.dari, label: `${x.dari} → ${x.ke}`, nilai: Math.round(x.menit) }));
  const terpanjang = data.reduce((a, d) => (d.nilai > a.nilai ? d : a), data[0]);
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ fontSize: 13, color: warna.teksLemah, lineHeight: 18 }}>
        Jeda terpanjang: <Text style={{ fontWeight: '800', color: warna.teks }}>{terpanjang.label}</Text> ({formatDurasi(terpanjang.nilai)}), waktu terbaik untuk tidur lalu qiyamul lail.
      </Text>
      <BatangDatar data={data} format={formatDurasi} />
    </View>
  );
}
