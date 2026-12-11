package repository

import (
	"context"

	"typinggame/backend/internal/model"
)

const snippetCols = "id, language, difficulty, title, code, line_count, symbol_ratio"

func (d *DB) ListSnippets(ctx context.Context, language, difficulty string) ([]model.Snippet, error) {
	rows, err := d.pool.Query(ctx, `
		SELECT `+snippetCols+` FROM snippets
		WHERE ($1 = '' OR language = $1) AND ($2 = '' OR difficulty = $2)
		ORDER BY language, difficulty, id`,
		language, difficulty)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []model.Snippet
	for rows.Next() {
		var s model.Snippet
		if err := rows.Scan(&s.ID, &s.Language, &s.Difficulty, &s.Title, &s.Code, &s.LineCount, &s.SymbolRatio); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}

func (d *DB) UpsertSnippet(ctx context.Context, s model.Snippet) error {
	_, err := d.pool.Exec(ctx, `
		INSERT INTO snippets (id, language, difficulty, title, code, line_count, symbol_ratio)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		ON CONFLICT (id) DO UPDATE SET
			language = EXCLUDED.language, difficulty = EXCLUDED.difficulty,
			title = EXCLUDED.title, code = EXCLUDED.code,
			line_count = EXCLUDED.line_count, symbol_ratio = EXCLUDED.symbol_ratio`,
		s.ID, s.Language, s.Difficulty, s.Title, s.Code, s.LineCount, s.SymbolRatio)
	return err
}

func (d *DB) SnippetExists(ctx context.Context, id string) (bool, error) {
	var exists bool
	err := d.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM snippets WHERE id = $1)`, id).Scan(&exists)
	return exists, err
}
