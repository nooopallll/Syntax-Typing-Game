-- 001_init.sql
CREATE TABLE IF NOT EXISTS snippets (
    id           TEXT PRIMARY KEY,
    language     TEXT NOT NULL,
    difficulty   TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
    title        TEXT NOT NULL,
    code         TEXT NOT NULL,
    line_count   INTEGER NOT NULL,
    symbol_ratio NUMERIC(6,4) NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS runs (
    id              BIGSERIAL PRIMARY KEY,
    nickname        TEXT NOT NULL,
    snippet_id      TEXT NOT NULL REFERENCES snippets(id) ON DELETE CASCADE,
    language        TEXT NOT NULL,
    mode            TEXT NOT NULL CHECK (mode IN ('snippet', 'time-attack')),
    duration_ms     INTEGER NOT NULL CHECK (duration_ms >= 1000),
    correct_chars   INTEGER NOT NULL CHECK (correct_chars >= 0),
    incorrect_chars INTEGER NOT NULL,
    backspace_count INTEGER NOT NULL,
    wpm             NUMERIC(7,2) NOT NULL,
    accuracy        NUMERIC(5,2) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_runs_lang_mode_wpm ON runs (language, mode, wpm DESC);

ALTER TABLE snippets DROP CONSTRAINT IF EXISTS snippets_language_check;
ALTER TABLE runs     DROP CONSTRAINT IF EXISTS runs_language_check;
