package insight

import (
	"context"
	"encoding/json"
	"errors"
	"testing"

	"omniscience/domain"
)

type historyStore[T any] struct {
	domain.Store[T]
	items []*T
	find  *T
	err   error
}

func (s historyStore[T]) List(_ context.Context, centreID string, _ domain.Range) ([]*T, int, error) {
	if centreID != "alpha" {
		return nil, 0, domain.Errorf(domain.ENOTFOUND, "Centre not found")
	}
	return s.items, len(s.items), s.err
}

func (s historyStore[T]) Find(_ context.Context, centreID, id string) (*T, error) {
	if s.err != nil {
		return nil, s.err
	}
	if centreID != "alpha" || id != "s1" || s.find == nil {
		return nil, domain.Errorf(domain.ENOTFOUND, "Not found")
	}
	return s.find, nil
}

func historyStores() *domain.Stores {
	return &domain.Stores{
		Classes: historyStore[domain.Class]{items: []*domain.Class{
			{ID: "t1", Name: "English A1", CourseID: "c1", StartDate: "2025-09-01", EndDate: "2026-01-31"},
			{ID: "t2", Name: "English A2", CourseID: "c1", StartDate: "2026-02-01"},
			{ID: "t3", Name: "French"},
		}},
		Courses:               historyStore[domain.Course]{items: []*domain.Course{{ID: "c1", Name: "English"}}},
		StudentEnrollments:    historyStore[domain.StudentEnrollments]{},
		GradeEntries:          historyStore[domain.GradeEntry]{},
		ContinuousAssessments: historyStore[domain.ContinuousAssessment]{},
		ExamGrades:            historyStore[domain.ExamGrade]{},
	}
}

func TestAcademicHistoryUsesPersistedEnrollmentAndGrades(t *testing.T) {
	stores := historyStores()
	stores.StudentEnrollments = historyStore[domain.StudentEnrollments]{find: &domain.StudentEnrollments{ID: "s1", Enrollments: []domain.Enrollment{{ClassID: "t1", Status: domain.EnrollmentDropped, StatusDateLabel: "2026-01-31"}}}}
	stores.GradeEntries = historyStore[domain.GradeEntry]{items: []*domain.GradeEntry{
		{ID: "t1s1", Scores: domain.Scores{"t1": json.RawMessage(`12`), "t2": json.RawMessage(`"14,5"`), "tr": json.RawMessage(`[13]`), "ex": json.RawMessage(`15`)}},
		{ID: "t3s2", Scores: domain.Scores{"ex": json.RawMessage(`20`)}},
	}}
	rows, err := AcademicHistory(context.Background(), stores, "alpha", &domain.Student{ID: "s1", ClassIDs: []string{"t2", "deleted"}})
	if err != nil || len(rows) != 3 {
		t.Fatalf("rows=%+v error=%v", rows, err)
	}
	if rows[0].ClassID != "t2" || rows[0].Enrollment != nil || rows[0].FinalAverage != nil || rows[0].Passed != nil {
		t.Fatalf("missing data fabricated: %+v", rows[0])
	}
	row := rows[1]
	if row.ClassID != "t1" || row.Enrollment.Status != domain.EnrollmentDropped || *row.CourseName != "English" || *row.Average != 13.2 || *row.FinalAverage != 14.3 || !*row.Passed {
		t.Fatalf("persisted result: %+v", row)
	}
	if rows[2].ClassID != "deleted" || rows[2].ClassName != nil || rows[2].StartDate != nil || rows[2].Passed != nil {
		t.Fatalf("deleted class fabricated: %+v", rows[2])
	}
}

func TestAcademicHistoryContinuousAssessmentsAndExamUseProfileKeys(t *testing.T) {
	stores := historyStores()
	stores.ContinuousAssessments = historyStore[domain.ContinuousAssessment]{items: []*domain.ContinuousAssessment{{ID: "s1t1", Scores: domain.Scores{
		"teste": json.RawMessage(`["12", "14"]`), "oral": json.RawMessage(`["10", ""]`), "tpc": json.RawMessage(`[13]`),
	}}}}
	exam := 15.0
	stores.ExamGrades = historyStore[domain.ExamGrade]{items: []*domain.ExamGrade{{ID: "s1t1", Grade: domain.Grade{Number: &exam}}}}
	rows, err := AcademicHistory(context.Background(), stores, "alpha", &domain.Student{ID: "s1"})
	if err != nil || len(rows) != 1 || *rows[0].Average != 12 || *rows[0].FinalAverage != 13.8 || !*rows[0].Passed || *rows[0].ExamGrade.Number != 15 {
		t.Fatalf("rows=%+v error=%v", rows, err)
	}
	if rows[0].Enrollment != nil {
		t.Fatal("invented an enrollment for persisted grades")
	}
}

