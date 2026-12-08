import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// Palet menu Siklus (merah muda, terinspirasi gaya Flo; bukan aset Flo)
export const ws = {
  utama: '#F2577E',
  utamaTua: '#D63F67',
  terang: '#FFE3EC',
  latar: '#FFF7FA',
  kartu: '#FFFFFF',
  abu: '#F2F2F4',
  teks: '#1E1B22',
  teksLemah: '#6E6875',
  garis: '#EFE3E8',
  subur: '#2BB3A3',
  suburTerang: '#DDF5F2',
  ovulasi: '#1E8C7F',
  folikular: '#8E7CF0',
  luteal: '#F0A23B',
  peringatan: '#B45309',
  peringatanLatar: '#FFF4E5',
  bahaya: '#B91C1C',
};

export const WARNA_FASE: Record<string, string> = {
  menstruasi: ws.utama,
  folikular: ws.folikular,
  ovulasi: ws.subur,
  luteal: ws.luteal,
};

export function GradasiAtas({ tinggi = 240, children }: { tinggi?: number; children?: ReactNode }) {
  return (
    <LinearGradient colors={['#FDE1EE', '#F6E6FB', ws.latar]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: tinggi }}>
      {children}
    </LinearGradient>
  );
}

// Maskot: tetesan merah muda dengan papan catatan
export function Maskot({ ukuran = 110, ekspresi = 'senyum' }: { ukuran?: number; ekspresi?: 'senyum' | 'kagum' }) {
  return (
    <Svg width={ukuran} height={ukuran} viewBox="0 0 120 120">
      <Ellipse cx="60" cy="112" rx="30" ry="5" fill="#000" opacity={0.06} />
      {/* badan tetesan */}
      <Path d="M60 8 C60 8 26 50 26 74 C26 94 41 108 60 108 C79 108 94 94 94 74 C94 50 60 8 60 8 Z" fill="#F7779A" />
      <Path d="M44 44 C38 54 34 64 34 72" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.45} fill="none" />
      {/* mata */}
      <G>
        <Ellipse cx="49" cy="70" rx="8" ry={ekspresi === 'kagum' ? 10 : 9} fill="#FFF" />
        <Ellipse cx="71" cy="70" rx="8" ry={ekspresi === 'kagum' ? 10 : 9} fill="#FFF" />
        <Circle cx="51" cy="72" r="4" fill="#2A2230" />
        <Circle cx="73" cy="72" r="4" fill="#2A2230" />
        <Circle cx="52.5" cy="70.5" r="1.3" fill="#FFF" />
        <Circle cx="74.5" cy="70.5" r="1.3" fill="#FFF" />
      </G>
      {/* pipi & mulut */}
      <Ellipse cx="41" cy="84" rx="5" ry="3" fill="#FF4F7B" opacity={0.35} />
      <Ellipse cx="79" cy="84" rx="5" ry="3" fill="#FF4F7B" opacity={0.35} />
      {ekspresi === 'kagum' ? (
        <Ellipse cx="60" cy="88" rx="4" ry="5" fill="#8A2342" />
      ) : (
        <Path d="M53 86 Q60 93 67 86" stroke="#8A2342" strokeWidth={3} strokeLinecap="round" fill="none" />
      )}
      {/* papan catatan */}
      <G rotation={-12} origin="98, 86">
        <Rect x="86" y="70" width="24" height="30" rx="4" fill="#A78BFA" />
        <Rect x="90" y="76" width="16" height="20" rx="2" fill="#F5F3FF" />
        <Path d="M93 82 H103 M93 87 H103 M93 92 H99" stroke="#A78BFA" strokeWidth={2} strokeLinecap="round" />
        <Rect x="94" y="67" width="8" height="6" rx="2" fill="#7C5CE0" />
      </G>
    </Svg>
  );
}

