import { kirimJadwal, type Pengingat } from '../web/telegram';
import { ambilJamAir, ambilLokasi, ambilMetode } from './storage';
import { jadwalHari, METODE_DEFAULT, type Lokasi, type MethodId } from './prayer';
import { bacaPush, kirimJadwalPush } from '../web/push';
import { rencanaKalenderPush, rencanaPushTambahan } from '../web/push-rencana';
import { KALENDER } from './kalender';
import { pelitaHari } from './pelita';
import { muatSiklus } from './siklus/store';
import { rencanaPuasa } from './notifikasi-puasa';
import { muatPuasa } from './puasa';
import { rencanaHadits } from './notifikasi-hadits';
import { rencanaKeuangan } from './notifikasi-keuangan';
import { prediksi, sedangHaid } from './siklus/prediksi';
import {
  ambilItem,
  ambilLog,
  itemUzur,
  jendelaPadaTanggal,
  kunciHari,
  selesai,
  type Item,
  type Log,
} from './checklist';

// Jam pengingat air bawaan. Bisa diubah di layar Pengaturan.
export const JAM_AIR_DEFAULT = ['08:00', '11:00', '14:00', '17:00', '20:00'];
const ID_AIR = 'minum-air';
// Versi web: pengingat dikirim lewat bot Telegram (opsional). Batas jumlah pengingat yang dikirim sekali sinkron.
const BATAS = 300;
// Hari ke depan untuk pengingat checklist & air, supaya tetap terkirim walau situs jarang dibuka.
const HARI_KE_DEPAN = 2;

const jamMenit = (d: Date) => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });

function tanggalDengan(base: Date, hm: string): Date {
  const [h, m] = hm.split(':').map((x) => parseInt(x, 10));
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
}

// kat: kategori sensitif yang hanya dikirim ke Telegram bila pengguna mengizinkan.
// centang: item checklist yang bisa ditandai selesai dari tombol "✅ Sudah" di Telegram.
type Rencana = { judul: string; isi: string; waktu: Date; data?: { url: string }; kat?: 'siklus' | 'keuangan'; centang?: { id: string; hari: string; nilai: boolean | number } };

// Nilai "selesai" untuk tombol ✅: centang = true, rakaat dengan satu pilihan = jumlah rakaatnya.
function nilaiSelesai(it: Item): boolean | number | null {
  if (it.jenis === 'centang') return true;
  if (it.jenis === 'rakaat' && it.pilihan?.length === 1) return it.pilihan[0];
  return null;
}

