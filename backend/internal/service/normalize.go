package service

import (
	"bytes"
	"errors"
	"fmt"
	"go/parser"
	"go/token"
	"os/exec"
	"strings"
	"unicode"

	"typinggame/backend/internal/model"
)

// NormalizeCode menyeragamkan line ending dan trailing whitespace.
func NormalizeCode(code string) string {
	code = strings.ReplaceAll(code, "\r\n", "\n")
	code = strings.ReplaceAll(code, "\r", "\n")
	lines := strings.Split(code, "\n")
	for i, l := range lines {
		lines[i] = strings.TrimRight(l, " \t")
	}
	return strings.TrimRight(strings.Join(lines, "\n"), "\n")
}

func IsASCII(s string) bool {
	for _, r := range s {
		if r > unicode.MaxASCII {
			return false
		}
	}
	return true
}

func GoSyntaxError(code string) error {
	_, err := parser.ParseFile(token.NewFileSet(), "snippet.go", code, parser.SkipObjectResolution)
	return err
}

// BashSyntaxError memeriksa sintaks bash dengan `bash -n` (parse saja, tanpa eksekusi).
// Bila bash tidak tersedia di host, validasi dilewati.
func BashSyntaxError(code string) error {
	path, err := exec.LookPath("bash")
	if err != nil {
		return nil
	}
	cmd := exec.Command(path, "-n")
	cmd.Stdin = strings.NewReader(code)
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	if err := cmd.Run(); err != nil {
		msg := strings.TrimSpace(stderr.String())
		if msg == "" {
			msg = err.Error()
		}
		return fmt.Errorf("bash syntax: %s", msg)
	}
	return nil
}

const symbolSet = "{}[]()<>:=&|"

func SymbolRatio(code string) float64 {
	if code == "" {
		return 0
	}
	n, total := 0, 0
	for _, r := range code {
		total++
		if strings.IndexRune(symbolSet, r) >= 0 {
			n++
		}
	}
	return float64(n) / float64(total)
}

// Classify label difficulty dari jumlah baris + rasio simbol.
func Classify(lines int, ratio float64) string {
	score := 0
	switch {
	case lines > 10:
		score += 2
	case lines > 6:
		score += 1
	}
	switch {
	case ratio > 0.12:
		score += 2
	case ratio > 0.06:
		score += 1
	}
	switch {
	case score <= 1:
		return "easy"
	case score <= 3:
		return "medium"
	default:
		return "hard"
	}
}

// Sanitize memvalidasi dan menormalkan satu snippet sebelum disimpan.
func Sanitize(id, language, title, raw string) (model.Snippet, error) {
	s := model.Snippet{ID: id, Language: language, Title: title}
	if !model.ValidLanguage(language) {
		return s, fmt.Errorf("unsupported language %q", language)
	}
	code := NormalizeCode(raw)
	if !IsASCII(code) {
		return s, errors.New("non-ascii character found")
	}
	if language == "go" {
		if err := GoSyntaxError(code); err != nil {
			return s, fmt.Errorf("go syntax: %w", err)
		}
	}
	if language == "bash" {
		if err := BashSyntaxError(code); err != nil {
			return s, err
		}
	}
	s.Code = code
	s.LineCount = len(strings.Split(code, "\n"))
	s.SymbolRatio = SymbolRatio(code)
	s.Difficulty = Classify(s.LineCount, s.SymbolRatio)
	return s, nil
}
