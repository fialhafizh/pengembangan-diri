# Pengembangan Diri: Versi GitHub Pages (Tulis Ulang Statis) – Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Memindahkan website latihan (kuis tes potensi, IQ, Latihan CPNS/SKD, DISC, MBTI) dari Flask ke situs statis yang menarik, gratis, dan cukup di-host di GitHub Pages: `https://fialhafizh.github.io/pengembangan-diri/`.

**Architecture:** Python yang sudah ada dipakai hanya **saat build**. Skrip ekspor (`tools/export_web/`) menjalankan bank soal dan generator lama, lalu menghasilkan file JSON dan gambar ke `web/public/data/`. Aplikasi React (`web/`) memuat file itu di browser. Penyusunan paket, timer, penilaian, dan pembahasan semuanya berjalan di sisi pengunjung. Riwayat "soal sudah pernah muncul" dan sesi yang belum selesai disimpan di `localStorage`. GitHub Actions membangun `web/` dan menerbitkannya ke Pages setiap kali ada push ke `main`.

**Tech Stack:** Vite 6 + React 18 + TypeScript (strict), React Router (HashRouter), Tailwind CSS v4, Framer Motion (animasi), Vitest + Testing Library, `vite-plugin-pwa` (bisa dipakai offline), Python 3.12 + Pillow (hanya untuk ekspor), GitHub Actions (`actions/deploy-pages`).

**Spec:** Permintaan user di percakapan 6 Des 2026:
- tulis ulang supaya cukup GitHub saja, "dibuat semenarik mungkin", dan dibagi ke beberapa tahap besar sebelum eksekusi;
- mode latihan saja, tanpa papan skor dan tanpa akun;
- fitur CPNS mengikuti kesepakatan sebelumnya (TWK 30, TIU 35, pembahasan lengkap tapi nyaman dibaca, soal mengecoh).

## Global Constraints

- **Hosting:** GitHub Pages, repo `fialhafizh/pengembangan-diri`. Vite `base: "/pengembangan-diri/"`. Routing memakai `HashRouter` (URL `#/...`), seperti kasir-dkriuk.
- **Tanpa server sama sekali:** tanpa akun, tanpa papan skor, tanpa riwayat skor. Yang boleh disimpan hanya di `localStorage`, yaitu id soal yang sudah muncul, sesi yang sedang berjalan, dan pilihan tema.
- **Gaya kode:** maksimal 1000 baris per file. Pisah per fungsi/fitur, satu tanggung jawab per file.
- **Bahasa:** semua teks antarmuka dalam bahasa Indonesia.
- **Kuis umum:** kategori `gk, ipa, verbal, math, figural, sejarah_pkn, memori` masing-masing 30 soal dengan kesulitan campuran. Timer per soal: mudah 30 dtk, sedang 45, sulit 60.
- **Tes IQ:** 35 soal dari domain verbal, math, dan figural. Menampilkan matriks per domain di akhir.
- **CPNS:**
  - Simulasi SKD: TWK 30 + TIU 35 dalam 60 menit. Latihan TWK: 30 soal, 30 menit. Latihan TIU: 35 soal, 35 menit. Mode belajar: 15 soal tanpa timer.
  - Nilai: benar ×5. Ambang batas TWK 65 dan TIU 80, diskalakan bila jumlah soal berbeda.
  - Blueprint TWK: `sejarah 9, pilar_negara 7, integritas 4, nasionalisme 4, bela_negara 3, bahasa_negara 3`.
  - Blueprint TIU: `analogi 5, silogisme 5, analitis 5, deret 6, numerik 7, perbandingan_kuantitatif 2, figural 5`.
  - Soal yang ditulis sendiri (`source: "authored"`) mendapat prioritas sekitar 40% dari porsi soal statis tiap subtopik.
- **Soal belum pernah muncul didahulukan.** Kalau soal yang belum muncul habis, paket tetap terisi penuh dari soal lama.
- **Opsi diacak saat sesi dimulai.** Catatan pembahasan per opsi (`analisis`) ikut teracak bersama opsinya. Kunci disimpan sebagai **indeks** opsi, bukan teks.
- **Ekspor deterministik:** seed tetap (`EXPORT_SEED = 20261206`), sehingga menjalankan ulang ekspor menghasilkan file yang sama.
- **Ukuran:** total `web/dist` maksimal 40 MB. Gambar figural memakai WebP. Data dimuat per bagian (lazy), tidak sekaligus.
- **Versi Python** (Flask + bot) tetap ada di repo dan tetap bisa dijalankan lokal. File `wsgi.py` dan `requirements-web.txt` (persiapan PythonAnywhere yang belum di-commit) dihapus.

