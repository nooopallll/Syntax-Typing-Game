-- 002_drop_language_check.sql
-- Bahasa snippet divalidasi di aplikasi (model.ValidLanguage), bukan di DB,
-- agar menambah bahasa tidak perlu migration baru.
ALTER TABLE snippets DROP CONSTRAINT IF EXISTS snippets_language_check;
ALTER TABLE runs     DROP CONSTRAINT IF EXISTS runs_language_check;
