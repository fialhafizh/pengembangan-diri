import raw from "../public/data/personality/disc2.json";
import { disc2Items, kodeDariSudut, scoreDisc2, type Disc2Data, type Disc2Item, type Jawaban } from "../src/lib/disc2";
import { mulberry32 } from "../src/lib/rng";

const data = raw as unknown as Disc2Data;
const items = disc2Items(data, mulberry32(7));

/** Pilih opsi berdasarkan trait (atau prioritas) per jenis blok. */
type Aturan = { m: string; l: string };
function jawab(atur: (it: Disc2Item, i: number) => Aturan): Jawaban[] {
  return items.map((it, i) => {
    const a = atur(it, i);
    const cari = (k: string) => it.options.findIndex((o) => (o.trait ?? o.prioritas) === k);
    return { m: cari(a.m), l: cari(a.l) };
  });
}
const PRI_M = ["hasil", "aksi", "tantangan"];
const PRI_L = ["dukungan", "kolaborasi", "stabilitas", "antusiasme"];
const pri = (it: Disc2Item): Aturan => {
  const ada = it.options.map((o) => o.prioritas!);
  return { m: PRI_M.find((p) => ada.includes(p))!, l: PRI_L.find((p) => ada.includes(p))! };
};
const pola = (m: string, l: string) => (it: Disc2Item): Aturan => (it.jenis === "prioritas" ? pri(it) : { m, l });

test("disc2Items mengacak opsi tanpa mengubah urutan blok", () => {
  expect(items.map((i) => i.id)).toEqual(data.items.map((i) => i.id));
  expect(items.some((it, i) => it.options[0].text !== data.items[i].options[0].text)).toBe(true);
});

test("D murni: paling D, kurang S → gaya D kuat, sisi gelap D, konsisten", () => {
  const h = scoreDisc2(items, jawab(pola("D", "S")), data);
  expect(h.n).toBe(16);
  expect(h.grafik.tampil.D).toBe(100);
  expect(h.grafik.diri).toEqual({ D: 50, I: 25, S: 0, C: 25 });
  expect(h.kode).toBe("D");
  expect(h.urut).toEqual(["D", null]);
  expect(h.intensitas).toBe("kuat");
  expect(h.sumbu.cepat).toBe(50);
  expect(h.gelapUrut[0]).toBe("D");
  expect(h.gelapKuat).toBe("kuat");
  expect(h.konsisten).toEqual({ cocok: 4, dari: 4 });
  expect(h.prioritas.slice(0, 2).map((p) => p.id)).toEqual(["hasil", "aksi"]);
  expect(h.prioritas[0].skor).toBe(3);
  expect(h.peringatan).toEqual([]);
});

test("paling D, kurang C → sektor Di (DI)", () => {
  const h = scoreDisc2(items, jawab(pola("D", "C")), data);
  expect(h.kode).toBe("DI");
  expect(h.urut).toEqual(["D", "I"]);
});

test("peta 12 gaya mengikuti sudut", () => {
  expect(kodeDariSudut(45)).toBe("I");
  expect(kodeDariSudut(135)).toBe("D");
  expect(kodeDariSudut(225)).toBe("C");
  expect(kodeDariSudut(315)).toBe("S");
  expect(kodeDariSudut(10)).toBe("IS");
  expect(kodeDariSudut(350)).toBe("SI");
  expect(kodeDariSudut(200)).toBe("CD");
});

test("selisih tampil vs alami: paling D, kurang I", () => {
  const h = scoreDisc2(items, jawab(pola("D", "I")), data);
  expect(h.selisih).toBeCloseTo(66.7, 0);
  expect(h.naik).toEqual(["D"]);
  expect(h.turun).toEqual(["S", "C"]);
});

test("blok ulangan yang bertentangan memunculkan peringatan konsistensi", () => {
  const h = scoreDisc2(items, jawab((it) => (it.jenis === "ulangan" ? { m: "S", l: "D" } : pola("D", "S")(it))), data);
  expect(h.konsisten.cocok).toBe(0);
  expect(h.peringatan.some((p) => /konsisten/i.test(p))).toBe(true);
});

test("selalu memilih posisi yang sama memunculkan peringatan", () => {
  const h = scoreDisc2(items, items.map(() => ({ m: 0, l: 1 })), data);
  expect(h.peringatan.some((p) => /posisi/i.test(p))).toBe(true);
});

test("jawaban berputar rata → profil datar dan seimbang", () => {
  const T = ["D", "I", "S", "C"];
  let c = 0;
  const h = scoreDisc2(items, jawab((it) => {
    if (it.jenis !== "kerja" && it.jenis !== "sifat") return it.jenis === "prioritas" ? pri(it) : { m: "D", l: "S" };
    c += 1;
    return { m: T[c % 4], l: T[(c + 2) % 4] };
  }), data);
  expect(h.intensitas).toBe("seimbang");
  expect(h.peringatan.some((p) => /datar/i.test(p))).toBe(true);
});

test("jawaban tidak sah ditolak", () => {
  expect(() => scoreDisc2(items, [{ m: 0, l: 1 }], data)).toThrow();
  const j = jawab(pola("D", "S"));
  j[0] = { m: 2, l: 2 };
  expect(() => scoreDisc2(items, j, data)).toThrow();
});
