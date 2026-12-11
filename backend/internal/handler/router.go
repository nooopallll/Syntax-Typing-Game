package handler

import (
	"context"
	"net/http"
	"slices"
	"time"

	"typinggame/backend/internal/config"
	"typinggame/backend/internal/repository"
)

type API struct {
	db *repository.DB
}

func NewRouter(cfg config.Config, db *repository.DB) http.Handler {
	api := &API{db: db}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", api.health)
	mux.HandleFunc("GET /api/snippets", api.listSnippets)
	mux.HandleFunc("POST /api/runs", api.createRun)
	mux.HandleFunc("GET /api/leaderboard", api.topRuns)
	return withCORS(cfg.CORSOrigins, mux)
}

func withCORS(origins []string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Add("Vary", "Origin")
		origin := r.Header.Get("Origin")
		if origin != "" && slices.Contains(origins, origin) {
			w.Header().Set("Access-Control-Allow-Origin", origin)
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (a *API) health(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if err := a.db.Ping(ctx); err != nil {
		writeError(w, http.StatusServiceUnavailable, "db down")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "db": "up"})
}
