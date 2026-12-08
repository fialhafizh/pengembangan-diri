import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';

import { aturPengaturan, useKeuangan } from '../../src/lib/keuangan/db';
import { filterKosong } from '../../src/lib/keuangan/bawaan';
import { dariHari, geser, keHari, ringkas, rupiah } from '../../src/lib/keuangan/format';
import { geserPeriode, judulPeriode, namaPembanding, panjang, periodeDari, type JenisPeriode, type Periode } from '../../src/lib/keuangan/periode';
import { pemakaian } from '../../src/lib/keuangan/rencana';
import { jumlahFilterAktif, keArus, petaInduk, terapkanFilter, uraiFilter } from '../../src/lib/keuangan/saldo';
import * as S from '../../src/lib/keuangan/statistik';
import { BatangMendatar, Donat, GrafikBatang, GrafikGaris, Legenda, PetaPanas } from '../../src/components/keuangan/grafik';
import { HIJAU, KartuAngka, Kosong, MERAH, Pilihan } from '../../src/components/keuangan/ui';
import { gaya, warna } from '../../src/ui';

const ABU = '#94A3B8';

function Kartu({ judul, ket, children, kanan }: { judul: string; ket?: string; children: ReactNode; kanan?: ReactNode }) {
  return (
    <View style={[gaya.kartu, { padding: 12, gap: 8 }]}>
      <View style={gaya.baris}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700', fontSize: 15, color: warna.teks }}>{judul}</Text>
          {ket ? <Text style={{ fontSize: 12, color: warna.teksLemah }}>{ket}</Text> : null}
        </View>
        {kanan}
      </View>
      {children}
    </View>
  );
}

const PRESET: { id: string; teks: string; buat: (h: string) => Periode }[] = [
  { id: '7', teks: '7 hari', buat: (h) => ({ jenis: 'atur', mulai: geser(h, -6), akhir: h }) },
  { id: '30', teks: '30 hari', buat: (h) => ({ jenis: 'atur', mulai: geser(h, -29), akhir: h }) },
  { id: '90', teks: '90 hari', buat: (h) => ({ jenis: 'atur', mulai: geser(h, -89), akhir: h }) },
  { id: '365', teks: '1 tahun', buat: (h) => ({ jenis: 'atur', mulai: geser(h, -364), akhir: h }) },
];

