package handler

import (
	"net/http"

	"typinggame/backend/internal/model"
)

func (a *API) listSnippets(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	lang, diff := q.Get("lang"), q.Get("difficulty")
	if lang != "" && !model.ValidLanguage(lang) {
		writeError(w, http.StatusBadRequest, "invalid lang")
		return
	}
	if diff != "" && !model.ValidDifficulty(diff) {
		writeError(w, http.StatusBadRequest, "invalid difficulty")
		return
	}
	snippets, err := a.db.ListSnippets(r.Context(), lang, diff)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "query failed")
		return
	}
	if snippets == nil {
		snippets = []model.Snippet{}
	}
	writeJSON(w, http.StatusOK, snippets)
}
