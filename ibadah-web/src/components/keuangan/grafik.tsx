import { useState } from 'react';
import { Pressable, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { ringkas, rupiah } from '../../lib/keuangan/format';
import type { Irisan, Titik } from '../../lib/keuangan/statistik';
import { warna } from '../../ui';

// Grafik buatan sendiri di atas react-native-svg: ringan, jalan di Expo Go, dan bisa diketuk.

const ABU = '#94A3B8';

// Garis dengan area, garis pembanding putus-putus, dan garis rata-rata. Ketuk kolom untuk melihat angkanya.
export function GrafikGaris({
  titik, pembanding, rata, lebar, tinggi = 160, warnaGaris = warna.utama, labelTitik,
}: {
  titik: Titik[]; pembanding?: Titik[]; rata?: number; lebar: number; tinggi?: number; warnaGaris?: string;
  labelTitik?: (t: Titik, i: number) => string;
}) {
  const [pilih, setPilih] = useState<number | null>(null);
  const n = Math.max(titik.length, pembanding?.length ?? 0, 2);
  const maks = Math.max(1, ...titik.map((t) => t.nilai), ...(pembanding ?? []).map((t) => t.nilai), rata ?? 0);
  const atas = 8, bawah = tinggi - 4;
  const x = (i: number) => (i / (n - 1)) * (lebar - 8) + 4;
  const y = (v: number) => bawah - (v / maks) * (bawah - atas);
  const jalur = (t: Titik[]) => t.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.nilai).toFixed(1)}`).join(' ');
  const g = jalur(titik);
  const area = titik.length ? `${g} L${x(titik.length - 1).toFixed(1)} ${bawah} L${x(0).toFixed(1)} ${bawah} Z` : '';
  const p = pilih !== null ? titik[pilih] : null;
  const keterangan = p ? `${labelTitik ? labelTitik(p, pilih!) : p.label}: ${rupiah(p.nilai)}${pembanding?.[pilih!] ? ` · sebelumnya ${rupiah(pembanding[pilih!].nilai)}` : ''}` : `Puncak ${ringkas(maks)} · ketuk grafik untuk rincian`;
  return (
    <View>
      <Text style={{ fontSize: 12, color: p ? warna.teks : warna.teksLemah, fontWeight: p ? '700' : '400', marginBottom: 4 }}>{keterangan}</Text>
      <View style={{ width: lebar, height: tinggi }}>
        <Svg width={lebar} height={tinggi}>
          {[0.25, 0.5, 0.75].map((f) => (
            <Line key={f} x1={0} x2={lebar} y1={atas + (bawah - atas) * f} y2={atas + (bawah - atas) * f} stroke="#EEF3F2" strokeWidth={1} />
          ))}
          {pembanding && <Path d={jalur(pembanding)} fill="none" stroke={ABU} strokeWidth={1.5} strokeDasharray="4 3" />}
          {area ? <Path d={area} fill={warnaGaris} fillOpacity={0.1} /> : null}
          <Path d={g} fill="none" stroke={warnaGaris} strokeWidth={2.5} strokeLinejoin="round" />
          {rata !== undefined && rata > 0 && <Line x1={0} x2={lebar} y1={y(rata)} y2={y(rata)} stroke="#C2410C" strokeWidth={1} strokeDasharray="2 3" />}
          {p && (
            <>
              <Line x1={x(pilih!)} x2={x(pilih!)} y1={atas} y2={bawah} stroke={warna.garis} strokeWidth={1} />
              <Circle cx={x(pilih!)} cy={y(p.nilai)} r={5} fill={warnaGaris} stroke="#FFFFFF" strokeWidth={2} />
            </>
          )}
        </Svg>
        <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, flexDirection: 'row' }}>
          {titik.map((t, i) => (
            <Pressable key={t.kunci} style={{ flex: 1 }} onPress={() => setPilih(pilih === i ? null : i)} accessibilityLabel={`${t.label}, ${rupiah(t.nilai)}`} />
          ))}
        </View>
      </View>
    </View>
  );
}

// Batang (satu atau dua seri berdampingan). Ketuk batang untuk melihat angka.
export function GrafikBatang({
  data, tinggi = 130, warna1 = warna.utama, warna2 = '#CBD5E1', onPilih,
}: {
  data: { kunci: string; label: string; nilai: number; nilai2?: number }[]; tinggi?: number; warna1?: string; warna2?: string;
  onPilih?: (kunci: string) => void;
}) {
  const [pilih, setPilih] = useState<number | null>(null);
  const maks = Math.max(1, ...data.map((d) => Math.max(d.nilai, d.nilai2 ?? 0)));
  const ganda = data.some((d) => d.nilai2 !== undefined);
  const p = pilih !== null ? data[pilih] : null;
  const tinggiBatang = tinggi - 20;
  return (
    <View>
      <Text style={{ fontSize: 12, color: p ? warna.teks : warna.teksLemah, fontWeight: p ? '700' : '400', marginBottom: 4 }}>
        {p ? `${p.label}: ${rupiah(p.nilai)}${p.nilai2 !== undefined ? ` · pembanding ${rupiah(p.nilai2)}` : ''}` : `Tertinggi ${ringkas(maks)} · ketuk batang`}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: tinggi, gap: data.length > 14 ? 2 : 6 }}>
        {data.map((d, i) => (
          <Pressable
            key={d.kunci}
            onPress={() => {
              setPilih(pilih === i ? null : i);
              onPilih?.(d.kunci);
            }}
            style={{ flex: 1, alignItems: 'center', gap: 4 }}
            accessibilityLabel={`${d.label}, ${rupiah(d.nilai)}`}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: tinggiBatang, opacity: pilih === null || pilih === i ? 1 : 0.45 }}>
              {ganda && <View style={{ width: data.length > 8 ? 5 : 10, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: warna2, height: Math.max(2, ((d.nilai2 ?? 0) / maks) * tinggiBatang) }} />}
              <View style={{ width: ganda ? (data.length > 8 ? 5 : 10) : data.length > 14 ? 6 : 16, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: warna1, height: Math.max(d.nilai > 0 ? 2 : 0, (d.nilai / maks) * tinggiBatang) }} />
            </View>
            <Text style={{ fontSize: 10, color: warna.teksLemah }} numberOfLines={1}>{d.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// Donat kategori; ketuk baris legenda untuk menelusuri.
export function Donat({ irisan, ukuran = 140, tengahAtas, tengahBawah, onPilih }: {
  irisan: Irisan[]; ukuran?: number; tengahAtas: string; tengahBawah: string; onPilih?: (i: Irisan) => void;
}) {
  const c = ukuran / 2, R = c - 2, r = c * 0.62;
  let sudut = -Math.PI / 2;
  const tampil = irisan.slice(0, 7);
  const sisa = irisan.slice(7).reduce((s, x) => s + x.persen, 0);
  const daftar = sisa > 0 ? [...tampil, { id: '_sisa', nama: 'Lainnya', ikon: '…', warna: ABU, nilai: irisan.slice(7).reduce((s, x) => s + x.nilai, 0), persen: sisa, jumlah: 0 }] : tampil;
  const t = (rr: number, a: number) => `${(c + rr * Math.cos(a)).toFixed(2)} ${(c + rr * Math.sin(a)).toFixed(2)}`;
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <View style={{ width: ukuran, height: ukuran }}>
        <Svg width={ukuran} height={ukuran}>
          {daftar.length === 1 ? (
            <Circle cx={c} cy={c} r={(R + r) / 2} stroke={daftar[0].warna} strokeWidth={R - r} fill="none" />
          ) : (
            daftar.map((s) => {
              const a0 = sudut, a1 = sudut + (s.persen / 100) * Math.PI * 2 - (daftar.length > 1 ? 0.025 : 0);
              sudut += (s.persen / 100) * Math.PI * 2;
              const besar = a1 - a0 > Math.PI ? 1 : 0;
              return <Path key={s.id} d={`M${t(R, a0)} A${R} ${R} 0 ${besar} 1 ${t(R, a1)} L${t(r, a1)} A${r} ${r} 0 ${besar} 0 ${t(r, a0)} Z`} fill={s.warna} />;
            })
          )}
        </Svg>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: r * 0.35 }}>
          <Text style={{ fontSize: 10, color: warna.teksLemah }}>{tengahAtas}</Text>
          <Text style={{ fontSize: 13, fontWeight: '800', color: warna.teks, textAlign: 'center' }} numberOfLines={2}>{tengahBawah}</Text>
        </View>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {daftar.map((s) => (
          <TouchableOpacity key={s.id} disabled={!onPilih || s.id === '_sisa'} onPress={() => onPilih?.(s)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: s.warna }} />
            <Text style={{ flex: 1, fontSize: 12, color: warna.teks }} numberOfLines={1}>{s.ikon} {s.nama}</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: warna.teks }}>{Math.round(s.persen)}%</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// Batang mendatar berperingkat (per dompet, per kategori, tempat).
export function BatangMendatar({ irisan, onPilih }: { irisan: Irisan[]; onPilih?: (i: Irisan) => void }) {
  const maks = Math.max(1, ...irisan.map((x) => x.nilai));
  return (
    <View style={{ gap: 10 }}>
      {irisan.map((s) => (
        <TouchableOpacity key={s.id} disabled={!onPilih} onPress={() => onPilih?.(s)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 13, color: warna.teks }} numberOfLines={1}>{s.ikon} {s.nama} <Text style={{ color: warna.teksLemah }}>· {s.jumlah}×</Text></Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: warna.teks }}>{rupiah(s.nilai)}</Text>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: '#EEF3F2', marginTop: 4 }}>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: s.warna, width: `${Math.max(2, (s.nilai / maks) * 100)}%` }} />
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const SKALA_PANAS = ['#EEF3F2', '#CCFBF1', '#5EEAD4', '#14B8A6', '#0F766E'];

// Peta panas kalender: kotak per tanggal, kolom Senin–Minggu.
export function PetaPanas({ hari, tingkat, nilai, onPilih }: { hari: string[]; tingkat: number[]; nilai: number[]; onPilih?: (h: string) => void }) {
  if (!hari.length) return null;
  const awal = (new Date(hari[0] + 'T00:00:00').getDay() + 6) % 7;
  const sel: ({ h: string; t: number; v: number } | null)[] = [...Array(awal).fill(null), ...hari.map((h, i) => ({ h, t: tingkat[i], v: nilai[i] }))];
  while (sel.length % 7) sel.push(null);
  const baris = Array.from({ length: sel.length / 7 }, (_, i) => sel.slice(i * 7, i * 7 + 7));
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
          <Text key={d} style={{ flex: 1, textAlign: 'center', fontSize: 10, color: warna.teksLemah }}>{d}</Text>
        ))}
      </View>
      {baris.map((b, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 5 }}>
          {b.map((s, j) =>
            s ? (
              <TouchableOpacity
                key={s.h}
                onPress={() => onPilih?.(s.h)}
                accessibilityLabel={`Tanggal ${parseInt(s.h.slice(8), 10)}, ${rupiah(s.v)}`}
                style={{ flex: 1, height: 34, borderRadius: 8, backgroundColor: SKALA_PANAS[s.t], alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 11, color: s.t >= 3 ? '#FFFFFF' : warna.teksLemah, fontWeight: '600' }}>{parseInt(s.h.slice(8), 10)}</Text>
              </TouchableOpacity>
            ) : (
              <View key={`k${j}`} style={{ flex: 1 }} />
            )
          )}
        </View>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
        <Text style={{ fontSize: 10, color: warna.teksLemah }}>hemat</Text>
        {SKALA_PANAS.map((w) => (
          <View key={w} style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: w }} />
        ))}
        <Text style={{ fontSize: 10, color: warna.teksLemah }}>boros</Text>
      </View>
    </View>
  );
}

// Sekadar kotak legenda kecil di bawah grafik.
export function Legenda({ isi }: { isi: { warna: string; teks: string; putus?: boolean }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 }}>
      {isi.map((l) => (
        <View key={l.teks} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Svg width={16} height={8}>
            {l.putus ? <Line x1={0} x2={16} y1={4} y2={4} stroke={l.warna} strokeWidth={2} strokeDasharray="3 2" /> : <Rect x={0} y={1} width={16} height={6} rx={3} fill={l.warna} />}
          </Svg>
          <Text style={{ fontSize: 11, color: warna.teksLemah }}>{l.teks}</Text>
        </View>
      ))}
    </View>
  );
}
