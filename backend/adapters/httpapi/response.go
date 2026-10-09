package httpapi

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"

	"omniscience/domain"
)

func respond(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func problem(w http.ResponseWriter, status int, title, detail, kind string) {
	problemWithCause(w, status, title, detail, kind, nil)
}

func problemWithCause(w http.ResponseWriter, status int, title, detail, kind string, cause error) {
	if status >= 500 {
		root := cause
		for root != nil && errors.Unwrap(root) != nil {
			root = errors.Unwrap(root)
		}
		if cause != nil {
			slog.Error("api server error", "status", status, "title", title, "detail", detail, "error", cause, "root_cause", root, "flow_id", w.Header().Get("X-Flow-ID"))
		} else {
			slog.Error("api server error", "status", status, "title", title, "detail", detail, "flow_id", w.Header().Get("X-Flow-ID"))
		}
	}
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
	problemWithCause(w, status, title, detail, "", err)
}

func methodNotAllowed(w http.ResponseWriter, allow string) {
	w.Header().Set("Allow", allow)
	problem(w, http.StatusMethodNotAllowed, "Method Not Allowed", "", "")
}
