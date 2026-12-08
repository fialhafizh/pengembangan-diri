// Ilustrasi gerakan shalat dalam SVG. Sosok tanpa wajah dan tanpa detail pakaian,
// supaya fokus pada posisi tubuh. Koordinat dalam viewBox 0 0 200 200.
// Draf pertama: perlu ditinjau ulang setelah dilihat di layar.

const garis = 'stroke="#0F766E" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"';
const tanah = '<line x1="20" y1="188" x2="180" y2="188" stroke="#DDE6E4" stroke-width="3" stroke-linecap="round"/>';
const kepala = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="15" fill="#E6F2F0" stroke="#0F766E" stroke-width="5"/>`;

function bungkus(isi: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" height="100%">${tanah}${isi}</svg>`;
}

// Berdiri, tangan lurus di samping
const BERDIRI = bungkus(`
  ${kepala(100, 40)}
  <path d="M100 58 L100 120" ${garis}/>
  <path d="M100 72 L76 112" ${garis}/>
  <path d="M100 72 L124 112" ${garis}/>
  <path d="M100 120 L88 186" ${garis}/>
  <path d="M100 120 L112 186" ${garis}/>`);

// Takbiratul ihram: kedua tangan diangkat sejajar bahu
const TAKBIR = bungkus(`
  ${kepala(100, 46)}
  <path d="M100 64 L100 124" ${garis}/>
  <path d="M100 76 L64 60" ${garis}/>
  <path d="M100 76 L136 60" ${garis}/>
  <path d="M100 124 L88 186" ${garis}/>
  <path d="M100 124 L112 186" ${garis}/>`);

// Ruku': punggung rata, tangan bertumpu di lutut
const RUKUK = bungkus(`
  ${kepala(150, 78)}
  <path d="M136 90 L72 118" ${garis}/>
  <path d="M130 96 L112 124" ${garis}/>
  <path d="M72 118 L58 186" ${garis}/>
  <path d="M72 118 L52 186" ${garis}/>`);

// I'tidal: kembali berdiri, tangan lurus
const ITIDAL = BERDIRI;

// Sujud: dahi, hidung, dua telapak tangan, lutut, dan jari kaki menyentuh lantai
const SUJUD = bungkus(`
  ${kepala(58, 164)}
  <path d="M70 160 L130 128" ${garis}/>
  <path d="M74 160 L68 184" ${garis}/>
  <path d="M130 128 L160 184" ${garis}/>
  <path d="M130 128 L186 184" ${garis}/>`);

// Duduk di antara dua sujud
const DUDUK = bungkus(`
  ${kepala(100, 62)}
  <path d="M100 80 L100 136" ${garis}/>
  <path d="M100 96 L78 130" ${garis}/>
  <path d="M100 96 L122 130" ${garis}/>
  <path d="M100 136 L64 170" ${garis}/>
  <path d="M100 136 L144 170" ${garis}/>`);

// Tasyahud: telunjuk kanan terangkat, tangan kiri di lutut
const TASYAHUD = bungkus(`
  ${kepala(100, 62)}
  <path d="M100 80 L100 136" ${garis}/>
  <path d="M100 96 L78 130" ${garis}/>
  <path d="M100 96 L132 116 L140 92" ${garis}/>
  <path d="M100 136 L64 170" ${garis}/>
  <path d="M100 136 L144 170" ${garis}/>`);

// Salam: kepala menoleh ke kanan lalu kiri, dengan panah menunjukkan arah
const SALAM = bungkus(`
  ${kepala(100, 40)}
  <path d="M100 58 L100 120" ${garis}/>
  <path d="M100 72 L76 112" ${garis}/>
  <path d="M100 72 L124 112" ${garis}/>
  <path d="M100 120 L88 186" ${garis}/>
  <path d="M100 120 L112 186" ${garis}/>
  <path d="M140 40 Q160 40 160 26" stroke="#0F766E" stroke-width="4" fill="none"/>
  <path d="M60 40 Q40 40 40 26" stroke="#0F766E" stroke-width="4" fill="none"/>`);

export const ILUSTRASI_SHALAT = {
  berdiri: BERDIRI,
  takbir: TAKBIR,
  rukuk: RUKUK,
  itidal: ITIDAL,
  sujud: SUJUD,
  duduk: DUDUK,
  tasyahud: TASYAHUD,
  salam: SALAM,
} as const;

export type PoseShalat = keyof typeof ILUSTRASI_SHALAT;
