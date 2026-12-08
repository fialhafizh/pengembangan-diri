import { useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';

import { kunciHari } from '../../../src/lib/checklist';
import { hijriahDari, usePuasa } from '../../../src/lib/puasa';
import { rekapRamadhan, statusRamadhan, ubahRamadhan, useRamadhan } from '../../../src/lib/ramadhan';
import { BarProgres } from '../../../src/components/bar-progres';
import { gaya, warna } from '../../../src/ui';

const rupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID');

export default function TargetRamadhan() {
  const r = useRamadhan();
  const p = usePuasa();
  const hariIni = kunciHari();
  const koreksi = p?.pengaturan.koreksiHijriah ?? 0;
  const st = useMemo(() => statusRamadhan(hariIni, hijriahDari(hariIni, koreksi), koreksi), [hariIni, koreksi]);
  const [sedekahInput, setSedekahInput] = useState('');
  if (!r) return <View style={gaya.layar} />;

  const awal = st.jenis === 'ramadhan' ? st.awal : hariIni;
  const rekap = rekapRamadhan(r, awal, hariIni);
  const hariKe = st.jenis === 'ramadhan' ? st.hari : 1;
  const juzHariIni = r.juz[hariIni] ?? 0;
  const targetJuzHarian = (r.target.khatam * 30) / 30;
  const targetJuzSampaiHariIni = r.target.khatam * hariKe;

  const ubahAngka = (kunci: 'juz' | 'buka', delta: number) =>
    ubahRamadhan((s) => {
      s[kunci] = { ...s[kunci], [hariIni]: Math.max(0, (s[kunci][hariIni] ?? 0) + delta) };
    });
  const ubahTarget = (kunci: 'khatam' | 'buka', delta: number) =>
    ubahRamadhan((s) => {
      s.target = { ...s.target, [kunci]: Math.max(1, s.target[kunci] + delta) };
    });

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
      {st.jenis !== 'ramadhan' && (
        <View style={[gaya.kartu, { backgroundColor: warna.peringatanLatar }]}>
          <Text style={{ color: warna.peringatan, lineHeight: 20 }}>
            Ramadhan belum tiba ({st.hariLagi} hari lagi). Atur target sekarang; rekap dihitung otomatis mulai 1 Ramadhan. Kamu juga bisa berlatih sejak Sya'ban.
          </Text>
        </View>
      )}

      {/* Al-Qur'an */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>📖 Khatam Al-Qur'an</Text>
        <View style={[gaya.baris, { marginTop: 10 }]}>
          <Text style={{ color: warna.teks, flex: 1 }}>Target khatam Ramadhan ini</Text>
          <Stepper nilai={`${r.target.khatam}×`} kurang={() => ubahTarget('khatam', -1)} tambah={() => ubahTarget('khatam', 1)} />
        </View>
        <Text style={[gaya.label, { marginTop: 4 }]}>
          = {targetJuzHarian} juz per hari (±{Math.round(targetJuzHarian * 20)} halaman; ±{Math.ceil((targetJuzHarian * 20) / 5)} halaman tiap selesai shalat wajib)
        </Text>
        <View style={[gaya.baris, { marginTop: 14 }]}>
          <Text style={{ color: warna.teks, flex: 1, fontWeight: '600' }}>Juz dibaca hari ini</Text>
          <Stepper nilai={String(juzHariIni)} kurang={() => ubahAngka('juz', -1)} tambah={() => ubahAngka('juz', 1)} />
        </View>
        <View style={{ marginTop: 12 }}>
          <BarProgres nilai={rekap.juz / (r.target.khatam * 30)} tinggi={10} />
        </View>
        <Text style={[gaya.label, { marginTop: 6 }]}>
          Total {rekap.juz} juz ({rekap.khatam.toLocaleString('id-ID', { maximumFractionDigits: 1 })}× khatam) dari target {r.target.khatam * 30} juz.{' '}
          {st.jenis === 'ramadhan' && (rekap.juz >= targetJuzSampaiHariIni ? 'Sesuai jadwal 👍' : `Kurang ${targetJuzSampaiHariIni - rekap.juz} juz dari jadwal.`)}
        </Text>
      </View>

      {/* Sedekah */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>🤝 Sedekah</Text>
        <Text style={[gaya.label, { marginTop: 2 }]}>Hari ini: {rupiah(r.sedekah[hariIni] ?? 0)} · total Ramadhan: {rupiah(rekap.sedekah)}</Text>
        <View style={[gaya.baris, { marginTop: 10, gap: 8 }]}>
          <TextInput
            value={sedekahInput}
            onChangeText={setSedekahInput}
            placeholder="Nominal"
            keyboardType="number-pad"
            style={{ flex: 1, backgroundColor: warna.latar, borderRadius: 10, padding: 10, color: warna.teks }}
          />
          <TouchableOpacity
            style={gaya.tombol}
            onPress={() => {
              const n = parseInt(sedekahInput.replace(/\D/g, ''), 10) || 0;
              if (n > 0)
                ubahRamadhan((s) => {
                  s.sedekah = { ...s.sedekah, [hariIni]: (s.sedekah[hariIni] ?? 0) + n };
                });
              setSedekahInput('');
            }}>
            <Text style={gaya.tombolTeks}>Catat</Text>
          </TouchableOpacity>
        </View>
        <Text style={[gaya.label, { marginTop: 6 }]}>Catatan ini hanya tersimpan di ponselmu, sebagai pengingat diri, bukan untuk dipamerkan.</Text>
      </View>

      {/* Memberi buka */}
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>🍲 Memberi buka puasa</Text>
        <View style={[gaya.baris, { marginTop: 10 }]}>
          <Text style={{ color: warna.teks, flex: 1 }}>Target porsi sebulan</Text>
          <Stepper nilai={String(r.target.buka)} kurang={() => ubahTarget('buka', -1)} tambah={() => ubahTarget('buka', 1)} />
        </View>
        <View style={[gaya.baris, { marginTop: 10 }]}>
          <Text style={{ color: warna.teks, flex: 1, fontWeight: '600' }}>Porsi hari ini</Text>
          <Stepper nilai={String(r.buka[hariIni] ?? 0)} kurang={() => ubahAngka('buka', -1)} tambah={() => ubahAngka('buka', 1)} />
        </View>
        <View style={{ marginTop: 12 }}>
          <BarProgres nilai={rekap.buka / r.target.buka} tinggi={10} isi="#F59E0B" />
        </View>
        <Text style={[gaya.label, { marginTop: 6 }]}>
          {rekap.buka} dari {r.target.buka} porsi. "Siapa memberi makan orang berpuasa, ia mendapat pahala seperti orang itu." (HR. Tirmidzi 807)
        </Text>
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>🗓️ Agenda harian</Text>
        <Text style={[gaya.label, { marginTop: 4 }]}>Rata-rata keterisian agenda 24 jam selama Ramadhan ini: {rekap.agendaRata}%</Text>
      </View>
    </ScrollView>
  );
}

function Stepper({ nilai, kurang, tambah }: { nilai: string; kurang: () => void; tambah: () => void }) {
  const t = { width: 34, height: 34, borderRadius: 17, backgroundColor: warna.utamaTerang, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <TouchableOpacity onPress={kurang} style={t}>
        <Text style={{ color: warna.utama, fontSize: 18 }}>−</Text>
      </TouchableOpacity>
      <Text style={{ minWidth: 44, textAlign: 'center', fontWeight: '800', fontSize: 16, color: warna.teks }}>{nilai}</Text>
      <TouchableOpacity onPress={tambah} style={t}>
        <Text style={{ color: warna.utama, fontSize: 18 }}>+</Text>
      </TouchableOpacity>
    </View>
  );
}