// Menyusun semua pengingat untuk hari ini dan besok, tanpa menjadwalkannya.
async function susunRencana(): Promise<Rencana[]> {
  const lokasi: Lokasi | null = await ambilLokasi();
  const metode: MethodId = (await ambilMetode()) ?? METODE_DEFAULT;
  const items: Item[] = await ambilItem();
  const log: Log = await ambilLog();
  const jamAir = (await ambilJamAir()) ?? JAM_AIR_DEFAULT;

  const sekarang = new Date();
  const nilaiHari = log[kunciHari(sekarang)] ?? {};
  const rencana: Rencana[] = [];
  const siklus = await muatSiklus();
  const ps = prediksi(siklus);

  for (let offset = 0; offset <= HARI_KE_DEPAN; offset++) {
    const tanggal = new Date(sekarang);
    tanggal.setDate(tanggal.getDate() + offset);
    const hariTgl = kunciHari(tanggal);
    // Uzur haid: hari ini bila haid tercatat; besok bila haid masih dalam perkiraan lamanya
    const uzur =
      siklus.pengaturan.uzur &&
      (sedangHaid(siklus, hariTgl) ||
        (offset === 1 && ps.sedangHaid && !!ps.mulaiTerakhir && ps.est.lama > (ps.hariSiklus ?? 99)));

    for (const it of items) {
      if (uzur && itemUzur(it)) continue;
      // Item yang sudah selesai hari ini tidak diingatkan lagi hari ini.
      if (offset === 0 && selesai(it, nilaiHari[it.id])) continue;

      // 1. Pengingat saat jendela waktu dibuka
      if (it.jendela && lokasi) {
        const w = jendelaPadaTanggal(it, lokasi, metode, tanggal);
        if (w && w.mulai > sekarang) {
          const isi =
            it.id === 'dhuha'
              ? `Sudah shalat Dhuha? Waktunya sampai pukul ${jamMenit(w.selesai)}.`
              : `Jendela berlaku sampai pukul ${jamMenit(w.selesai)}.`;
          const n = nilaiSelesai(it);
          rencana.push({ judul: `Waktunya ${it.judul}`, isi, waktu: w.mulai, data: { url: '/checklist' }, centang: n === null ? undefined : { id: it.id, hari: hariTgl, nilai: n } });
        }
      }

      // 2. Pengingat jam tetap untuk item tanpa jendela (air punya aturan sendiri di bawah)
      if (!it.jendela && it.id !== ID_AIR) {
        for (const hm of it.pengingat ?? []) {
          const waktu = tanggalDengan(tanggal, hm);
          if (waktu <= sekarang) continue;
          const isi =
            it.jenis === 'hitung' && it.target
              ? `Target hari ini ${it.target} ${it.satuan ?? ''}.`.replace(' .', '.')
              : 'Jangan lupa hari ini.';
          const n = nilaiSelesai(it);
          rencana.push({ judul: it.judul, isi, waktu, data: { url: '/checklist' }, centang: n === null ? undefined : { id: it.id, hari: hariTgl, nilai: n } });
        }
      }
    }
  }

  // 3. Pengingat air dengan sisa target
  const air = items.find((x) => x.id === ID_AIR) ?? null;
  if (air) {
    const target = air.target ?? 0;
    const nilaiAir = typeof nilaiHari[ID_AIR] === 'number' ? (nilaiHari[ID_AIR] as number) : 0;
    const sisa = Math.max(0, target - nilaiAir);

    for (const hm of jamAir) {
      const waktu = tanggalDengan(sekarang, hm);
      if (waktu <= sekarang || sisa === 0) continue;
      rencana.push({ judul: 'Minum air', isi: `Sudah ${nilaiAir} ml. Kurang ${sisa} ml dari target ${target} ml.`, waktu });
    }

    // Hari berikutnya: pengingat target saja
    for (let offset = 1; offset <= HARI_KE_DEPAN; offset++) {
      const hari = new Date(sekarang);
      hari.setDate(hari.getDate() + offset);
      for (const hm of jamAir) {
        rencana.push({ judul: 'Minum air', isi: `Target hari ini ${target} ml.`, waktu: tanggalDengan(hari, hm), data: { url: '/checklist' } });
      }
    }
  }

  // 4. Menu Siklus: pengingat catat harian dan menjelang haid
  if (siklus.onboarding.selesai) {
    const jam = siklus.pengaturan.pengingat;
    if (jam) {
      const sudahCatat = !!siklus.catatan[kunciHari(sekarang)];
      const hariIniJam = tanggalDengan(sekarang, jam);
      if (!sudahCatat && hariIniJam > sekarang) {
        rencana.push({ judul: 'Bagaimana harimu? 🌸', isi: 'Catat gejala, suasana hati, dan tidur hari ini. Hanya butuh 30 detik.', waktu: hariIniJam, kat: 'siklus' });
      }
      const besok = new Date(sekarang);
      besok.setDate(besok.getDate() + 1);
      rencana.push({ judul: 'Bagaimana harimu? 🌸', isi: 'Catat gejala, suasana hati, dan tidur hari ini.', waktu: tanggalDengan(besok, jam), kat: 'siklus' });
    }
    if (siklus.pengaturan.pengingatHaid && ps.haidBerikut && !ps.sedangHaid) {
      const [y, m, d] = ps.haidBerikut.split('-').map((x) => parseInt(x, 10));
      const waktu = new Date(y, m - 1, d - 2, 8, 0, 0, 0);
      if (waktu > sekarang) {
        rencana.push({
          judul: 'Haid diperkirakan 2 hari lagi',
          isi: 'Siapkan pembalut atau produk haidmu. Tekan "Haid mulai" di menu Siklus saat haid datang.',
          waktu,
          kat: 'siklus',
        });
      }
    }
  }

  // 5. Puasa: slot dicadangkan supaya tidak terdesak pengingat harian
  let puasa: Rencana[] = [];
  try {
    puasa = await rencanaPuasa(sekarang, lokasi, metode, siklus);
  } catch {
    // data puasa gagal dimuat: lewati
  }

  // 6. Waspada hadits lemah: satu per hari, slot dicadangkan juga
  let hadits: Rencana[] = [];
  try {
    hadits = await rencanaHadits(sekarang);
  } catch {
    // data hadits lemah gagal dimuat: lewati
  }

  // 7. Catatan keuangan: "sudah dicatat?" dan cocokkan saldo mingguan
  let uang: Rencana[] = [];
  try {
    uang = (await rencanaKeuangan(sekarang)).map((r) => ({ ...r, kat: 'keuangan' as const }));
  } catch {
    // basis data keuangan gagal dibuka: lewati
  }

  return [...rencana, ...puasa, ...hadits, ...uang].sort((a, b) => a.waktu.getTime() - b.waktu.getTime()).slice(0, BATAS);
}

