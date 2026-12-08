// Logika gabung tiga arah untuk sinkron akun (murni, tanpa DOM).
// BERKAS INI DISALIN IDENTIK ke ibadah-web/src/web/akun/sinkron-inti.ts: ubah keduanya bersamaan.
//
// dasar = nilai terakhir yang sama di perangkat & server; lokal = isi perangkat sekarang; jauh = isi server sekarang.
// undefined/null = tidak ada (belum dibuat atau dihapus).

export type Aturan = "terbaru" | "gabung";

const ada = (x: unknown) => x !== undefined && x !== null;
const polos = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const berId = (x: unknown): x is { id: string | number }[] =>
  Array.isArray(x) && x.length > 0 && x.every((i) => polos(i) && (typeof i.id === "string" || typeof i.id === "number"));
const primitif = (x: unknown): x is (string | number)[] => Array.isArray(x) && x.every((i) => typeof i === "string" || typeof i === "number");

export function sama(a: unknown, b: unknown): boolean {
  if (!ada(a) && !ada(b)) return true;
  if (a === b) return true;
  if (typeof a !== typeof b || typeof a !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    const bb = b as unknown[];
    return a.length === bb.length && a.every((x, i) => sama(x, bb[i]));
  }
  const ka = Object.keys(a as object), kb = Object.keys(b as object);
  return ka.length === kb.length && ka.every((k) => sama((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

/** Gabung satu item yang dikenali di tiga sisi. */
function gabungItem(d: unknown, l: unknown, j: unknown): unknown {
  if (sama(l, j)) return l;
  if (sama(l, d)) return j; // hanya jauh yang berubah (termasuk dihapus)
  if (sama(j, d)) return l; // hanya lokal yang berubah (termasuk dihapus)
  // Dua-duanya berubah.
  if (!ada(l)) return j; // lokal menghapus, jauh mengubah → simpan perubahan
  if (!ada(j)) return l;
  const wadah = (x: unknown) => polos(x) || berId(x) || primitif(x);
  if (wadah(l) && wadah(j)) return gabungWadah(d, l, j);
  return l;
}

function gabungWadah(d: unknown, l: unknown, j: unknown): unknown {
  // Himpunan nilai primitif (mis. daftar id soal yang sudah dilihat).
  if (primitif(l) && primitif(j) && (!ada(d) || primitif(d))) {
    const D = new Set(primitif(d) ? d : []), L = new Set(l), J = new Set(j);
    const hasil = [...new Set([...l, ...j])].filter((x) => {
      const diL = L.has(x), diJ = J.has(x), diD = D.has(x);
      if (diL && diJ) return true;
      return diD ? false : true; // ada di satu sisi: dihapus sisi lain bila dulu ada, atau baru ditambah
    });
    return hasil;
  }
  // Daftar objek ber-id: digabung per id, urutan lokal lalu tambahan jauh.
  if ((berId(l) || (Array.isArray(l) && l.length === 0)) && (berId(j) || (Array.isArray(j) && j.length === 0))) {
    const peta = (x: unknown) => new Map((berId(x) ? x : []).map((i) => [String(i.id), i] as const));
    const D = peta(d), L = peta(l), J = peta(j);
    const urut = [...new Set([...L.keys(), ...J.keys()])];
    return urut.map((id) => gabungItem(D.get(id), L.get(id), J.get(id))).filter(ada);
  }
  // Objek polos: per kunci.
  if (polos(l) && polos(j)) {
    const D = polos(d) ? d : {};
    const hasil: Record<string, unknown> = {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(j)])) {
      const v = gabungItem(D[k], l[k], j[k]);
      if (v !== undefined) hasil[k] = v;
    }
    return hasil;
  }
  return l;
}

/** Hasil gabung untuk satu catatan. */
export function gabungTiga(dasar: unknown, lokal: unknown, jauh: unknown, aturan: Aturan): unknown {
  if (aturan === "terbaru") {
    if (sama(lokal, jauh) || sama(jauh, dasar)) return ada(lokal) ? lokal : (lokal ?? null);
    if (sama(lokal, dasar)) return ada(jauh) ? jauh : null;
    return ada(lokal) ? lokal : jauh;
  }
  const v = gabungItem(dasar, lokal, jauh);
  return v === undefined ? null : v;
}
