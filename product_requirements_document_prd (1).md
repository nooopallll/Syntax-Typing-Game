# Product Requirements Document (PRD)

## Proyek: Game Mengetik Sintaks Kode Berbasis Web (Tampilan IDE VS Code)

**Versi:** 1.1

**Status:** Draft Siap Eksekusi (Local-First)

**Target Posisi Produk:** Portofolio Pribadi & Rilis Publik

**Komunikasi Real-Time:** Tidak menggunakan WebSocket pada fase ini (berbasis REST API)

## 1. Ringkasan Produk & Tujuan

### 1.1 Visi Produk

Membangun game mengetik sintaks pemrograman berbasis web dengan antarmuka menyerupai **Visual Studio Code**, sehingga *developer*, mahasiswa informatika, maupun pembelajar kode dapat melatih kecepatan, ketepatan karakter khusus, dan keakraban sintaks dalam lingkungan editor yang familier dan responsif.

### 1.2 Tujuan Utama

* Menyajikan pengalaman mengetik sintaks yang mulus, minim *latency*, dan akurat hingga level karakter individual serta *whitespace* (spasi, tab, dan baris baru).

* Memberikan akses langsung ke permainan (**zero-friction entry**) tanpa *login* akun—pemain cukup membuka aplikasi dan langsung mengetik.

* Menerapkan aturan koreksi kesalahan yang jelas dan konsisten (**wajib tekan `Backspace` untuk memperbaiki karakter salah**).

* Mengutamakan kelancaran pengembangan dan pengujian di **lingkungan lokal** terlebih dahulu, sekaligus menyusun struktur kode dan dokumentasi agar siap dirilis ke publik dan dipamerkan sebagai proyek portofolio.

## 2. Target Pengguna

1. **Mahasiswa & Junior Developer:** Ingin melatih *muscle memory* mengetik sintaks bahasa pemrograman (Go, TypeScript/JavaScript, Python, SQL, dll.) serta karakter simbol khusus (`{ }`, `[ ]`, `( )`, `=>`, `;`, `:=`, `->`).

2. **Speed Typist & Pembelajar Mandiri:** Mencari tantangan akurasi tinggi, *feedback* suara *switch* mekanikal, statistik performa (WPM & akurasi), dan papan peringkat tanpa proses registrasi yang berbelit.

## 3. Tech Stack Rekomendasi

### 3.1 Frontend

* **Framework & Bahasa:** React + TypeScript + Vite

* **Styling:** Tailwind CSS

* **State Management:** Zustand (atau *state* modular berbasis *custom hook*)

* **Syntax Highlighting:** Shiki (menghasilkan *token* warna asli tema VS Code)

* **Ikon:** Lucide React

* **Audio:** Web Audio API (untuk efek suara ketikan tanpa ketergantungan *file* eksternal yang berat)

### 3.2 Backend (REST API) & Content Generation

* **Bahasa & Router:** Go (`net/http` bawaan atau router ringan seperti Chi / Gin)

* **Database:** PostgreSQL (via `pgx` atau `sqlc`)

* **Cache / Rate Limit (Opsional):** Redis untuk *caching* *leaderboard* atau *rate limiting* dasar

* **Syntax Snippet Generator:** Gemini API (digunakan secara *offline/batch* untuk mengisi bank data *snippet* JSON ke database, **bukan** dipanggil langsung di tengah *gameplay*)

* **Prototipe / Fallback Lokal:** Bank *snippet* bawaan di *frontend* serta *seed* data otomatis di *backend* agar mudah dijalankan di mesin lokal

## 4. Arsitektur Antarmuka (UI/UX ala VS Code)

Aplikasi menggunakan *viewport* penuh (`h-screen overflow-hidden`) dengan tema gelap ala IDE:

1. **Title Bar (Atas):**

   * Menampilkan nama proyek dan judul/nama *file snippet* yang aktif.

   * Pemilih mode permainan (`Snippet Mode` dan `Time Attack Mode`) serta tombol *restart* cepat.

2. **Activity Bar (Kiri Terluar):**

   * Navigasi ikon minimalis:

     * **Explorer:** Membuka daftar *file snippet* per bahasa.

     * **Leaderboard:** Melihat papan peringkat skor.

     * **Settings:** Mengatur tema editor, efek suara ketikan, dan preferensi indentasi.

3. **File Explorer Sidebar (Kiri, *Collapsible*):**

   * Menampilkan *snippet* dalam struktur folder bahasa pemrograman (contoh: `go/`, `typescript/`, `python/`).

   * Klik *file* akan memuat *snippet* tersebut ke editor utama.

4. **Editor Area (Tengah — Fokus Utama):**

   * **Tab Bar:** Menampilkan *file* aktif beserta indikator belum selesai (`●`) dan tombol *reset*.

   * **Breadcrumb Bar:** Menampilkan jalur *file* (`snippets > go > http_handler.go`) serta informasi tingkat kesulitan (`easy`, `medium`, `hard`).

   * **Gutter (Nomor Baris):** Menampilkan nomor baris dengan penyorotan halus pada baris aktif.

   * **Code Canvas:** Menampilkan kode dengan *font monospace* (`JetBrains Mono` atau `Fira Code`), kursor aktif, serta pewarnaan status karakter.

