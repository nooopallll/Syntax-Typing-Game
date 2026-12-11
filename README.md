# Game Typing Sintaks (IDE ala VS Code)

Game mengetik sintaks kode berbasis web. Frontend React + Vite meniru chrome VS Code dengan token warna Shiki; backend Go + PostgreSQL menyediakan REST API untuk snippet, skor, dan leaderboard. Tidak ada login, langsung main.

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind v4, Zustand, Shiki, Lucide React
- **Backend:** Go 1.23 (`net/http`), pgx v5, PostgreSQL 16
- **Generator konten:** CLI `seed-gemini` memanggil Gemini API secara batch, bukan saat gameplay

## Struktur

```unknown
.
├─ docker-compose.yml        PostgreSQL + backend
├─ .env                      GEMINI_API_KEY (dibuat sendiri, tidak di-commit)
├─ backend/
│  ├─ cmd/server/            REST API
│  ├─ cmd/seed/              impor snippet dari JSON
│  ├─ cmd/seed-gemini/       generator snippet via Gemini
│  ├─ internal/              config, model, repository, service, handler
│  ├─ migrations/            skema PostgreSQL
│  └─ seed/snippets.json     8 snippet awal
└─ frontend/
   └─ src/                   hooks, components, store, lib
```

## Prasyarat

- Docker Desktop (untuk database dan backend)
- Node.js 20 atau lebih baru (frontend)
- Go 1.23 hanya jika ingin menjalankan backend tanpa Docker

## Menjalankan lokal (3 langkah)

### 1. Database + backend

```powershell
# dari root repo
docker compose up -d --build
docker compose exec backend seed
```

Health check:

```powershell
curl.exe http://localhost:8082/api/health
# {"db":"up","status":"ok"}
```

Backend memakai port **8082** karena 8080 sering dipakai layanan lain. Ubah di `docker-compose.yml` bila perlu, dan sesuaikan `VITE_API_BASE_URL` di frontend.

### 2. Frontend

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Buka `http://localhost:5173`. Frontend memanggil `http://localhost:8082`; backend mengizinkan origin `http://localhost:5173` dan `http://localhost:5174` lewat `CORS_ORIGIN` (daftar dipisah koma). Vite memakai `strictPort`, jadi bila 5173 terpakai server gagal jelas alih-alih pindah port diam-diam.

### 3. Main

Ketik kode di editor. Salah karakter wajib `Backspace`. `Enter` otomatis melanjutkan indentasi. `Esc` mengulang sesi. Setelah selesai, dialog hasil muncul dan skor bisa disimpan dengan nickname.

## Bahasa yang didukung

14 bahasa, masing-masing satu folder di Explorer.

| Bahasa | Ekstensi | Validasi sintaks saat seed |
|--------|----------|----------------------------|
| go | .go | `go/parser` |
| typescript | .ts | - |
| python | .py | - |
| sql | .sql | - |
| bash | .sh | `bash -n` (parse saja, tanpa eksekusi) |
| javascript | .js | - |
| dockerfile | Dockerfile | - |
| yaml | .yml | - |
| json | .json | - |
| html | .html | - |
| css | .css | - |
| rust | .rs | - |
| java | .java | - |
| c | .c | - |

Semua bahasa tetap melewati normalisasi (CRLF ke LF, trailing whitespace dibuang), pemeriksaan ASCII, batas 5-15 baris, maksimal 100 karakter per baris, dan klasifikasi difficulty lokal.

Untuk bahasa tanpa parser (`-`), cukup andalkan prompt Gemini dan pemeriksaan bentuk di atas. Menambah parser baru berarti menambah toolchain di image, jadi sengaja dilewati.

### Cara menambah bahasa

1. **Frontend:** tambahkan entri di `frontend/src/lib/languages.ts` (`id`, `label`, `shiki`, `eager`). Bila bukan eager, tambahkan loader di `src/lib/highlighter.ts`.
2. **Backend:** tambahkan ke `model.Languages` dan `model.LanguageExtension` di `backend/internal/model/model.go`.
3. **Data:** tambahkan snippet ke `backend/seed/snippets.json` dan `frontend/src/lib/fallback-snippets.ts`.
4. **DB:** tidak perlu migration; constraint bahasa sudah dihapus (`002_drop_language_check.sql`). Validasi bahasa ada di aplikasi.

## Kontrak API

| Method | Endpoint | Keterangan |
|--------|----------|------------|
| GET | `/api/health` | Status server dan database |
| GET | `/api/snippets?lang=&difficulty=` | Snippet tersimpan; filter opsional |
| POST | `/api/runs` | Simpan hasil sesi (validasi durasi, WPM, konsistensi) |
| GET | `/api/leaderboard?lang=&mode=&limit=20` | Skor tertinggi |

Contoh menyimpan skor:

```powershell
curl.exe -X POST http://localhost:8082/api/runs `
  -H "Content-Type: application/json" `
  -d '{"nickname":"guest_coder","snippet_id":"go-http-handler-01","language":"go","mode":"snippet","duration_ms":24500,"correct_chars":180,"incorrect_chars":6,"backspace_count":6,"wpm":88.2,"accuracy":96.77}'
```

Frontend otomatis memakai 8 snippet lokal bila API gagal (timeout 2,5 detik). Label di panel Explorer berubah menjadi `lokal`, dan tombol `lokal · coba API` memuat ulang dari backend.

## Generator snippet Gemini

