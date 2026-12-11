package service

import (
	"errors"
	"fmt"
	"math"
	"regexp"

	"typinggame/backend/internal/model"
)

const (
	MinDurationMS = 1000
	MaxWPM        = 300.0
)

var nicknamePattern = regexp.MustCompile(`^[A-Za-z0-9_.-]{2,30}$`)

type RunInput struct {
	Nickname       string  `json:"nickname"`
	SnippetID      string  `json:"snippet_id"`
	Language       string  `json:"language"`
	Mode           string  `json:"mode"`
	DurationMS     int64   `json:"duration_ms"`
	CorrectChars   int     `json:"correct_chars"`
	IncorrectChars int     `json:"incorrect_chars"`
	BackspaceCount int     `json:"backspace_count"`
	WPM            float64 `json:"wpm"`
	Accuracy       float64 `json:"accuracy"`
}

func ValidateRun(in RunInput, snippetExists bool) error {
	if !nicknamePattern.MatchString(in.Nickname) {
		return errors.New("nickname must be 2-30 chars: letters, digits, _ . -")
	}
	if in.SnippetID == "" {
		return errors.New("snippet_id is required")
	}
	if !snippetExists {
		return errors.New("snippet not found")
	}
	if !model.ValidLanguage(in.Language) {
		return fmt.Errorf("invalid language %q", in.Language)
	}
	if !model.ValidMode(in.Mode) {
		return fmt.Errorf("invalid mode %q", in.Mode)
	}
	if in.DurationMS < MinDurationMS {
		return fmt.Errorf("duration_ms must be >= %d", MinDurationMS)
	}
	if in.CorrectChars < 0 || in.IncorrectChars < 0 || in.BackspaceCount < 0 {
		return errors.New("char counts must be >= 0")
	}
	if in.BackspaceCount > in.CorrectChars+in.IncorrectChars {
		return errors.New("backspace_count exceeds total typed chars")
	}
	if in.WPM < 0 || in.WPM > MaxWPM {
		return fmt.Errorf("wpm must be between 0 and %g", MaxWPM)
	}
	if in.Accuracy < 0 || in.Accuracy > 100 {
		return errors.New("accuracy must be between 0 and 100")
	}
	if err := checkWPMConsistency(in); err != nil {
		return err
	}
	return nil
}

func checkWPMConsistency(in RunInput) error {
	minutes := float64(in.DurationMS) / 60000
	expected := float64(in.CorrectChars) / 5 / minutes
	diff := math.Abs(in.WPM - expected)
	if diff <= 10 || (expected > 0 && diff <= 0.25*expected) {
		return nil
	}
	return fmt.Errorf("wpm %.1f inconsistent with %d correct chars in %d ms",
		in.WPM, in.CorrectChars, in.DurationMS)
}
