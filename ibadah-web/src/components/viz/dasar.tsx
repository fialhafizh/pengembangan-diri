import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { warna } from '../../ui';

// Kit grafik versi web: ringan (SVG/View), bisa disentuh di HP dan diarahkan kursor di laptop.
// Palet kategori = palet acuan tervalidasi (urutan tetap, jangan diacak). Teks selalu memakai warna teks, bukan warna seri.

export const SERI = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'] as const;
export const GRID = '#EEF3F2';
export const ABU = '#94A3B8';

/** Lebar wadah (untuk grafik responsif). */
export function useLebar(awal = 320): [number, (e: LayoutChangeEvent) => void] {
  const [lebar, setLebar] = useState(awal);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    setLebar((l) => (Math.abs(l - w) > 1 ? w : l));
  }, []);
  return [lebar, onLayout];
}

type PenunjukEvent = { nativeEvent: { clientX?: number; locationX?: number; touches?: { clientX: number }[] }; currentTarget: unknown };

/**
 * Props untuk lapisan penunjuk: posisi kursor/jari → indeks data (0..n-1).
 * Web: pointer (kursor & sentuh). Lepas kursor → null.
 */
export function usePenunjuk(lebar: number, n: number, ubah: (i: number | null) => void, kiri = 0, kanan = 0) {
  const keIndeks = (x: number) => {
    const w = lebar - kiri - kanan;
    if (n <= 1 || w <= 0) return 0;
    return Math.max(0, Math.min(n - 1, Math.round(((x - kiri) / w) * (n - 1))));
  };
  const dari = (e: PenunjukEvent) => {
    const el = e.currentTarget as { getBoundingClientRect?: () => { left: number } } | null;
    const cx = e.nativeEvent.clientX ?? e.nativeEvent.touches?.[0]?.clientX;
    if (el?.getBoundingClientRect && cx !== undefined) return cx - el.getBoundingClientRect().left;
    return e.nativeEvent.locationX ?? 0;
  };
  return {
    onPointerMove: (e: PenunjukEvent) => ubah(keIndeks(dari(e))),
    onPointerDown: (e: PenunjukEvent) => ubah(keIndeks(dari(e))),
    onPointerLeave: () => ubah(null),
  } as object;
}

/** Kartu dengan judul, keterangan, dan isi. */
export function KartuViz({ judul, ket, kanan, children }: { judul: string; ket?: string; kanan?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ backgroundColor: warna.kartu, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: warna.garis, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: warna.teks }}>{judul}</Text>
          {ket ? <Text style={{ fontSize: 13, color: warna.teksLemah, marginTop: 2, lineHeight: 18 }}>{ket}</Text> : null}
        </View>
        {kanan}
      </View>
      {children}
    </View>
  );
}

/** Ubin angka besar (hero number). */
export function Ubin({ ikon, nilai, label, ket, aksen = warna.utama }: { ikon?: string; nilai: string; label: string; ket?: string; aksen?: string }) {
  return (
    <View style={{ flexGrow: 1, flexBasis: 140, backgroundColor: warna.kartu, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: warna.garis }}>
      <Text style={{ fontSize: 12, color: warna.teksLemah, fontWeight: '600' }}>{ikon ? `${ikon}  ` : ''}{label}</Text>
      <Text style={{ fontSize: 26, fontWeight: '800', color: warna.teks, marginTop: 4, fontVariant: ['tabular-nums'] }}>{nilai}</Text>
      <View style={{ height: 3, width: 28, borderRadius: 2, backgroundColor: aksen, marginTop: 6 }} />
      {ket ? <Text style={{ fontSize: 12, color: warna.teksLemah, marginTop: 6, lineHeight: 16 }}>{ket}</Text> : null}
    </View>
  );
}

/** Cincin kemajuan dengan angka di tengah. */
export function Cincin({ persen, ukuran = 120, tebal = 12, warnaIsi = warna.utama, atas, bawah }: { persen: number; ukuran?: number; tebal?: number; warnaIsi?: string; atas?: string; bawah?: string }) {
  const r = (ukuran - tebal) / 2;
  const k = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, persen));
  return (
    <View style={{ width: ukuran, height: ukuran, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(p) }}>
      <Svg width={ukuran} height={ukuran} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={ukuran / 2} cy={ukuran / 2} r={r} stroke={GRID} strokeWidth={tebal} fill="none" />
        <Circle cx={ukuran / 2} cy={ukuran / 2} r={r} stroke={warnaIsi} strokeWidth={tebal} fill="none" strokeLinecap="round" strokeDasharray={`${(k * p) / 100} ${k}`} />
      </Svg>
      <Text style={{ fontSize: ukuran / 4.4, fontWeight: '800', color: warna.teks }}>{atas ?? `${Math.round(p)}%`}</Text>
      {bawah ? <Text style={{ fontSize: 11, color: warna.teksLemah }}>{bawah}</Text> : null}
    </View>
  );
}

export type DataBatang = { kunci: string; label: string; nilai: number; ket?: string };

/**
 * Batang tegak satu seri. Kursor/jari di atas batang → angka tampil di atas grafik.
 * `sorot` menandai satu batang (misal hari ini) dengan warna penuh.
 */
