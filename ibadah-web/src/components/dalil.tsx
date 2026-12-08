import { useState } from 'react';
import { Linking, Text, TouchableOpacity, View } from 'react-native';

import { gaya, warna } from '../ui';
import { TeksArab } from './quran';

export type StatusDalil = 'dari_buku' | 'terverifikasi_nomor' | 'perlu_cek';

export const LABEL_STATUS: Record<string, { teks: string; warna: string }> = {
  terverifikasi_nomor: { teks: 'Nomor sudah dicek', warna: warna.utama },
  dari_buku: { teks: 'Dari buku, nomor perlu dicek', warna: warna.peringatan },
  perlu_cek: { teks: 'Belum diverifikasi', warna: warna.peringatan },
};

// Baris dalil yang bisa diperluas. Judul dan rujukan terlihat, detail muncul saat diketuk.
export function BarisDalil({
  rujukan,
  status,
  catatan,
  skala = 1,
}: {
  rujukan: string;
  status: string;
  catatan?: string;
  skala?: number;
}) {
  const [buka, setBuka] = useState(false);
  const label = LABEL_STATUS[status] ?? LABEL_STATUS.perlu_cek;
  return (
    <TouchableOpacity
      onPress={() => setBuka(!buka)}
      activeOpacity={0.8}
      style={{ backgroundColor: warna.latar, borderRadius: 10, padding: 12, gap: 6 }}>
      <Text style={{ fontSize: 14 * skala, color: warna.teks, fontWeight: '600' }}>{rujukan}</Text>
      <Text style={{ fontSize: 12 * skala, color: label.warna }}>{label.teks}</Text>
      {buka && catatan ? <Text style={{ fontSize: 13 * skala, color: warna.teksLemah }}>{catatan}</Text> : null}
      {buka ? null : <Text style={[gaya.label, { color: warna.utama }]}>Ketuk untuk catatan</Text>}
    </TouchableOpacity>
  );
}

export function Disclaimer({ teks }: { teks: string }) {
  return (
    <View style={gaya.peringatan}>
      <Text style={gaya.peringatanTeks}>{teks}</Text>
    </View>
  );
}

// Kartu dalil lengkap: judul, teks Arab, terjemahan, perawi, rujukan, dan derajat.
// Teks Arab dan terjemahan terbuka saat diketuk supaya daftar tetap ringkas.
export type DalilLengkap = {
  judul: string;
  arab?: string;
  latin?: string;
  arti?: string;
  perawi?: string;
  rujukan: string;
  derajat: string;
  catatan?: string;
  tautan?: string;
};

export function KartuDalil({ d, skala = 1, terbukaAwal = false }: { d: DalilLengkap; skala?: number; terbukaAwal?: boolean }) {
  const [buka, setBuka] = useState(terbukaAwal);
  const diperselisihkan = /diperselisihkan|syadz|dhaif|da'if/i.test(d.derajat);
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => setBuka(!buka)}
      style={{ backgroundColor: warna.kartu, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: warna.garis, gap: 6 }}>
      <Text style={{ fontSize: 15 * skala, fontWeight: '700', color: warna.teks, lineHeight: 21 * skala }}>{d.judul}</Text>
      <Text style={{ fontSize: 12 * skala, color: diperselisihkan ? warna.peringatan : warna.utama }}>
        {d.rujukan.replace(/ \(dicek di sunnah\.com.*\)/, '')} · {d.derajat}
      </Text>
      {buka && (
        <View style={{ gap: 8, marginTop: 4 }}>
          {d.arab ? <TeksArab teks={d.arab} ukuran={22 * skala} /> : null}
          {d.latin ? <Text style={{ fontSize: 13 * skala, color: warna.utama, fontStyle: 'italic' }}>{d.latin}</Text> : null}
          {d.arti ? <Text style={{ fontSize: 15 * skala, color: warna.teks, lineHeight: 22 * skala }}>“{d.arti}”</Text> : null}
          {d.perawi ? <Text style={{ fontSize: 12 * skala, color: warna.teksLemah }}>Diriwayatkan dari {d.perawi}.</Text> : null}
          {d.catatan ? (
            <View style={{ backgroundColor: diperselisihkan ? warna.peringatanLatar : warna.latar, borderRadius: 8, padding: 8 }}>
              <Text style={{ fontSize: 12 * skala, color: diperselisihkan ? warna.peringatan : warna.teksLemah, lineHeight: 18 * skala }}>{d.catatan}</Text>
            </View>
          ) : null}
          {d.tautan ? (
            <Text onPress={() => Linking.openURL(d.tautan!)} style={{ fontSize: 12 * skala, color: warna.utama, textDecorationLine: 'underline' }}>
              Buka sumber ({d.tautan.includes('dorar') ? 'Dorar.net' : 'sunnah.com'}) ↗
            </Text>
          ) : null}
        </View>
      )}
      <Text style={[gaya.label, { color: warna.utama, fontSize: 12 }]}>{buka ? 'Tutup ▴' : d.arab ? 'Lihat teks Arab & arti ▾' : 'Lihat arti & sumber ▾'}</Text>
    </TouchableOpacity>
  );
}
