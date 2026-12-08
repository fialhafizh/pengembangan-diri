import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { hapusTransaksi, pulihkanTransaksi, simpanTemplat, simpanTransaksi, tampilkanPesan, transaksiBaru, useKeuangan } from '../../src/lib/keuangan/db';
import { adaRumus, geser, hitungIsian, idBaru, judulHari, keHari, rumusTampil, rupiah } from '../../src/lib/keuangan/format';
import { dompetUntuk, saranCatatan, saranKategori, semuaLabel, urutKategori } from '../../src/lib/keuangan/rencana';
import type { JenisTransaksi } from '../../src/lib/keuangan/tipe';
import { Chip, getar, HIJAU, PapanAngka, Pilihan, Toast } from '../../src/components/keuangan/ui';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { gaya, warna } from '../../src/ui';

// Lembar catat cepat: nominal → kategori → Simpan (3 ketukan). Dipakai juga untuk mengubah transaksi (?id=).
export default function Catat() {
  const router = useRouter();
  const { id, jenis: jenisAwal, dompet: dompetAwal } = useLocalSearchParams<{ id?: string; jenis?: JenisTransaksi; dompet?: string }>();
  const data = useKeuangan();
  const lama = id ? data?.transaksi.find((t) => t.id === id) : undefined;

  const [jenis, setJenis] = useState<JenisTransaksi>(lama?.jenis ?? jenisAwal ?? 'keluar');
  const [isian, setIsian] = useState(lama ? String(lama.jumlah) : '');
  const [kategoriId, setKategoriId] = useState<string | null>(lama?.kategoriId ?? null);
  const [dompetId, setDompetId] = useState<string | null>(lama?.dompetId ?? dompetAwal ?? null);
  const [keDompetId, setKeDompetId] = useState<string | null>(lama?.keDompetId ?? null);
  const [admin, setAdmin] = useState(lama?.biayaAdmin ?? 0);
  const [hari, setHari] = useState(lama?.waktu.slice(0, 10) ?? keHari(new Date()));
  const [jam, setJam] = useState(lama?.waktu.slice(11, 16) ?? '');
  const [catatan, setCatatan] = useState(lama?.catatan ?? '');
  const [tempat, setTempat] = useState(lama?.tempat ?? '');
  const [label, setLabel] = useState<string[]>(lama?.label ?? []);
  const [labelBaru, setLabelBaru] = useState('');
  const [detail, setDetail] = useState(!!(lama?.tempat || lama?.label.length));
  const [favorit, setFavorit] = useState(false);
  const [ketik, setKetik] = useState(false);
  const [sudahPilihKategori, setSudahPilihKategori] = useState(!!lama);

  const daftarKategori = useMemo(() => (data && jenis !== 'pindah' ? urutKategori(data.kategori, data.transaksi, jenis) : []), [data, jenis]);
  const dompet = useMemo(() => data?.dompet.filter((d) => !d.arsip || d.id === lama?.dompetId || d.id === lama?.keDompetId) ?? [], [data, lama]);
  const sub = data?.kategori.filter((k) => k.indukId && !k.arsip && (k.indukId === kategoriId || k.indukId === data.kategori.find((x) => x.id === kategoriId)?.indukId)) ?? [];
  const induk = data?.kategori.find((k) => k.id === kategoriId)?.indukId ?? kategoriId;

  // Isian awal: kategori teratas & dompet yang biasa dipakai untuk kategori itu.
  useEffect(() => {
    if (!data || lama) return;
    if (jenis !== 'pindah' && (!kategoriId || data.kategori.find((k) => k.id === kategoriId)?.jenis !== jenis)) setKategoriId(daftarKategori[0]?.id ?? null);
    if (!dompetId && dompet[0]) setDompetId(dompetUntuk(null, data.transaksi, dompet[0].id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.versi, jenis]);

  // Mengetik catatan menyarankan kategori yang biasa dipakai (selama kategori belum dipilih manual).
  useEffect(() => {
    if (!data || sudahPilihKategori || jenis === 'pindah') return;
    const s = saranKategori(catatan, data.transaksi);
    if (s && data.kategori.find((k) => k.id === s)?.jenis === jenis) setKategoriId(s);
  }, [catatan, data, jenis, sudahPilihKategori]);

  if (!data) return <View style={gaya.layar} />;
  const jumlah = hitungIsian(isian);
  const hariIni = keHari(new Date());
  const jamSimpan = /^\d{1,2}:\d{2}$/.test(jam) ? jam.padStart(5, '0') : hari === lama?.waktu.slice(0, 10) && lama ? lama.waktu.slice(11, 16) : new Date().toTimeString().slice(0, 5);
  const salah =
    jumlah <= 0 ? 'Isi nominal dulu' : !dompetId ? 'Pilih dompet' : jenis === 'pindah' ? (!keDompetId ? 'Pilih dompet tujuan' : keDompetId === dompetId ? 'Dompet asal dan tujuan sama' : null) : !kategoriId ? 'Pilih kategori' : null;
  const saranCat = ketik ? saranCatatan(catatan, data.transaksi) : [];
  const labelAda = semuaLabel(data.transaksi);

  function pilihKategori(k: string) {
    getar();
    setKategoriId(k);
    setSudahPilihKategori(true);
    if (!lama && !dompetAwal) setDompetId(dompetUntuk(k, data!.transaksi, dompetId ?? dompet[0]?.id ?? ''));
  }

  async function simpan(lagi: boolean) {
    if (salah) return;
    getar();
    const t = {
      ...(lama ?? transaksiBaru({ jenis, jumlah, dompetId: dompetId! })),
      jenis, jumlah, dompetId: dompetId!,
      keDompetId: jenis === 'pindah' ? keDompetId : null,
      biayaAdmin: jenis === 'pindah' ? admin : 0,
      kategoriId: jenis === 'pindah' ? null : kategoriId,
      waktu: `${hari} ${jamSimpan}`,
      catatan: catatan.trim(), tempat: tempat.trim(), label,
    };
    if (lama && lama.cocok && (lama.jumlah !== t.jumlah || lama.dompetId !== t.dompetId || lama.keDompetId !== t.keDompetId)) t.cocok = false;
    const peringatan = await simpanTransaksi(t);
    if (favorit) {
      await simpanTemplat({ id: idBaru(), nama: t.catatan || data!.kategori.find((k) => k.id === t.kategoriId)?.nama || 'Favorit', jenis: t.jenis, jumlah: t.jumlah, dompetId: t.dompetId, keDompetId: t.keDompetId, biayaAdmin: t.biayaAdmin, kategoriId: t.kategoriId, catatan: t.catatan, label: t.label, favorit: true, berulang: null });
    }
    jadwalkanPengingat();
    const ringkas = `${jenis === 'masuk' ? 'Pemasukan' : jenis === 'pindah' ? 'Pindah dana' : 'Pengeluaran'} ${rupiah(jumlah)} ${lama ? 'diperbarui' : 'dicatat'}`;
    tampilkanPesan(peringatan[0] ?? ringkas, lama ? undefined : { label: 'Batalkan', jalankan: () => hapusTransaksi(t.id) });
    if (lagi) {
      setIsian('');
      setCatatan('');
      setTempat('');
      setSudahPilihKategori(false);
    } else router.back();
  }

  async function hapus() {
    if (!lama) return;
    const t = await hapusTransaksi(lama.id);
    jadwalkanPengingat();
    if (t) tampilkanPesan('Transaksi dihapus', { label: 'Batalkan', jalankan: () => pulihkanTransaksi(t) });
    router.back();
  }

  const warnaNominal = jenis === 'masuk' ? HIJAU : jenis === 'pindah' ? warna.utama : warna.teks;

  return (
    <View style={[gaya.layar, { backgroundColor: warna.kartu }]}>
      <Stack.Screen options={{ title: lama ? 'Ubah transaksi' : 'Catat', headerRight: lama ? () => (
        <TouchableOpacity onPress={hapus} style={{ padding: 6 }}><Text style={{ color: '#B91C1C', fontWeight: '700' }}>Hapus</Text></TouchableOpacity>
      ) : undefined }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
        <Pilihan pilihan={[{ id: 'keluar', teks: 'Keluar' }, { id: 'masuk', teks: 'Masuk' }, { id: 'pindah', teks: 'Pindah' }]} nilai={jenis} ubah={(j) => { setJenis(j); setSudahPilihKategori(false); setKategoriId(null); }} />

        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 13, color: warna.teksLemah, minHeight: 18 }}>{adaRumus(isian) ? rumusTampil(isian) : lama?.cocok ? '✓ sudah dicocokkan — mengubah nominal/dompet akan membatalkan tanda cocok' : ''}</Text>
          <Text style={{ fontSize: 40, fontWeight: '800', color: warnaNominal }} adjustsFontSizeToFit numberOfLines={1}>{rupiah(jumlah)}</Text>
        </View>

        {jenis !== 'pindah' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {daftarKategori.map((k) => {
              const aktif = induk === k.id;
              return (
                <TouchableOpacity key={k.id} onPress={() => pilihKategori(k.id)} style={{ width: '23%', borderRadius: 14, paddingVertical: 8, alignItems: 'center', borderWidth: 2, borderColor: aktif ? k.warna : '#EEF3F2', backgroundColor: aktif ? k.warna + '14' : warna.kartu }}>
                  <Text style={{ fontSize: 22 }}>{k.ikon}</Text>
                  <Text style={{ fontSize: 11, color: warna.teks, textAlign: 'center' }} numberOfLines={1}>{k.nama}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity onPress={() => router.push('/keuangan/kategori' as never)} style={{ width: '23%', borderRadius: 14, paddingVertical: 8, alignItems: 'center', borderWidth: 2, borderColor: '#EEF3F2', borderStyle: 'dashed' }}>
              <Text style={{ fontSize: 22, color: warna.utama }}>＋</Text>
              <Text style={{ fontSize: 11, color: warna.utama }}>Atur</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        {sub.length > 0 && jenis !== 'pindah' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {sub.map((s) => <Chip key={s.id} kecil teks={`${s.ikon} ${s.nama}`} aktif={kategoriId === s.id} onPress={() => pilihKategori(kategoriId === s.id ? s.indukId! : s.id)} />)}
          </ScrollView>
        )}

        <View style={{ gap: 6 }}>
          <Text style={{ fontSize: 12, color: warna.teksLemah }}>{jenis === 'pindah' ? 'Dari dompet' : jenis === 'masuk' ? 'Masuk ke dompet' : 'Bayar pakai'}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {dompet.map((d) => <Chip key={d.id} teks={`${d.ikon} ${d.nama}`} aktif={dompetId === d.id} onPress={() => { getar(); setDompetId(d.id); }} />)}
          </ScrollView>
        </View>
        {jenis === 'pindah' && (
          <>
            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, color: warna.teksLemah }}>Ke dompet</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {dompet.filter((d) => d.id !== dompetId).map((d) => <Chip key={d.id} teks={`${d.ikon} ${d.nama}`} aktif={keDompetId === d.id} onPress={() => { getar(); setKeDompetId(d.id); }} />)}
              </ScrollView>
            </View>
            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, color: warna.teksLemah }}>Biaya admin (dicatat sebagai pengeluaran “Biaya Admin”)</Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {[0, 1000, 1500, 2500, 6500].map((n) => <Chip key={n} kecil teks={n ? rupiah(n) : 'Tanpa biaya'} aktif={admin === n} onPress={() => setAdmin(n)} />)}
              </View>
            </View>
          </>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
          {Array.from({ length: 10 }, (_, i) => geser(hariIni, -i)).map((h) => (
            <Chip key={h} kecil teks={judulHari(h, hariIni).split(' · ')[0]} aktif={hari === h} onPress={() => setHari(h)} />
          ))}
          {hari < geser(hariIni, -9) && <Chip kecil teks={judulHari(hari, hariIni)} aktif onPress={() => {}} />}
          <TouchableOpacity onPress={() => setHari(geser(hari, -1))} style={{ paddingHorizontal: 10, paddingVertical: 6 }}><Text style={{ color: warna.utama, fontWeight: '700' }}>‹ lebih lama</Text></TouchableOpacity>
        </ScrollView>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={catatan}
            onChangeText={setCatatan}
            onFocus={() => setKetik(true)}
            onBlur={() => setKetik(false)}
            placeholder={jenis === 'masuk' ? 'Dari mana? (mis. gaji Oktober)' : 'Catatan (mis. kopi susu)'}
            placeholderTextColor={warna.teksLemah}
            style={{ flex: 1, backgroundColor: warna.latar, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: warna.teks, borderWidth: 1, borderColor: warna.garis }}
          />
          <TextInput
            value={jam}
            onChangeText={(s) => setJam(s.replace(/[^\d:.]/g, '').replace('.', ':').slice(0, 5))}
            onFocus={() => setKetik(true)}
            onBlur={() => setKetik(false)}
            placeholder={jamSimpan}
            placeholderTextColor={warna.teksLemah}
            keyboardType="numbers-and-punctuation"
            style={{ width: 72, backgroundColor: warna.latar, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 10, fontSize: 15, color: warna.teks, borderWidth: 1, borderColor: warna.garis, textAlign: 'center' }}
          />
        </View>
        {saranCat.length > 0 && (
          <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {saranCat.map((s) => <Chip key={s} kecil teks={s} onPress={() => setCatatan(s)} />)}
          </ScrollView>
        )}

        <TouchableOpacity onPress={() => setDetail(!detail)}>
          <Text style={{ color: warna.utama, fontWeight: '600', fontSize: 13 }}>{detail ? '▾' : '▸'} Tempat, label{lama ? '' : ', simpan sebagai favorit'}</Text>
        </TouchableOpacity>
        {detail && (
          <View style={{ gap: 8 }}>
            <TextInput
              value={tempat}
              onChangeText={setTempat}
              onFocus={() => setKetik(true)}
              onBlur={() => setKetik(false)}
              placeholder="Tempat / penerima (mis. Indomaret, Pak Budi)"
              placeholderTextColor={warna.teksLemah}
              style={{ backgroundColor: warna.latar, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: warna.teks, borderWidth: 1, borderColor: warna.garis }}
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              {[...new Set([...label, ...labelAda.slice(0, 8)])].map((l) => (
                <Chip key={l} kecil teks={'#' + l} aktif={label.includes(l)} onPress={() => setLabel((x) => (x.includes(l) ? x.filter((y) => y !== l) : [...x, l]))} />
              ))}
              <TextInput
                value={labelBaru}
                onChangeText={setLabelBaru}
                onFocus={() => setKetik(true)}
                onBlur={() => setKetik(false)}
                onSubmitEditing={() => {
                  const l = labelBaru.trim().replace(/^#/, '').replace(/\s+/g, '-').toLowerCase();
                  if (l && !label.includes(l)) setLabel([...label, l]);
                  setLabelBaru('');
                }}
                placeholder="+ label baru"
                placeholderTextColor={warna.teksLemah}
                style={{ minWidth: 110, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: warna.garis, fontSize: 12, color: warna.teks }}
              />
            </View>
            {!lama && <Chip kecil teks={favorit ? '⚡ Akan disimpan sebagai favorit' : '⚡ Simpan juga sebagai favorit (catat 1 ketukan)'} aktif={favorit} onPress={() => setFavorit(!favorit)} />}
          </View>
        )}
      </ScrollView>

      <View style={{ padding: 12, paddingBottom: 28, gap: 8, borderTopWidth: 1, borderColor: warna.garis, backgroundColor: warna.kartu }}>
        {!ketik && <PapanAngka isian={isian} ubah={setIsian} />}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {!lama && (
            <TouchableOpacity disabled={!!salah} onPress={() => simpan(true)} style={[gaya.tombolSekunder, { flex: 1, opacity: salah ? 0.5 : 1, paddingVertical: 14 }]}>
              <Text style={gaya.tombolSekunderTeks}>Simpan & lagi</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity disabled={!!salah} onPress={() => simpan(false)} style={[gaya.tombol, { flex: 2, opacity: salah ? 0.5 : 1, paddingVertical: 14 }]}>
            <Text style={gaya.tombolTeks}>{salah ?? (lama ? 'Simpan perubahan' : 'Simpan')}</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Toast />
    </View>
  );
}