Dipakai untuk mengisi bank snippet secara batch. Tidak dipanggil di tengah permainan.

### Di mana menaruh API key

Buat file `.env` di **root repo** (sudah masuk `.gitignore`, jangan di-commit):

```unknown
GEMINI_API_KEY=AIza...
GEMINI_MODEL=gemini-2.5-flash
```

Docker Compose membaca `.env` otomatis dan meneruskannya ke container backend. Untuk menjalankan CLI tanpa Docker (Go native), set variabel di terminal:

```powershell
$env:GEMINI_API_KEY="AIza..."
$env:GEMINI_MODEL="gemini-2.5-flash"
```

Ambil key dari Google AI Studio: `https://aistudio.google.com/apikey`.

### Menjalankan

```powershell
# simpan langsung ke PostgreSQL
docker compose exec backend seed-gemini -langs go,typescript -per-lang 2

# tulis ke file JSON (container tidak bisa menulis ke folder aplikasi)
docker compose exec backend seed-gemini -langs python,sql -per-lang 2 -out /tmp/generated.json
docker compose cp backend:/tmp/generated.json ./backend/seed/generated.json

# impor file hasil generate ke database
docker compose exec backend seed /app/seed/generated.json
```

Flag:

| Flag | Default | Keterangan |
|------|---------|------------|
| `-langs` | `go,typescript,python,sql` | Bahasa target, dipisah koma |
| `-per-lang` | `3` | Jumlah snippet per bahasa |
| `-difficulty` | kosong | Petunjuk `easy`/`medium`/`hard` untuk prompt; klasifikasi akhir tetap lokal |
| `-topics` | kosong | Petunjuk topik, dipisah koma |
| `-out` | kosong | Path file JSON; bila diisi, DB dilewati |
| `-model` | `GEMINI_MODEL` atau `gemini-2.5-flash` | Model Gemini |
| `-timeout` | `120s` | Timeout per request |

Pipeline sebelum data masuk: respons JSON divalidasi, line ending diseragamkan, trailing whitespace dibuang, non-ASCII ditolak, `go/parser` memeriksa sintaks Go, indentasi tab ditolak, panjang 5-15 baris dan maksimal 100 karakter per baris, lalu difficulty dihitung dari jumlah baris dan rasio simbol.

## Native Go (tanpa container backend)

```powershell
docker compose up -d db

cd backend
$env:DATABASE_URL="postgres://typing:typing@localhost:5432/typinggame?sslmode=disable"
$env:GEMINI_API_KEY="AIza..."
go run ./cmd/server          # http://localhost:8082
go run ./cmd/seed            # di terminal lain
go run ./cmd/seed-gemini -langs go -per-lang 2
```

## Environment

| Variabel | Dipakai | Default |
|----------|---------|---------|
| `DATABASE_URL` | backend | `postgres://typing:typing@localhost:5432/typinggame?sslmode=disable` |
| `PORT` | backend | `8080` (compose memakai `8082`) |
| `CORS_ORIGIN` | backend | `http://localhost:5173,http://localhost:5174` |
| `VITE_API_BASE_URL` | frontend | `http://localhost:8082` |
| `GEMINI_API_KEY` | seed-gemini | kosong |
| `GEMINI_MODEL` | seed-gemini | `gemini-2.5-flash` |

## Quality check

```powershell
# backend
docker run --rm -v "${PWD}/backend:/src" -w /src golang:1.23-alpine sh -c "gofmt -l . && go vet ./... && go test ./..."

# frontend
cd frontend
npm run build
```

## Troubleshooting

- **Migration tidak jalan:** `migrations/001_init.sql` dieksekusi `postgres` hanya saat volume masih kosong. Reset dengan `docker compose down -v` lalu `docker compose up -d`.
- **Volume lama tanpa migration bahasa:** jalankan `docker compose exec -T db psql -U typing -d typinggame -f /docker-entrypoint-initdb.d/002_drop_language_check.sql` agar bahasa baru tidak ditolak `CHECK`.
- **Seed bash gagal validasi:** image backend sudah berisi bash. Di host native tanpa bash, validasi sintaks bash dilewati otomatis (snippet tetap masuk).
- **Leaderboard kosong/error:** backend atau database belum hidup; panel menerima `GET /api/leaderboard` dan menampilkan tombol coba lagi.
- **Frontend menampilkan `lokal`:** backend belum siap. Nyalakan lalu tekan `lokal · coba API`.
- **CORS:** `CORS_ORIGIN` berisi daftar origin dipisah koma. Jalankan `pnpm dev`/`npm run dev` hanya sekali; bila port 5173 dipakai proses lain, `strictPort` menggagalkan Vite dengan pesan jelas. Hentikan dev server duplikat (cek `Get-NetTCPConnection -State Listen -LocalPort 5173,5174`) lalu jalankan ulang.
- **Port bentrok:** ubah mapping port di `docker-compose.yml` dan `VITE_API_BASE_URL` di `frontend/.env`.
- **Seed-gemini menolak banyak snippet:** normal; model kadang menghasilkan tab atau baris di luar batas. Jalankan ulang atau kurangi `-per-lang`.

## Status

Milestone 1-2 selesai: UI IDE, typing engine, metrik, suara, leaderboard, penyimpanan skor, generator Gemini, 14 bahasa dengan highlighter lazy-load. Belum ada akun, WebSocket, atau halaman riwayat terpisah.
