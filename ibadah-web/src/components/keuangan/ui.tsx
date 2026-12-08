import { useEffect } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { usePesan } from '../../lib/keuangan/db';
import { rupiah, tekanTombol } from '../../lib/keuangan/format';
import type { Dompet, Kategori, StatusFilter, Transaksi } from '../../lib/keuangan/tipe';
import { gaya, warna } from '../../ui';

// Komponen kecil yang dipakai berulang di menu Catatan Keuangan.

export const MERAH = '#B91C1C';
export const HIJAU = '#15803D';
export const getar = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

// Papan angka sendiri: digit, 000, hapus, +, −, kosongkan.
const TOMBOL = ['1', '2', '3', '⌫', '4', '5', '6', '+', '7', '8', '9', '−', '000', '0', '00', 'C'];
export function PapanAngka({ isian, ubah }: { isian: string; ubah: (s: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {TOMBOL.map((k) => {
        const fungsi = /[⌫+−C]/.test(k);
        return (
          <TouchableOpacity
            key={k}
            onPress={() => {
              getar();
              ubah(tekanTombol(isian, k));
            }}
            onLongPress={k === '⌫' ? () => ubah('') : undefined}
            accessibilityLabel={k === '⌫' ? 'Hapus satu angka (tahan untuk kosongkan)' : k === 'C' ? 'Kosongkan' : k === '−' ? 'Kurang' : k === '+' ? 'Tambah' : k}
            style={{ width: '22.9%', height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: fungsi ? warna.utamaTerang : '#F1F5F4' }}>
            <Text style={{ fontSize: 22, fontWeight: '700', color: fungsi ? warna.utama : warna.teks }}>{k}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Chip({ teks, aktif, onPress, warnaAktif = warna.utama, kecil }: { teks: string; aktif?: boolean; onPress: () => void; warnaAktif?: string; kecil?: boolean }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{ borderRadius: 999, paddingHorizontal: kecil ? 10 : 13, paddingVertical: kecil ? 6 : 8, borderWidth: 1, borderColor: aktif ? warnaAktif : warna.garis, backgroundColor: aktif ? warnaAktif : warna.kartu }}>
      <Text style={{ fontSize: kecil ? 12 : 13, fontWeight: '600', color: aktif ? '#FFFFFF' : warna.teks }}>{teks}</Text>
    </TouchableOpacity>
  );
}

// Chip filter tiga keadaan: netral → ✓ hanya ini → ✕ kecualikan → netral.
export function ChipTiga({ teks, status, onPress }: { teks: string; status?: StatusFilter; onPress: () => void }) {
  const gayaStatus =
    status === 1 ? { borderColor: warna.utama, backgroundColor: warna.utama } : status === 2 ? { borderColor: MERAH, backgroundColor: '#FEE2E2' } : { borderColor: warna.garis, backgroundColor: warna.kartu };
  return (
    <TouchableOpacity
      onPress={() => {
        getar();
        onPress();
      }}
      accessibilityLabel={`${teks}, ${status === 1 ? 'hanya ini' : status === 2 ? 'dikecualikan' : 'netral'}`}
      style={[{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, minHeight: 40, justifyContent: 'center' }, gayaStatus]}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: status === 1 ? '#FFFFFF' : status === 2 ? '#991B1B' : warna.teks, textDecorationLine: status === 2 ? 'line-through' : 'none' }}>
        {status === 1 ? '✓ ' : status === 2 ? '✕ ' : ''}
        {teks}
      </Text>
    </TouchableOpacity>
  );
}

export const putarStatus = (r: Record<string, StatusFilter>, id: string): Record<string, StatusFilter> => {
  const n = { ...r };
  const s = ((n[id] ?? 0) + 1) % 3;
  if (s) n[id] = s as StatusFilter;
  else delete n[id];
  return n;
};

export function Ikon({ ikon, latar, ukuran = 40 }: { ikon: string; latar: string; ukuran?: number }) {
  return (
    <View style={{ width: ukuran, height: ukuran, borderRadius: ukuran * 0.3, backgroundColor: latar + '22', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: ukuran * 0.48 }}>{ikon}</Text>
    </View>
  );
}

// Satu baris transaksi di daftar: ikon kategori, catatan, kategori · dompet · jam, nominal berwarna.
export function BarisTransaksi({ t, kategori, dompet, onPress, onLongPress, sembunyi }: {
  t: Transaksi; kategori: Map<string, Kategori>; dompet: Map<string, Dompet>; onPress: () => void; onLongPress?: () => void; sembunyi?: boolean;
}) {
  const k = t.kategoriId ? kategori.get(t.kategoriId) : null;
  const d = dompet.get(t.dompetId), ke = t.keDompetId ? dompet.get(t.keDompetId) : null;
  const judul = t.catatan || t.tempat || (t.jenis === 'pindah' ? 'Pindah dana' : k?.nama ?? '—');
  const rincian =
    t.jenis === 'pindah'
      ? `${d?.nama ?? '?'} → ${ke?.nama ?? '?'}${t.biayaAdmin ? ` · admin ${rupiah(t.biayaAdmin)}` : ''}`
      : `${k?.nama ?? '—'} · ${d?.nama ?? '?'}`;
  const nominal = sembunyi ? '••••' : t.jenis === 'keluar' ? `−${rupiah(t.jumlah).slice(2)}` : t.jenis === 'masuk' ? `+${rupiah(t.jumlah).slice(2)}` : rupiah(t.jumlah).slice(2);
  return (
    <TouchableOpacity onPress={onPress} onLongPress={onLongPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
      <Ikon ikon={t.jenis === 'pindah' ? '🔁' : k?.ikon ?? '❔'} latar={t.jenis === 'pindah' ? warna.utama : k?.warna ?? '#94A3B8'} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: warna.teks }} numberOfLines={1}>{judul}</Text>
        <Text style={{ fontSize: 12, color: warna.teksLemah }} numberOfLines={1}>
          {rincian} · {t.waktu.slice(11, 16)}
          {t.label.length ? ` · ${t.label.map((l) => '#' + l).join(' ')}` : ''}
          {t.cocok ? ' · ✓' : ''}
        </Text>
      </View>
      <Text style={{ fontSize: 15, fontWeight: '700', color: t.jenis === 'keluar' ? MERAH : t.jenis === 'masuk' ? HIJAU : warna.teksLemah }}>{nominal}</Text>
    </TouchableOpacity>
  );
}

export function KartuAngka({ judul, nilai, ket, warnaKet, warnaNilai }: { judul: string; nilai: string; ket?: string; warnaKet?: string; warnaNilai?: string }) {
  return (
    <View style={[gaya.kartu, { flex: 1, padding: 12, minWidth: '46%' }]}>
      <Text style={{ fontSize: 12, color: warna.teksLemah }}>{judul}</Text>
      <Text style={{ fontSize: 18, fontWeight: '800', color: warnaNilai ?? warna.teks, marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit>{nilai}</Text>
      {ket ? <Text style={{ fontSize: 12, color: warnaKet ?? warna.teksLemah, marginTop: 2 }} numberOfLines={2}>{ket}</Text> : null}
    </View>
  );
}

// Pesan singkat melayang di bawah layar, dengan tombol aksi (misalnya "Batalkan"). Hilang sendiri setelah 5 detik.
export function Toast() {
  const { pesan, tutup } = usePesan();
  useEffect(() => {
    if (!pesan?.teks) return;
    const t = setTimeout(tutup, 5000);
    return () => clearTimeout(t);
    // pewaktu hanya dimulai ulang saat pesannya berganti
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pesan]);
  if (!pesan?.teks) return null;
  return (
    <View style={{ position: 'absolute', left: 16, right: 16, bottom: 28, backgroundColor: '#1F2D2B', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text style={{ flex: 1, color: '#FFFFFF', fontSize: 14 }}>{pesan.teks}</Text>
      {pesan.aksi && (
        <TouchableOpacity
          onPress={() => {
            pesan.aksi?.jalankan();
            tutup();
          }}
          style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
          <Text style={{ color: '#5EEAD4', fontWeight: '800', fontSize: 14 }}>{pesan.aksi.label}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// Isian rupiah biasa (keyboard angka), menampilkan titik ribuan.
export function IsianRupiah({ nilai, ubah, label, bolehMinus }: { nilai: number; ubah: (n: number) => void; label: string; bolehMinus?: boolean }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontSize: 13, color: warna.teksLemah }}>{label}</Text>
      <TextInput
        value={nilai ? (nilai < 0 ? '-' : '') + Math.abs(nilai).toLocaleString('id-ID') : ''}
        onChangeText={(s) => {
          const minus = bolehMinus && s.trim().startsWith('-');
          const n = parseInt(s.replace(/\D/g, '') || '0', 10);
          ubah(minus ? -n : n);
        }}
        placeholder="0"
        keyboardType={bolehMinus ? 'numbers-and-punctuation' : 'number-pad'}
        style={{ backgroundColor: warna.latar, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: warna.garis, fontSize: 18, fontWeight: '700', color: warna.teks }}
      />
    </View>
  );
}

export function Pilihan<T extends string>({ pilihan, nilai, ubah }: { pilihan: { id: T; teks: string }[]; nilai: T; ubah: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: '#E9EFEE', borderRadius: 12, padding: 4, gap: 4 }}>
      {pilihan.map((p) => (
        <TouchableOpacity
          key={p.id}
          onPress={() => ubah(p.id)}
          style={{ flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center', backgroundColor: nilai === p.id ? warna.kartu : 'transparent' }}>
          <Text style={{ fontSize: 13, fontWeight: nilai === p.id ? '700' : '500', color: nilai === p.id ? warna.utama : warna.teksLemah }}>{p.teks}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function Kosong({ teks }: { teks: string }) {
  return (
    <View style={[gaya.kartu, { alignItems: 'center', paddingVertical: 24 }]}>
      <Text style={[gaya.subjudul, { textAlign: 'center', lineHeight: 20 }]}>{teks}</Text>
    </View>
  );
}
