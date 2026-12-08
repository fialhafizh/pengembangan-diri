import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ayatSegmen, hurufAwal, kunciSegmen, labelSegmen, surah as cariSurah, type Segmen } from '../../src/lib/quran/data';
import { catatKetukan, mulaiDihafal, muatHafalan, nilaiAyat, useHafalan, type Nilai } from '../../src/lib/quran/hafalan';
import { rencanaHari, segmenBaru, susunLangkah, type Langkah } from '../../src/lib/quran/rencana';
import { periksaCapaian, type CapaianHafalan } from '../../src/lib/quran/capaian';
import { usePemutar } from '../../src/lib/quran/audio';
import { TeksArab } from '../../src/components/quran';
import { BarProgres } from '../../src/components/bar-progres';
import { gaya, warna } from '../../src/ui';

type Keadaan =
  | { tipe: 'memuat' }
  | { tipe: 'terkunci' }
  | { tipe: 'kosong'; alasan: string }
  | { tipe: 'jalan'; langkah: Langkah[] };

export default function ModeHafal() {
  const router = useRouter();
  const p = useLocalSearchParams<{ s?: string }>();
  const surahNo = p.s ? parseInt(p.s, 10) : undefined;
  const s = useHafalan();
  const pemutar = usePemutar(s?.pengaturan.qari ?? 'husary-muallim');

  const [keadaan, setKeadaan] = useState<Keadaan>({ tipe: 'memuat' });
  const [i, setI] = useState(0);
  const [hitung, setHitung] = useState(0);
  const [lihat, setLihat] = useState(false);
  const [petunjuk, setPetunjuk] = useState(false);
  const [dinilai, setDinilai] = useState<Record<string, Nilai>>({});
  const [selesai, setSelesai] = useState<{ xp: number; capaian: CapaianHafalan[] } | null>(null);
  const xpAwal = useRef(0);
  // Daftar langkah juga disimpan di ref supaya `maju` selalu melihat daftar terbaru
  // (langkah bisa disisipkan saat uji belum lancar).
  const langkahRef = useRef<Langkah[]>([]);
  const iRef = useRef(0);

  function pasangLangkah(l: Langkah[]) {
    langkahRef.current = l;
    setKeadaan({ tipe: 'jalan', langkah: l });
  }

  // Susun sesi sekali saat layar dibuka. Perubahan data selama sesi tidak mengubah langkah.
  useEffect(() => {
    (async () => {
      const awal = await muatHafalan();
      xpAwal.current = awal.xp;
      const r = await rencanaHari(awal);
      if (r.baruTerkunci) return setKeadaan({ tipe: 'terkunci' });
      const batch = segmenBaru(awal, surahNo);
      if (!batch.length) {
        const alasan = r.targetTercapai
          ? 'Target hafalan baru hari ini sudah tercapai. Buku menganjurkan tidak lebih dari dua halaman sehari, jadi lanjutkan besok dan perbanyak murajaah.'
          : surahNo
            ? `Semua ayat ${cariSurah(surahNo)?.latin ?? ''} sudah hafal. Lanjutkan dengan murajaah.`
            : "Semua ayat Juz 'Amma sudah hafal. Alhamdulillah. Lanjutkan dengan murajaah.";
        return setKeadaan({ tipe: 'kosong', alasan });
      }
      pasangLangkah(susunLangkah(awal, batch, awal.pengaturan));
    })();
  }, [surahNo]);

  const langkah = keadaan.tipe === 'jalan' ? keadaan.langkah : [];
  const L = langkah[i];
  const ayatTampil = useMemo(() => (L ? L.segmen.flatMap(ayatSegmen) : []), [L]);

  // Langkah dengar: putar otomatis N kali lalu lanjut sendiri
  useEffect(() => {
    if (L?.jenis !== 'dengar') return;
    pemutar.putar(
      ayatTampil.map((x) => ({ s: x.s, a: x.a })),
      L.kali,
      () => maju()
    );
    return () => pemutar.berhenti();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, keadaan.tipe]);

  if (!s || keadaan.tipe === 'memuat') return <View style={gaya.layar} />;

  if (keadaan.tipe === 'terkunci') {
    return (
      <Pesan
        judul="Murajaah dulu"
        isi="Sebelum menambah hafalan baru, ulangi dulu hafalan lima hari terakhir (Syaikh Al-Qasim, hal. 247)."
        tombol="Mulai murajaah 5 hari terakhir"
        onTombol={() => router.replace({ pathname: '/quran/murajaah', params: { jenis: 'sabqi' } })}
      />
    );
  }
  if (keadaan.tipe === 'kosong') {
    return <Pesan judul="Tidak ada hafalan baru" isi={keadaan.alasan} tombol="Kembali" onTombol={() => router.back()} />;
  }

  if (selesai) {
    return (
      <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
        <View style={[gaya.kartu, { alignItems: 'center', gap: 6 }]}>
          <Text style={{ fontSize: 44 }}>🎉</Text>
          <Text style={gaya.judul}>Sesi selesai</Text>
          <Text style={gaya.subjudul}>+{selesai.xp} XP dari sesi ini</Text>
        </View>
        {selesai.capaian.length > 0 && (
          <View style={gaya.kartu}>
            <Text style={gaya.judul}>Capaian baru</Text>
            {selesai.capaian.map((c) => (
              <Text key={c.id} style={[gaya.subjudul, { marginTop: 6 }]}>
                {c.ikon} {c.judul}
              </Text>
            ))}
          </View>
        )}
        <TouchableOpacity style={gaya.tombol} onPress={() => router.back()}>
          <Text style={gaya.tombolTeks}>Kembali</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  async function akhiri() {
    const akhir = await muatHafalan();
    const capaian = await periksaCapaian(akhir);
    setSelesai({ xp: akhir.xp - xpAwal.current, capaian });
  }

  function maju() {
    setHitung(0);
    setLihat(false);
    setPetunjuk(false);
    setDinilai({});
    const berikut = iRef.current + 1;
    if (berikut >= langkahRef.current.length) {
      akhiri();
      return;
    }
    iRef.current = berikut;
    setI(berikut);
  }

  async function ketuk() {
    if (!L || hitung >= L.kali) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const n = hitung + 1;
    setHitung(n);
    if (n < L.kali) return;
    await catatKetukan(L.kali);
    if (L.jenis === 'baca') await mulaiDihafal(L.segmen.flatMap(kunciSegmen));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    maju();
  }

  async function nilai(g: Segmen, v: Nilai) {
    await nilaiAyat(kunciSegmen(g), v, false);
    const baru = { ...dinilai, [g.id]: v };
    setDinilai(baru);
    if (!L || !L.segmen.every((x) => baru[x.id])) return;

    // Yang belum lancar diulang 10 kali lalu diuji lagi sebelum lanjut
    const ulang = L.segmen.filter((x) => baru[x.id] !== 'lancar');
    if (ulang.length && keadaan.tipe === 'jalan') {
      const tambahan: Langkah[] = [
        ...ulang.map((x) => ({ jenis: 'baca' as const, segmen: [x], kali: s!.pengaturan.gabung, judul: 'Ulangi sampai lancar' })),
        { jenis: 'uji', segmen: ulang, kali: 1, judul: 'Uji ulang tanpa melihat' },
      ];
      const l = langkahRef.current;
      pasangLangkah([...l.slice(0, i + 1), ...tambahan, ...l.slice(i + 1)]);
    }
    setTimeout(maju, 250);
  }

  const kemajuan = (i + (L?.kali ? hitung / L.kali : 0)) / langkah.length;
  const teksTerlihat = L?.jenis !== 'uji' || lihat;

  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <View style={gaya.kartu}>
        <View style={gaya.baris}>
          <Text style={gaya.label}>
            Langkah {i + 1} dari {langkah.length}
          </Text>
          <Text style={gaya.label}>{L ? labelRentang(L.segmen) : ''}</Text>
        </View>
        <View style={{ marginTop: 6 }}>
          <BarProgres nilai={kemajuan} />
        </View>
        <Text style={[gaya.judul, { marginTop: 10 }]}>{L?.judul}</Text>
        <Text style={gaya.subjudul}>{penjelasan(L)}</Text>
      </View>

      <View style={[gaya.kartu, { minHeight: 140, justifyContent: 'center' }]}>
        {teksTerlihat ? (
          ayatTampil.map((x) => (
            <View key={`${x.s}:${x.a}`} style={{ marginBottom: 6 }}>
              <TeksArab teks={`${x.ar} ﴿${x.a.toLocaleString('ar-EG')}﴾`} ukuran={28} />
            </View>
          ))
        ) : petunjuk ? (
          ayatTampil.map((x) => <TeksArab key={`${x.s}:${x.a}`} teks={hurufAwal(x.ar)} ukuran={26} style={{ color: warna.teksLemah }} />)
        ) : (
          <Text style={[gaya.subjudul, { textAlign: 'center' }]}>Teks disembunyikan. Bacalah dari ingatan.</Text>
        )}
      </View>

      {L?.jenis === 'dengar' && (
        <View style={gaya.kartu}>
          <Text style={[gaya.judul, { textAlign: 'center' }]}>
            🔊 Putaran {Math.max(1, pemutar.info.putaran)} dari {L.kali}
          </Text>
          <Text style={[gaya.subjudul, { textAlign: 'center' }]}>Simak sambil melihat teks. Langkah berikutnya mulai otomatis.</Text>
          <TouchableOpacity style={[gaya.tombolSekunder, { marginTop: 12 }]} onPress={maju}>
            <Text style={gaya.tombolSekunderTeks}>Lewati</Text>
          </TouchableOpacity>
        </View>
      )}

      {L && ['baca', 'gabung', 'blok', 'halaman'].includes(L.jenis) && (
        <View style={{ alignItems: 'center', gap: 12 }}>
          <TouchableOpacity
            onPress={ketuk}
            activeOpacity={0.85}
            style={{
              width: 190,
              height: 190,
              borderRadius: 95,
              backgroundColor: warna.utama,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ fontSize: 56, fontWeight: '800', color: '#FFF' }}>{hitung}</Text>
            <Text style={{ fontSize: 16, color: '#E6F2F0' }}>dari {L.kali}</Text>
          </TouchableOpacity>
          <Text style={gaya.label}>Ketuk setiap selesai satu kali bacaan</Text>
          <View style={[gaya.baris, { gap: 8 }]}>
            <TouchableOpacity style={gaya.tombolSekunder} onPress={() => setHitung(Math.max(0, hitung - 1))}>
              <Text style={gaya.tombolSekunderTeks}>−1</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={gaya.tombolSekunder}
              onPress={() =>
                pemutar.info.aktif ? pemutar.berhenti() : pemutar.putar(ayatTampil.map((x) => ({ s: x.s, a: x.a })), 1)
              }>
              <Text style={gaya.tombolSekunderTeks}>{pemutar.info.aktif ? '■ Berhenti' : '▶ Dengar contoh'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {L?.jenis === 'uji' && (
        <View style={{ gap: 8 }}>
          {!lihat ? (
            <>
              <TouchableOpacity style={gaya.tombolSekunder} onPress={() => setPetunjuk(!petunjuk)}>
                <Text style={gaya.tombolSekunderTeks}>{petunjuk ? 'Sembunyikan petunjuk' : 'Petunjuk: huruf awal tiap kata'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={gaya.tombol} onPress={() => setLihat(true)}>
                <Text style={gaya.tombolTeks}>Sudah membaca, buka teks</Text>
              </TouchableOpacity>
            </>
          ) : (
            L.segmen.map((g) => (
              <View key={g.id} style={gaya.kartu}>
                <Text style={gaya.label}>{labelSegmen(g)}: bagaimana bacaan Anda tadi?</Text>
                <View style={[gaya.baris, { gap: 8, marginTop: 8 }]}>
                  {(
                    [
                      ['lancar', 'Lancar', warna.utama],
                      ['ragu', 'Ragu', '#B7791F'],
                      ['lupa', 'Lupa', '#B91C1C'],
                    ] as const
                  ).map(([v, nama, w]) => {
                    const aktif = dinilai[g.id] === v;
                    return (
                      <TouchableOpacity
                        key={v}
                        disabled={!!dinilai[g.id]}
                        onPress={() => nilai(g, v)}
                        style={{
                          flex: 1,
                          paddingVertical: 12,
                          borderRadius: 10,
                          alignItems: 'center',
                          backgroundColor: aktif ? w : warna.latar,
                          borderWidth: 1,
                          borderColor: w,
                          opacity: dinilai[g.id] && !aktif ? 0.4 : 1,
                        }}>
                        <Text style={{ fontWeight: '700', color: aktif ? '#FFF' : w }}>{nama}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </View>
      )}

      <Text style={[gaya.label, { textAlign: 'center', marginTop: 8 }]}>
        Aplikasi tidak menilai bacaan. Nilailah dengan jujur, dan setorkan hafalan kepada guru.
      </Text>
    </ScrollView>
  );
}

// Label rentang ayat untuk beberapa segmen dari surah yang sama, misalnya "An-Naba' : 1–10"
function labelRentang(g: Segmen[]): string {
  if (g.length === 1) return labelSegmen(g[0]);
  return `${cariSurah(g[0].s)?.latin ?? g[0].s} : ${g[0].dari}–${g[g.length - 1].sampai}`;
}

function penjelasan(L: Langkah | undefined): string {
  if (!L) return '';
  switch (L.jenis) {
    case 'dengar':
      return `Dengarkan qari ${L.kali} kali untuk menangkap bacaan yang benar.`;
    case 'baca':
      return `Baca potongan ini ${L.kali} kali sambil menghafal.`;
    case 'gabung':
      return `Baca potongan sebelumnya dan potongan ini bersambung ${L.kali} kali.`;
    case 'blok':
      return `Baca setengah halaman ini dari awal sampai akhir ${L.kali} kali.`;
    case 'halaman':
      return `Baca satu halaman ini penuh ${L.kali} kali untuk melancarkan.`;
    case 'uji':
      return 'Baca dari ingatan tanpa melihat teks. Setelah itu buka teks dan nilai bacaan Anda.';
  }
}

function Pesan({ judul, isi, tombol, onTombol }: { judul: string; isi: string; tombol: string; onTombol: () => void }) {
  return (
    <View style={[gaya.layar, { padding: 16, gap: 12 }]}>
      <View style={gaya.kartu}>
        <Text style={gaya.judul}>{judul}</Text>
        <Text style={[gaya.subjudul, { marginTop: 4, lineHeight: 20 }]}>{isi}</Text>
      </View>
      <TouchableOpacity style={gaya.tombol} onPress={onTombol}>
        <Text style={gaya.tombolTeks}>{tombol}</Text>
      </TouchableOpacity>
    </View>
  );
}
