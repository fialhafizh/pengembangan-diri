import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { formatMenit, menitDari } from '../../lib/jadwal-tahun';
import type { JadwalHari } from '../../lib/prayer';
import { warna } from '../../ui';
import { GRID, usePenunjuk } from './dasar';

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/**
 * Busur hari: matahari bergerak dari terbit ke maghrib di atas cakrawala, dan pita 24 jam di bawahnya
 * (malam, fajar, siang, senja). Penanda "sekarang" ikut bergerak.
 */
export function BusurHari({ j, sekarang, lebar }: { j: JadwalHari; sekarang: Date; lebar: number }) {
  const T = 178;
  const pad = 14;
  const cakrawala = 112;
  const pitaY = 136;
  const x = (m: number) => pad + (m / 1440) * (lebar - pad * 2);
  const mTerbit = menitDari(j.terbit);
  const mMaghrib = menitDari(j.maghrib);
  const mSekarang = menitDari(sekarang);
  const tinggiBusur = 92;
  const titikBusur = (m: number) => {
    const f = (m - mTerbit) / (mMaghrib - mTerbit);
    return { x: x(m), y: cakrawala - Math.sin(Math.PI * f) * tinggiBusur };
  };
  let jalur = '';
  for (let i = 0; i <= 48; i++) {
    const p = titikBusur(mTerbit + ((mMaghrib - mTerbit) * i) / 48);
    jalur += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)} `;
  }
  const siang = mSekarang >= mTerbit && mSekarang <= mMaghrib;
  const matahari = titikBusur(Math.min(mMaghrib, Math.max(mTerbit, mSekarang)));
  const segmen: [number, number, string][] = [
    [0, menitDari(j.subuh), '#1E293B'],
    [menitDari(j.subuh), mTerbit, 'url(#fajar)'],
    [mTerbit, mMaghrib, '#FCD34D'],
    [mMaghrib, menitDari(j.isya), 'url(#senja)'],
    [menitDari(j.isya), 1440, '#1E293B'],
  ];
  const penanda: [string, Date][] = [['Subuh', j.subuh], ['Terbit', j.terbit], ['Dzuhur', j.dzuhur], ['Ashar', j.ashar], ['Maghrib', j.maghrib], ['Isya', j.isya]];
  const persenSiang = Math.round(((mMaghrib - mTerbit) / 1440) * 100);

  return (
    <Svg width={lebar} height={T} accessibilityLabel={`Busur hari: terbit ${formatMenit(mTerbit)}, maghrib ${formatMenit(mMaghrib)}. Sekarang ${formatMenit(mSekarang)}.`}>
      <Defs>
        <LinearGradient id="langit" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={siang ? '#DBEAFE' : '#E0E7FF'} stopOpacity="0.9" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id="fajar" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#1E293B" />
          <Stop offset="1" stopColor="#F59E0B" />
        </LinearGradient>
        <LinearGradient id="senja" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#F97316" />
          <Stop offset="1" stopColor="#1E293B" />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={lebar} height={cakrawala} fill="url(#langit)" rx={12} />
      <Path d={jalur} fill="none" stroke="#F59E0B" strokeWidth={2} strokeDasharray="5 4" opacity={0.7} />
      <Line x1={pad} x2={lebar - pad} y1={cakrawala} y2={cakrawala} stroke={warna.garis} strokeWidth={1.5} />
      <SvgText x={x(mTerbit)} y={cakrawala + 14} fontSize={10} fill={warna.teksLemah} textAnchor="middle">terbit {formatMenit(mTerbit)}</SvgText>
      <SvgText x={x(mMaghrib)} y={cakrawala + 14} fontSize={10} fill={warna.teksLemah} textAnchor="middle">maghrib {formatMenit(mMaghrib)}</SvgText>
      <SvgText x={pad + 6} y={18} fontSize={11} fill={warna.teksLemah} textAnchor="start">siang {persenSiang}% dari 24 jam</SvgText>
      {siang ? (
        <>
          <Circle cx={matahari.x} cy={matahari.y} r={16} fill="#FDE68A" opacity={0.6} />
          <Circle cx={matahari.x} cy={matahari.y} r={9} fill="#F59E0B" />
        </>
      ) : (
        <>
          <Circle cx={x(mSekarang)} cy={cakrawala - 26} r={9} fill="#CBD5E1" />
          <Circle cx={x(mSekarang) + 4} cy={cakrawala - 29} r={8} fill="#E0E7FF" />
        </>
      )}
      {segmen.map(([a, b, f], i) => (
        <Rect key={i} x={x(a)} y={pitaY} width={Math.max(0, x(b) - x(a))} height={10} fill={f} rx={i === 0 || i === 4 ? 5 : 0} />
      ))}
      {penanda.map(([n, t]) => (
        <Line key={n} x1={x(menitDari(t))} x2={x(menitDari(t))} y1={pitaY - 4} y2={pitaY + 14} stroke={warna.teks} strokeWidth={1} opacity={0.5} />
      ))}
      {[0, 6, 12, 18, 24].map((h) => (
        <SvgText key={h} x={x(h * 60)} y={pitaY + 28} fontSize={9} fill={warna.teksLemah} textAnchor={h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}>{String(h).padStart(2, '0')}.00</SvgText>
      ))}
      <Line x1={x(mSekarang)} x2={x(mSekarang)} y1={pitaY - 8} y2={pitaY + 18} stroke={warna.utama} strokeWidth={2.5} />
      <Circle cx={x(mSekarang)} cy={pitaY - 10} r={3.5} fill={warna.utama} />
    </Svg>
  );
}

/**
 * Garis kecil setahun (small multiple) dengan skalanya sendiri, penunjuk serempak lewat `idx`.
 * Label rentang (paling awal–paling akhir) ditulis langsung, jadi tidak bergantung pada warna.
 */
export function GarisTahun({ judul, nilai, tanggal, idx, setIdx, lebar, warnaGaris, format = formatMenit, tinggi = 64, hariIni, ket, sumbuBulan = false }: {
  judul: string; nilai: number[]; tanggal: Date[]; idx: number | null; setIdx: (i: number | null) => void; lebar: number; warnaGaris: string;
  format?: (v: number) => string; tinggi?: number; hariIni?: number; ket?: string; sumbuBulan?: boolean;
}) {
  const n = nilai.length;
  const min = Math.min(...nilai);
  const maks = Math.max(...nilai);
  const atas = 6;
  const bawah = tinggi - 6;
  const x = (i: number) => (i / Math.max(1, n - 1)) * (lebar - 2) + 1;
  const y = (v: number) => (maks === min ? (atas + bawah) / 2 : bawah - ((v - min) / (maks - min)) * (bawah - atas));
  let jalur = '';
  for (let i = 0; i < n; i++) jalur += `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(nilai[i]).toFixed(1)} `;
  const iMin = nilai.indexOf(min);
  const iMaks = nilai.indexOf(maks);
  const penunjuk = usePenunjuk(lebar, n, setIdx);
  const awalBulan = tanggal.map((t, i) => (t.getDate() === 1 ? i : -1)).filter((i) => i >= 0);
  const tgl = (i: number) => tanggal[i].toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2, gap: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: '800', color: warna.teks }}>
          <Text style={{ color: warnaGaris }}>● </Text>{judul}
        </Text>
        <Text style={{ fontSize: 12, color: idx !== null ? warna.teks : warna.teksLemah, fontWeight: idx !== null ? '800' : '400', fontVariant: ['tabular-nums'] }}>
          {idx !== null ? `${tgl(idx)}: ${format(nilai[idx])}` : `${format(min)} – ${format(maks)}`}
        </Text>
      </View>
      <View style={{ width: lebar, height: tinggi }} {...penunjuk}>
        <Svg width={lebar} height={tinggi}>
          {awalBulan.map((i) => <Line key={i} x1={x(i)} x2={x(i)} y1={atas} y2={bawah} stroke={GRID} strokeWidth={1} />)}
          <Path d={jalur} fill="none" stroke={warnaGaris} strokeWidth={2} strokeLinejoin="round" />
          <Circle cx={x(iMin)} cy={y(min)} r={2.5} fill={warna.kartu} stroke={warnaGaris} strokeWidth={1.5} />
          <Circle cx={x(iMaks)} cy={y(maks)} r={2.5} fill={warna.kartu} stroke={warnaGaris} strokeWidth={1.5} />
          {hariIni !== undefined && idx === null && <Circle cx={x(hariIni)} cy={y(nilai[hariIni])} r={4.5} fill={warnaGaris} stroke="#FFFFFF" strokeWidth={2} />}
          {idx !== null && (
            <>
              <Line x1={x(idx)} x2={x(idx)} y1={0} y2={tinggi} stroke={warna.teksLemah} strokeWidth={1} />
              <Circle cx={x(idx)} cy={y(nilai[idx])} r={4.5} fill={warnaGaris} stroke="#FFFFFF" strokeWidth={2} />
            </>
          )}
        </Svg>
      </View>
      {ket ? <Text style={{ fontSize: 11, color: warna.teksLemah, marginTop: 2 }}>{ket}</Text> : null}
      {sumbuBulan && (
        <View style={{ width: lebar, height: 14, marginTop: 2 }}>
          {awalBulan.map((i, b) => (
            <Text key={i} style={{ position: 'absolute', left: x(i) + 2, fontSize: 10, color: warna.teksLemah }}>{BULAN[tanggal[i].getMonth()] ?? BULAN[b]}</Text>
          ))}
        </View>
      )}
    </View>
  );
}
