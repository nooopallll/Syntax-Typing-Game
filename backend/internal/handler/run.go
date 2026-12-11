package handler

import (
	"encoding/json"
	"net/http"

	"typinggame/backend/internal/model"
	"typinggame/backend/internal/service"
)

func (a *API) createRun(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	var in service.RunInput
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	exists, err := a.db.SnippetExists(r.Context(), in.SnippetID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "db error")
		return
	}
	if err := service.ValidateRun(in, exists); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	run := model.Run{
		Nickname:       in.Nickname,
		SnippetID:      in.SnippetID,
		Language:       in.Language,
		Mode:           in.Mode,
		DurationMS:     in.DurationMS,
		CorrectChars:   in.CorrectChars,
		IncorrectChars: in.IncorrectChars,
		BackspaceCount: in.BackspaceCount,
		WPM:            in.WPM,
		Accuracy:       in.Accuracy,
	}
	if err := a.db.InsertRun(r.Context(), &run); err != nil {
		writeError(w, http.StatusInternalServerError, "insert failed")
		return
	}
	writeJSON(w, http.StatusCreated, run)
}