5. **Status Bar (Bawah):**

   * **Kiri:** Status sesi (`READY`, `TYPING`, `FINISHED`), indikator jumlah *error* / *backspace*.

   * **Kanan:** **WPM** (*real-time*), **Akurasi (%)**, posisi `Ln, Col`, dan bahasa pemrograman aktif.

## 5. Kebutuhan Fungsional (Functional Requirements)

### FR-01: Mesin Mengetik Karakter & Aturan Koreksi `Backspace`

* Sistem memvalidasi input karakter secara *real-time* per karakter di sisi *frontend*.

* Setiap karakter memiliki status visual yang jelas:

  * **Pending:** Menggunakan warna *token* sintaks dari Shiki dengan *opacity* rendah (*ghost code*) sebelum diketik.

  * **Correct:** Menggunakan warna *token* sintaks penuh saat karakter yang diketik sesuai target.

  * **Incorrect:** Ditandai dengan latar merah transparan, warna teks merah/simbol *whitespace* terlihat (`·` untuk spasi, `↵` untuk *newline*), dan garis bawah bergelombang (*squiggly underline*) merah.

* **Aturan Perbaikan (`Backspace` Wajib):**

  * Jika pemain menekan karakter yang salah, karakter tersebut ditandai `incorrect` dan dicatat sebagai kesalahan.

  * Pemain **wajib menekan `Backspace`** untuk mundur dan memperbaiki karakter yang salah sebelum dapat menyelesaikan *snippet* atau melanjutkan progres normal.

  * Tekanan `Backspace` dicatat pada statistik kesalahan/koreksi agar perhitungan akurasi dan Net WPM tetap objektif.

* **Penanganan `Enter` & Indentasi:**

  * Menangani perpindahan baris (`\n`) dan indentasi awal baris (spasi/tab) secara ergonomis agar pemain tidak frustrasi mengetik blok kode berindentasi.

### FR-02: Metrik & Mode Permainan

* Menghitung secara lokal:

  * **Net WPM** (memperhitungkan karakter benar dan penalti kesalahan)

  * **Raw WPM** (kecepatan ketikan kotor)

  * **Akurasi (%)**

  * **Durasi / Sisa Waktu**

  * **Jumlah Error & Backspace**

* **Mode Permainan Awal:**

  1. **Snippet Mode:** Menyelesaikan satu potongan kode utuh dari karakter pertama hingga terakhir.

  2. **Time Attack Mode:** Mengetik sebanyak mungkin karakter/potongan kode dalam durasi waktu tertentu (misalnya 30 detik atau 60 detik).

* Mendukung *instant restart* via tombol UI maupun *shortcut* keyboard (`Esc` atau kombinasi yang jelas di UI).

### FR-03: Manajemen Snippet & File Explorer

* Mengelompokkan *snippet* berdasarkan bahasa dan tingkat kesulitan (`easy`, `medium`, `hard`).

* Mengambil *snippet* dari *endpoint* `GET /api/snippets` dengan *fallback* data lokal jika *backend* belum berjalan.

### FR-04: Pengaturan Editor & Audio (Tanpa Login)

* Pengguna dapat langsung bermain tanpa akun atau proses *login*.

* Tersedia opsi *nickname* (dengan *default* otomatis seperti `guest_coder`) yang dapat diubah kapan saja sebelum mengirim skor ke *leaderboard*.

* Pengaturan tema editor, suara ketikan (Web Audio API), dan preferensi indentasi disimpan di `localStorage`.

### FR-05: Penyimpanan Riwayat & Leaderboard (REST + Backend Go)

* Setelah sesi selesai (atau waktu habis pada *Time Attack*), *frontend* mengirim ringkasan hasil ke `POST /api/runs`.

* *Backend* Go melakukan validasi kewajaran data (misalnya durasi minimal, batas atas WPM realistis, dan konsistensi jumlah karakter) sebelum menyimpan ke PostgreSQL.

* *Endpoint* `GET /api/leaderboard` mengembalikan daftar skor terbaik berdasarkan filter bahasa dan mode.

## 6. Strategi Generasi & Kurasi Sintaks (Gemini + Go Pipeline)

### 6.1 Peran Gemini API (Batch Seeding, Bukan Real-Time Gameplay)

* **Gemini API tidak dipanggil saat pemain sedang mengetik**, guna menghindari latensi jaringan, biaya API berulang, dan inkonsistensi format di tengah permainan.

* Gemini digunakan sebagai **generator *batch* saat tahap pengisian data (*seeding* / skrip CLI / *admin endpoint*)** untuk menghasilkan *array* JSON berisi variasi *snippet* kode berdasarkan bahasa, topik, dan tingkat kesulitan (`easy`, `medium`, `hard`).