export function BatangTegak({ data, tinggi = 120, warnaBatang = warna.utama, format = (v: number) => String(v), sorot, labelSetiap = 1, kosong = 'Belum ada data' }: {
  data: DataBatang[]; tinggi?: number; warnaBatang?: string; format?: (v: number) => string; sorot?: string; labelSetiap?: number; kosong?: string;
}) {
  const [pilih, setPilih] = useState<number | null>(null);
  const maks = Math.max(1, ...data.map((d) => d.nilai));
  const p = pilih !== null ? data[pilih] : null;
  const total = data.reduce((s, d) => s + d.nilai, 0);
  return (
    <View>
      <Text style={{ fontSize: 12, color: p ? warna.teks : warna.teksLemah, fontWeight: p ? '700' : '400', marginBottom: 6, minHeight: 16 }}>
        {p ? `${p.label}: ${format(p.nilai)}${p.ket ? ` · ${p.ket}` : ''}` : total === 0 ? kosong : `Tertinggi ${format(maks)} · sentuh batang untuk rincian`}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: tinggi + 18, gap: data.length > 20 ? 2 : 4 }}>
        {data.map((d, i) => {
          const aktif = pilih === i || (pilih === null && (!sorot || sorot === d.kunci));
          return (
            <Pressable key={d.kunci} onHoverIn={() => setPilih(i)} onHoverOut={() => setPilih(null)} onPress={() => setPilih(pilih === i ? null : i)}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }} accessibilityLabel={`${d.label}: ${format(d.nilai)}`}>
              <View style={{ width: '100%', maxWidth: 28, height: Math.max(d.nilai > 0 ? 3 : 1, (d.nilai / maks) * tinggi), borderTopLeftRadius: 4, borderTopRightRadius: 4,
                backgroundColor: d.nilai > 0 ? warnaBatang : GRID, opacity: aktif ? 1 : 0.35 }} />
              <Text style={{ fontSize: 10, color: warna.teksLemah, marginTop: 4, height: 14 }} numberOfLines={1}>{i % labelSetiap === 0 ? d.label : ''}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Batang mendatar berlabel langsung (nama di kiri, angka di kanan). */
export function BatangDatar({ data, warnaBatang = warna.utama, format = (v: number) => String(v), onPilih, aktif }: {
  data: (DataBatang & { warna?: string })[]; warnaBatang?: string; format?: (v: number) => string; onPilih?: (kunci: string) => void; aktif?: string | null;
}) {
  const maks = Math.max(1, ...data.map((d) => d.nilai));
  return (
    <View style={{ gap: 8 }}>
      {data.map((d) => {
        const redup = aktif && aktif !== d.kunci;
        return (
          <Pressable key={d.kunci} onPress={onPilih ? () => onPilih(d.kunci) : undefined} disabled={!onPilih} accessibilityRole={onPilih ? 'button' : undefined}
            accessibilityState={onPilih ? { selected: aktif === d.kunci } : undefined} style={{ opacity: redup ? 0.45 : 1 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3, gap: 8 }}>
              <Text style={{ fontSize: 13, color: warna.teks, fontWeight: aktif === d.kunci ? '800' : '500', flex: 1 }} numberOfLines={1}>{d.label}</Text>
              <Text style={{ fontSize: 13, color: warna.teks, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{format(d.nilai)}</Text>
            </View>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: GRID, overflow: 'hidden' }}>
              <View style={{ width: `${(d.nilai / maks) * 100}%`, height: '100%', borderRadius: 5, backgroundColor: d.warna ?? warnaBatang }} />
            </View>
            {d.ket ? <Text style={{ fontSize: 11, color: warna.teksLemah, marginTop: 2 }}>{d.ket}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Batang bertumpuk 100% dengan legenda berlabel (identitas tidak hanya lewat warna). */
export function BatangProporsi({ bagian }: { bagian: { label: string; nilai: number; warna: string }[] }) {
  const total = Math.max(1, bagian.reduce((s, b) => s + b.nilai, 0));
  const isi = bagian.filter((b) => b.nilai > 0);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', height: 18, borderRadius: 9, overflow: 'hidden', gap: 2, backgroundColor: warna.kartu }}>
        {isi.map((b) => <View key={b.label} style={{ flex: b.nilai, backgroundColor: b.warna }} accessibilityLabel={`${b.label} ${Math.round((b.nilai / total) * 100)}%`} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {isi.map((b) => (
          <View key={b.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: b.warna }} />
            <Text style={{ fontSize: 12, color: warna.teks }}>{b.label} <Text style={{ fontWeight: '700' }}>{b.nilai}</Text> ({Math.round((b.nilai / total) * 100)}%)</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Chip pilihan (filter satu baris). */
export function Chip({ teks, aktif, onPress, warnaTitik }: { teks: string; aktif: boolean; onPress: () => void; warnaTitik?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: aktif }}
      style={(st) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1,
        borderColor: aktif ? warna.utama : warna.garis, backgroundColor: aktif ? warna.utamaTerang : (st as { hovered?: boolean }).hovered ? '#F1F5F4' : warna.kartu })}>
      {warnaTitik ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: warnaTitik }} /> : null}
      <Text style={{ fontSize: 13, fontWeight: aktif ? '700' : '500', color: aktif ? warna.utama : warna.teks }}>{teks}</Text>
    </Pressable>
  );
}
