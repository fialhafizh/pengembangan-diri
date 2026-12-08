import { ScrollView } from 'react-native';

import { VIDEO_ZAKAT } from '../../../src/lib/zakat';
import { DaftarVideo } from '../../../src/components/ibadah';
import { gaya } from '../../../src/ui';

export default function VideoZakat() {
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <DaftarVideo
        video={VIDEO_ZAKAT}
        catatan="Judul dan kanal diambil langsung dari YouTube (18 Okt 2026). Ketuk judul untuk membuka video. Kajian dari para ustadz sunnah: Erwandi Tarmizi, Ammi Nur Baits, Abduh Tuasikal, Firanda Andirja, Dzulqarnain."
      />
    </ScrollView>
  );
}