* Hasil *response* JSON dari Gemini diproses oleh *backend* Go terlebih dahulu sebelum disimpan ke database PostgreSQL (atau diekspor menjadi *file seed* JSON lokal).

* *(Opsional Masa Depan)* Jika fitur *Custom Topic Drill* ditambahkan, Gemini hanya dipanggil di layar persiapan **sebelum ronde dimulai**, lalu hasilnya disimpan ke *state*/database untuk dimainkan secara lokal.

### 6.2 Aturan Prompting & Structured Output Gemini

* Menggunakan *structured output* / JSON schema agar Gemini hanya mengembalikan JSON valid tanpa teks pembuka/penutup di luar blok data.

* Batasan kualitas *snippet*:

  * Hanya menggunakan karakter **ASCII standar** (menghindari tanda kutip melengkung `“ ”`, *em-dash* `—`, atau emoji).

  * Indentasi seragam menggunakan spasi (`2` atau `4` spasi, tanpa *tab* campuran).

  * Panjang ideal antara **5–15 baris** dengan panjang baris yang nyaman dibaca di editor tanpa *horizontal scroll* berlebihan.

### 6.3 Pipeline Normalisasi & Validasi di Backend Go

Setiap *snippet* hasil *generate* Gemini wajib melewati tahap sanitasi di Go sebelum masuk ke database:

1. **Normalisasi *Line Ending* & *Whitespace*:** Mengubah `\r\n` menjadi `\n`, menghapus *trailing whitespace* di setiap akhir baris, serta memastikan indentasi konsisten.

2. **Validasi Sintaks:** Memeriksa kevalidan kode (misalnya menggunakan `go/parser` untuk kode Go) dan memfilter karakter non-ASCII.

3. **Klasifikasi Kesulitan:** Menghitung jumlah baris dan rasio karakter simbol (`{}[]()<>:=&|`) untuk memastikan label `easy`, `medium`, atau `hard` konsisten.

## 7. Kebutuhan Non-Fungsional (Non-Functional Requirements)

* **Responsivitas UI:** Umpan balik visual saat menekan tombol harus terasa instan tanpa *lag* atau *re-render* berlebih yang mengganggu ritme mengetik.

* **Kesiapan Lokal (Local-First):** Seluruh komponen (*frontend*, *backend* Go, dan database PostgreSQL) dapat dijalankan dengan mudah di komputer lokal menggunakan konfigurasi `.env` dan *seed* data awal.

* **Kualitas Kode & Dokumentasi:** Struktur *folder* terpisah jelas antara *frontend* dan *backend*, dilengkapi `README.md` berisi cara menjalankan proyek di lokal, alur *seeding* *snippet*, ringkasan arsitektur, serta catatan kesiapan rilis.

## 8. Kontrak API Awal (REST)

* `GET /api/health`

  Memeriksa status kesehatan server *backend*.

* `GET /api/snippets?lang={lang}&difficulty={difficulty}`

  Mengambil daftar *snippet* kode yang sudah tersimpan dan tervalidasi sesuai filter bahasa dan tingkat kesulitan.

* `POST /api/runs`

  Menyimpan hasil sesi permainan.

  Contoh *payload* *request*:

  ```json
  {
    "nickname": "guest_coder",
    "snippet_id": "go-http-handler-01",
    "language": "go",
    "mode": "snippet",
    "duration_ms": 24500,
    "correct_chars": 180,
    "incorrect_chars": 6,
    "backspace_count": 6,
    "wpm": 73.5,
    "accuracy": 96.77
  }
  ```

* `GET /api/leaderboard?lang={lang}&mode={mode}&limit=20`

  Mengambil daftar peringkat skor tertinggi.

## 9. Tahapan Pengembangan (Milestones)

1. **Milestone 1 — Frontend IDE & Typing Engine (Lokal):**

   * Membangun *layout* ala VS Code (*Title Bar*, *Activity Bar*, *File Explorer*, *Editor Area*, *Status Bar*).

   * Mengimplementasikan *typing engine* dengan aturan wajib `Backspace` untuk koreksi, *syntax highlight* Shiki, suara ketikan Web Audio API, dan *mock snippet* lokal.

2. **Milestone 2 — Backend Go, PostgreSQL & Snippet Seeder (Lokal):**

   * Menyiapkan skema tabel PostgreSQL + *seed* *snippet* awal (termasuk skrip generator/normalizer *snippet* berbasis Gemini).

   * Membangun *handler*, *service*, dan *repository* di Go untuk *health check*, *snippets*, *runs*, dan *leaderboard*, lalu menghubungkannya ke *frontend*.

3. **Milestone 3 — Polish untuk Portofolio & Kesiapan Rilis:**

   * Menyempurnakan tampilan hasil akhir (*Result Modal*), penanganan *state* saat *backend* *offline*, *rate limiting* dasar, serta dokumentasi lengkap di `README.md`.