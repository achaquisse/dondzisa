package httpapi

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"omniscience/domain"
	"strings"
)

func readJSON(r *http.Request, out any) error {
	if content := r.Header.Get("Content-Type"); !strings.HasPrefix(content, "application/json") && !(r.Method == http.MethodPatch && strings.HasPrefix(content, "application/merge-patch+json")) {
		return domain.Errorf(domain.EINVALID, "Content-Type must be application/json.")
	}
	decoder := json.NewDecoder(http.MaxBytesReader(nil, r.Body, 2<<20))
	if err := decoder.Decode(out); err != nil {
		return domain.Errorf(domain.EINVALID, "Invalid JSON request body.")
	}
	var extra any
	if err := decoder.Decode(&extra); !errors.Is(err, io.EOF) {
		return domain.Errorf(domain.EINVALID, "The request body must contain one JSON object.")
	}
	return nil
}

func merge(base, patch map[string]any) map[string]any {
	for name, value := range patch {
		if value == nil {
			delete(base, name)
		} else if object, ok := value.(map[string]any); ok {
			current, _ := base[name].(map[string]any)
			if current == nil {
				current = map[string]any{}
			}
			base[name] = merge(current, object)
		} else {
			base[name] = value
		}
	}
	return base
}

func bodyItem[T any](r *http.Request, id, centreID string, current *T) (*T, error) {
	var payload map[string]any
	if err := readJSON(r, &payload); err != nil {
		return nil, err
	}
	if payload == nil {
		return nil, domain.Errorf(domain.EINVALID, "The request body must be a JSON object.")
	}
	if value, ok := payload["id"]; ok && id != "" && value != id {
		return nil, domain.Errorf(domain.EINVALID, "The id in the request body must match the path.")
	}
	if r.Method == http.MethodPatch {
		original, err := json.Marshal(current)
		if err != nil {
			return nil, err
		}
		var base map[string]any
		if err := json.Unmarshal(original, &base); err != nil {
			return nil, err
		}
		payload = merge(base, payload)
	}
	if id != "" {
		payload["id"] = id
	}
	if centreID != domain.Organisation {
		payload["centre_id"] = centreID
	}
	encoded, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}
	value := new(T)
	if err := json.Unmarshal(encoded, value); err != nil {
		return nil, domain.Errorf(domain.EINVALID, "Invalid item properties.")
	}
	return value, nil
}