## Review Focus

1. **Halaman di-refresh atau tab ditutup saat ujian.** Sesi dilanjutkan dari `localStorage` dengan jawaban yang sama, dan timer lanjut dari tenggat aslinya, bukan mulai ulang. *(Tes ada di Task 3.2 dan Task 4.1.)*
2. **Timer habis saat HP terkunci atau pindah tab.** Begitu kembali ke halaman, ujian otomatis selesai dan hasil tampil. Jawaban yang sudah diisi tidak hilang. *(Task 4.1.)*
3. **Soal "belum pernah muncul" habis** (pengguna rajin). Paket tetap berisi jumlah soal penuh, tidak kurang dan tidak error. *(Task 3.1.)*
4. **Data gagal dimuat** (sinyal lemah/offline pertama kali). Muncul pesan ramah dengan tombol "Coba lagi", bukan layar putih. *(Task 2.2.)*
5. **Opsi bertulisan sama atau opsi diacak.** Penilaian tetap benar karena berbasis indeks setelah pengacakan. *(Task 3.1.)*

---

## Peta File

```
tools/export_web/            # Python, dijalankan sebelum build
  export_all.py              # entry: python tools/export_web/export_all.py web/public/data
  export_general.py          # kuis umum + memori + IQ (statis + hasil generator)
  export_figural.py          # generator figural -> WebP + JSON
  export_cpns.py             # TWK/TIU/materi (pakai bot/cpns_bank + generators/tiu_cpns)
  export_personality.py      # DISC & MBTI apa adanya
  schema.py                  # normalisasi ke format Question (answer = indeks)
  test_export.py             # validasi hasil ekspor (pytest)
web/
  index.html, vite.config.ts, tsconfig.json, package.json
  public/data/               # HASIL EKSPOR (di-commit; dibangun ulang di CI juga)
  src/
    main.tsx, App.tsx, routes.tsx
    types.ts                 # Question, Session, dsb.
    lib/
      data.ts                # loadJson + cache + retry
      rng.ts                 # shuffle, sample (bisa diberi seed untuk tes)
      seen.ts                # riwayat soal (localStorage)
      sessionStore.ts        # simpan/lanjutkan sesi (localStorage)
      buildQuiz.ts           # paket kuis umum & IQ
      buildCpns.ts           # paket SKD/TWK/TIU/topik
      grade.ts               # penilaian umum, IQ domain matrix, SKD
      personality.ts         # skoring DISC (port dari generators/personality.py)
      mbti.ts                # skoring MBTI (port dari generators/mbti.py)
    ui/                      # sistem desain: Button, Card, Badge, ProgressRing, Timer, OptionButton, Sheet, EmptyState, ErrorState, ThemeToggle
    layout/                  # AppShell, TopBar, BottomNav (mobile)
    features/
      home/                  # Beranda
      quiz/                  # QuizSetup, QuizPlayer, StudyCard, Feedback, Summary
      cpns/                  # CpnsHome, ExamPlayer, NavGrid, ConfirmFinish, Result, Pembahasan, Materi, TopicPicker
      personality/           # DiscStart/Item/Result, MbtiStart/Item/Result
    styles/index.css         # token warna, tipografi
  tests/                     # *.test.ts(x) Vitest
.github/workflows/pages.yml  # build + deploy
```

## Format Data (dipakai semua tahap)

