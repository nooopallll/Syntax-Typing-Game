package repository

import (
	"context"

	"typinggame/backend/internal/model"
)

const runCols = "nickname, snippet_id, language, mode, duration_ms, correct_chars, incorrect_chars, backspace_count, wpm, accuracy, created_at"

func (d *DB) InsertRun(ctx context.Context, r *model.Run) error {
	row := d.pool.QueryRow(ctx, `
		INSERT INTO runs (`+runCols+`)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now())
		RETURNING id, created_at`,
		r.Nickname, r.SnippetID, r.Language, r.Mode, r.DurationMS,
		r.CorrectChars, r.IncorrectChars, r.BackspaceCount, r.WPM, r.Accuracy)
	return row.Scan(&r.ID, &r.CreatedAt)
}

func (d *DB) TopRuns(ctx context.Context, language, mode string, limit int) ([]model.Run, error) {
	rows, err := d.pool.Query(ctx, `
		SELECT id, `+runCols+` FROM runs
		WHERE ($1 = '' OR language = $1) AND ($2 = '' OR mode = $2)
		ORDER BY wpm DESC, accuracy DESC
		LIMIT $3`, language, mode, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []model.Run
	for rows.Next() {
		var r model.Run
		if err := rows.Scan(&r.ID, &r.Nickname, &r.SnippetID, &r.Language, &r.Mode, &r.DurationMS,
			&r.CorrectChars, &r.IncorrectChars, &r.BackspaceCount, &r.WPM, &r.Accuracy, &r.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}
