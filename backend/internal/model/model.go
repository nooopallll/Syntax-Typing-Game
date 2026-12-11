package model

import (
	"sort"
	"time"
)

type Snippet struct {
	ID          string  `json:"id"`
	Language    string  `json:"language"`
	Difficulty  string  `json:"difficulty"`
	Title       string  `json:"title"`
	Code        string  `json:"code"`
	LineCount   int     `json:"line_count"`
	SymbolRatio float64 `json:"symbol_ratio"`
}

type Run struct {
	ID             int64     `json:"id"`
	Nickname       string    `json:"nickname"`
	SnippetID      string    `json:"snippet_id"`
	Language       string    `json:"language"`
	Mode           string    `json:"mode"`
	DurationMS     int64     `json:"duration_ms"`
	CorrectChars   int       `json:"correct_chars"`
	IncorrectChars int       `json:"incorrect_chars"`
	BackspaceCount int       `json:"backspace_count"`
	WPM            float64   `json:"wpm"`
	Accuracy       float64   `json:"accuracy"`
	CreatedAt      time.Time `json:"created_at"`
}

var (
	Languages = map[string]bool{
		"go": true, "typescript": true, "python": true, "sql": true,
		"bash": true, "javascript": true, "dockerfile": true, "yaml": true,
		"json": true, "html": true, "css": true, "rust": true, "java": true, "c": true,
	}
	Difficulties = map[string]bool{"easy": true, "medium": true, "hard": true}
	Modes        = map[string]bool{"snippet": true, "time-attack": true}
)

func ValidLanguage(v string) bool   { return Languages[v] }
func ValidDifficulty(v string) bool { return Difficulties[v] }
func ValidMode(v string) bool       { return Modes[v] }

func SortedLanguages() []string {
	out := make([]string, 0, len(Languages))
	for lang := range Languages {
		out = append(out, lang)
	}
	sort.Strings(out)
	return out
}

// LanguageExtension mengembalikan ekstensi file untuk sebuah bahasa.
func LanguageExtension(lang string) string {
	switch lang {
	case "go":
		return "go"
	case "typescript":
		return "ts"
	case "python":
		return "py"
	case "bash":
		return "sh"
	case "javascript":
		return "js"
	case "dockerfile":
		return "Dockerfile"
	case "yaml":
		return "yml"
	case "json":
		return "json"
	case "html":
		return "html"
	case "css":
		return "css"
	case "rust":
		return "rs"
	case "java":
		return "java"
	case "c":
		return "c"
	default:
		return "txt"
	}
}