export default function Statistik() {
  const router = useRouter();
  const data = useKeuangan();
  const { width } = useWindowDimensions();
  const lebar = width - 32 - 24;
  const hariIni = keHari(new Date());
  const awal = data?.pengaturan.awalBulan ?? 1;
  const [p, setP] = useState<Periode>(periodeDari('bulan', hariIni, awal));
  const [preset, setPreset] = useState('30');
  const [jenisArus, setJenisArus] = useState<'keluar' | 'masuk'>('keluar');

  const h = useMemo(() => {
    if (!data) return null;
    const induk = petaInduk(data.kategori);
    const semua = keArus(data);
    const arus = terapkanFilter(semua, data.pengaturan.filter, induk);
    const lalu = geserPeriode(p, -1, awal);
    const ini = S.diPeriode(arus, p), sebelum = S.diPeriode(arus, lalu);
    const r = S.ringkasan(arus, p, hariIni), rl = S.ringkasan(arus, lalu, hariIni);
    const n = panjang(p);
    const harian = n > 1 && n <= 92 ? S.perHari(arus, p) : null;
    const harianLalu = harian ? S.perHari(arus, lalu) : null;
    return {
      induk, arus, lalu, ini, sebelum, r, rl, harian, harianLalu,
      kum: harian ? S.kumulatif(harian) : null, kumLalu: harianLalu ? S.kumulatif(harianLalu) : null,
      jam: n === 1 ? S.perJam(arus, p) : null,
      bulanan: n > 92 ? S.perBulan(arus, p, 'keluar', awal) : null,
      bulananLalu: n > 92 ? S.perBulan(arus, lalu, 'keluar', awal) : null,
      pekan: n >= 7 ? S.perHariPekan(arus, p) : null,
      pekanLalu: n === 7 ? S.perHariPekan(arus, lalu) : null,
      minggu: n >= 14 && n <= 92 ? S.perMinggu(arus, p) : null,
      kategori: S.perKategori(ini, data.kategori, jenisArus),
      dompet: S.perDompet(ini, data.dompet, jenisArus),
      ubahKat: S.perubahanKategori(ini, sebelum, data.kategori).filter((x) => x.selisih !== 0).slice(0, 6),
      kas: S.arusKas(arus, p.akhir, 6, awal),
      panas: harian && n >= 28 ? { hari: harian.map((t) => t.kunci), nilai: harian.map((t) => t.nilai), tingkat: S.tingkatPanas(harian) } : null,
      waktu: S.perWaktu(ini),
      tempat: S.tempatTeratas(ini),
      besar: S.teratas(ini, 5, jenisArus),
      wawasan: S.wawasan(arus, p, lalu, data.kategori, data.dompet, hariIni),
      anggaran: data.anggaran.map((a) => ({ a, u: pemakaian(a, keArus(data), periodeDari('bulan', hariIni, awal), induk, hariIni) })),
    };
  }, [data, p, jenisArus, awal, hariIni]);

  if (!data || !h) return <View style={gaya.layar} />;
  const f = data.pengaturan.filter;
  const nf = jumlahFilterAktif(f);
  const namaK = (id: string) => data.kategori.find((k) => k.id === id)?.nama ?? id;
  const namaD = (id: string) => data.dompet.find((d) => d.id === id)?.nama ?? id;
  const pr = S.persenUbah(h.r.keluar, h.rl.keluar);
  const berjalan = hariIni >= p.mulai && hariIni <= p.akhir;
  const ke = (q: Record<string, string>) =>
    router.push(`/keuangan/transaksi?${Object.entries({ mulai: p.mulai, akhir: p.akhir, ...q }).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}` as never);
  const labelHari = (t: S.Titik) => {
    const d = dariHari(t.kunci);
    return `${['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
  };

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <Pilihan<JenisPeriode>
        pilihan={[{ id: 'hari', teks: 'Hari' }, { id: 'minggu', teks: 'Minggu' }, { id: 'bulan', teks: 'Bulan' }, { id: 'tahun', teks: 'Tahun' }, { id: 'atur', teks: 'Rentang' }]}
        nilai={p.jenis}
        ubah={(j) => setP(j === 'atur' ? PRESET.find((x) => x.id === preset)!.buat(hariIni) : periodeDari(j, hariIni, awal))}
      />
      {p.jenis === 'atur' && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {PRESET.map((x) => (
            <TouchableOpacity key={x.id} onPress={() => { setPreset(x.id); setP(x.buat(hariIni)); }} style={{ flex: 1, paddingVertical: 8, borderRadius: 999, alignItems: 'center', backgroundColor: preset === x.id ? warna.utama : warna.utamaTerang }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: preset === x.id ? '#FFF' : warna.utama }}>{x.teks}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <View style={gaya.baris}>
        <TouchableOpacity onPress={() => setP(geserPeriode(p, -1, awal))} style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: warna.garis, backgroundColor: warna.kartu, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Periode sebelumnya">
          <Text style={{ fontSize: 20, color: warna.utama }}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setP(p.jenis === 'atur' ? PRESET.find((x) => x.id === preset)!.buat(hariIni) : periodeDari(p.jenis, hariIni, awal))} style={{ alignItems: 'center' }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: warna.teks }}>{judulPeriode(p)}</Text>
          <Text style={{ fontSize: 12, color: warna.teksLemah }}>{berjalan ? 'sedang berjalan' : 'ketuk untuk kembali ke sekarang'} · dibanding {namaPembanding[p.jenis]}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setP(geserPeriode(p, 1, awal))} style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: warna.garis, backgroundColor: warna.kartu, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Periode berikutnya">
          <Text style={{ fontSize: 20, color: warna.utama }}>›</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={() => router.push('/keuangan/filter' as never)} style={[gaya.kartu, { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: nf ? warna.peringatanLatar : warna.kartu, borderColor: nf ? '#F5DFA6' : warna.garis }]}>
        <Text style={{ fontSize: 16 }}>⚙︎</Text>
        <Text style={{ flex: 1, fontSize: 13, color: nf ? warna.peringatan : warna.teksLemah }} numberOfLines={2}>
          {nf ? <Text style={{ fontWeight: '800' }}>Filter aktif: </Text> : null}
          {nf ? uraiFilter(f, namaK, namaD) : 'Semua transaksi · ketuk untuk filter ikut / kecuali'}
        </Text>
        {nf ? (
          <TouchableOpacity onPress={() => aturPengaturan({ filter: filterKosong() })} style={{ padding: 6 }}>
            <Text style={{ color: warna.peringatan, fontWeight: '800' }}>Hapus</Text>
          </TouchableOpacity>
        ) : null}
      </TouchableOpacity>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <KartuAngka judul="Total keluar" nilai={rupiah(h.r.keluar)} ket={pr === null ? `${h.r.jumlahTransaksi} transaksi` : `${pr > 0 ? '▲' : '▼'} ${Math.abs(pr)}% dari ${namaPembanding[p.jenis]}`} warnaKet={pr === null ? undefined : pr > 0 ? MERAH : HIJAU} />
        <KartuAngka judul="Total masuk" nilai={rupiah(h.r.masuk)} warnaNilai={HIJAU} ket={h.r.persenTabung !== null ? `sisa ${h.r.persenTabung}% (${ringkas(h.r.selisih)})` : 'belum ada pemasukan'} warnaKet={h.r.selisih < 0 ? MERAH : undefined} />
        <KartuAngka judul="Rata-rata / hari" nilai={rupiah(h.r.rataHarian)} ket={`${h.r.hariBerjalan} hari ${berjalan ? 'berjalan' : ''}`} />
        <KartuAngka judul={berjalan && p.jenis !== 'hari' ? 'Proyeksi akhir periode' : `Keluar ${namaPembanding[p.jenis]}`} nilai={rupiah(berjalan && p.jenis !== 'hari' ? h.r.proyeksi : h.rl.keluar)} ket={berjalan && p.jenis !== 'hari' ? 'bila kebiasaan tetap' : undefined} />
      </View>

      {h.wawasan.length > 0 && (
        <View style={{ backgroundColor: '#134E4A', borderRadius: 14, padding: 14, gap: 6 }}>
          <Text style={{ color: '#99F6E4', fontSize: 12, fontWeight: '700' }}>WAWASAN</Text>
          {h.wawasan.map((w) => <Text key={w} style={{ color: '#FFFFFF', fontSize: 14, lineHeight: 20 }}>• {w}</Text>)}
        </View>
      )}

      {h.harian && h.harianLalu && (
        <Kartu judul="Pengeluaran harian" ket="Ketuk grafik untuk melihat angka per hari">
          <GrafikGaris titik={h.harian} pembanding={h.harianLalu} rata={h.r.rataHarian} lebar={lebar} labelTitik={labelHari} />
          <Legenda isi={[{ warna: warna.utama, teks: judulPeriode(p) }, { warna: ABU, teks: namaPembanding[p.jenis], putus: true }, { warna: '#C2410C', teks: 'rata-rata', putus: true }]} />
        </Kartu>
      )}
      {h.jam && (
        <Kartu judul="Pengeluaran per jam">
          <GrafikBatang data={h.jam.filter((_, i) => i >= 5 || h.jam![i].nilai > 0)} />
        </Kartu>
      )}
      {h.bulanan && h.bulananLalu && (
        <Kartu judul="Pengeluaran per bulan" ket={`dibanding ${namaPembanding[p.jenis]}`}>
          <GrafikBatang data={h.bulanan.map((b, i) => ({ ...b, nilai2: h.bulananLalu![i]?.nilai ?? 0 }))} />
          <Legenda isi={[{ warna: warna.utama, teks: 'periode ini' }, { warna: '#CBD5E1', teks: namaPembanding[p.jenis] }]} />
        </Kartu>
      )}

      {h.kum && h.kumLalu && p.jenis !== 'atur' && (
        <Kartu judul="Kumulatif: lebih boros atau tidak?" ket={berjalan ? `Sampai hari ke-${h.r.hariBerjalan}: ${rupiah(h.kum[h.r.hariBerjalan - 1]?.nilai ?? 0)} vs ${rupiah(h.kumLalu[h.r.hariBerjalan - 1]?.nilai ?? 0)}` : undefined}>
          <GrafikGaris titik={berjalan ? h.kum.slice(0, h.r.hariBerjalan) : h.kum} pembanding={h.kumLalu} lebar={lebar} tinggi={120} labelTitik={labelHari} />
          <Legenda isi={[{ warna: warna.utama, teks: 'periode ini' }, { warna: ABU, teks: namaPembanding[p.jenis], putus: true }]} />
        </Kartu>
      )}

      {h.pekanLalu && h.pekan && (
        <Kartu judul="Minggu ini vs minggu lalu">
          <GrafikBatang data={h.pekan.map((x, i) => ({ ...x, nilai2: h.pekanLalu![i].nilai }))} />
          <Legenda isi={[{ warna: warna.utama, teks: 'minggu ini' }, { warna: '#CBD5E1', teks: 'minggu lalu' }]} />
        </Kartu>
      )}
      {h.minggu && (
        <Kartu judul="Per minggu">
          <GrafikBatang data={h.minggu} />
        </Kartu>
      )}
      {h.pekan && panjang(p) > 7 && (
        <Kartu judul="Rata-rata per hari dalam sepekan" ket="Hari apa paling boros?">
          <GrafikBatang data={h.pekan.map((x) => ({ ...x, nilai: x.rata }))} warna1="#0E7490" />
        </Kartu>
      )}

      <Kartu judul={jenisArus === 'keluar' ? 'Kategori pengeluaran' : 'Sumber pemasukan'} ket="Ketuk kategori untuk melihat transaksinya"
        kanan={<View style={{ width: 150 }}><Pilihan pilihan={[{ id: 'keluar', teks: 'Keluar' }, { id: 'masuk', teks: 'Masuk' }]} nilai={jenisArus} ubah={setJenisArus} /></View>}>
        {h.kategori.length ? (
          <Donat irisan={h.kategori} tengahAtas="Terbesar" tengahBawah={h.kategori[0].nama} onPilih={(i) => ke({ kategori: i.id, jenis: jenisArus })} />
        ) : (
          <Text style={gaya.subjudul}>Belum ada data.</Text>
        )}
        {h.kategori.length > 0 && <BatangMendatar irisan={h.kategori.slice(0, 8)} onPilih={(i) => ke({ kategori: i.id, jenis: jenisArus })} />}
      </Kartu>

      <Kartu judul={jenisArus === 'keluar' ? 'Keluar lewat dompet mana?' : 'Masuk ke dompet mana?'}>
        {h.dompet.length ? <BatangMendatar irisan={h.dompet} onPilih={(i) => ke({ dompet: i.id, jenis: jenisArus })} /> : <Text style={gaya.subjudul}>Belum ada data.</Text>}
      </Kartu>

      {h.ubahKat.length > 0 && (
        <Kartu judul="Naik / turun per kategori" ket={`dibanding ${namaPembanding[p.jenis]}`}>
          {h.ubahKat.map((x) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 13, color: warna.teks }} numberOfLines={1}>{x.ikon} {x.nama}</Text>
              <Text style={{ fontSize: 12, color: warna.teksLemah }}>{ringkas(x.lalu)} → {ringkas(x.ini)}</Text>
              <Text style={{ width: 64, textAlign: 'right', fontSize: 13, fontWeight: '700', color: x.selisih > 0 ? MERAH : HIJAU }}>{x.selisih > 0 ? '▲' : '▼'} {x.persen === null ? 'baru' : `${Math.abs(x.persen)}%`}</Text>
            </View>
          ))}
        </Kartu>
      )}

      <Kartu judul="Arus kas 6 bulan" ket={`Rata-rata sisa: ${(() => { const m = h.kas.reduce((s, x) => s + x.masuk, 0); return m ? Math.round((h.kas.reduce((s, x) => s + x.bersih, 0) / m) * 100) + '% dari pemasukan' : '—'; })()}`}>
        <GrafikBatang data={h.kas.map((x) => ({ kunci: x.kunci, label: x.label, nilai: x.keluar, nilai2: x.masuk }))} warna1="#C2410C" warna2="#15803D" />
        <Legenda isi={[{ warna: '#15803D', teks: 'masuk' }, { warna: '#C2410C', teks: 'keluar' }]} />
      </Kartu>

      {h.panas && (
        <Kartu judul="Peta panas pengeluaran" ket="Ketuk tanggal untuk melihat transaksinya">
          <PetaPanas hari={h.panas.hari} tingkat={h.panas.tingkat} nilai={h.panas.nilai} onPilih={(d) => router.push(`/keuangan/transaksi?mulai=${d}&akhir=${d}` as never)} />
        </Kartu>
      )}

      <Kartu judul="Waktu belanja">
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {h.waktu.map((w) => (
            <View key={w.nama} style={{ flex: 1, backgroundColor: warna.latar, borderRadius: 12, padding: 10 }}>
              <Text style={{ fontSize: 12, color: warna.teksLemah }}>{w.nama} {w.jam}</Text>
              <Text style={{ fontSize: 14, fontWeight: '800', color: warna.teks }}>{ringkas(w.nilai)}</Text>
              <Text style={{ fontSize: 11, color: warna.teksLemah }}>{w.jumlah}×</Text>
            </View>
          ))}
        </View>
      </Kartu>

      {h.tempat.length > 0 && (
        <Kartu judul="Paling sering" ket="Berdasarkan tempat atau catatan">
          {h.tempat.map((t) => (
            <View key={t.nama} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 13, color: warna.teks, flex: 1 }} numberOfLines={1}>{t.nama} <Text style={{ color: warna.teksLemah }}>· {t.jumlah}×</Text></Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: warna.teks }}>{rupiah(t.nilai)}</Text>
            </View>
          ))}
        </Kartu>
      )}

      {h.besar.length > 0 && (
        <Kartu judul={jenisArus === 'keluar' ? 'Pengeluaran terbesar' : 'Pemasukan terbesar'}>
          {h.besar.map((a) => (
            <TouchableOpacity key={a.id} onPress={() => router.push(`/keuangan/catat?id=${a.id.replace(':admin', '')}` as never)} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ fontSize: 13, color: warna.teks, flex: 1 }} numberOfLines={1}>
                {a.catatan || namaK(a.kategoriId)} <Text style={{ color: warna.teksLemah }}>· {namaD(a.dompetId)} · {a.waktu.slice(8, 10)}/{a.waktu.slice(5, 7)}</Text>
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: warna.teks }}>{rupiah(a.jumlah)}</Text>
            </TouchableOpacity>
          ))}
        </Kartu>
      )}

      {h.anggaran.length > 0 ? (
        <Kartu judul="Anggaran bulan ini" kanan={<TouchableOpacity onPress={() => router.push('/keuangan/anggaran' as never)}><Text style={{ color: warna.utama, fontWeight: '700' }}>Atur</Text></TouchableOpacity>}>
          {h.anggaran.map(({ a, u }) => (
            <View key={a.id} style={{ gap: 4 }}>
              <View style={gaya.baris}>
                <Text style={{ fontSize: 13, color: warna.teks }}>{a.sasaran.jenis === 'total' ? 'Semua pengeluaran' : a.sasaran.jenis === 'label' ? '#' + a.sasaran.nilai : namaK(a.sasaran.nilai)}</Text>
                <Text style={{ fontSize: 12, color: u.status === 'lewat' ? MERAH : warna.teksLemah }}>{rupiah(u.terpakai)} / {rupiah(a.batas)}</Text>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: '#EEF3F2' }}>
                <View style={{ height: 8, borderRadius: 4, width: `${Math.min(100, u.persen)}%`, backgroundColor: u.status === 'aman' ? warna.utama : u.status === 'waspada' ? '#D97706' : MERAH }} />
              </View>
            </View>
          ))}
        </Kartu>
      ) : (
        <TouchableOpacity onPress={() => router.push('/keuangan/anggaran' as never)}>
          <Kosong teks="🎯 Belum ada anggaran. Ketuk untuk membuat batas pengeluaran bulanan." />
        </TouchableOpacity>
      )}
      <Text style={[gaya.label, { textAlign: 'center' }]}>Pindah dana antar dompet dan penyesuaian saldo tidak dihitung sebagai pengeluaran/pemasukan.</Text>
    </ScrollView>
  );
}
