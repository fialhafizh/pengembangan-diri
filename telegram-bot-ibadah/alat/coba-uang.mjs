import { bacaKalimat, KATEGORI_BAWAAN, dompetBaru } from '../src/ranah/uang.js';
const kat = KATEGORI_BAWAAN(); const dom = [dompetBaru('Tunai','tunai','',' ',0,0,'tunai'), dompetBaru('GoPay','ewallet','','',0,1,'gopay')];
for (const t of ['25rb makan siang', 'makan siang 25rb', '+5jt gaji', 'gaji 5.000.000', '1,5jt servis motor', '15k kopi pakai gopay', 'Rp 20.000 bensin', 'bensin rp20000', 'sedekah masjid 50rb', 'beli token listrik 100rb', 'halo apa kabar', 'dapat hadiah 200rb', 'parkir 2000', '2,5 jt laptop'])
  console.log(t.padEnd(28), JSON.stringify(bacaKalimat(t, kat, dom)));
