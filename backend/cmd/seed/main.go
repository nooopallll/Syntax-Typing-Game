package main

import (
	"context"
	"encoding/json"
	"log"
	"os"

	"typinggame/backend/internal/config"
	"typinggame/backend/internal/repository"
	"typinggame/backend/internal/service"
)

type seedItem struct {
	ID       string `json:"id"`
	Language string `json:"language"`
	Title    string `json:"title"`
	Code     string `json:"code"`
}

func main() {
	path := "seed/snippets.json"
	if len(os.Args) > 1 {
		path = os.Args[1]
	}
	data, err := os.ReadFile(path)
	if err != nil {
		log.Fatalf("read seed: %v", err)
	}
	var items []seedItem
	if err := json.Unmarshal(data, &items); err != nil {
		log.Fatalf("parse seed: %v", err)
	}

	cfg, err := config.Load()
	if err != nil {
		log.Fatal(err)
	}
	ctx := context.Background()
	db, err := repository.NewDB(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	ok, failed := 0, 0
	for _, item := range items {
		s, err := service.Sanitize(item.ID, item.Language, item.Title, item.Code)
		if err != nil {
			log.Printf("skip %s: %v", item.ID, err)
			failed++
			continue
		}
		if err := db.UpsertSnippet(ctx, s); err != nil {
			log.Printf("insert %s: %v", item.ID, err)
			failed++
			continue
		}
		log.Printf("ok %s (%s, %s)", s.ID, s.Language, s.Difficulty)
		ok++
	}
	log.Printf("seeded %d, skipped %d", ok, failed)
	if ok == 0 {
		log.Fatal("no snippets seeded")
	}
}
