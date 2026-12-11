package handler

import (
	"net/http"
	"strconv"

	"typinggame/backend/internal/model"
)

func (a *API) topRuns(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	lang, mode := q.Get("lang"), q.Get("mode")
	if lang != "" && !model.ValidLanguage(lang) {
		writeError(w, http.StatusBadRequest, "invalid lang")
		return
	}
	if mode != "" && !model.ValidMode(mode) {
		writeError(w, http.StatusBadRequest, "invalid mode")
		return
	}

	limit := 20
	if s := q.Get("limit"); s != "" {
		n, err := strconv.Atoi(s)
		if err != nil || n < 1 || n > 100 {
			writeError(w, http.StatusBadRequest, "limit must be 1-100")
			return
		}
		limit = n
	}

	runs, err := a.db.TopRuns(r.Context(), lang, mode, limit)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "query failed")
		return
	}
	if runs == nil {
		runs = []model.Run{}
	}
	writeJSON(w, http.StatusOK, runs)
}
