import { ScrollView } from 'react-native';

import { VIDEO_HAJI } from '../../../src/lib/haji';
import { DaftarVideo } from '../../../src/components/ibadah';
import { gaya } from '../../../src/ui';

export default function VideoHaji() {
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <DaftarVideo
        video={VIDEO_HAJI}
        catatan="Judul dan kanal diambil langsung dari YouTube (18 Okt 2026). Ketuk judul untuk membuka video. Kajian dari para ustadz sunnah: Firanda Andirja, Khalid Basalamah, Abduh Tuasikal, Ammi Nur Baits, Abdul Hakim Abdat."
      />
    </ScrollView>
  );
}
