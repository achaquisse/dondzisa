package httpapi

import (
	"net/http"

	"omniscience/application/insight"
	"omniscience/domain"
)

func (s *Server) serveDerived(w http.ResponseWriter, r *http.Request, centreID string, path []string) {
	if path[0] == "document-scans" {
		problem(w, http.StatusNotImplemented, "Not Implemented", "Document scanning is not configured.", "")
		return
	}
	if s.Data == nil {
		problem(w, http.StatusInternalServerError, "Internal Server Error", "", "")
		return
	}
	data, err := s.Data.FindCentreData(r.Context(), centreID)
	if err != nil {
		writeError(w, err)
		return
	}
	index := insight.NewIndex(data, insight.NewCalendar(s.Now()))
	switch path[0] {
	case "dashboard":
		for name := range r.URL.Query() {
			if name != "teacher_name" {
				writeError(w, domain.Errorf(domain.EINVALID, "Query parameter %q is not supported.", name))
				return
			}
		}
		teacher := r.URL.Query().Get("teacher_name")
		if len(teacher) > 120 {
			writeError(w, domain.Errorf(domain.EINVALID, "teacher_name is too long."))
			return
		}
		respond(w, http.StatusOK, index.Dashboard(teacher))
	case "reports":
		if len(r.URL.Query()) != 0 {
			writeError(w, domain.Errorf(domain.EINVALID, "Query parameters are not supported."))
			return
		}
		item, ok := index.Report(path[1])
		if !ok {
			problem(w, http.StatusNotFound, "Not Found", "", "")
			return
		}
		respond(w, http.StatusOK, item)
	case "classes":
		if _, err := s.Stores.Classes.Find(r.Context(), centreID, path[1]); err != nil {
			writeError(w, err)
			return
		}
		rows, ok := index.ClassStudents(path[1])
		if !ok {
			problem(w, http.StatusNotFound, "Not Found", "", "")
			return
		}
		listView(w, r, rows, insight.ClassStudentsView())
	case "tuition-charges":
		if len(path) == 2 {
			if len(r.URL.Query()) != 0 {
				writeError(w, domain.Errorf(domain.EINVALID, "Query parameters are not supported."))
				return
			}
			item, ok := index.TuitionCharge(path[1])
			if !ok {
				problem(w, http.StatusNotFound, "Not Found", "", "")
				return
			}
			respond(w, http.StatusOK, item)
			return
		}
		listView(w, r, index.TuitionCharges(), insight.TuitionChargesView())
	}
}

func listView[T any](w http.ResponseWriter, r *http.Request, rows []T, view insight.View[T]) {
	allowed := map[string]bool{"q": true, "sort": true}
	for _, name := range view.FilterNames() {
		allowed[name] = true
	}
	offset, limit, query, err := parsePage(r, allowed)
	if err != nil {
		writeError(w, err)
		return
	}
	rows, err = view.Apply(rows, query)
	if err != nil {
		writeError(w, err)
		return
	}
	start := min(offset, len(rows))
	page(w, r, rows[start:min(start+limit, len(rows))], len(rows), offset, limit)
}
