package httpapi

import (
	"encoding/json"
	"net/http"
	"omniscience/domain"
)

func respond(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func problem(w http.ResponseWriter, status int, title, detail, kind string) {
	w.Header().Set("Content-Type", "application/problem+json")
	w.WriteHeader(status)
	body := map[string]any{"title": title, "status": status}
	if kind != "" {
		body["type"] = kind
	}
	if detail != "" {
		body["detail"] = detail
	}
	_ = json.NewEncoder(w).Encode(body)
}

func writeError(w http.ResponseWriter, err error) {
	status, title := http.StatusInternalServerError, "Internal Server Error"
	switch domain.ErrorCode(err) {
	case domain.EINVALID:
		status, title = http.StatusBadRequest, "Bad Request"
	case domain.ENOTFOUND:
		status, title = http.StatusNotFound, "Not Found"
	case domain.ECONFLICT:
		status, title = http.StatusConflict, "Conflict"
	case domain.EFORBIDDEN:
		status, title = http.StatusForbidden, "Forbidden"
	case domain.EUNAUTHORIZED:
		status, title = http.StatusUnauthorized, "Unauthorized"
	case domain.EUNREADABLE:
		status, title = http.StatusUnprocessableEntity, "Unprocessable Entity"
	}
	detail := ""
	if status < 500 {
		detail = domain.ErrorMessage(err)
	}
	problem(w, status, title, detail, "")
}

func methodNotAllowed(w http.ResponseWriter, allow string) {
	w.Header().Set("Allow", allow)
	problem(w, http.StatusMethodNotAllowed, "Method Not Allowed", "", "")
}
