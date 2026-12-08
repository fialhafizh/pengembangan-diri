import { Text, ScrollView } from 'react-native';

import { DALIL_HAJI, DOA_HAJI } from '../../../src/lib/haji';
import { KartuDalil } from '../../../src/components/dalil';
import { HurufUkuran } from '../../../src/components/ukuran';
import { useUkuran } from '../../../src/hooks/useUkuran';
import { gaya } from '../../../src/ui';

// Doa dan dzikir yang shahih seputar haji. Tidak ada doa khusus setiap putaran thawaf/sa'i.
export default function DoaHaji() {
  const { skala, ubah } = useUkuran();
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <HurufUkuran onKecil={() => ubah(-1)} onBesar={() => ubah(1)} />
      <Text style={gaya.subjudul}>
        Doa-doa dari Al-Qur'an dan hadits. Tidak ada doa khusus untuk setiap putaran thawaf dan sa'i — berdoalah dengan bahasa sendiri sesuai kebutuhan.
      </Text>
      {DOA_HAJI.filter((x) => DALIL_HAJI[x]).map((x, i) => (
        <KartuDalil key={x} d={DALIL_HAJI[x]} skala={skala} terbukaAwal={i < 2} />
      ))}
    </ScrollView>
  );
}
