# Frontend, Game Typing (UI ala VS Code)

React 19 + TypeScript + Vite 6 + Tailwind v4 + Zustand + Shiki.

## Menjalankan

```bash
cd frontend
cp .env.example .env      # opsional; default sudah http://localhost:8082
npm install
npm run dev               # http://localhost:5173
npm run build             # typecheck + build produksi
```

Backend tidak wajib hidup: bila `GET /api/snippets` gagal (timeout 2.5 detik), explorer memakai 8 snippet fallback lokal dan label sumber berubah menjadi `lokal`.

## Yang berfungsi

- Shell `h-screen overflow-hidden`: TitleBar, ActivityBar, sidebar, editor, StatusBar.
- File Explorer per folder bahasa (collapsible), tab file dengan indikator `●`, breadcrumb + difficulty.
- Editor: token warna Shiki (Dark+) per karakter, gutter dengan highlight baris aktif, caret.
- Mesin mengetik: karakter salah ditandai merah dan wajib `Backspace`; `Enter` otomatis melanjutkan indentasi baris berikutnya; `Tab` menyisipkan indentasi bila cocok; `Esc` mengulang sesi.
- Metrik langsung: Net WPM, akurasi, error, backspace, `Ln, Col`, bahasa.
- Mode `Snippet` (selesai satu file, `FINISHED`) dan `Time Attack` (60 detik, berpindah ke snippet berikutnya).
- Hasil sesi (`ResultPanel`, dialog native): Net WPM, Raw WPM, akurasi, durasi, error, backspace, lalu simpan skor ke leaderboard dengan nickname opsional (default `guest_coder`, diingat di `localStorage`), tombol Ulangi dan Snippet berikutnya.
- Suara Web Audio: klik mekanikal per karakter, nada error lembut, arpeggio saat selesai. Tanpa file audio, default mati.
- Panel Leaderboard (baca `GET /api/leaderboard`) dengan state loading/error/kosong dan tombol coba lagi.
- Panel Settings: suara ketikan dan lebar indentasi 2/4, tersimpan di `localStorage`.
- Responsif: sidebar menjadi drawer di bawah 768px, tanpa overflow horizontal.

## Hook

- `src/hooks/useTypingEngine.ts`: satu-satunya pemilik listener `keydown` dan timer Time Attack. Memberi tiga status karakter (`pending`, `correct`, `incorrect`), indeks kursor, metrik, `restart`, `nextSnippet`. Input diabaikan saat fokus berada di input/textarea/select, elemen `[data-typing-ignore]`, atau saat IME menyusun karakter (`isComposing`).
- `src/hooks/useSoundEffect.ts`: `AudioContext` tunggal yang dipakai ulang, dibuat saat gestur pertama. `playKey` (noise burst bandpass 8 ms + blip), `playError` (dua nada rendah), `playFinish` (arpeggio tiga nada). Semua keluar lebih awal bila suara mati.

## Rumus metrik

- Net WPM `correctChars / 5 / menit`.
- Raw WPM `typedChars / 5 / menit` (benar + salah).
- Akurasi `correct / (correct + incorrect)`.
- Karakter salah menurunkan Net karena tidak dihitung benar, dan menurunkan akurasi. Backspace dicatat terpisah dan tetap dikirim ke API.

## Keyboard

| Tombol | Aksi |
|--------|------|
| Semua karakter | Ketik karakter target |
| `Enter` | Baris baru (auto-indent) |
| `Tab` | Indentasi |
| `Backspace` | Koreksi karakter |
| `Esc` | Ulang sesi, tutup drawer/dialog (mobile) |

## Catatan desain

Dark-only (VS Code Dark+ chrome) karena editor kode developer-facing; tidak ada tema terang agar token Dark+ tetap konsisten. Accent tunggal `#007acc` dipakai untuk focus ring, status bar, dan aksen tab. Font kode monospace fungsional untuk grid karakter per token.

Karakter `pending` memakai warna token yang dicampur ke abu netral sampai kontrasnya minimal 4.5:1, bukan opacity mentah, supaya teks ghost tetap terbaca (WCAG AA).

