package service

import (
	"os/exec"
	"testing"
)

func TestNormalizeCode(t *testing.T) {
	got := NormalizeCode("func main() {\r\n    x := 1 \r\n}\r\n")
	want := "func main() {\n    x := 1\n}"
	if got != want {
		t.Fatalf("NormalizeCode: got %q want %q", got, want)
	}
}

func TestIsASCII(t *testing.T) {
	if !IsASCII("abc { } ;") {
		t.Fatal("expected ascii ok")
	}
	if IsASCII("a\u2014b") {
		t.Fatal("expected non-ascii rejected")
	}
}

func TestGoSyntaxError(t *testing.T) {
	if err := GoSyntaxError("package x\nfunc main() {}\n"); err != nil {
		t.Fatalf("valid go rejected: %v", err)
	}
	if err := GoSyntaxError("package x\nfunc main() {\n"); err == nil {
		t.Fatal("invalid go accepted")
	}
}

func TestClassify(t *testing.T) {
	if got := Classify(4, 0.02); got != "easy" {
		t.Fatalf("easy: got %s", got)
	}
	if got := Classify(14, 0.15); got != "hard" {
		t.Fatalf("hard: got %s", got)
	}
}

func TestBashSyntaxError(t *testing.T) {
	if _, err := exec.LookPath("bash"); err != nil {
		t.Skip("bash tidak tersedia; validasi sintaks bash dilewati")
	}
	valid := "#!/bin/bash\nset -euo pipefail\n\nfor f in a b; do\n  echo \"${f}\"\ndone\n"
	if err := BashSyntaxError(valid); err != nil {
		t.Fatalf("valid bash rejected: %v", err)
	}
	invalid := "#!/bin/bash\nif [ -f x ]; then\n  echo missing fi\n"
	if err := BashSyntaxError(invalid); err == nil {
		t.Fatal("invalid bash accepted")
	}
}

func TestSanitizeBashLanguage(t *testing.T) {
	if _, err := exec.LookPath("bash"); err != nil {
		t.Skip("bash tidak tersedia")
	}
	code := "#!/bin/bash\nset -eu\n\nname=\"world\"\necho \"hello ${name}\"\n"
	snippet, err := Sanitize("bash-test-01", "bash", "hello.sh", code)
	if err != nil {
		t.Fatalf("sanitize: %v", err)
	}
	if snippet.Language != "bash" || snippet.Difficulty == "" {
		t.Fatalf("unexpected snippet: %+v", snippet)
	}
}

func TestSanitizeRejectsUnknownLanguage(t *testing.T) {
	if _, err := Sanitize("x-01", "cobol", "x.cob", "DISPLAY \"hi\".\n"); err == nil {
		t.Fatal("expected unknown language rejected")
	}
}

func TestValidateRunPRDSample(t *testing.T) {
	in := RunInput{
		Nickname: "guest_coder", SnippetID: "go-http-handler-01",
		Language: "go", Mode: "snippet", DurationMS: 24500,
		CorrectChars: 180, IncorrectChars: 6, BackspaceCount: 6,
		WPM: 73.5, Accuracy: 96.77,
	}
	if err := ValidateRun(in, true); err != nil {
		t.Fatalf("PRD sample must pass: %v", err)
	}
}

func TestValidateRunRejectsInconsistentWPM(t *testing.T) {
	in := RunInput{
		Nickname: "guest_coder", SnippetID: "go-hello-01",
		Language: "go", Mode: "snippet", DurationMS: 60000,
		CorrectChars: 300, IncorrectChars: 0, BackspaceCount: 0,
		WPM: 250, Accuracy: 98,
	}
	if err := ValidateRun(in, true); err == nil {
		t.Fatal("expected inconsistent wpm rejected")
	}
}
