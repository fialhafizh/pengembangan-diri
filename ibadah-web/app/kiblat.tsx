import { useCallback, useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ambilLokasi } from '../src/lib/storage';
import type { Lokasi } from '../src/lib/prayer';
import { arahKiblat, jarakKiblatKm, selisihSudut } from '../src/lib/qibla';
import { gaya, warna } from '../src/ui';

// Batas toleransi arah, derajat
const PAS = 3;
const HAMPIR = 10;
const UKURAN = 260;
const HIJAU = '#15803D';

const ARAH_MATA_ANGIN = [
  [0, 'U'],
  [90, 'T'],
  [180, 'S'],
  [270, 'B'],
] as const;

// Arah hadap perangkat dari sensor browser (versi web).
// HP (Safari): webkitCompassHeading, perlu izin lewat ketukan tombol. Android (Chrome): deviceorientationabsolute.
// Laptop umumnya tidak punya kompas: tampil arah dalam derajat saja.
type SumberArah = 'perlu-izin' | 'magnetis' | 'tidak-ada' | null;
type OrientasiIOS = DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
type IzinOrientasi = { requestPermission?: () => Promise<'granted' | 'denied'> };

function useHeading() {
  // Nilai tidak dibungkus 0-360 supaya putaran 359° → 0° tidak membuat piringan berputar penuh.
  const [heading, setHeading] = useState<number | null>(null);
  const [akurasi, setAkurasi] = useState<number | null>(null);
  const [sumber, setSumber] = useState<SumberArah>(null);
  const [mulai, setMulai] = useState(0);
  const terakhir = useRef<number | null>(null);

  const terima = useCallback((deg: number) => {
    const prev = terakhir.current;
    // Penghalusan ringan supaya angka tidak bergetar
    const next = prev === null ? deg : prev + selisihSudut(prev, deg) * 0.25;
    terakhir.current = next;
    setHeading(next);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
      setSumber('tidak-ada');
      return;
    }
    const izin = (DeviceOrientationEvent as unknown as IzinOrientasi).requestPermission;
    if (izin && mulai === 0) {
      setSumber('perlu-izin');
      return;
    }
    let dapat = false;
    const ios = (e: Event) => {
      const o = e as OrientasiIOS;
      if (typeof o.webkitCompassHeading !== 'number') return;
      dapat = true;
      setSumber('magnetis');
      setAkurasi(typeof o.webkitCompassAccuracy === 'number' && (o.webkitCompassAccuracy < 0 || o.webkitCompassAccuracy > 25) ? 1 : null);
      terima(o.webkitCompassHeading);
    };
    const absolut = (e: Event) => {
      const o = e as DeviceOrientationEvent;
      if (o.alpha === null || (!o.absolute && e.type === 'deviceorientation')) return;
      dapat = true;
      setSumber('magnetis');
      terima((360 - o.alpha) % 360);
    };
    window.addEventListener('deviceorientation', ios);
    window.addEventListener('deviceorientationabsolute', absolut);
    window.addEventListener('deviceorientation', absolut);
    const t = setTimeout(() => {
      if (!dapat) setSumber('tidak-ada');
    }, 2500);
    return () => {
      clearTimeout(t);
      window.removeEventListener('deviceorientation', ios);
      window.removeEventListener('deviceorientationabsolute', absolut);
      window.removeEventListener('deviceorientation', absolut);
    };
  }, [terima, mulai]);

  // Harus dipanggil dari ketukan tombol (aturan Safari HP).
  const mintaIzin = useCallback(async () => {
    const izin = (DeviceOrientationEvent as unknown as IzinOrientasi).requestPermission;
    try {
      const r = izin ? await izin() : 'granted';
      if (r === 'granted') setMulai((n) => n + 1);
      else setSumber('tidak-ada');
    } catch {
      setSumber('tidak-ada');
    }
  }, []);

  return { heading, akurasi, sumber, mintaIzin };
}