async function jalankan(): Promise<void> {
  const rencana = await susunRencana();
  const daftar: Pengingat[] = rencana.map((r) => ({ w: r.waktu.getTime(), j: r.judul, i: r.isi, u: r.data?.url, k: r.kat, c: r.centang }));
  await kirimJadwal(daftar);
  // Notifikasi web: rencana yang sama + waktu shalat, 15 menit sebelum, Jumat, dan Pelita (dihitung di perangkat).
  const push = bacaPush();
  if (push.id) {
    const lokasi = await ambilLokasi();
    const metode = (await ambilMetode()) ?? METODE_DEFAULT;
    const tambahan = lokasi
      ? rencanaPushTambahan((d) => jadwalHari(d, lokasi, metode), push, new Date(), HARI_KE_DEPAN, (d) => `🌱 ${pelitaHari(d).sunnah.judul}`)
      : [];
    if (lokasi && push.kalender !== false) {
      const koreksi = (await muatPuasa().catch(() => null))?.pengaturan.koreksiHijriah ?? 0;
      tambahan.push(...rencanaKalenderPush(KALENDER.hari, (d) => jadwalHari(d, lokasi, metode), new Date(), HARI_KE_DEPAN, koreksi));
    }
    const semua = [...tambahan, ...daftar.map((p) => ({ w: p.w, j: p.j, i: p.i, u: p.u, k: p.k }))].sort((a, b) => a.w - b.w);
    await kirimJadwalPush(semua).catch(() => {});
  }
}

// Panggilan beruntun (misalnya menekan +250 ml beberapa kali) dijalankan satu per satu,
// dan yang menunggu digabung jadi satu, supaya pengingat tidak terjadwal ganda.
let berjalan: Promise<void> | null = null;
let antre = false;

// Dipanggil setiap kali data checklist, lokasi, atau pengaturan berubah.
// Semua pengingat lama dibatalkan lalu dijadwal ulang sesuai keadaan terbaru.
export function jadwalkanPengingat(): Promise<void> {
  if (berjalan) {
    antre = true;
    return berjalan;
  }
  berjalan = (async () => {
    try {
      do {
        antre = false;
        await jalankan();
      } while (antre);
    } catch {
      // Pengingat gagal tidak boleh menghentikan aplikasi.
    } finally {
      berjalan = null;
    }
  })();
  return berjalan;
}
