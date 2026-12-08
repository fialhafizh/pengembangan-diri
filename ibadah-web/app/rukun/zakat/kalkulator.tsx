import { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';

import {
  angka,
  NISHAB,
  nilaiNishab,
  rupiah,
  ubahZakat,
  useZakat,
  zakatDagang,
  zakatFitri,
  zakatMal,
  zakatTani,
  zakatTernak,
  type DasarNishab,
  type HasilZakat,
  type JenisTernak,
} from '../../../src/lib/zakat';
import { Pilihan } from '../../../src/components/quran';
import { gaya, warna } from '../../../src/ui';

type Tab = 'mal' | 'dagang' | 'tani' | 'ternak' | 'fitri';

function Isian({ label, nilai, ubah, satuan, ket }: { label: string; nilai: string; ubah: (t: string) => void; satuan?: string; ket?: string }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: warna.teks, fontWeight: '600' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
        <TextInput
          value={nilai}
          onChangeText={ubah}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={warna.teksLemah}
          style={{ flex: 1, backgroundColor: warna.latar, borderRadius: 10, borderWidth: 1, borderColor: warna.garis, padding: 10, fontSize: 16, color: warna.teks }}
        />
        {satuan ? <Text style={[gaya.label, { minWidth: 40 }]}>{satuan}</Text> : null}
      </View>
      {ket ? <Text style={[gaya.label, { fontSize: 12, marginTop: 2 }]}>{ket}</Text> : null}
    </View>
  );
}

function KartuHasil({ h, catatan }: { h: HasilZakat; catatan?: string }) {
  return (
    <View style={[gaya.kartu, { backgroundColor: h.wajib ? '#ECFDF5' : warna.kartu, borderColor: h.wajib ? '#6EE7B7' : warna.garis }]}>
      <Text style={gaya.label}>Total harta terhitung: {rupiah(h.total)}</Text>
      <Text style={gaya.label}>Nishab: {h.nishab > 0 ? rupiah(h.nishab) : 'isi harga emas/perak dulu'}</Text>
      {h.wajib ? (
        <>
          <Text style={{ color: '#065F46', fontSize: 14, marginTop: 8 }}>Zakat yang wajib dikeluarkan (2,5%)</Text>
          <Text style={{ color: '#065F46', fontSize: 28, fontWeight: '800' }}>{rupiah(h.zakat)}</Text>
        </>
      ) : (
        <Text style={{ color: warna.teks, fontWeight: '700', marginTop: 8 }}>Belum mencapai nishab — belum wajib zakat. Bersedekah tetap dianjurkan.</Text>
      )}
      {catatan ? <Text style={[gaya.label, { marginTop: 6, fontSize: 12 }]}>{catatan}</Text> : null}
    </View>
  );
}