export default function Kiblat() {
  const [lokasi, setLokasi] = useState<Lokasi | null>(null);
  const { heading, akurasi, sumber, mintaIzin } = useHeading();
  const sudahPas = useRef(false);

  useFocusEffect(
    useCallback(() => {
      ambilLokasi().then(setLokasi);
    }, [])
  );

  const kiblat = lokasi ? arahKiblat(lokasi.lat, lokasi.lng) : 0;
  // Positif = kiblat di sebelah kanan, negatif = di sebelah kiri
  const selisih = heading === null ? null : selisihSudut(heading, kiblat);
  const jarakDerajat = selisih === null ? null : Math.round(Math.abs(selisih));
  const pas = jarakDerajat !== null && jarakDerajat <= PAS;
  const hampir = jarakDerajat !== null && jarakDerajat <= HAMPIR;

  // Getar sekali saat baru masuk arah kiblat
  useEffect(() => {
    if (pas && !sudahPas.current) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    sudahPas.current = pas;
  }, [pas]);

  if (!lokasi) {
    return (
      <View style={gaya.layar}>
        <View style={[gaya.kartu, { margin: 16 }]}>
          <Text style={gaya.subjudul}>Pilih lokasi dulu di menu Jadwal Shalat untuk menghitung arah kiblat.</Text>
        </View>
      </View>
    );
  }

  const jarak = Math.round(jarakKiblatKm(lokasi.lat, lokasi.lng));
  const warnaStatus = pas ? HIJAU : hampir ? warna.peringatan : warna.teks;

  let judul = 'Membaca kompas…';
  let keterangan = 'Pegang HP mendatar, layar menghadap ke atas.';
  if (sumber === 'perlu-izin') {
    judul = 'Aktifkan kompas';
    keterangan = 'Ketuk tombol di bawah lalu pilih "Izinkan" supaya browser boleh membaca arah HP.';
  } else if (sumber === 'tidak-ada') {
    judul = 'Kompas tidak tersedia';
    keterangan = `Perangkat atau browser ini tidak punya kompas. Gunakan arah ${Math.round(kiblat)}° dari utara (searah jarum jam) dengan kompas lain.`;
  } else if (selisih !== null && jarakDerajat !== null) {
    if (pas) {
      judul = '✓ Sudah menghadap kiblat';
      keterangan = jarakDerajat === 0 ? 'Arah tepat.' : `Selisih ${jarakDerajat}°, masih dalam toleransi.`;
    } else {
      judul = `Putar ke ${selisih > 0 ? 'kanan' : 'kiri'} ${jarakDerajat}°`;
      keterangan = hampir
        ? `Hampir pas. Anda ${jarakDerajat}° dari arah kiblat.`
        : `Anda ${jarakDerajat}° dari arah kiblat.`;
    }
  }

  const putarPiringan = heading === null ? 0 : -heading;
  const r = UKURAN / 2;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={[gaya.kartu, { alignItems: 'center', borderColor: pas ? HIJAU : warna.garis, borderWidth: pas ? 2 : 1 }]}>
        <Text style={{ fontSize: 24, fontWeight: '700', color: warnaStatus, textAlign: 'center' }}>{judul}</Text>
        <Text style={[gaya.subjudul, { textAlign: 'center', marginTop: 4 }]}>{keterangan}</Text>
        {sumber === 'perlu-izin' && (
          <TouchableOpacity style={[gaya.tombol, { marginTop: 12, alignSelf: 'stretch' }]} onPress={mintaIzin}>
            <Text style={gaya.tombolTeks}>🧭 Aktifkan kompas</Text>
          </TouchableOpacity>
        )}
        <Text style={[gaya.label, { marginTop: 8 }]}>Arah kiblat: {Math.round(kiblat)}° dari utara</Text>
      </View>

      <View style={[gaya.kartu, { alignItems: 'center', paddingVertical: 24 }]}>
        {/* Penanda tetap: arah hadap HP */}
        <Text style={{ fontSize: 22, color: pas ? HIJAU : warna.utama, marginBottom: 4 }}>▼</Text>
        <View style={{ width: UKURAN, height: UKURAN }}>
          {/* Piringan berputar mengikuti arah perangkat */}
          <View
            style={{
              width: UKURAN,
              height: UKURAN,
              borderRadius: r,
              borderWidth: 3,
              borderColor: pas ? HIJAU : warna.garis,
              backgroundColor: pas ? '#ECFDF3' : warna.latar,
              transform: [{ rotate: `${putarPiringan}deg` }],
            }}>
            {ARAH_MATA_ANGIN.map(([sudut, huruf]) => (
              <Penanda key={huruf} sudut={sudut} jari={r - 22} pusat={r} putarBalik={-putarPiringan}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: huruf === 'U' ? '#B91C1C' : warna.teksLemah }}>
                  {huruf}
                </Text>
              </Penanda>
            ))}
            {/* Garis dari pusat ke arah kiblat */}
            <View
              style={{
                position: 'absolute',
                left: r - 2,
                top: 34,
                width: 4,
                height: r - 34,
                borderRadius: 2,
                backgroundColor: pas ? HIJAU : warna.utama,
                transform: [{ translateY: (r - 34) / 2 }, { rotate: `${kiblat}deg` }, { translateY: -(r - 34) / 2 }],
              }}
            />
            <Penanda sudut={kiblat} jari={r - 30} pusat={r} putarBalik={-putarPiringan}>
              <Text style={{ fontSize: 34 }}>🕋</Text>
            </Penanda>
          </View>
        </View>
        <Text style={[gaya.judul, { marginTop: 16 }]}>Kiblat {Math.round(kiblat)}° dari utara</Text>
        <Text style={gaya.subjudul}>
          Arah HP sekarang {heading === null ? '–' : `${Math.round(((heading % 360) + 360) % 360)}°`}
        </Text>
        <Text style={gaya.subjudul}>Jarak ke Ka'bah sekitar {jarak.toLocaleString('id-ID')} km</Text>
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.label}>Cara memakai</Text>
        <Text style={[gaya.subjudul, { lineHeight: 20 }]}>
          1. Pegang HP mendatar setinggi dada.{'\n'}
          2. Putar badan sesuai petunjuk di atas sampai tulisan berubah hijau dan HP bergetar.{'\n'}
          3. Arah ujung atas HP (tanda ▼) adalah arah kiblat.
        </Text>
      </View>

      {(akurasi !== null && akurasi < 2) && (
        <View style={gaya.peringatan}>
          <Text style={gaya.peringatanTeks}>
            Akurasi kompas rendah. Gerakkan HP membentuk angka 8 beberapa kali, lalu jauhkan dari benda logam atau magnet.
          </Text>
        </View>
      )}
      {sumber === 'magnetis' && (
        <View style={gaya.peringatan}>
          <Text style={gaya.peringatanTeks}>
            Kompas browser memakai utara magnetis tanpa koreksi deklinasi. Di Indonesia selisihnya biasanya kecil (sekitar 0–2°).
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

// Menempatkan isi di tepi piringan pada sudut tertentu, dengan isi tetap tegak.
function Penanda({
  sudut,
  jari,
  pusat,
  putarBalik,
  children,
}: {
  sudut: number;
  jari: number;
  pusat: number;
  putarBalik: number;
  children: React.ReactNode;
}) {
  const rad = (sudut * Math.PI) / 180;
  const x = pusat + jari * Math.sin(rad);
  const y = pusat - jari * Math.cos(rad);
  const kotak = 48;
  return (
    <View
      style={{
        position: 'absolute',
        left: x - kotak / 2,
        top: y - kotak / 2,
        width: kotak,
        height: kotak,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ rotate: `${putarBalik}deg` }],
      }}>
      {children}
    </View>
  );
}
