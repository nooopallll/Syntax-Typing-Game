package main

import (
	"strings"
	"testing"
)

func TestParseSnippets(t *testing.T) {
	text := "```json\n{\"snippets\":[{\"language\":\"go\",\"title\":\"main.go\",\"code\":\"package main\\n\"}]}\n```"
	items, err := parseSnippets(text)
	if err != nil {
		t.Fatalf("parse: %v", err)
	}
	if len(items) != 1 || items[0].Title != "main.go" {
		t.Fatalf("unexpected items: %+v", items)
	}
}

func TestParseSnippetsRejectsEmpty(t *testing.T) {
	if _, err := parseSnippets("{\"snippets\":[]}"); err == nil {
		t.Fatal("expected empty list rejected")
	}
	if _, err := parseSnippets("no json"); err == nil {
		t.Fatal("expected missing json rejected")
	}
}

func TestBuildPrompt(t *testing.T) {
	prompt := buildPrompt("go", 3, "hard", "http handler,closures")
	for _, want := range []string{"3 go snippets", "hard", "http handler,closures"} {
		if !strings.Contains(prompt, want) {
			t.Fatalf("prompt missing %q: %s", want, prompt)
		}
	}
}

func TestPrepareAcceptsValidSnippet(t *testing.T) {
	item := geminiSnippet{
		Language: "go",
		Title:    "handler.go",
		Code:     "package main\n\nimport \"fmt\"\n\nfunc main() {\n\tx := 1\n}\n",
	}
	// tab ditolak
	if _, err := prepare(item, "go", 0, map[string]bool{}); err == nil {
		t.Fatal("expected tab rejected")
	}

	item.Code = "package main\n\nimport \"fmt\"\n\nfunc main() {\n    fmt.Println(\"ok\")\n}\n"
	snippet, err := prepare(item, "go", 0, map[string]bool{})
	if err != nil {
		t.Fatalf("expected accept: %v", err)
	}
	if snippet.ID != "gen-go-handler" {
		t.Fatalf("id: %s", snippet.ID)
	}
	if snippet.Difficulty == "" {
		t.Fatal("difficulty kosong")
	}
}

func TestPrepareRejectsShortAndMismatched(t *testing.T) {
	short := geminiSnippet{Language: "go", Title: "x.go", Code: "package main\n"}
	if _, err := prepare(short, "go", 0, map[string]bool{}); err == nil {
		t.Fatal("expected short snippet rejected")
	}
	wrong := geminiSnippet{Language: "python", Title: "x.py", Code: "def f():\n    return 1\n"}
	if _, err := prepare(wrong, "go", 0, map[string]bool{}); err == nil {
		t.Fatal("expected language mismatch rejected")
	}
}

func TestMakeIDUnique(t *testing.T) {
	seen := map[string]bool{}
	first := makeID("go", "handler.go", seen)
	second := makeID("go", "handler.go", seen)
	if first == second {
		t.Fatalf("ids harus unik: %s", first)
	}
	if !strings.HasPrefix(first, "gen-go-handler") {
		t.Fatalf("prefix salah: %s", first)
	}
}

func TestSlug(t *testing.T) {
	cases := map[string]string{
		"Handler File.go": "handler-file",
		"query.sql":       "query",
		"??":              "snippet",
	}
	for in, want := range cases {
		if got := slug(in); got != want {
			t.Fatalf("slug(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestParseLanguages(t *testing.T) {
	langs, err := parseLanguages("go, TypeScript ,go,sql")
	if err != nil {
		t.Fatalf("parse: %v", err)
	}
	if len(langs) != 3 || langs[1] != "typescript" {
		t.Fatalf("unexpected: %v", langs)
	}
	if _, err := parseLanguages("ruby"); err == nil {
		t.Fatal("expected unsupported language rejected")
	}
}
