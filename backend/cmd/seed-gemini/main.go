package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"typinggame/backend/internal/config"
	"typinggame/backend/internal/model"
	"typinggame/backend/internal/repository"
	"typinggame/backend/internal/service"
)

const (
	apiBase          = "https://generativelanguage.googleapis.com/v1beta"
	defaultModel     = "gemini-2.5-flash"
	minLines         = 5
	maxLines         = 15
	maxLineLength    = 100
	maxResponseBytes = 2 << 20
)

type geminiSnippet struct {
	Language string `json:"language"`
	Title    string `json:"title"`
	Code     string `json:"code"`
	Topic    string `json:"topic"`
}

type geminiPayload struct {
	Snippets []geminiSnippet `json:"snippets"`
}

type geminiPart struct {
	Text string `json:"text"`
}

type geminiContent struct {
	Role  string       `json:"role,omitempty"`
	Parts []geminiPart `json:"parts"`
}

type geminiGenerationConfig struct {
	ResponseMimeType string         `json:"responseMimeType"`
	ResponseSchema   map[string]any `json:"responseSchema,omitempty"`
	Temperature      float64        `json:"temperature"`
	MaxOutputTokens  int            `json:"maxOutputTokens"`
}

type geminiRequest struct {
	SystemInstruction *geminiContent         `json:"systemInstruction,omitempty"`
	Contents          []geminiContent        `json:"contents"`
	GenerationConfig  geminiGenerationConfig `json:"generationConfig"`
}

type geminiResponse struct {
	Candidates []struct {
		Content struct {
			Parts []geminiPart `json:"parts"`
		} `json:"content"`
		FinishReason string `json:"finishReason"`
	} `json:"candidates"`
	PromptFeedback struct {
		BlockReason string `json:"blockReason"`
	} `json:"promptFeedback"`
	Error *struct {
		Code    int    `json:"code"`
		Message string `json:"message"`
		Status  string `json:"status"`
	} `json:"error"`
}

const systemPrompt = `You generate short code snippets for a typing practice game.
Return JSON only, matching the provided schema.
Rules:
- Use the requested programming language exactly.
- Each snippet must be complete, self-contained, and syntactically valid.
- 5 to 15 lines long, each line at most 100 characters.
- ASCII characters only. No smart quotes, no em dash, no emoji.
- Indent with spaces only (2 or 4), never tabs, never mixed.
- No markdown fences, no placeholder comments that the player must replace.
- "title" is a plain file name such as handler.go, query.sql, filter.ts, greet.py.`

var slugPattern = regexp.MustCompile(`[^a-z0-9]+`)

func main() {
	langsFlag := flag.String("langs", "go,typescript,python,sql", "bahasa target, dipisah koma")
	perLang := flag.Int("per-lang", 3, "jumlah snippet per bahasa")
	difficulty := flag.String("difficulty", "", "petunjuk kesulitan: easy, medium, hard (opsional)")
	topics := flag.String("topics", "", "petunjuk topik, dipisah koma (opsional)")
	out := flag.String("out", "", "tulis hasil ke file JSON ini; kosong berarti simpan ke DB")
	modelFlag := flag.String("model", "", "model Gemini; default env GEMINI_MODEL atau "+defaultModel)
	timeout := flag.Duration("timeout", 120*time.Second, "timeout per request")
	flag.Parse()

	langs, err := parseLanguages(*langsFlag)
	if err != nil {
		log.Fatalf("langs: %v", err)
	}
	if *perLang < 1 || *perLang > 10 {
		log.Fatalf("per-lang harus 1-10")
	}
	if *difficulty != "" && !model.ValidDifficulty(*difficulty) {
		log.Fatalf("difficulty harus easy, medium, atau hard")
	}

	key := strings.TrimSpace(os.Getenv("GEMINI_API_KEY"))
	if key == "" {
		key = strings.TrimSpace(os.Getenv("GOOGLE_API_KEY"))
	}
	if key == "" {
		log.Fatalf("GEMINI_API_KEY belum diisi. Isi .env di root repo (GEMINI_API_KEY=...) atau set $env:GEMINI_API_KEY untuk run native.")
	}
	modelName := strings.TrimSpace(*modelFlag)
	if modelName == "" {
		modelName = strings.TrimSpace(os.Getenv("GEMINI_MODEL"))
	}
	if modelName == "" {
		modelName = defaultModel
	}

	client := &http.Client{Timeout: *timeout}
	ctx := context.Background()
	seen := map[string]bool{}
	var prepared []model.Snippet
	total, failed := 0, 0

	for _, lang := range langs {
		log.Printf("meminta %d snippet %s dari %s", *perLang, lang, modelName)
		items, err := generate(ctx, client, key, modelName, lang, *perLang, *difficulty, *topics)
		if err != nil {
			log.Printf("gagal %s: %v", lang, err)
			total += *perLang
			failed += *perLang
			continue
		}
		for i, item := range items {
			total++
			snippet, err := prepare(item, lang, i, seen)
			if err != nil {
				log.Printf("tolak %s #%d: %v", lang, i+1, err)
				failed++
				continue
			}
			prepared = append(prepared, snippet)
			log.Printf("ok %s (%s, %d baris)", snippet.ID, snippet.Difficulty, snippet.LineCount)
		}
	}

	log.Printf("valid %d dari %d kandidat, ditolak %d", len(prepared), total, failed)
	if len(prepared) == 0 {
		log.Fatal("tidak ada snippet valid; tidak ada yang disimpan")
	}

	if *out == "" {
		if err := saveToDB(ctx, prepared); err != nil {
			log.Fatalf("simpan DB: %v", err)
		}
		log.Printf("tersimpan %d snippet ke database", len(prepared))
		return
	}

	data, err := json.MarshalIndent(prepared, "", "  ")
	if err != nil {
		log.Fatalf("encode: %v", err)
	}
	if err := os.WriteFile(*out, append(data, '\n'), 0o644); err != nil {
		log.Fatalf("tulis %s: %v", *out, err)
	}
	log.Printf("tersimpan %d snippet ke %s", len(prepared), *out)
}

