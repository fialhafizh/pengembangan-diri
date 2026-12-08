import { Text, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';

import { gaya } from '../../src/ui';

// Urutan sesuai permintaan: Dalil & Keutamaan dulu, lalu Dzikir Pagi, lalu Dzikir Petang.
const MENU = [
  { href: '/dzikir/dalil', judul: 'Dalil & Keutamaan', ket: 'Dalil yang menjadi dasar dzikir pagi dan petang' },
  { href: '/dzikir/pagi', judul: 'Dzikir Pagi', ket: 'Dibaca di waktu pagi' },
  { href: '/dzikir/petang', judul: 'Dzikir Petang', ket: 'Dibaca di waktu petang' },
] as const;

export default function MenuDzikir() {
  const router = useRouter();
  return (
    <ScrollView style={gaya.layar} contentContainerStyle={gaya.isi}>
      {MENU.map((m) => (
        <TouchableOpacity key={m.href} style={gaya.kartu} onPress={() => router.push(m.href as never)}>
          <Text style={gaya.judul}>{m.judul}</Text>
          <Text style={gaya.subjudul}>{m.ket}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}
