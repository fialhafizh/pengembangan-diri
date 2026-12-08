// Menyalin data dari ibadah-web ke bot, hanya kolom yang dipakai bot. Jalankan: node alat/siapkan-data.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const SUMBER = new URL('../../ibadah-web/src/data/', import.meta.url);
const TUJUAN = new URL('../src/data/', import.meta.url);
mkdirSync(TUJUAN, { recursive: true });
const baca = (f) => JSON.parse(readFileSync(new URL(f, SUMBER), 'utf8'));
const tulis = (f, d) => { writeFileSync(new URL(f, TUJUAN), JSON.stringify(d)); console.log(f, JSON.stringify(d).length, 'byte'); };

const w = baca('wilayah.json');
const prov = Object.fromEntries(w.provinsi.map((p) => [p.kode, p.nama]));
tulis('kabupaten.json', w.kabupaten.map((k) => [k.nama.replace(/^Kabupaten /, 'Kab. '), +k.lat.toFixed(4), +k.lng.toFixed(4), k.prov, prov[k.prov]]));

const doa = baca('doa-harian.json');
tulis('doa.json', { kategori: doa.kategori.map(({ id, judul, ikon }) => ({ id, judul, ikon })), doa: doa.doa.map(({ id, kategori, judul, arab, latin, arti, kapan, rujukan, derajat }) => ({ id, kategori, judul, arab, latin, arti, kapan, rujukan, derajat })) });

const dz = baca('dzikir-pagi-petang.json');
const ringkasDzikir = (xs) => xs.filter((x) => x.status === 'siap').map((x) => ({ judul: x.judul, n: x.jumlah_bacaan, arab: x.arab, latin: x.latin, arti: x.arti, faedah: x.faedah_singkat, rujukan: (x.dalil ?? []).map((d) => d.rujukan).slice(0, 2).join('; ') }));
tulis('dzikir.json', { pagi: ringkasDzikir(dz.pagi), petang: ringkasDzikir(dz.petang) });

const hl = baca('hadits-lemah.json');
tulis('hadits-lemah.json', hl.hadits.map(({ id, kategori, judul, derajat, penjelasan }) => ({ id, kategori, judul, derajat, penjelasan: penjelasan.slice(0, 700) })));

const juz = baca('juz30.json');
tulis('surah.json', juz.surah.map(({ no, latin, arti, jumlah }) => [no, latin, arti, jumlah]));

tulis('habit-default.json', baca('checklist-default.json').item);

const puasa = baca('puasa.json');
const rujuk = (id) => puasa.dalil[id]?.rujukan?.replace(/ \(dicek di sunnah\.com.*\)/, '');
tulis('sunnah.json', Object.fromEntries(puasa.sunnah.map((s) => [s.id, { nama: s.nama, ikon: s.ikon, ringkas: s.ringkas, rujukan: s.dalil.map(rujuk).filter(Boolean).slice(0, 2) }])));
