import { useEffect, useMemo, useState } from 'react';
import { ScrollView, SectionList, Text, TouchableOpacity, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';

import { aturPengaturan, dariTemplat, hapusTransaksi, prosesBerulang, pulihkanTransaksi, selesaikanBerulang, simpanTransaksi, tampilkanPesan, useKeuangan } from '../../src/lib/keuangan/db';
import { judulHari, keHari, keWaktu, rupiah, selisihHari, waktuRelatif } from '../../src/lib/keuangan/format';
import { periodeDari } from '../../src/lib/keuangan/periode';
import { pemakaian } from '../../src/lib/keuangan/rencana';
import { hitungSaldo, keArus, petaInduk, saldoTotal } from '../../src/lib/keuangan/saldo';
import { ringkasan } from '../../src/lib/keuangan/statistik';
import type { Templat, Transaksi } from '../../src/lib/keuangan/tipe';
import { BarisTransaksi, getar, Kosong, MERAH, Toast } from '../../src/components/keuangan/ui';
import { LayarKunci, MulaiKeuangan, sudahTerbuka } from '../../src/components/keuangan/mulai';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { gaya, warna } from '../../src/ui';

// Beranda Catatan Keuangan: saldo, dompet, favorit, tagihan berulang, anggaran, dan transaksi per hari.
export default function BerandaKeuangan() {
  const router = useRouter();
  const data = useKeuangan();
  const [terbuka, setTerbuka] = useState(sudahTerbuka());
  const [tunggu, setTunggu] = useState<{ templat: Templat; hari: string }[]>([]);
  const [batas, setBatas] = useState(150);

  useEffect(() => {
    if (data?.pengaturan.sudahMulai) prosesBerulang().then(setTunggu).catch(() => {});
    // sekali saat layar dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.pengaturan.sudahMulai]);

  const hitung = useMemo(() => {
    if (!data) return null;
    const hariIni = keHari(new Date());
    const saldo = hitungSaldo(data.dompet, data.transaksi);
    const arus = keArus(data);
    const p = periodeDari('bulan', hariIni, data.pengaturan.awalBulan);
    const r = ringkasan(arus, p, hariIni);
    const hariIniKeluar = arus.filter((a) => a.jenis === 'keluar' && a.waktu.startsWith(hariIni)).reduce((s, a) => s + a.jumlah, 0);
    const total = data.anggaran.find((a) => a.sasaran.jenis === 'total');
    const ang = total ? pemakaian(total, arus, p, petaInduk(data.kategori), hariIni) : null;
    const kelompok: Record<string, Transaksi[]> = {};
    for (const t of data.transaksi.slice(0, batas)) (kelompok[t.waktu.slice(0, 10)] ??= []).push(t);
    const bagian = Object.keys(kelompok).map((h) => {
      const isi = kelompok[h];
      const keluar = isi.filter((t) => t.jenis === 'keluar').reduce((s, t) => s + t.jumlah, 0);
      const masuk = isi.filter((t) => t.jenis === 'masuk').reduce((s, t) => s + t.jumlah, 0);
      return { title: judulHari(h, hariIni), keluar, masuk, data: isi };
    });
    return {
      saldo, total: saldoTotal(data.dompet, saldo), r, hariIniKeluar, ang, bagian,
      petaK: new Map(data.kategori.map((k) => [k.id, k])), petaD: new Map(data.dompet.map((d) => [d.id, d])),
    };
  }, [data, batas]);

  if (!data || !hitung) return <View style={gaya.layar} />;
  if (!data.pengaturan.sudahMulai) {
    return (
      <>
        <Stack.Screen options={{ title: 'Catatan Keuangan' }} />
        <MulaiKeuangan />
      </>
    );
  }
  if (data.pengaturan.kunci && !terbuka) return <LayarKunci onBuka={() => setTerbuka(true)} />;

  const sembunyi = data.pengaturan.sembunyikan;
  const angka = (n: number) => (sembunyi ? 'Rp••••' : rupiah(n));
  const favorit = data.templat.filter((t) => t.favorit);
  const dompetAktif = data.dompet.filter((d) => !d.arsip);

  async function hapus(t: Transaksi) {
    getar();
    const lama = await hapusTransaksi(t.id);
    jadwalkanPengingat();
    if (lama) tampilkanPesan('Transaksi dihapus', { label: 'Batalkan', jalankan: () => pulihkanTransaksi(lama) });
  }

  async function catatFavorit(t: Templat) {
    getar();
    const baru = { ...dariTemplat(t, keWaktu(new Date())), templatId: null };
    const peringatan = await simpanTransaksi(baru);
    jadwalkanPengingat();
    tampilkanPesan(peringatan[0] ?? `${t.nama} ${rupiah(t.jumlah)} dicatat`, { label: 'Batalkan', jalankan: () => hapusTransaksi(baru.id) });
  }

  const kepala = (
    <View style={{ gap: 12, paddingBottom: 4 }}>
      <View style={{ borderRadius: 20, padding: 18, backgroundColor: '#134E4A' }}>
        <View style={gaya.baris}>
          <Text style={{ fontSize: 13, color: '#CCFBF1' }}>Saldo semua dompet</Text>
          <TouchableOpacity onPress={() => aturPengaturan({ sembunyikan: !sembunyi })} style={{ padding: 4 }} accessibilityLabel={sembunyi ? 'Tampilkan angka' : 'Sembunyikan angka'}>
            <Text style={{ color: '#CCFBF1', fontSize: 12, fontWeight: '600' }}>{sembunyi ? '👁 Tampilkan' : 'Sembunyikan'}</Text>
          </TouchableOpacity>
        </View>
        <Text style={{ fontSize: 30, fontWeight: '800', color: '#FFFFFF', marginTop: 4 }} adjustsFontSizeToFit numberOfLines={1}>{angka(hitung.total)}</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {[
            ['Keluar hari ini', angka(hitung.hariIniKeluar)],
            ['Keluar bulan ini', angka(hitung.r.keluar)],
            hitung.ang ? ['Sisa anggaran', angka(hitung.ang.sisa)] : ['Masuk bulan ini', angka(hitung.r.masuk)],
          ].map(([j, v]) => (
            <View key={j} style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, color: '#99F6E4' }}>{j}</Text>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }} numberOfLines={1} adjustsFontSizeToFit>{v}</Text>
            </View>
          ))}
        </View>
        {hitung.ang && (
          <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', marginTop: 12 }}>
            <View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, hitung.ang.persen)}%`, backgroundColor: hitung.ang.status === 'aman' ? '#5EEAD4' : hitung.ang.status === 'waspada' ? '#FCD34D' : '#FCA5A5' }} />
          </View>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {dompetAktif.map((d) => {
          const lama = !d.dicocokkanPada || selisihHari(d.dicocokkanPada.slice(0, 10), keHari(new Date())) > 7;
          return (
            <TouchableOpacity key={d.id} onPress={() => router.push(`/keuangan/dompet/${d.id}` as never)} style={[gaya.kartu, { padding: 12, minWidth: 128, borderColor: lama ? '#F3C9A8' : warna.garis }]}>
              <Text style={{ fontSize: 12, color: warna.teksLemah }}>{d.ikon} {d.nama}</Text>
              <Text style={{ fontSize: 15, fontWeight: '700', color: (hitung.saldo[d.id] ?? 0) < 0 ? MERAH : warna.teks }}>{angka(hitung.saldo[d.id] ?? 0)}</Text>
              <Text style={{ fontSize: 11, color: lama ? '#9A3412' : warna.utama, marginTop: 2 }}>{d.dicocokkanPada ? `✓ ${waktuRelatif(d.dicocokkanPada, new Date())}` : 'Belum dicocokkan'}</Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity onPress={() => router.push('/keuangan/dompet/baru' as never)} style={[gaya.kartu, { padding: 12, minWidth: 90, alignItems: 'center', justifyContent: 'center' }]}>
          <Text style={{ fontSize: 20, color: warna.utama }}>＋</Text>
          <Text style={{ fontSize: 12, color: warna.utama, fontWeight: '600' }}>Dompet</Text>
        </TouchableOpacity>
      </ScrollView>

      {tunggu.length > 0 && (
        <View style={[gaya.kartu, { borderColor: '#F5DFA6', backgroundColor: '#FFFBEB', gap: 8 }]}>
          <Text style={[gaya.judul, { fontSize: 15 }]}>🔁 Transaksi rutin jatuh tempo</Text>
          {tunggu.slice(0, 5).map(({ templat: t, hari }) => (
            <View key={t.id + hari} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ flex: 1, color: warna.teks }} numberOfLines={1}>{t.nama} · {rupiah(t.jumlah)} · {hari.slice(8)}/{hari.slice(5, 7)}</Text>
              <TouchableOpacity onPress={async () => { await selesaikanBerulang(t, hari, true); setTunggu((x) => x.filter((y) => !(y.templat.id === t.id && y.hari === hari))); }} style={{ paddingHorizontal: 10, paddingVertical: 6, backgroundColor: warna.utama, borderRadius: 999 }}>
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}>Catat</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={async () => { await selesaikanBerulang(t, hari, false); setTunggu((x) => x.filter((y) => !(y.templat.id === t.id && y.hari === hari))); }} style={{ paddingHorizontal: 8, paddingVertical: 6 }}>
                <Text style={{ color: warna.teksLemah, fontSize: 12 }}>Lewati</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {favorit.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {favorit.map((t) => (
            <TouchableOpacity key={t.id} onPress={() => catatFavorit(t)} style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: warna.utamaTerang }}>
              <Text style={{ color: warna.utama, fontWeight: '700', fontSize: 13 }}>⚡ {t.nama} · {rupiah(t.jumlah).slice(2)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[
          ['📊', 'Statistik', '/keuangan/statistik'],
          ['🔎', 'Cari', '/keuangan/transaksi'],
          ['🎯', 'Anggaran', '/keuangan/anggaran'],
          ['⚙️', 'Atur', '/keuangan/pengaturan'],
        ].map(([i, j, r]) => (
          <TouchableOpacity key={r} onPress={() => router.push(r as never)} style={[gaya.kartu, { flex: 1, padding: 10, alignItems: 'center', gap: 2 }]}>
            <Text style={{ fontSize: 20 }}>{i}</Text>
            <Text style={{ fontSize: 12, fontWeight: '600', color: warna.teks }}>{j}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <View style={gaya.layar}>
      <Stack.Screen options={{ title: 'Catatan Keuangan' }} />
      <SectionList
        sections={hitung.bagian}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        ListHeaderComponent={kepala}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, marginBottom: 4 }}>
            <Text style={{ fontWeight: '700', color: warna.teks }}>{section.title}</Text>
            <Text style={{ fontSize: 12, color: warna.teksLemah }}>
              {section.masuk ? `+${sembunyi ? '••' : rupiah(section.masuk).slice(2)}  ` : ''}
              {section.keluar ? `−${sembunyi ? '••' : rupiah(section.keluar).slice(2)}` : ''}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={{ backgroundColor: warna.kartu, paddingHorizontal: 12, borderLeftWidth: 1, borderRightWidth: 1, borderColor: warna.garis }}>
            <BarisTransaksi
              t={item}
              kategori={hitung.petaK}
              dompet={hitung.petaD}
              sembunyi={sembunyi}
              onPress={() => router.push(`/keuangan/catat?id=${item.id}` as never)}
              onLongPress={() => hapus(item)}
            />
          </View>
        )}
        ListEmptyComponent={<Kosong teks={'Belum ada transaksi.\nKetuk tombol + untuk mencatat yang pertama.'} />}
        ListFooterComponent={
          data.transaksi.length > batas ? (
            <TouchableOpacity style={[gaya.tombolSekunder, { marginTop: 14 }]} onPress={() => setBatas((b) => b + 300)}>
              <Text style={gaya.tombolSekunderTeks}>Tampilkan lebih banyak</Text>
            </TouchableOpacity>
          ) : data.transaksi.length ? (
            <Text style={[gaya.label, { textAlign: 'center', marginTop: 14 }]}>Tahan transaksi untuk menghapus · ketuk untuk mengubah</Text>
          ) : null
        }
      />
      <TouchableOpacity
        onPress={() => router.push('/keuangan/catat' as never)}
        accessibilityLabel="Catat transaksi"
        style={{ position: 'absolute', right: 18, bottom: 30, width: 64, height: 64, borderRadius: 22, backgroundColor: warna.utama, alignItems: 'center', justifyContent: 'center', shadowColor: '#0F766E', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } }}>
        <Text style={{ color: '#FFFFFF', fontSize: 34, lineHeight: 38 }}>+</Text>
      </TouchableOpacity>
      <Toast />
    </View>
  );
}
