import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import type { DataBeranda } from '../../lib/beranda';
import { simpanNilai, kunciHari, type Item } from '../../lib/checklist';
import { formatDurasi } from '../../lib/jadwal-tahun';
import { tanggalDari } from '../../lib/statistik';
import { warna } from '../../ui';
import { BatangProporsi, BatangTegak, Cincin, KartuViz } from '../viz/dasar';
import { jam } from '../shalat/HariIni';

const tautan = { fontSize: 13, fontWeight: '700' as const, color: warna.utama };

/** Ringkasan habit hari ini: cincin, runtunan, rata-rata, dan 7 hari terakhir. */
export function KartuHabit({ d }: { d: DataBeranda }) {
  const router = useRouter();
  const h = d.rangkuman.hariIni;
  const rantai = d.rangkuman.rantaiKonsisten;
  return (
    <KartuViz judul="Habit hari ini" kanan={<Pressable onPress={() => router.push('/checklist')}><Text style={tautan}>Buka ›</Text></Pressable>}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <Cincin persen={h.persen} ukuran={112} bawah={`${h.selesai}/${h.total} selesai`} />
        <View style={{ flex: 1, minWidth: 150, gap: 8 }}>
          <Stat ikon="🔥" nilai={`${rantai} hari`} label="runtunan ≥80%" ket={`terbaik ${d.rangkuman.rantaiKonsistenTerbaik} hari`} />
          <Stat ikon="📈" nilai={`${d.rangkuman.rata7}%`} label="rata-rata 7 hari" ket={`30 hari: ${d.rangkuman.rata30}%`} />
          <Stat ikon="⭐" nilai={`${d.rangkuman.hariSempurna}`} label="hari sempurna" ket={`${d.rangkuman.totalCentang} centang sepanjang waktu`} />
        </View>
      </View>
      <BatangTegak data={d.pekan.map((p) => ({ kunci: p.hari, label: p.label, nilai: p.persen, ket: p.tercatat ? undefined : 'belum dicatat' }))}
        sorot={d.pekan[6].hari} tinggi={70} format={(v) => `${v}%`} kosong="Belum ada catatan pekan ini. Mulai centang di Habit Tracker." />
    </KartuViz>
  );
}

function Stat({ ikon, nilai, label, ket }: { ikon: string; nilai: string; label: string; ket: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text style={{ fontSize: 20 }}>{ikon}</Text>
      <View>
        <Text style={{ fontSize: 15, color: warna.teks }}><Text style={{ fontWeight: '800' }}>{nilai}</Text> {label}</Text>
        <Text style={{ fontSize: 11, color: warna.teksLemah }}>{ket}</Text>
      </View>
    </View>
  );
}

/** Nilai "selesai" sekali ketuk: centang = true, rakaat satu pilihan = jumlahnya; lainnya buka checklist. */
function nilaiSekaliKetuk(it: Item): boolean | number | null {
  if (it.jenis === 'centang') return true;
  if (it.jenis === 'rakaat' && it.pilihan?.length === 1) return it.pilihan[0];
  return null;
}

/** Amalan yang jendela waktunya sedang terbuka: bisa langsung dicentang dari Beranda. */
export function KartuSedangBuka({ d, sekarang, onUbah }: { d: DataBeranda; sekarang: Date; onUbah: () => void }) {
  const router = useRouter();
  if (!d.sedangBuka.length && !d.berikutnyaBuka) return null;
  return (
    <KartuViz judul="Waktunya sekarang" ket={d.sedangBuka.length ? 'Amalan yang jendela waktunya sedang terbuka dan belum dicentang.' : undefined}>
      {d.sedangBuka.map(({ item, selesai }) => {
        const sisaMenit = (selesai.getTime() - sekarang.getTime()) / 60000;
        const n = nilaiSekaliKetuk(item);
        const mendesak = sisaMenit < 30;
        return (
          <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderTopWidth: 1, borderColor: warna.garis }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: warna.teks }}>{item.judul}</Text>
              <Text style={{ fontSize: 12, color: mendesak ? '#B45309' : warna.teksLemah }}>
                {mendesak ? '⏳ ' : ''}sampai {jam(selesai)} · sisa {formatDurasi(Math.max(0, sisaMenit))}
              </Text>
            </View>
            <Pressable
              onPress={async () => {
                if (n === null) router.push('/checklist');
                else {
                  await simpanNilai(kunciHari(sekarang), item.id, n);
                  onUbah();
                }
              }}
              accessibilityLabel={n === null ? `Isi ${item.judul}` : `Tandai ${item.judul} selesai`}
              style={(st) => ({ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: (st as { hovered?: boolean }).hovered ? '#0B5D55' : warna.utama })}>
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{n === null ? 'Isi' : '✓ Sudah'}</Text>
            </Pressable>
          </View>
        );
      })}
      {d.berikutnyaBuka && (
        <Text style={{ fontSize: 13, color: warna.teksLemah }}>
          Berikutnya: <Text style={{ fontWeight: '700', color: warna.teks }}>{d.berikutnyaBuka.item.judul}</Text> mulai {jam(d.berikutnyaBuka.mulai)}
        </Text>
      )}
    </KartuViz>
  );
}