// Kartu pilihan ala Flo: abu-abu → merah muda penuh, dan penjelasan terbuka saat dipilih
export function KartuPilihan({
  label,
  penjelasan,
  dipilih,
  ganda,
  onPress,
}: {
  label: string;
  penjelasan?: string;
  dipilih: boolean;
  ganda?: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={{
        backgroundColor: dipilih ? ws.utama : ws.abu,
        borderRadius: 16,
        paddingVertical: 18,
        paddingHorizontal: 18,
        marginBottom: 10,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ flex: 1, fontSize: 17, color: dipilih ? '#FFF' : ws.teks }}>{label}</Text>
        {ganda && (
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              borderWidth: 2,
              borderColor: dipilih ? '#FFF' : '#B9B4BE',
              backgroundColor: dipilih ? '#FFF' : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            {dipilih && <Text style={{ color: ws.utama, fontWeight: '900', fontSize: 14 }}>✓</Text>}
          </View>
        )}
      </View>
      {dipilih && penjelasan ? (
        <Text style={{ color: '#FFF', fontSize: 15, lineHeight: 22, marginTop: 12 }}>{penjelasan}</Text>
      ) : null}
    </TouchableOpacity>
  );
}

export function TombolPil({ teks, onPress, nonaktif, gaya }: { teks: string; onPress: () => void; nonaktif?: boolean; gaya?: ViewStyle }) {
  return (
    <TouchableOpacity
      disabled={nonaktif}
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        {
          backgroundColor: ws.utama,
          borderRadius: 30,
          paddingVertical: 16,
          paddingHorizontal: 40,
          alignItems: 'center',
          alignSelf: 'center',
          minWidth: 200,
          opacity: nonaktif ? 0.4 : 1,
        },
        gaya,
      ]}>
      <Text style={{ color: '#FFF', fontSize: 18, fontWeight: '700' }}>{teks}</Text>
    </TouchableOpacity>
  );
}

export function BarLangkah({ nilai }: { nilai: number }) {
  return (
    <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: '#EAD9E1', overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, nilai)) * 100}%`, height: '100%', backgroundColor: ws.utama, borderRadius: 4 }} />
    </View>
  );
}

export function Chip({ label, ikon, dipilih, onPress }: { label: string; ikon?: string; dipilih: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 9,
        paddingHorizontal: 12,
        borderRadius: 20,
        backgroundColor: dipilih ? ws.utama : ws.kartu,
        borderWidth: 1,
        borderColor: dipilih ? ws.utama : ws.garis,
      }}>
      {ikon ? <Text style={{ fontSize: 15 }}>{ikon}</Text> : null}
      <Text style={{ fontSize: 14, color: dipilih ? '#FFF' : ws.teks, fontWeight: dipilih ? '600' : '400' }}>{label}</Text>
    </TouchableOpacity>
  );
}

// Cincin hari siklus: busur haid, masa subur, dan penanda hari ini
export function CincinSiklus({
  ukuran = 250,
  panjang,
  lama,
  hariIni,
  subur,
  children,
}: {
  ukuran?: number;
  panjang: number;
  lama: number;
  hariIni: number | null;
  subur: [number, number] | null; // hari siklus
  children?: ReactNode;
}) {
  const r = ukuran / 2 - 14;
  const c = ukuran / 2;
  const titik = (hari: number) => {
    const sudut = ((hari - 1) / panjang) * 2 * Math.PI - Math.PI / 2;
    return [c + r * Math.cos(sudut), c + r * Math.sin(sudut)];
  };
  const busur = (dari: number, sampai: number) => {
    const [x1, y1] = titik(dari);
    const [x2, y2] = titik(sampai + 0.999);
    const besar = (sampai + 1 - dari) / panjang > 0.5 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${besar} 1 ${x2} ${y2}`;
  };
  const sekarang = hariIni ? titik(Math.min(hariIni, panjang) + 0.5) : null;
  return (
    <View style={{ width: ukuran, height: ukuran, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={ukuran} height={ukuran} style={{ position: 'absolute' }}>
        <Circle cx={c} cy={c} r={r} stroke="#F3E6EC" strokeWidth={16} fill="none" />
        <Path d={busur(1, Math.min(lama, panjang))} stroke={ws.utama} strokeWidth={16} strokeLinecap="round" fill="none" />
        {subur && subur[0] >= 1 && subur[1] <= panjang && (
          <Path d={busur(subur[0], subur[1])} stroke={ws.subur} strokeWidth={16} strokeLinecap="round" fill="none" opacity={0.85} />
        )}
        {sekarang && <Circle cx={sekarang[0]} cy={sekarang[1]} r={13} fill="#FFF" stroke={ws.teks} strokeWidth={3} />}
      </Svg>
      {children}
    </View>
  );
}
