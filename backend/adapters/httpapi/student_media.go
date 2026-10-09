package httpapi

import (
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"mime"
	"net/http"

	"omniscience/domain"
)

const maxStudentMediaBytes = domain.StudentMediaMaxBytes
const maxStudentMediaPixels = domain.StudentMediaMaxPixels
const maxStudentMediaBody = int64((maxStudentMediaBytes+2)/3*4 + 1024)

func (s *Server) serveStudentMedia(w http.ResponseWriter, r *http.Request, centreID, studentID, documentID string) {
	w.Header().Set("Cache-Control", "no-store")
	if len(r.URL.Query()) != 0 {
		writeError(w, domain.Errorf(domain.EINVALID, "Query parameters are not supported."))
		return
	}
	if r.Method != http.MethodGet && r.Method != http.MethodPut && r.Method != http.MethodDelete {
		methodNotAllowed(w, "GET, PUT, DELETE")
		return
	}
	if s.Stores == nil || s.Stores.Students == nil || s.Stores.StudentMedia == nil {
		writeError(w, fmt.Errorf("student media service is not configured"))
		return
	}
	if _, err := s.Stores.Students.Find(r.Context(), centreID, studentID); err != nil {
		writeError(w, err)
		return
	}
	if documentID != "" {
		if s.Stores.StudentDocuments == nil {
			writeError(w, fmt.Errorf("student document store is not configured"))
			return
		}
		documents, err := s.Stores.StudentDocuments.Find(r.Context(), centreID, studentID)
		if err != nil {
			writeError(w, err)
			return
		}
		found := false
		for _, document := range documents.Documents {
			if document.ID == documentID {
				found = true
				break
			}
		}
		if !found {
			writeError(w, domain.Errorf(domain.ENOTFOUND, "Document not found."))
			return
		}
	}
	switch r.Method {
	case http.MethodGet:
		media, err := s.Stores.StudentMedia.Find(r.Context(), centreID, studentID, documentID)
		if err != nil {
			writeError(w, err)
			return
		}
		respond(w, http.StatusOK, media)
	case http.MethodPut:
		media, err := readStudentMedia(w, r)
		if err != nil {
			writeError(w, err)
			return
		}
		if err := s.Stores.StudentMedia.Put(r.Context(), centreID, studentID, documentID, media); err != nil {
			writeError(w, err)
			return
		}
		respond(w, http.StatusOK, media)
	case http.MethodDelete:
		if err := s.Stores.StudentMedia.Delete(r.Context(), centreID, studentID, documentID); err != nil {
			writeError(w, err)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	}
}

func readStudentMedia(w http.ResponseWriter, r *http.Request) (*domain.StudentMedia, error) {
	contentType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || contentType != "application/json" {
		return nil, domain.Errorf(domain.EINVALID, "Content-Type must be application/json.")
	}
	if r.ContentLength > maxStudentMediaBody {
		return nil, domain.Errorf(domain.EINVALID, "Student media JSON body is too large.")
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxStudentMediaBody)
	defer r.Body.Close()
	var input struct {
		Data        string `json:"data"`
		ContentType string `json:"content_type"`
	}
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil {
		return nil, domain.Errorf(domain.EINVALID, "Invalid student media JSON body.")
	}
	if err := decoder.Decode(new(any)); err != io.EOF {
		return nil, domain.Errorf(domain.EINVALID, "Student media body must contain exactly one JSON object.")
	}
	if len(input.Data) == 0 || len(input.Data) > base64.StdEncoding.EncodedLen(maxStudentMediaBytes) {
		return nil, domain.Errorf(domain.EINVALID, "Student media must contain between 1 byte and 5 MiB.")
	}
	data, err := base64.StdEncoding.Strict().DecodeString(input.Data)
	if err != nil || len(data) == 0 || len(data) > maxStudentMediaBytes {
		return nil, domain.Errorf(domain.EINVALID, "Student media must be valid base64 containing at most 5 MiB.")
	}
	media := &domain.StudentMedia{Data: data, ContentType: input.ContentType}
	if err := media.Validate(); err != nil {
		return nil, err
	}
	return media, nil
}
