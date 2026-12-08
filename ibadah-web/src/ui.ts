import { StyleSheet } from 'react-native';

export const warna = {
  latar: '#F5F8F7',
  kartu: '#FFFFFF',
  utama: '#0F766E',
  utamaTerang: '#E6F2F0',
  teks: '#1F2D2B',
  teksLemah: '#5B6B69',
  garis: '#DDE6E4',
  peringatan: '#8A5A00',
  peringatanLatar: '#FFF6E0',
};

export const gaya = StyleSheet.create({
  layar: { flex: 1, backgroundColor: warna.latar },
  isi: { padding: 16, paddingBottom: 40, gap: 12 },
  kartu: {
    backgroundColor: warna.kartu,
    borderRadius: 14,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: warna.garis,
  },
  judul: { fontSize: 18, fontWeight: '700', color: warna.teks },
  subjudul: { fontSize: 14, color: warna.teksLemah, marginTop: 2 },
  label: { fontSize: 13, color: warna.teksLemah },
  tombol: {
    backgroundColor: warna.utama,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  tombolTeks: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  tombolSekunder: {
    backgroundColor: warna.utamaTerang,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  tombolSekunderTeks: { color: warna.utama, fontWeight: '600', fontSize: 14 },
  peringatan: {
    backgroundColor: warna.peringatanLatar,
    borderRadius: 10,
    padding: 10,
  },
  peringatanTeks: { color: warna.peringatan, fontSize: 13 },
  baris: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