```ts
// web/src/types.ts
export type Difficulty = "mudah" | "sedang" | "sulit";
export interface Explanation { inti: string; langkah?: string[]; analisis?: string[]; kunciIngat?: string; materi?: string[] }
export interface Question {
  id: string;                 // unik global, mis. "gk-0123", "twk-s2-004", "fig-0042"
  kind: "text" | "image" | "study";
  category: string;           // gk | ipa | verbal | math | figural | sejarah_pkn | memori | twk | tiu
  subcategory: string;
  difficulty: Difficulty;
  prompt: string;
  options: string[];          // 4 (umum/figural) atau 5 (CPNS)
  answer: number;             // indeks ke options
  promptImage?: string;       // path relatif dari data/, mis. "img/figural/fig-0042-p.webp"
  optionsImage?: string;      // satu gambar berisi opsi A–D
  optionImages?: string[];    // opsi berupa gambar terpisah (bendera)
  study?: { content: string; seconds: number };
  explanation: Explanation;
  source?: "authored" | "imported" | "legacy" | "generated";
}
export interface MateriCard { id: string; section: "TWK" | "TIU"; title: string; keywords: string[]; points: string[]; jebakan: string[] }
```

**File hasil ekspor** di `web/public/data/`:
- `manifest.json`: `{ version, generatedAt, counts: Record<string, number> }`
- `bank/{gk,ipa,verbal,math,figural,sejarah_pkn,memori}.json`: `{ questions: Question[] }`
- `cpns/twk.json`, `cpns/tiu.json`: `{ questions: Question[] }`
- `cpns/materi.json`: `{ cards: MateriCard[] }`
- `personality/disc.json`, `personality/mbti.json`: salinan `data/personality.json` dan `data/mbti.json`
- `img/figural/*.webp`, `img/flags/*.png`

**Jumlah soal hasil generator per kategori** (unik, dibagi rata per kesulitan):

| Kategori | Jumlah |
|---|---|
| `gk` | 600 |
| `math` | 900 |
| `memori` | 600 (75 per jenis × 8 jenis) |
| `figural` | 450 |
| `tiu` (generator) | 1200 |

---

# TAHAP 1: Fondasi (ekspor data, proyek web, deploy otomatis)

Hasil tahap ini: halaman sementara "Segera hadir" sudah online di GitHub Pages, dan semua data sudah terekspor serta tervalidasi.

### Task 1.1: Skrip ekspor data

**Files:**
- Create: `tools/export_web/{schema.py, export_general.py, export_figural.py, export_cpns.py, export_personality.py, export_all.py, test_export.py}`
- Delete: `wsgi.py`, `requirements-web.txt`, baris `.secret_key` di `.gitignore`

**Interfaces:**
- Produces:
  - `schema.to_question(raw: dict, *, id: str, category: str, source: str) -> dict`: menerima format lama (`answer` berupa teks atau `answer_label`, `explanation` atau `pembahasan`) dan mengubahnya ke format `Question`.
  - `export_all.main(out_dir: str) -> dict[str, int]`: mengembalikan jumlah soal per file.

- [ ] **Step 1: Tulis tes yang gagal** di `tools/export_web/test_export.py`:
  - `test_every_question_valid`: untuk setiap file `bank/*.json` dan `cpns/*.json` hasil ekspor ke folder sementara, cek bahwa `0 <= answer < len(options)`, `len(set(options)) == len(options)`, `kind` valid, `id` unik secara global, dan bila ada `analisis` maka `len(analisis) == len(options)`.
  - `test_counts`: `gk >= 600`, `math >= 900`, `memori == 600`, `figural == 450`, `twk >= 1245`, `tiu >= 971 + 1200`.
  - `test_images_exist`: setiap `promptImage`/`optionsImage`/`optionImages` menunjuk file yang ada.
  - `test_deterministic`: dua kali ekspor dengan seed yang sama menghasilkan `bank/math.json` yang byte-identik.
- [ ] **Step 2: Jalankan tes, pastikan gagal.** `.venv/Scripts/python -m pytest tools/export_web -q` → FAIL (modul belum ada).
- [ ] **Step 3: Implementasikan ekspor.**
  - Pakai fungsi `generate_question` milik `generators/*` dan loader di `bot/question_bank.py` / `bot/cpns_bank.py`.
  - Duplikat dibuang berdasarkan teks soal + teks opsi.
  - Figural: simpan `prompt_image` dan `options_image` sebagai WebP (quality 80) dengan nama `fig-NNNN-p.webp` / `fig-NNNN-o.webp`.
  - Soal bendera di `gk`: pakai `optionImages` yang menunjuk ke `img/flags/<iso2>.png` (salin dari `data/flags`), bukan gambar gabungan.
  - CPNS: `materi` id dibiarkan; kartu materi diekspor utuh.
  - `random.seed(EXPORT_SEED)` dipasang di awal setiap eksportir.
  - Tambahkan `pytest` ke `requirements.txt`.