func parseLanguages(raw string) ([]string, error) {
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	seen := map[string]bool{}
	for _, part := range parts {
		lang := strings.ToLower(strings.TrimSpace(part))
		if lang == "" || seen[lang] {
			continue
		}
		if !model.ValidLanguage(lang) {
			return nil, fmt.Errorf("bahasa tidak didukung: %q", lang)
		}
		seen[lang] = true
		out = append(out, lang)
	}
	if len(out) == 0 {
		return nil, errors.New("kosong")
	}
	return out, nil
}

func generate(ctx context.Context, client *http.Client, key, modelName, lang string, count int, difficulty, topics string) ([]geminiSnippet, error) {
	req := geminiRequest{
		SystemInstruction: &geminiContent{Parts: []geminiPart{{Text: systemPrompt}}},
		Contents:          []geminiContent{{Role: "user", Parts: []geminiPart{{Text: buildPrompt(lang, count, difficulty, topics)}}}},
		GenerationConfig: geminiGenerationConfig{
			ResponseMimeType: "application/json",
			ResponseSchema:   responseSchema(),
			Temperature:      0.7,
			MaxOutputTokens:  8192,
		},
	}
	res, err := call(ctx, client, key, modelName, req)
	if err != nil {
		return nil, err
	}
	text, err := responseText(res)
	if err != nil {
		return nil, err
	}
	items, err := parseSnippets(text)
	if err != nil {
		return nil, fmt.Errorf("parse respons: %w", err)
	}
	return items, nil
}

func call(ctx context.Context, client *http.Client, key, modelName string, payload geminiRequest) (geminiResponse, error) {
	body, err := json.Marshal(payload)
	if err != nil {
		return geminiResponse{}, err
	}
	url := fmt.Sprintf("%s/models/%s:generateContent", apiBase, modelName)

	var lastErr error
	for attempt := 0; attempt < 3; attempt++ {
		if attempt > 0 {
			time.Sleep(time.Duration(attempt) * time.Second)
		}
		req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(body))
		if err != nil {
			return geminiResponse{}, err
		}
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("x-goog-api-key", key)

		res, err := client.Do(req)
		if err != nil {
			lastErr = err
			continue
		}
		data, readErr := io.ReadAll(io.LimitReader(res.Body, maxResponseBytes))
		_ = res.Body.Close()
		if readErr != nil {
			lastErr = readErr
			continue
		}
		if res.StatusCode == http.StatusTooManyRequests || res.StatusCode >= 500 {
			lastErr = fmt.Errorf("HTTP %d: %s", res.StatusCode, truncate(string(data), 300))
			continue
		}
		if res.StatusCode != http.StatusOK {
			return geminiResponse{}, fmt.Errorf("HTTP %d: %s", res.StatusCode, truncate(string(data), 300))
		}
		var out geminiResponse
		if err := json.Unmarshal(data, &out); err != nil {
			return geminiResponse{}, fmt.Errorf("decode respons: %w", err)
		}
		if out.Error != nil {
			return geminiResponse{}, fmt.Errorf("gemini: %s", out.Error.Message)
		}
		return out, nil
	}
	if lastErr == nil {
		lastErr = errors.New("request gagal")
	}
	return geminiResponse{}, lastErr
}

