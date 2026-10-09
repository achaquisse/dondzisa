package httpapi

import (
	"fmt"
	"net/http"

	"omniscience/application/insight"
	"omniscience/domain"
)

func (s *Server) serveStudentHistory(w http.ResponseWriter, r *http.Request, centreID, studentID, history string) {
	if len(r.URL.Query()) != 0 {
		writeError(w, domain.Errorf(domain.EINVALID, "Query parameters are not supported."))
		return
	}
	student, err := s.Stores.Students.Find(r.Context(), centreID, studentID)
	if err != nil {
		writeError(w, err)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	if history == "attendance-history" {
		service, ok := s.Stores.AttendanceMarks.(domain.AttendanceHistoryService)
		if !ok {
			writeError(w, fmt.Errorf("attendance history service is not configured"))
			return
		}
		items, err := service.AttendanceHistory(r.Context(), centreID, studentID)
		if err != nil {
			writeError(w, err)
			return
		}
		if items == nil {
			items = []domain.AttendanceHistoryEntry{}
		}
		respond(w, http.StatusOK, items)
		return
	}
	items, err := insight.AcademicHistory(r.Context(), s.Stores, centreID, student)
	if err != nil {
		writeError(w, err)
		return
	}
	respond(w, http.StatusOK, items)
}
