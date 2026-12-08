import { ScrollView } from 'react-native';

import { VIDEO_SHALAT } from '../../../src/lib/shalat';
import { DaftarVideo } from '../../../src/components/ibadah';
import { gaya } from '../../../src/ui';

export default function VideoShalat() {
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <DaftarVideo
        video={VIDEO_SHALAT}
        catatan="Judul dan kanal diambil langsung dari YouTube (18 Okt 2026). Kajian dari ustadz sunnah: Abduh Tuasikal (Bulughul Maram, Sifat Shalat Nabi), Firanda Andirja, Ammi Nur Baits, Badrusalam, Khalid Basalamah, Dzulqarnain, Yufid."
      />
    </ScrollView>
  );
}