- [ ] **Step 4: Jalankan tes, pastikan lulus.** Lalu ekspor sungguhan: `.venv/Scripts/python tools/export_web/export_all.py web/public/data` → tercetak jumlah per file, dan ukuran folder ≤ 25 MB.
- [ ] **Step 5: Commit** dengan pesan `feat(export): ekspor bank soal & gambar ke web/public/data`.

### Task 1.2: Proyek web + deploy GitHub Pages

**Files:**
- Create: `web/` (Vite React TS), `web/vite.config.ts` (`base: "/pengembangan-diri/"`, plugin Tailwind, Vitest `environment: "jsdom"`), `web/src/App.tsx` (halaman "Segera hadir" sementara), `.github/workflows/pages.yml`
- Modify: `.gitignore` (tambah `web/node_modules/`, `web/dist/`)

- [ ] **Step 1:** `npm create vite@latest web -- --template react-ts`, lalu pasang `react-router-dom tailwindcss @tailwindcss/vite framer-motion vite-plugin-pwa` dan dev dependency `vitest jsdom @testing-library/react @testing-library/jest-dom`.
- [ ] **Step 2: Tes asap** `tests/smoke.test.tsx`: render `<App/>`, lalu `expect(screen.getByText(/Pengembangan Diri/)).toBeInTheDocument()`. Jalankan `npm --prefix web test -- --run`. Harus FAIL dulu, lalu PASS setelah App dibuat.
- [ ] **Step 3: Workflow `pages.yml`.**
  - Trigger: push ke `main` dan `workflow_dispatch`.
  - Job build: `actions/checkout@v4`, `actions/setup-node@v4` (node 22, cache npm, `cache-dependency-path: web/package-lock.json`), `npm ci`, `npm test -- --run`, `npm run build` (working-directory `web`), lalu `actions/upload-pages-artifact@v3` dengan `path: web/dist`.
  - Job deploy: `actions/deploy-pages@v4`.
  - Permissions: `pages: write`, `id-token: write`. Concurrency: `pages`.
  - Data **tidak** diekspor ulang di CI; `web/public/data` ikut di-commit.
- [ ] **Step 4: Verifikasi lokal.** `npm --prefix web run build` sukses, lalu `npm --prefix web run preview` dan `http://localhost:4173/pengembangan-diri/` menampilkan halaman sementara.
- [ ] **Step 5: Commit lalu push.** Minta user membuka **Settings → Pages → Source: GitHub Actions** (sekali saja). Verifikasi `https://fialhafizh.github.io/pengembangan-diri/` tampil.

---

# TAHAP 2: Sistem desain & kerangka aplikasi

Hasil tahap ini: tampilan sudah "jadi", lengkap dengan beranda, navigasi, tema terang/gelap, dan semua komponen dasar, walaupun kuisnya belum bisa dimainkan.

### Task 2.1: Arah visual + token + komponen UI

**Files:** `web/src/styles/index.css`, `web/src/ui/*.tsx`, `web/tests/ui.test.tsx`

- [ ] **Step 1:** Jalankan skill `frontend-design:frontend-design` untuk menetapkan arah visual.
  - Usulan awal: "buku latihan modern". Latar hangat (krem/ivory di mode terang, biru-tinta di mode gelap), aksen gradasi ungu→magenta yang sudah dipakai versi lama, judul memakai font display (mis. *Fraunces* atau *Plus Jakarta Sans* tebal), isi memakai *Inter*.
  - Tiap kategori punya warna dan ikon sendiri. Ada mikro-animasi: kartu terangkat saat disentuh, konfeti kecil saat jawaban benar, dan cincin progres.
  - Hasil keputusannya dicatat di bagian atas `styles/index.css` sebagai variabel CSS.
- [ ] **Step 2: Tes komponen** `tests/ui.test.tsx`:
  - `OptionButton` menampilkan huruf A–E dan memanggil `onSelect(i)` saat diklik.
  - `OptionButton` dengan `state="correct"` memiliki `aria-label` yang mengandung "jawaban benar".
  - `Timer` dengan `deadline` di masa lalu langsung memanggil `onExpire` satu kali.
  - `ThemeToggle` mengubah atribut `data-theme` di `<html>` dan menyimpannya di `localStorage["pd.theme"]`.
