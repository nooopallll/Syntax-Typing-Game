# Backend — Game Typing
REST API Go 1.22 + PostgreSQL (pgx). Tanpa framework router, hanya `net/http`.

## Jalankan via Docker (disarankan)
```bash
# dari root repo
docker compose up --build
# health check
curl http://localhost:8082/api/health
# seed snippet
docker compose exec backend seed
```

## Jalankan native (butuh Go 1.22+)
```bash
docker compose up -d db
export DATABASE_URL=postgres://typing:typing@localhost:5432/typinggame?sslmode=disable
go run ./cmd/server
# di terminal lain
go run ./cmd/seed
```

## Kontrak API

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET    | /api/health | Status server & DB |
| GET    | /api/snippets?lang=&difficulty= | Daftar snippet (filter opsional) |
| POST   | /api/runs | Simpan hasil run (validasi ketat) |
| GET    | /api/leaderboard?lang=&mode=&limit=20 | Top runs |

## Contoh POST /api/runs (sesuai PRD)
```bash
curl -X POST http://localhost:8082/api/runs \
  -H "Content-Type: application/json" \
  -d '{"nickname":"guest_coder","snippet_id":"go-http-handler-01","language":"go","mode":"snippet","duration_ms":24500,"correct_chars":180,"incorrect_chars":6,"backspace_count":6,"wpm":73.5,"accuracy":96.77}'
```

## Catatan
- Migration di `backend/migrations/001_init.sql` dijalankan otomatis oleh `postgres:16-alpine` via `docker-entrypoint-initdb.d` (hanya pada volume baru).
- Snippet seed di `backend/seed/snippets.json` (8 snippet: Go, TypeScript, Python, SQL).
- Validasi run: durasi ≥1s, wpm ≤300, akurasi 0–100, konsistensi wpm vs karakter benar ±25% atau ±10 WPM.
- Leaderboard: top runs mentah, tanpa dedup nickname.