func responseText(res geminiResponse) (string, error) {
	if res.PromptFeedback.BlockReason != "" {
		return "", fmt.Errorf("permintaan diblokir: %s", res.PromptFeedback.BlockReason)
	}
	if len(res.Candidates) == 0 {
		return "", errors.New("tidak ada kandidat pada respons")
	}
	var sb strings.Builder
	for _, part := range res.Candidates[0].Content.Parts {
		sb.WriteString(part.Text)
	}
	text := strings.TrimSpace(sb.String())
	if text == "" {
		return "", fmt.Errorf("respons kosong (finish=%s)", res.Candidates[0].FinishReason)
	}
	return text, nil
}

func buildPrompt(lang string, count int, difficulty, topics string) string {
	var sb strings.Builder
	fmt.Fprintf(&sb, "Generate %d %s snippets for a typing game.\n", count, lang)
	if difficulty != "" {
		fmt.Fprintf(&sb, "Aim for %s difficulty (line count and symbol density).\n", difficulty)
	}
	if topics != "" {
		fmt.Fprintf(&sb, "Topic hints: %s.\n", topics)
	}
	sb.WriteString("Vary the topics. Keep every snippet valid to parse or execute.\n")
	return sb.String()
}

func responseSchema() map[string]any {
	return map[string]any{
		"type": "OBJECT",
		"properties": map[string]any{
			"snippets": map[string]any{
				"type": "ARRAY",
				"items": map[string]any{
					"type": "OBJECT",
					"properties": map[string]any{
						"language": map[string]any{
							"type": "STRING",
							"enum": model.SortedLanguages(),
						},
						"title": map[string]any{"type": "STRING"},
						"code":  map[string]any{"type": "STRING"},
						"topic": map[string]any{"type": "STRING"},
					},
					"required": []string{"language", "title", "code"},
				},
			},
		},
		"required": []string{"snippets"},
	}
}

func parseSnippets(text string) ([]geminiSnippet, error) {
	start := strings.Index(text, "{")
	end := strings.LastIndex(text, "}")
	if start < 0 || end <= start {
		return nil, errors.New("JSON tidak ditemukan")
	}
	var payload geminiPayload
	if err := json.Unmarshal([]byte(text[start:end+1]), &payload); err != nil {
		return nil, err
	}
	if len(payload.Snippets) == 0 {
		return nil, errors.New("daftar snippet kosong")
	}
	return payload.Snippets, nil
}

func prepare(item geminiSnippet, wantLang string, index int, seen map[string]bool) (model.Snippet, error) {
	lang := strings.ToLower(strings.TrimSpace(item.Language))
	if lang != wantLang {
		return model.Snippet{}, fmt.Errorf("bahasa %q bukan %q", item.Language, wantLang)
	}
	title := strings.TrimSpace(item.Title)
	if title == "" {
		title = fmt.Sprintf("snippet-%d.%s", index+1, model.LanguageExtension(lang))
	}
	code := item.Code
	if strings.ContainsRune(code, '\t') {
		return model.Snippet{}, errors.New("mengandung tab; indentasi wajib spasi")
	}
	for _, line := range strings.Split(code, "\n") {
		if len([]rune(line)) > maxLineLength {
			return model.Snippet{}, fmt.Errorf("baris melebihi %d karakter", maxLineLength)
		}
	}

	id := makeID(lang, title, seen)
	snippet, err := service.Sanitize(id, lang, title, code)
	if err != nil {
		return model.Snippet{}, err
	}
	if snippet.LineCount < minLines || snippet.LineCount > maxLines {
		return model.Snippet{}, fmt.Errorf("%d baris, wajib %d-%d", snippet.LineCount, minLines, maxLines)
	}
	return snippet, nil
}

func makeID(lang, title string, seen map[string]bool) string {
	base := fmt.Sprintf("gen-%s-%s", lang, slug(title))
	id := base
	for i := 2; seen[id]; i++ {
		id = fmt.Sprintf("%s-%d", base, i)
	}
	seen[id] = true
	return id
}

func slug(value string) string {
	name := strings.TrimSuffix(value, filepath.Ext(value))
	name = strings.ToLower(name)
	name = slugPattern.ReplaceAllString(name, "-")
	name = strings.Trim(name, "-")
	if name == "" {
		name = "snippet"
	}
	if len(name) > 32 {
		name = strings.Trim(name[:32], "-")
	}
	return name
}

func saveToDB(ctx context.Context, snippets []model.Snippet) error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	db, err := repository.NewDB(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer db.Close()

	for _, snippet := range snippets {
		if err := db.UpsertSnippet(ctx, snippet); err != nil {
			return fmt.Errorf("%s: %w", snippet.ID, err)
		}
	}
	return nil
}

func truncate(value string, limit int) string {
	value = strings.TrimSpace(value)
	if len(value) <= limit {
		return value
	}
	return value[:limit] + "..."
}