- [ ] **Step 3: Implementasikan komponen.**
  - `Button`, `Card`, `Badge`, `ProgressRing({value, size})`, `Timer({deadline?: number, seconds?: number, onExpire})`, `OptionButton({letter, text?, image?, state: "idle"|"chosen"|"correct"|"wrong", onSelect})`, `Sheet` (panel bawah di HP), `EmptyState`, `ErrorState({onRetry})`, dan `ThemeToggle`.
  - Semua memakai token CSS; tidak ada warna yang di-hardcode.
- [ ] **Step 4:** Tes lulus (`npm --prefix web test -- --run`).
- [ ] **Step 5: Commit** dengan pesan `feat(web): sistem desain & komponen UI`.

### Task 2.2: Kerangka aplikasi, routing, pemuat data, beranda

**Files:** `web/src/{main.tsx, App.tsx, routes.tsx}`, `web/src/layout/*`, `web/src/lib/data.ts`, `web/src/features/home/Home.tsx`, `web/tests/data.test.ts`

**Interfaces:**
- Produces:
  - `loadJson<T>(path: string): Promise<T>`: path relatif dari `data/`, hasilnya di-cache di memori, dicoba ulang 2× dengan jeda 800 ms.
  - Hook `useData<T>(path) → {data, error, retry}`.
  - Route:
    - `#/` (beranda)
    - `#/latihan/:kategori`, `#/iq`
    - `#/cpns`, `#/cpns/ujian`, `#/cpns/hasil`, `#/cpns/materi`
    - `#/disc`, `#/mbti`

- [ ] **Step 1: Tes `data.test.ts`:**
  - `loadJson` memanggil `fetch` dengan `import.meta.env.BASE_URL + "data/" + path`.
  - Panggilan kedua untuk path yang sama tidak memanggil `fetch` lagi.
  - Setelah 3 kegagalan, error dilempar dengan pesan "Gagal memuat data".
- [ ] **Step 2: Implementasikan `data.ts`, `AppShell`, `TopBar`, `BottomNav`, dan `Home`.**
  - `TopBar` berisi logo dan ThemeToggle. `BottomNav` muncul di layar < 768px dengan menu Beranda / CPNS / Kepribadian.
  - Beranda berisi:
    - Hero: "Latihan tiap hari, tanpa daftar, gratis".
    - Kartu besar "Latihan CPNS (SKD)".
    - Grid kategori kuis.
    - Kartu Tes IQ, DISC, dan MBTI.
    - Angka jumlah soal diambil dari `manifest.json`.
  - Halaman yang datanya gagal dimuat menampilkan `ErrorState` dengan tombol "Coba lagi".
- [ ] **Step 3:** Tes lulus. `npm run dev` dibuka di lebar 375px dan 1280px, lalu tangkapan layar dicek lewat claude-in-chrome.
- [ ] **Step 4: Commit** dengan pesan `feat(web): kerangka aplikasi, routing, beranda`.

---

# TAHAP 3: Latihan umum (7 kategori + Tes IQ)

### Task 3.1: Riwayat soal, pengacakan, penyusun paket & penilaian

**Files:** `web/src/lib/{rng.ts, seen.ts, buildQuiz.ts, grade.ts}`, `web/tests/{buildQuiz,grade}.test.ts`

**Interfaces:**
- Produces:
  - `shuffle<T>(arr: T[], rand?: () => number): T[]`
  - `seen.has(id) / seen.add(ids: string[]) / seen.clear()`, disimpan di `localStorage["pd.seen"]` (maksimal 20.000 id; id terlama dibuang lebih dulu).
  - `prepare(q: Question, rand?): Question`: mengacak opsi dan `analisis` bersama-sama, lalu menyesuaikan `answer`. Soal figural (`optionsImage`) tidak diacak karena gambarnya berlabel A–D.
  - `buildQuiz(category: string, bank: Question[], count = 30, rand?): Question[]`: kesulitan campuran sekitar ⅓ per tingkat, soal belum pernah muncul didahulukan, dan tetap penuh walau soal baru habis.
  - `buildIq(banks: {verbal, math, figural}, rand?): Question[]`: 35 soal, porsi verbal 12, math 12, figural 11.
  - `gradeQuiz(qs, answers: (number|null)[]) → {correct, total, percent, perSub: Record<string,{correct,total}>}`
  - `iqDomainMatrix(qs, answers) → {domain, correct, total, percent}[]`

