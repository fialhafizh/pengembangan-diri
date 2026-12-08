import { ScrollView } from 'react-native';

import { VIDEO_SYAHADAT } from '../../../src/lib/syahadat';
import { DaftarVideo } from '../../../src/components/ibadah';
import { gaya } from '../../../src/ui';

export default function VideoSyahadat() {
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      <DaftarVideo
        video={VIDEO_SYAHADAT}
        catatan="Judul dan kanal diambil langsung dari YouTube (18 Okt 2026). Banyak berupa playlist kajian lengkap kitab: Rumaysho TV, Firanda Andirja, HSI Abdullah Roy, Dzulqarnain, Badrusalam, Yulian Purnama, Yufid."
      />
    </ScrollView>
  );
}
