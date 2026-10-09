package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"testing"

	"omniscience/domain"
)

type profileHistoryStore[T any] struct {
	domain.Store[T]
	item  *T
	items []*T
}

func (s profileHistoryStore[T]) Find(_ context.Context, centreID, id string) (*T, error) {
	if centreID != "alpha" || id != "s1" || s.item == nil {
		return nil, domain.Errorf(domain.ENOTFOUND, "Not found")
	}
	return s.item, nil
}

func (s profileHistoryStore[T]) List(_ context.Context, centreID string, _ domain.Range) ([]*T, int, error) {
	if centreID != "alpha" {
		return nil, 0, domain.Errorf(domain.ENOTFOUND, "Not found")
	}
	return s.items, len(s.items), nil
}

type profileAttendanceStore struct {
	domain.Store[domain.AttendanceMark]
	items   []domain.AttendanceHistoryEntry
	err     error
	centre  string
	student string
}

func (s *profileAttendanceStore) AttendanceHistory(_ context.Context, centreID, studentID string) ([]domain.AttendanceHistoryEntry, error) {
	s.centre, s.student = centreID, studentID
	return s.items, s.err
}

func profileHistoryServer() (*Server, *profileAttendanceStore) {
	s, _ := testServer()
	s.Stores.Students = profileHistoryStore[domain.Student]{item: &domain.Student{ID: "s1", ClassIDs: []string{"t1"}}}
	s.Stores.Classes = profileHistoryStore[domain.Class]{items: []*domain.Class{{ID: "t1", Name: "English"}}}
	s.Stores.Courses = profileHistoryStore[domain.Course]{}
	s.Stores.StudentEnrollments = profileHistoryStore[domain.StudentEnrollments]{}
	s.Stores.GradeEntries = profileHistoryStore[domain.GradeEntry]{}
	s.Stores.ContinuousAssessments = profileHistoryStore[domain.ContinuousAssessment]{}
	s.Stores.ExamGrades = profileHistoryStore[domain.ExamGrade]{}
	attendance := &profileAttendanceStore{}
	s.Stores.AttendanceMarks = attendance
	return s, attendance
}

func TestStudentHistoryEndpoints(t *testing.T) {
	s, attendance := profileHistoryServer()
	path := "/centres/alpha/students/s1/attendance-history"
	response := request(s, "GET", path, "", "valid")
	if response.Code != http.StatusOK || response.Body.String() != "[]\n" || response.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("empty attendance: %d %s", response.Code, response.Body.String())
	}
	attendance.items = []domain.AttendanceHistoryEntry{{StudentID: "s1", ClassID: "t1", Date: "2026-10-07", Status: domain.AttendanceAbsent}}
	response = request(s, "GET", path, "", "valid")
	var marks []domain.AttendanceHistoryEntry
	if response.Code != http.StatusOK || json.Unmarshal(response.Body.Bytes(), &marks) != nil || len(marks) != 1 || marks[0].Date != "2026-10-07" || attendance.centre != "alpha" || attendance.student != "s1" {
		t.Fatalf("attendance: %d %s", response.Code, response.Body.String())
	}
	response = request(s, "GET", "/centres/alpha/students/s1/academic-history", "", "valid")
	var academic []domain.AcademicHistoryEntry
	if response.Code != http.StatusOK || json.Unmarshal(response.Body.Bytes(), &academic) != nil || len(academic) != 1 || academic[0].FinalAverage != nil || academic[0].Passed != nil || academic[0].Enrollment != nil {
		t.Fatalf("academic: %d %s", response.Code, response.Body.String())
	}
	attendance.err = errors.New("database unavailable")
	response = request(s, "GET", path, "", "valid")
	if response.Code != http.StatusInternalServerError {
		t.Fatalf("storage failure hidden: %d %s", response.Code, response.Body.String())
	}
}

func TestStudentHistoryAuthorizationAndValidation(t *testing.T) {
	s, _ := profileHistoryServer()
	for _, history := range []string{"attendance-history", "academic-history"} {
		for _, test := range []struct {
			method string
			path   string
			token  string
			status int
		}{
			{"GET", "/centres/alpha/students/s1/" + history, "", http.StatusUnauthorized},
			{"GET", "/centres/alpha/students/missing/" + history, "valid", http.StatusNotFound},
			{"GET", "/centres/beta/students/s1/" + history, "valid", http.StatusNotFound},
			{"GET", "/centres/alpha/students/s1/" + history + "?fake=true", "valid", http.StatusBadRequest},
			{"PUT", "/centres/alpha/students/s1/" + history, "valid", http.StatusMethodNotAllowed},
			{"GET", "/centres/alpha/students/s1/" + history + "/extra", "valid", http.StatusNotFound},
		} {
			response := request(s, test.method, test.path, "", test.token)
			if response.Code != test.status {
				t.Errorf("%s %s: got %d want %d: %s", test.method, test.path, response.Code, test.status, response.Body.String())
			}
		}
	}
	s.Stores.Centres.(*centreStore).items["gamma"] = &domain.Centre{ID: "gamma"}
	response := request(s, "GET", "/centres/gamma/students/s1/academic-history", "", "valid")
	if response.Code != http.StatusForbidden {
		t.Fatalf("unassociated centre: %d %s", response.Code, response.Body.String())
	}
}