/** Puasa sunnah terdekat dan larangan puasa hari ini. */
export function KartuPuasa({ d }: { d: DataBeranda }) {
  const router = useRouter();
  if (!d.puasa && !d.larangan) return null;
  const p = d.puasa;
  const kapan = !p ? '' : p.selisih === 0 ? 'Hari ini' : p.selisih === 1 ? 'Besok' : `${p.selisih} hari lagi`;
  return (
    <Pressable onPress={() => router.push(p ? (`/puasa/sunnah` as never) : ('/puasa' as never))}>
      <KartuViz judul="Puasa sunnah terdekat" kanan={<Text style={tautan}>Puasa ›</Text>}>
        {d.larangan && <Text style={{ fontSize: 13, color: '#B91C1C', fontWeight: '700' }}>🚫 Hari ini {d.larangan}: haram berpuasa.</Text>}
        {p && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: '#FFF4E5', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 30 }}>{p.sunnah[0].ikon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#B45309' }}>{kapan.toUpperCase()} · {tanggalDari(p.hari).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}</Text>
              <Text style={{ fontSize: 17, fontWeight: '800', color: warna.teks }}>{p.sunnah.map((s) => s.nama).join(' + ')}</Text>
              <Text style={{ fontSize: 13, color: warna.teksLemah, lineHeight: 18 }} numberOfLines={2}>{p.sunnah[0].ringkas}</Text>
            </View>
          </View>
        )}
      </KartuViz>
    </Pressable>
  );
}

/** Progres hafalan Juz 'Amma sebagai proporsi. */
export function KartuHafalan({ d }: { d: DataBeranda }) {
  const router = useRouter();
  const { hafal, sedang, total } = d.hafalan;
  return (
    <Pressable onPress={() => router.push('/quran')}>
      <KartuViz judul="Hafalan Juz 'Amma" ket={`${Math.round((hafal / total) * 100)}% dari ${total} ayat sudah hafal`} kanan={<Text style={tautan}>Hafalan ›</Text>}>
        <BatangProporsi bagian={[
          { label: 'Hafal', nilai: hafal, warna: '#0F766E' },
          { label: 'Sedang dihafal', nilai: sedang, warna: '#F2A600' },
          { label: 'Belum', nilai: total - hafal - sedang, warna: '#DDE6E4' },
        ]} />
      </KartuViz>
    </Pressable>
  );
}

/** Satu hadits lemah/palsu populer hari ini. */
export function KartuHadits({ d }: { d: DataBeranda }) {
  const router = useRouter();
  if (!d.hadits) return null;
  const h = d.hadits;
  return (
    <Pressable onPress={() => router.push(`/hadits-lemah/${h.id}` as never)}>
      <View style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: '#FEF2F2', borderWidth: 2, borderColor: '#DC2626', borderStyle: 'dashed' }}>
        <View style={{ backgroundColor: '#B91C1C', paddingHorizontal: 14, paddingVertical: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.6 }}>⛔ WASPADA — BUKAN HADITS SHAHIH · {h.derajat.toUpperCase()}</Text>
        </View>
        <View style={{ padding: 14, gap: 6 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#7F1D1D', lineHeight: 22, textDecorationLine: 'line-through', textDecorationColor: '#DC2626' }}>“{h.judul}”</Text>
          <Text style={{ fontSize: 13, color: '#991B1B', lineHeight: 19 }}>Sering terdengar, tapi tidak boleh disandarkan kepada Nabi ﷺ. Ketuk untuk penilaian ulama dan dalil shahih penggantinya ›</Text>
        </View>
      </View>
    </Pressable>
  );
}
