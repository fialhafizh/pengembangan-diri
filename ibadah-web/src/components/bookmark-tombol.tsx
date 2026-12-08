import { Text, TouchableOpacity } from 'react-native';

import { useBookmark } from '../lib/bookmark';
import { gaya, warna } from '../ui';

// Tombol penanda untuk bab, langkah, atau dalil.
export function BookmarkTombol({ id }: { id: string }) {
  const { ditandai, ubah } = useBookmark(id);
  return (
    <TouchableOpacity
      onPress={ubah}
      style={[gaya.tombolSekunder, ditandai && { backgroundColor: warna.utama }]}
      accessibilityLabel={ditandai ? 'Hapus penanda' : 'Tandai'}>
      <Text style={[gaya.tombolSekunderTeks, ditandai && { color: '#FFFFFF' }]}>
        {ditandai ? 'Ditandai' : 'Tandai'}
      </Text>
    </TouchableOpacity>
  );
}