- [ ] **Step 1: Tulis tes yang gagal:**
  - `prepare` menjaga pasangan opsi–analisis. Dengan seed tetap, `options[answer]` tetap teks kunci asli, dan `analisis[answer] === ""`.
  - `buildQuiz` mengembalikan 30 soal dengan id unik.
  - Bila semua id bank sudah ada di `seen`, `buildQuiz` tetap mengembalikan 30 soal (Review Focus #3).
  - Soal belum pernah muncul diprioritaskan: dengan 10 id belum muncul dan 100 sudah muncul, ke-10 soal itu semuanya terpilih.
  - `gradeQuiz` dengan dua opsi bertulisan sama hanya menganggap indeks kunci yang benar (Review Focus #5).
  - `buildIq` menghasilkan 35 soal dengan sebaran 12/12/11.
- [ ] **Step 2:** Jalankan tes, pastikan FAIL.
- [ ] **Step 3:** Implementasikan.
- [ ] **Step 4:** Jalankan tes, pastikan PASS.
- [ ] **Step 5: Commit** dengan pesan `feat(web): penyusun paket & penilaian kuis`.

### Task 3.2: Pemutar kuis, kartu hafalan, umpan balik, ringkasan

**Files:** `web/src/lib/sessionStore.ts`, `web/src/features/quiz/{QuizSetup,QuizPlayer,StudyCard,Feedback,Summary}.tsx`, `web/tests/quizFlow.test.tsx`

**Interfaces:**
- Produces:
  - `sessionStore.save(key: "quiz"|"cpns", s: unknown)`, `load<T>(key): T|null`, `clear(key)`, disimpan di `localStorage["pd.session.<key>"]`.

- [ ] **Step 1: Tes alur `quizFlow.test.tsx`** (bank kecil palsu, `fetch` di-mock):
  - Mulai kategori, jawab soal 1, umpan balik "Benar!"/"Kurang tepat" tampil bersama pembahasan, lanjut sampai soal terakhir, lalu ringkasan menampilkan "x/30".
  - Setelah jawab soal 1, komponen di-unmount lalu di-mount ulang. Sesi lanjut di soal 2 (Review Focus #1).
  - Soal `study` menampilkan materi hafalan dengan hitung mundur `study.seconds`, lalu otomatis pindah ke pertanyaan.
- [ ] **Step 2: Implementasikan.**
  - Timer per soal mengikuti kesulitan; waktu habis dianggap salah.
  - Umpan balik memakai animasi; ada konfeti kecil kalau jawaban benar.
  - Ringkasan berisi cincin persentase, bar per subtopik, tombol "Ulangi soal yang salah" (paket berisi soal yang salah saja), dan tombol "Kategori lain".
  - Tes IQ memakai komponen yang sama, ditambah tampilan matriks domain.
  - Soal bendera menampilkan opsi bergambar (`optionImages`); soal figural menampilkan `promptImage`/`optionsImage` dengan tombol A–D.
- [ ] **Step 3:** Tes lulus, lalu coba manual di browser: satu kategori sampai selesai, ditambah memori, figural, dan IQ.
- [ ] **Step 4: Commit** dengan pesan `feat(web): pemutar kuis umum & tes IQ`.

---

# TAHAP 4: Latihan CPNS (SKD)

### Task 4.1: Penyusun paket CPNS + ujian bergaya CAT

**Files:** `web/src/lib/buildCpns.ts`, `web/src/features/cpns/{CpnsHome,TopicPicker,ExamPlayer,NavGrid,ConfirmFinish}.tsx`, `web/tests/{buildCpns,exam}.test.ts(x)`

**Interfaces:**
- Produces:
  - `TWK_BLUEPRINT`, `TIU_BLUEPRINT` (nilai sesuai Global Constraints).
  - `buildSection(section: "TWK"|"TIU", bank: Question[], figural: Question[], rand?): Question[]`: soal figural untuk TIU diambil dari `bank/figural.json`.
  - `buildTopic(section, subcategory, bank, count = 15, rand?): Question[]`
  - `type ExamMode = "skd"|"twk"|"tiu"|"topik"`
  - `interface ExamSession { mode; title; questions; answers: (number|null)[]; ragu: boolean[]; revealed: boolean[]; startedAt: number; deadline: number|null; current: number; finished: boolean }`
  - `startExam(mode, opts?) → ExamSession`; durasi: skd 60, twk 30, tiu 35 menit; topik tanpa batas.

- [ ] **Step 1: Tulis tes yang gagal:**
  - `buildSection("TWK")` menghasilkan 30 soal dengan sebaran persis sesuai blueprint TWK.
  - `buildSection("TIU")` menghasilkan 35 soal dengan sebaran persis sesuai blueprint TIU, termasuk 5 soal figural.
  - Tidak ada teks soal kembar dalam satu paket.
  - Porsi soal `authored` di subtopik sejarah minimal 3 dari 9 selama stok yang belum muncul masih ada.
  - `exam.test.tsx`: dengan `deadline` lewat saat halaman dibuka, ujian langsung selesai dan diarahkan ke hasil, dan jawaban yang sudah ada tetap terhitung (Review Focus #2).
  - `exam.test.tsx`: ujian dilanjutkan setelah reload (unmount/mount), dengan jawaban, tanda ragu, nomor soal, dan tenggat yang sama (Review Focus #1).
- [ ] **Step 2: Implementasikan.**
  - **Layar ujian:**
    - Timer total di atas; berubah merah saat sisa 5 menit.
    - Soal + 5 opsi + tombol "Ragu-ragu".
    - Tombol Sebelumnya/Simpan & lanjut.
    - Grid nomor soal dengan warna dijawab/ragu/kosong. Di HP grid ini berupa `Sheet` yang bisa ditarik.
    - Pintasan keyboard: A–E memilih opsi, ←/→ pindah soal.
  - **Konfirmasi selesai:** menampilkan jumlah soal dijawab, kosong, dan ragu, serta sisa waktu.
  - **Mode belajar (`topik`):** setelah menjawab, pembahasan langsung terbuka.
  - **Beranda CPNS:** pilihan mode, daftar topik beserta jumlah soal, tombol "Lanjutkan sesi" bila ada sesi tersimpan, dan tombol "Reset riwayat soal".
- [ ] **Step 3:** Tes lulus.
- [ ] **Step 4: Commit** dengan pesan `feat(web): ujian CPNS bergaya CAT`.

### Task 4.2: Hasil, pembahasan, materi

**Files:** `web/src/lib/grade.ts` (tambah `gradeSkd`), `web/src/features/cpns/{Result,Pembahasan,Materi}.tsx`, `web/tests/gradeSkd.test.ts`

**Interfaces:**
- Produces:
  - `gradeSkd(qs, answers) → { TWK: SectionScore, TIU: SectionScore, perSub: {section, subcategory, correct, total, percent}[] }`
  - `SectionScore = {benar, total, skor, maks, ambang, lulus}`
  - `ambang = round(PASSING * total / full)`, dengan full TWK 30 dan TIU 35.
  - `matchMateri(q: Question, cards: MateriCard[]): MateriCard[]`: maksimal 2 kartu; kartu dari `explanation.materi` didahulukan, lalu dilengkapi dengan kartu dari section yang sama yang paling banyak cocok dengan `keywords`.

- [ ] **Step 1: Tulis tes yang gagal:**
  - 30 TWK dengan 13 benar menghasilkan `skor 65` dan `lulus true`; 12 benar menghasilkan `lulus false`.
  - 35 TIU dengan 16 benar menghasilkan `skor 80` dan `lulus true`.
  - Mode TWK saja menghasilkan `TIU.total === 0` dan `TIU.lulus === false`.
  - `matchMateri` mendahulukan id dari `explanation.materi`, dan tidak pernah mengembalikan kartu dari section lain.
- [ ] **Step 2: Implementasikan.**
  - **Halaman hasil:**
    - Kartu skor TWK/TIU berisi angka besar, status "Memenuhi ambang"/"Di bawah ambang", dan bar.
    - Peta kekuatan per topik, diurutkan dari yang terlemah.
    - Filter Semua / Salah-kosong / Ragu / Benar.
  - **Komponen `Pembahasan`:**
    - Setiap opsi ditandai ✓/✗, dengan catatan alasan per opsi.
    - Kotak "Pembahasan", "Langkah penyelesaian" (daftar bernomor), dan "Cara mengingat".
    - Kartu materi bisa dibuka-tutup dan menampilkan daftar jebakan.
    - Soal yang dijawab benar pembahasannya terlipat.
  - **Halaman Materi:** kartu TWK dan TIU yang bisa dibuka-tutup, ditambah kolom pencarian teks.
- [ ] **Step 3:** Tes lulus. Satu simulasi SKD dicoba manual sampai halaman hasil.
- [ ] **Step 4: Commit** dengan pesan `feat(web): hasil SKD, pembahasan & materi`.

---

# TAHAP 5: Tes Kepribadian (DISC & MBTI)

### Task 5.1: Port skoring + halaman tes

**Files:** `web/src/lib/{personality.ts, mbti.ts}`, `web/src/features/personality/*.tsx`, `web/tests/{personality,mbti}.test.ts`, plus `tools/export_web/export_personality.py` (tambah fixture kasus uji)

**Interfaces:**
- Produces:
  - `discItems(data, rand?)` dan `scoreDisc(items, chosenTraits: string[]) → {percentages: Record<"D"|"I"|"S"|"C", number>, dominant: string[], ...}`. Bentuk keluarannya sama dengan `generators/personality.py:score_responses`.
  - `mbtiItems(data, rand?)` dan `scoreMbti(items, chosenIndexes: number[]) → {type: string, percentages, ...}`. Bentuk keluarannya sama dengan `generators/mbti.py:score_responses`.

- [ ] **Step 1: Siapkan fixture.** Eksportir menulis `web/tests/fixtures/{disc,mbti}_cases.json`: 5 set jawaban acak (seed tetap) beserta hasil skoring versi Python.
- [ ] **Step 2: Tes** `personality.test.ts` dan `mbti.test.ts`: untuk setiap kasus di fixture, hasil TypeScript `toEqual` hasil Python. Jalankan, pastikan FAIL.
- [ ] **Step 3: Port fungsi skoring.** Buat halaman Mulai → Pertanyaan (progres bar, satu pertanyaan per layar, bisa kembali) → Hasil.
  - Hasil DISC: bar 4 sifat dan deskripsi.
  - Hasil MBTI: tipe 4 huruf besar, bar dikotomi, profil, saran karier, dan tokoh, ditambah disclaimer dari data.
- [ ] **Step 4:** Tes PASS.
- [ ] **Step 5: Commit** dengan pesan `feat(web): tes DISC & MBTI`.

---

# TAHAP 6: Penyempurnaan & peluncuran

### Task 6.1: PWA offline, aksesibilitas, performa, peluncuran

**Files:** `web/vite.config.ts` (konfigurasi PWA), `web/public/{icon-192.png, icon-512.png, og-image.png}`, `web/index.html` (meta/OG), `README.md`

- [ ] **Step 1: PWA.**
  - `vite-plugin-pwa` dengan `registerType: "autoUpdate"`.
  - Precache untuk shell dan `manifest.json`. Runtime cache `StaleWhileRevalidate` untuk `data/**`.
  - Bisa "Tambahkan ke layar utama" dengan nama "Pengembangan Diri".
- [ ] **Step 2: Audit Lighthouse** (`npx lighthouse <url preview> --only-categories=performance,accessibility,best-practices,seo`). Target masing-masing ≥ 90. Perbaiki temuan seperti kontras, label, dan ukuran tap target ≥ 44px.
- [ ] **Step 3: Uji manual lewat claude-in-chrome** di lebar 375px dan 1280px, mode terang dan gelap:
  - 1 kuis umum, Tes IQ, simulasi SKD (sampai habis waktu), mode belajar, DISC, MBTI;
  - refresh di tengah ujian;
  - mode offline setelah kunjungan pertama.
- [ ] **Step 4: Rapikan README.** Tambahkan alamat situs, cara mengekspor ulang data (`python tools/export_web/export_all.py web/public/data`), dan cara menjalankan web lokal (`npm --prefix web run dev`). Sebutkan bahwa versi Flask + bot tetap tersedia untuk dijalankan lokal.
- [ ] **Step 5: Commit, push, lalu verifikasi** Actions hijau dan situs live. Pesan commit: `feat(web): PWA, aksesibilitas & peluncuran`.