export default function Kalkulator() {
  const router = useRouter();
  const z = useZakat();
  const [tab, setTab] = useState<Tab>('mal');
  const [hEmas, setHEmas] = useState('');
  const [hPerak, setHPerak] = useState('');
  const [f, setF] = useState<Record<string, string>>({});
  const [irigasi, setIrigasi] = useState<'alami' | 'biaya'>('alami');
  const [ternak, setTernak] = useState<JenisTernak>('kambing');
  const [wasaq, setWasaq] = useState<number>(NISHAB.wasaqKg);
  const [takaran, setTakaran] = useState<number>(NISHAB.fitrahKg);

  useEffect(() => {
    if (z && z.hargaEmas && !hEmas) setHEmas(String(z.hargaEmas));
    if (z && z.hargaPerak && !hPerak) setHPerak(String(z.hargaPerak));
  }, [z]);

  const v = (k: string) => angka(f[k] ?? '');
  const isi = (k: string) => (t: string) => setF((s) => ({ ...s, [k]: t }));
  const dasar: DasarNishab = z?.dasar ?? 'perak';
  const hargaEmas = angka(hEmas);
  const hargaPerak = angka(hPerak);
  const nishab = nilaiNishab(dasar, hargaEmas, hargaPerak);

  const simpanHarga = () =>
    ubahZakat((s) => {
      s.hargaEmas = hargaEmas;
      s.hargaPerak = hargaPerak;
      s.diperbarui = new Date().toISOString().slice(0, 10);
    });

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Harga hari ini</Text>
        <Text style={gaya.label}>Cek harga emas murni (24K) & perak per gram, lalu simpan. {z?.diperbarui ? `Terakhir diperbarui ${z.diperbarui}.` : ''}</Text>
        <Isian label="Harga emas murni per gram" nilai={hEmas} ubah={setHEmas} satuan="Rp/g" />
        <Isian label="Harga perak per gram" nilai={hPerak} ubah={setHPerak} satuan="Rp/g" />
        <TouchableOpacity style={[gaya.tombol, { marginTop: 12 }]} onPress={simpanHarga}>
          <Text style={gaya.tombolTeks}>Simpan harga</Text>
        </TouchableOpacity>
        <Text style={[gaya.judul, { fontSize: 15, marginTop: 14 }]}>Patokan nishab uang & dagang</Text>
        <View style={{ marginTop: 6 }}>
          <Pilihan
            nilai={dasar}
            pilihan={[
              { id: 'perak', nama: `Perak ${NISHAB.perakGram} g` },
              { id: 'emas', nama: `Emas ${NISHAB.emasGram} g` },
            ]}
            onUbah={(d) => ubahZakat((s) => void (s.dasar = d))}
          />
        </View>
        <Text style={[gaya.label, { fontSize: 12, marginTop: 6 }]}>
          Perak: lebih hati-hati & lebih bermanfaat bagi fakir (Lajnah Daimah, Ibnu Baz). Emas: dipilih sebagian ulama kontemporer & BAZNAS. Nishab saat ini ≈ {nishab > 0 ? rupiah(nishab) : '—'}.
        </Text>
      </View>

      <Pilihan
        nilai={tab}
        pilihan={[
          { id: 'mal', nama: 'Mal' },
          { id: 'dagang', nama: 'Dagang' },
          { id: 'tani', nama: 'Tani' },
          { id: 'ternak', nama: 'Ternak' },
          { id: 'fitri', nama: 'Fitri' },
        ]}
        onUbah={setTab}
      />

      {tab === 'mal' && (
        <>
          <View style={gaya.kartu}>
            <Text style={gaya.judul}>Zakat mal (uang, tabungan, emas, perak)</Text>
            <Text style={gaya.label}>Hitung pada tanggal haul (satu tahun hijriyah sejak harta mencapai nishab).</Text>
            <Isian label="Uang tunai, tabungan, deposito, e-wallet" nilai={f.uang ?? ''} ubah={isi('uang')} satuan="Rp" />
            <Isian label="Emas simpanan / investasi" nilai={f.emas ?? ''} ubah={isi('emas')} satuan="gram" ket="Perhiasan yang dipakai: masukkan juga bila memilih pendapat yang mewajibkan (lebih hati-hati)." />
            <Isian label="Perak" nilai={f.perak ?? ''} ubah={isi('perak')} satuan="gram" />
            <Isian label="Piutang yang lancar (bisa ditagih)" nilai={f.piutang ?? ''} ubah={isi('piutang')} satuan="Rp" />
            <Isian label="Utang yang jatuh tempo tahun ini" nilai={f.utang ?? ''} ubah={isi('utang')} satuan="Rp" />
          </View>
          <KartuHasil
            h={zakatMal({ uang: v('uang'), emasGram: v('emas'), perakGram: v('perak'), piutang: v('piutang'), utang: v('utang'), hargaEmas, hargaPerak, dasar })}
            catatan="Gaji/penghasilan masuk ke sini sebagai tabungan bila sudah tersimpan satu haul (pendapat mayoritas ulama sunnah)."
          />
        </>
      )}

      {tab === 'dagang' && (
        <>
          <View style={gaya.kartu}>
            <Text style={gaya.judul}>Zakat perdagangan</Text>
            <Isian label="Nilai stok barang (harga jual hari ini)" nilai={f.stok ?? ''} ubah={isi('stok')} satuan="Rp" />
            <Isian label="Kas & saldo bank usaha" nilai={f.kas ?? ''} ubah={isi('kas')} satuan="Rp" />
            <Isian label="Piutang dagang yang lancar" nilai={f.piutangD ?? ''} ubah={isi('piutangD')} satuan="Rp" />
            <Isian label="Utang dagang jatuh tempo" nilai={f.utangD ?? ''} ubah={isi('utangD')} satuan="Rp" />
            <Text style={[gaya.label, { fontSize: 12, marginTop: 8 }]}>Aset tetap (gedung, kendaraan operasional, etalase, mesin) tidak dihitung.</Text>
          </View>
          <KartuHasil h={zakatDagang({ stok: v('stok'), kas: v('kas'), piutang: v('piutangD'), utang: v('utangD'), nishab })} />
        </>
      )}

      {tab === 'tani' && (() => {
        const t = zakatTani({ kg: v('kg'), irigasiBerbiaya: irigasi === 'biaya', nishabKg: wasaq, hargaPerKg: v('hargaKg') });
        return (
          <>
            <View style={gaya.kartu}>
              <Text style={gaya.judul}>Zakat hasil pertanian</Text>
              <Isian label="Hasil panen (setelah dibersihkan)" nilai={f.kg ?? ''} ubah={isi('kg')} satuan="kg" />
              <Isian label="Harga per kg (opsional)" nilai={f.hargaKg ?? ''} ubah={isi('hargaKg')} satuan="Rp/kg" />
              <Text style={{ color: warna.teks, fontWeight: '600', marginTop: 10 }}>Pengairan</Text>
              <View style={{ marginTop: 4 }}>
                <Pilihan nilai={irigasi} pilihan={[{ id: 'alami', nama: 'Hujan/sungai 10%' }, { id: 'biaya', nama: 'Berbiaya 5%' }]} onUbah={setIrigasi} />
              </View>
              <Text style={{ color: warna.teks, fontWeight: '600', marginTop: 10 }}>Nishab 5 wasaq</Text>
              <View style={{ marginTop: 4 }}>
                <Pilihan
                  nilai={String(wasaq)}
                  pilihan={NISHAB.wasaqPilihan.map((x) => ({ id: String(x), nama: `${x} kg` }))}
                  onUbah={(x) => setWasaq(Number(x))}
                />
              </View>
            </View>
            <View style={[gaya.kartu, t.wajib && { backgroundColor: '#ECFDF5', borderColor: '#6EE7B7' }]}>
              {t.wajib ? (
                <>
                  <Text style={{ color: '#065F46' }}>Zakat {t.kadar * 100}% dari hasil panen</Text>
                  <Text style={{ color: '#065F46', fontSize: 28, fontWeight: '800' }}>{t.kg.toLocaleString('id-ID')} kg</Text>
                  {t.rupiah > 0 && <Text style={{ color: '#065F46' }}>≈ {rupiah(t.rupiah)}</Text>}
                </>
              ) : (
                <Text style={{ color: warna.teks, fontWeight: '700' }}>Belum mencapai nishab {t.nishabKg} kg.</Text>
              )}
              <Text style={[gaya.label, { fontSize: 12, marginTop: 6 }]}>Dikeluarkan setiap panen, tanpa haul. Biaya pupuk tidak mengurangi zakat (pendapat yang kuat).</Text>
            </View>
          </>
        );
      })()}

      {tab === 'ternak' && (() => {
        const t = zakatTernak(ternak, v('ekor'));
        return (
          <>
            <View style={gaya.kartu}>
              <Text style={gaya.judul}>Zakat hewan ternak</Text>
              <View style={{ marginTop: 8 }}>
                <Pilihan nilai={ternak} pilihan={[{ id: 'kambing', nama: '🐐 Kambing' }, { id: 'sapi', nama: '🐄 Sapi' }, { id: 'unta', nama: '🐪 Unta' }]} onUbah={setTernak} />
              </View>
              <Isian label="Jumlah ternak" nilai={f.ekor ?? ''} ubah={isi('ekor')} satuan="ekor" />
              <Text style={[gaya.label, { fontSize: 12, marginTop: 8 }]}>Syarat: digembalakan di padang rumput umum sebagian besar tahun, bukan hewan pekerja, dan sudah satu haul. Ternak yang diberi pakan untuk dijual → zakat dagang.</Text>
            </View>
            <View style={[gaya.kartu, t.wajib && { backgroundColor: '#ECFDF5', borderColor: '#6EE7B7' }]}>
              <Text style={{ color: t.wajib ? '#065F46' : warna.teks, fontSize: t.wajib ? 22 : 15, fontWeight: '800' }}>{t.teks}</Text>
            </View>
            <TouchableOpacity style={gaya.tombolSekunder} onPress={() => router.push('/rukun/zakat/bab?id=ternak')}>
              <Text style={gaya.tombolSekunderTeks}>Lihat tabel lengkap & dalilnya</Text>
            </TouchableOpacity>
          </>
        );
      })()}

      {tab === 'fitri' && (() => {
        const t = zakatFitri(v('jiwa'), takaran, v('hargaBeras'));
        return (
          <>
            <View style={gaya.kartu}>
              <Text style={gaya.judul}>Zakat fitri</Text>
              <Isian label="Jumlah jiwa (diri + tanggungan)" nilai={f.jiwa ?? ''} ubah={isi('jiwa')} satuan="orang" />
              <Isian label="Harga beras per kg (opsional)" nilai={f.hargaBeras ?? ''} ubah={isi('hargaBeras')} satuan="Rp/kg" />
              <Text style={{ color: warna.teks, fontWeight: '600', marginTop: 10 }}>Takaran 1 sha'</Text>
              <View style={{ marginTop: 4 }}>
                <Pilihan nilai={String(takaran)} pilihan={NISHAB.fitrahPilihan.map((x) => ({ id: String(x), nama: `${x} kg` }))} onUbah={(x) => setTakaran(Number(x))} />
              </View>
            </View>
            <View style={[gaya.kartu, { backgroundColor: '#ECFDF5', borderColor: '#6EE7B7' }]}>
              <Text style={{ color: '#065F46' }}>Total beras/makanan pokok</Text>
              <Text style={{ color: '#065F46', fontSize: 28, fontWeight: '800' }}>{t.kg.toLocaleString('id-ID')} kg</Text>
              {t.rupiah > 0 && <Text style={{ color: '#065F46' }}>≈ {rupiah(t.rupiah)} (untuk membeli beras)</Text>}
              <Text style={[gaya.label, { fontSize: 12, marginTop: 6 }]}>Diserahkan dalam bentuk makanan pokok (jumhur), sebelum shalat Idul Fitri.</Text>
            </View>
          </>
        );
      })()}

      <Text style={[gaya.label, { textAlign: 'center' }]}>Kalkulator ini alat bantu. Untuk kasus rumit (warisan, saham, perusahaan), tanyakan kepada ustadz.</Text>
    </ScrollView>
  );
}
