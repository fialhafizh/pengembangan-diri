import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import data from '../../src/data/siklus/onboarding.json';
import { kunciHari } from '../../src/lib/checklist';
import { geserHari, tanggalDari } from '../../src/lib/statistik';
import { kosongSiklus, muatSiklus, ubahSiklus, type Jawaban } from '../../src/lib/siklus/store';
import { ringkasanProfil, type Ringkasan } from '../../src/lib/siklus/analisis';
import { jadwalkanPengingat } from '../../src/lib/notifikasi';
import { BarLangkah, GradasiAtas, KartuPilihan, Maskot, TombolPil, ws } from '../../src/components/siklus';

type Pilihan = { id: string; label: string; penjelasan: string; tunggal?: boolean };
type Langkah = {
  id: string;
  tipe: 'info' | 'tunggal' | 'ganda' | 'angka' | 'tanggal' | 'tinggiBerat' | 'ringkasan';
  bagian: string;
  judul: string;
  sub?: string;
  pilihan?: Pilihan[];
  satuan?: string;
  min?: number;
  maks?: number;
  awal?: number;
  bolehTidakTahu?: boolean;
};

const LANGKAH = data.langkah as Langkah[];

export default function Onboarding() {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const [jawaban, setJawaban] = useState<Record<string, Jawaban>>({});

  // Lanjutkan dari jawaban lama bila onboarding diulang
  useEffect(() => {
    muatSiklus().then((s) => setJawaban({ ...s.onboarding.jawaban }));
  }, []);

  const L = LANGKAH[i];
  const set = (id: string, v: Jawaban) => setJawaban((j) => ({ ...j, [id]: v }));
  const maju = () => setI((x) => Math.min(LANGKAH.length - 1, x + 1));
  const mundur = () => (i === 0 ? router.back() : setI(i - 1));

  async function selesai() {
    const j = jawaban;
    await ubahSiklus((s) => {
      s.onboarding = { selesai: true, jawaban: j };
      if (j.uzur === 'ya') s.pengaturan.uzur = true;
      if (j.uzur === 'tidak') s.pengaturan.uzur = false;
      if (typeof j.pengingat === 'string') s.pengaturan.pengingat = j.pengingat === 'tidak' ? null : j.pengingat;
      if (Array.isArray(j.seks) && j.seks.includes('tidakSekarang')) s.pengaturan.tampilkanIntim = false;
      // Haid terakhir dari onboarding menjadi catatan haid pertama
      if (typeof j.haidTerakhir === 'string' && !s.haid.some((h) => h.mulai === j.haidTerakhir)) {
        const lama = typeof j.lamaHaid === 'number' ? j.lamaHaid : 5;
        const akhir = geserHari(j.haidTerakhir, lama - 1);
        s.haid.push({ mulai: j.haidTerakhir, selesai: akhir < kunciHari() ? akhir : undefined });
      }
    });
    jadwalkanPengingat();
    router.replace('/siklus');
  }

  const kemajuan = (i + 1) / LANGKAH.length;
  const terjawab = L.tipe === 'info' || L.tipe === 'ringkasan' || jawaban[L.id] !== undefined;

  return (
    <View style={{ flex: 1, backgroundColor: ws.latar }}>
      <Stack.Screen options={{ headerShown: false }} />
      <GradasiAtas tinggi={300} />

      {/* Baris atas: kembali, kemajuan, lewati */}
      <View style={{ paddingTop: inset.top + 8, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <TouchableOpacity onPress={mundur} hitSlop={12}>
          <Text style={{ fontSize: 28, color: ws.teks }}>‹</Text>
        </TouchableOpacity>
        <BarLangkah nilai={kemajuan} />
        {L.tipe !== 'ringkasan' ? (
          <TouchableOpacity onPress={() => (i === 0 ? setI(LANGKAH.length - 1) : maju())} hitSlop={12}>
            <Text style={{ fontSize: 16, color: '#A79AA6' }}>{i === 0 ? 'Lewati semua' : 'Lewati'}</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <Maskot ukuran={L.tipe === 'info' ? 150 : 104} ekspresi={L.tipe === 'ringkasan' ? 'kagum' : 'senyum'} />
      </View>

      <View style={{ flex: 1, backgroundColor: ws.kartu, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: 4 }}>
        <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 130 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color: ws.utama, fontWeight: '700', fontSize: 13, textAlign: 'center', marginBottom: 6 }}>{L.bagian.toUpperCase()}</Text>
          <Text style={{ fontSize: 26, fontWeight: '800', color: ws.teks, textAlign: 'center', lineHeight: 33 }}>{L.judul}</Text>
          {L.sub ? <Text style={{ fontSize: 15, color: ws.teksLemah, textAlign: 'center', marginTop: 8, lineHeight: 21 }}>{L.sub}</Text> : null}
          <View style={{ marginTop: 22 }}>
            <IsiLangkah L={L} jawaban={jawaban} set={set} />
          </View>
        </ScrollView>

        <View style={{ position: 'absolute', left: 0, right: 0, bottom: inset.bottom + 18 }}>
          {L.tipe === 'ringkasan' ? (
            <TombolPil teks="Mulai" onPress={selesai} />
          ) : (
            <TombolPil teks={L.tipe === 'info' ? 'Ayo mulai' : 'Lanjut'} onPress={maju} nonaktif={!terjawab} />
          )}
        </View>
      </View>
    </View>
  );
}

function IsiLangkah({ L, jawaban, set }: { L: Langkah; jawaban: Record<string, Jawaban>; set: (id: string, v: Jawaban) => void }) {
  const nilai = jawaban[L.id];

  if (L.tipe === 'tunggal') {
    return (
      <>
        {L.pilihan!.map((p) => (
          <KartuPilihan key={p.id} label={p.label} penjelasan={p.penjelasan} dipilih={nilai === p.id} onPress={() => set(L.id, p.id)} />
        ))}
      </>
    );
  }

  if (L.tipe === 'ganda') {
    const terpilih = Array.isArray(nilai) ? nilai : [];
    const ubah = (p: Pilihan) => {
      if (terpilih.includes(p.id)) return set(L.id, terpilih.filter((x) => x !== p.id));
      const tunggalIds = L.pilihan!.filter((x) => x.tunggal).map((x) => x.id);
      set(L.id, p.tunggal ? [p.id] : [...terpilih.filter((x) => !tunggalIds.includes(x)), p.id]);
    };
    return (
      <>
        {L.pilihan!.map((p) => (
          <KartuPilihan key={p.id} ganda label={p.label} penjelasan={p.penjelasan} dipilih={terpilih.includes(p.id)} onPress={() => ubah(p)} />
        ))}
      </>
    );
  }

  if (L.tipe === 'angka') {
    return <PilihAngka L={L} nilai={nilai} set={(v) => set(L.id, v)} />;
  }

  if (L.tipe === 'tanggal') {
    return <PilihTanggal nilai={typeof nilai === 'string' ? nilai : null} set={(v) => set(L.id, v)} />;
  }

  if (L.tipe === 'tinggiBerat') {
    return (
      <View style={{ gap: 18 }}>
        <PilihAngka L={{ ...L, id: 'tinggi', satuan: 'cm', min: 120, maks: 200, awal: 155 }} nilai={jawaban.tinggi} set={(v) => { set('tinggi', v); set(L.id, 'ok'); }} judul="Tinggi badan" />
        <PilihAngka L={{ ...L, id: 'berat', satuan: 'kg', min: 30, maks: 160, awal: 52 }} nilai={jawaban.berat} set={(v) => { set('berat', v); set(L.id, 'ok'); }} judul="Berat badan" />
      </View>
    );
  }

  if (L.tipe === 'ringkasan') return <RingkasanAkhir jawaban={jawaban} />;

  return null;
}

function PilihAngka({ L, nilai, set, judul }: { L: Langkah; nilai: Jawaban | undefined; set: (v: Jawaban) => void; judul?: string }) {
  const angka = typeof nilai === 'number' ? nilai : null;
  const [teks, setTeks] = useState(angka !== null ? String(angka) : '');
  useEffect(() => setTeks(angka !== null ? String(angka) : ''), [angka]);
  const min = L.min ?? 0;
  const maks = L.maks ?? 999;
  const geser = (d: number) => set(Math.max(min, Math.min(maks, (angka ?? L.awal ?? min) + d)));
  return (
    <View style={{ alignItems: 'center' }}>
      {judul ? <Text style={{ color: ws.teksLemah, marginBottom: 6 }}>{judul}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <TouchableOpacity onPress={() => geser(-1)} style={tombolBulat}>
          <Text style={{ fontSize: 28, color: ws.utama }}>−</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center', minWidth: 110 }}>
          <TextInput
            value={teks}
            onChangeText={setTeks}
            onEndEditing={() => {
              const n = parseInt(teks, 10);
              if (!Number.isNaN(n)) set(Math.max(min, Math.min(maks, n)));
            }}
            placeholder={String(L.awal ?? '')}
            placeholderTextColor="#C9BFC6"
            keyboardType="number-pad"
            style={{ fontSize: 48, fontWeight: '800', color: angka !== null ? ws.teks : '#C9BFC6', textAlign: 'center', padding: 0 }}
          />
          <Text style={{ color: ws.teksLemah }}>{L.satuan}</Text>
        </View>
        <TouchableOpacity onPress={() => geser(1)} style={tombolBulat}>
          <Text style={{ fontSize: 28, color: ws.utama }}>+</Text>
        </TouchableOpacity>
      </View>
      {angka === null && nilai !== null && (
        <TouchableOpacity onPress={() => set(L.awal ?? min)} style={{ marginTop: 14 }}>
          <Text style={{ color: ws.utama, fontWeight: '600' }}>Pakai {L.awal} {L.satuan}</Text>
        </TouchableOpacity>
      )}
      {L.bolehTidakTahu && (
        <View style={{ alignSelf: 'stretch', marginTop: 18 }}>
          <KartuPilihan
            label="Tidak tahu"
            penjelasan="Tidak apa-apa. Aplikasi memakai perkiraan umum dulu, lalu menyesuaikan setelah kamu mencatat haid."
            dipilih={nilai === null}
            onPress={() => set(null)}
          />
        </View>
      )}
    </View>
  );
}

const tombolBulat = {
  width: 56,
  height: 56,
  borderRadius: 28,
  backgroundColor: ws.terang,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};

const NAMA_HARI = ['S', 'S', 'R', 'K', 'J', 'S', 'M'];

function PilihTanggal({ nilai, set }: { nilai: string | null; set: (v: Jawaban) => void }) {
  const hariIni = kunciHari();
  const [bulan, setBulan] = useState(() => {
    const d = tanggalDari(nilai ?? hariIni);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const sel = useMemo(() => {
    const awal = (bulan.getDay() + 6) % 7;
    const jumlah = new Date(bulan.getFullYear(), bulan.getMonth() + 1, 0).getDate();
    return [...Array(awal).fill(null), ...Array.from({ length: jumlah }, (_, k) => kunciHari(new Date(bulan.getFullYear(), bulan.getMonth(), k + 1)))];
  }, [bulan]);
  const ganti = (d: number) => setBulan(new Date(bulan.getFullYear(), bulan.getMonth() + d, 1));
  const bisaMaju = new Date(bulan.getFullYear(), bulan.getMonth() + 1, 1) <= tanggalDari(hariIni);

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <TouchableOpacity onPress={() => ganti(-1)} hitSlop={10}>
          <Text style={{ fontSize: 24, color: ws.utama }}>‹</Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 17, fontWeight: '700', color: ws.teks }}>
          {bulan.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
        </Text>
        <TouchableOpacity onPress={() => bisaMaju && ganti(1)} hitSlop={10}>
          <Text style={{ fontSize: 24, color: bisaMaju ? ws.utama : '#DDD' }}>›</Text>
        </TouchableOpacity>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {NAMA_HARI.map((n, k) => (
          <Text key={k} style={{ flex: 1, textAlign: 'center', color: ws.teksLemah, fontSize: 12 }}>
            {n}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
        {sel.map((h, k) => {
          const aktif = h === nilai;
          const masaDepan = !!h && h > hariIni;
          return (
            <View key={k} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 3 }}>
              {h && (
                <TouchableOpacity
                  disabled={masaDepan}
                  onPress={() => set(h)}
                  style={{
                    flex: 1,
                    borderRadius: 100,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: aktif ? ws.utama : 'transparent',
                    borderWidth: h === hariIni ? 1.5 : 0,
                    borderColor: ws.utama,
                  }}>
                  <Text style={{ fontSize: 15, color: aktif ? '#FFF' : masaDepan ? '#DDD' : ws.teks, fontWeight: aktif ? '700' : '400' }}>
                    {tanggalDari(h).getDate()}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>
      <View style={{ marginTop: 14 }}>
        <KartuPilihan
          label="Tidak ingat"
          penjelasan="Tidak apa-apa. Tekan tombol 'Haid mulai' di beranda Siklus saat haidmu datang berikutnya."
          dipilih={nilai === null}
          onPress={() => set(null)}
        />
      </View>
    </View>
  );
}

function RingkasanAkhir({ jawaban }: { jawaban: Record<string, Jawaban> }) {
  const [tahap, setTahap] = useState(0);
  const TAHAP = ['Menghitung siklusmu…', 'Menganalisis tingkat aktivitas…', 'Menganalisis pola tidur…', 'Menyusun wawasan pribadi…'];

  useEffect(() => {
    if (tahap >= TAHAP.length) return;
    const t = setTimeout(() => setTahap(tahap + 1), 650);
    return () => clearTimeout(t);
  }, [tahap, TAHAP.length]);

  const ringkas: Ringkasan = useMemo(() => {
    const s = kosongSiklus();
    s.onboarding.jawaban = jawaban;
    if (typeof jawaban.haidTerakhir === 'string') s.haid.push({ mulai: jawaban.haidTerakhir });
    return ringkasanProfil(s);
  }, [jawaban]);

  if (tahap < TAHAP.length) {
    return (
      <View style={{ alignItems: 'center', gap: 14, paddingVertical: 20 }}>
        <ActivityIndicator size="large" color={ws.utama} />
        {TAHAP.map((t, k) => (
          <Text key={t} style={{ fontSize: 16, color: k < tahap ? ws.utama : k === tahap ? ws.teks : '#C9BFC6' }}>
            {k < tahap ? '✓ ' : ''}
            {t}
          </Text>
        ))}
      </View>
    );
  }

  const warnaStatus = { normal: '#15803D', perhatian: ws.peringatan, info: ws.utama };
  return (
    <View style={{ gap: 12 }}>
      {ringkas.map((r) => (
        <View key={r.judul} style={{ backgroundColor: ws.latar, borderRadius: 16, padding: 16, borderLeftWidth: 4, borderLeftColor: warnaStatus[r.status] }}>
          <Text style={{ color: ws.teksLemah, fontSize: 13 }}>{r.judul}</Text>
          <Text style={{ color: ws.teks, fontSize: 18, fontWeight: '700', marginTop: 2 }}>{r.nilai}</Text>
          <Text style={{ color: ws.teksLemah, fontSize: 14, lineHeight: 20, marginTop: 6 }}>{r.teks}</Text>
        </View>
      ))}
      <Text style={{ color: ws.teksLemah, fontSize: 12, textAlign: 'center', marginTop: 4 }}>
        Semua data hanya tersimpan di HP ini. Bukan alat diagnosis dan bukan alat kontrasepsi.
      </Text>
    </View>
  );
}