func TestAcademicHistoryIncludesGradesForDeletedClasses(t *testing.T) {
	stores := historyStores()
	stores.GradeEntries = historyStore[domain.GradeEntry]{items: []*domain.GradeEntry{
		{ID: "deleteds1", Scores: domain.Scores{"t1": json.RawMessage(`12`), "t2": json.RawMessage(`14`), "tr": json.RawMessage(`13`), "ex": json.RawMessage(`15`)}},
		{ID: "t3s2", Scores: domain.Scores{"ex": json.RawMessage(`20`)}},
	}}
	rows, err := AcademicHistory(context.Background(), stores, "alpha", &domain.Student{ID: "s1"})
	if err != nil || len(rows) != 1 {
		t.Fatalf("rows=%+v error=%v", rows, err)
	}
	row := rows[0]
	if row.ClassID != "deleted" || row.ClassName != nil || row.Average == nil || *row.Average != 13 || row.FinalAverage == nil || *row.FinalAverage != 14.2 || row.Passed == nil || !*row.Passed {
		t.Fatalf("deleted class grades: %+v", row)
	}
}

func TestAcademicHistoryIncludesAssessmentsForDeletedClasses(t *testing.T) {
	stores := historyStores()
	stores.ContinuousAssessments = historyStore[domain.ContinuousAssessment]{items: []*domain.ContinuousAssessment{{ID: "s1deleted", Scores: domain.Scores{
		"teste": json.RawMessage(`[12]`), "oral": json.RawMessage(`[14]`), "tpc": json.RawMessage(`[13]`),
	}}}}
	exam := 15.0
	stores.ExamGrades = historyStore[domain.ExamGrade]{items: []*domain.ExamGrade{{ID: "s1deleted", Grade: domain.Grade{Number: &exam}}}}
	rows, err := AcademicHistory(context.Background(), stores, "alpha", &domain.Student{ID: "s1"})
	if err != nil || len(rows) != 1 {
		t.Fatalf("rows=%+v error=%v", rows, err)
	}
	row := rows[0]
	if row.ClassID != "deleted" || row.ClassName != nil || row.FinalAverage == nil || *row.FinalAverage != 14.2 {
		t.Fatalf("deleted class assessments: %+v", row)
	}
}

func TestAcademicResultKeepsPersistedCategories(t *testing.T) {
	row := domain.AcademicHistoryEntry{
		Scores:               domain.Scores{"t1": json.RawMessage(`18`), "tr": json.RawMessage(`12`), "ex": json.RawMessage(`15`)},
		ContinuousAssessment: domain.Scores{"teste": json.RawMessage(`[5]`), "oral": json.RawMessage(`[9]`), "tpc": json.RawMessage(`[4]`)},
	}
	applyAcademicResult(&row)
	if row.Average == nil || *row.Average != 13 || row.FinalAverage == nil || *row.FinalAverage != 14.2 || row.Passed == nil || !*row.Passed {
		t.Fatalf("persisted categories replaced: %+v", row)
	}
}

func TestAcademicResultMissingAndInvalidData(t *testing.T) {
	for _, test := range []struct {
		name   string
		scores domain.Scores
		final  bool
		passed bool
	}{
		{"empty", domain.Scores{}, false, false},
		{"missing coursework", domain.Scores{"ex": json.RawMessage(`15`)}, false, false},
		{"missing exam", domain.Scores{"t1": json.RawMessage(`10`), "t2": json.RawMessage(`10`), "tr": json.RawMessage(`10`)}, false, false},
		{"invalid string", domain.Scores{"t1": json.RawMessage(`"12garbage"`), "t2": json.RawMessage(`10`), "tr": json.RawMessage(`10`), "ex": json.RawMessage(`10`)}, false, false},
		{"out of range", domain.Scores{"t1": json.RawMessage(`30`), "t2": json.RawMessage(`10`), "tr": json.RawMessage(`10`), "ex": json.RawMessage(`10`)}, false, false},
		{"zero is real", domain.Scores{"t1": json.RawMessage(`0`), "t2": json.RawMessage(`0`), "tr": json.RawMessage(`0`), "ex": json.RawMessage(`0`)}, true, false},
		{"threshold", domain.Scores{"t1": json.RawMessage(`10`), "t2": json.RawMessage(`10`), "tr": json.RawMessage(`10`), "ex": json.RawMessage(`10`)}, true, true},
		{"rounded below threshold", domain.Scores{"t1": json.RawMessage(`9.99`), "t2": json.RawMessage(`9.99`), "tr": json.RawMessage(`9.99`), "ex": json.RawMessage(`9.99`)}, true, false},
	} {
		t.Run(test.name, func(t *testing.T) {
			row := domain.AcademicHistoryEntry{Scores: test.scores}
			applyAcademicResult(&row)
			if (row.FinalAverage != nil) != test.final || (row.Passed != nil) != test.final || row.Passed != nil && *row.Passed != test.passed {
				t.Fatalf("result: %+v", row)
			}
		})
	}
}

func TestAcademicHistoryEmptyAndErrors(t *testing.T) {
	stores := historyStores()
	rows, err := AcademicHistory(context.Background(), stores, "alpha", &domain.Student{ID: "s1"})
	if err != nil || rows == nil || len(rows) != 0 {
		t.Fatalf("rows=%+v err=%v", rows, err)
	}
	failure := errors.New("database unavailable")
	stores.StudentEnrollments = historyStore[domain.StudentEnrollments]{err: failure}
	if _, err := AcademicHistory(context.Background(), stores, "alpha", &domain.Student{ID: "s1"}); !errors.Is(err, failure) {
		t.Fatalf("suppressed storage failure: %v", err)
	}
}
