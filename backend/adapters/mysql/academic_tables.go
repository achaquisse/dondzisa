package mysql

import (
	"database/sql"
	"encoding/json"
	"omniscience/domain"
)

func studentEnrollments(db *DB) *table[domain.StudentEnrollments, *domain.StudentEnrollments] {
	return &table[domain.StudentEnrollments, *domain.StudentEnrollments]{
		db:         db,
		name:       "student_enrollments",
		collection: domain.CollectionStudentEnrollments,
		scoped:     true,
		values:     func(*domain.StudentEnrollments) []any { return nil },
		scan: func() ([]any, func(*domain.StudentEnrollments)) {
			return nil, func(*domain.StudentEnrollments) {}
		},
		children: []child[domain.StudentEnrollments]{{
			name:    "student_enrollment_entries",
			columns: []string{"class_id", "status", "status_date_label", "reason", "transferred_from_label", "transfer_date_label"},
			rows: func(s *domain.StudentEnrollments) [][]any {
				rows := make([][]any, len(s.Enrollments))
				for i, e := range s.Enrollments {
					rows[i] = []any{e.ClassID, e.Status, e.StatusDateLabel, e.Reason, e.TransferredFromLabel, e.TransferDateLabel}
				}
				return rows
			},
			reset: func(s *domain.StudentEnrollments) { s.Enrollments = []domain.Enrollment{} },
			scan: func() ([]any, func(*domain.StudentEnrollments)) {
				var e domain.Enrollment
				return []any{&e.ClassID, &e.Status, &e.StatusDateLabel, &e.Reason, &e.TransferredFromLabel, &e.TransferDateLabel},
					func(s *domain.StudentEnrollments) { s.Enrollments = append(s.Enrollments, e) }
			},
		}},
	}
}

func attendanceMarks(db *DB) *table[domain.AttendanceMark, *domain.AttendanceMark] {
	return &table[domain.AttendanceMark, *domain.AttendanceMark]{
		db:         db,
		name:       "attendance_marks",
		collection: domain.CollectionAttendanceMarks,
		scoped:     true,
		columns:    []string{"status"},
		values:     func(a *domain.AttendanceMark) []any { return []any{a.Status} },
		scan: func() ([]any, func(*domain.AttendanceMark)) {
			var a domain.AttendanceMark
			return []any{&a.Status}, func(out *domain.AttendanceMark) { *out = a }
		},
	}
}

func scoresChild[T any](name string, get func(*T) *domain.Scores) child[T] {
	return child[T]{
		name:    name,
		columns: []string{"score_key", "value"},
		rows: func(value *T) [][]any {
			scores := *get(value)
			var rows [][]any
			for _, key := range sortedKeys(scores) {
				raw := scores[key]
				if len(raw) == 0 {
					raw = json.RawMessage("null")
				}
				rows = append(rows, []any{key, string(raw)})
			}
			return rows
		},
		reset: func(value *T) { *get(value) = domain.Scores{} },
		scan: func() ([]any, func(*T)) {
			var key string
			var raw []byte
			return []any{&key, &raw}, func(value *T) {
				(*get(value))[key] = json.RawMessage(append([]byte(nil), raw...))
			}
		},
	}
}

func gradeEntries(db *DB) *table[domain.GradeEntry, *domain.GradeEntry] {
	return &table[domain.GradeEntry, *domain.GradeEntry]{
		db:         db,
		name:       "grade_entries",
		collection: domain.CollectionGradeEntries,
		scoped:     true,
		values:     func(*domain.GradeEntry) []any { return nil },
		scan: func() ([]any, func(*domain.GradeEntry)) {
			return nil, func(*domain.GradeEntry) {}
		},
		children: []child[domain.GradeEntry]{
			scoresChild("grade_entry_scores", func(g *domain.GradeEntry) *domain.Scores { return &g.Scores }),
		},
	}
}

func continuousAssessments(db *DB) *table[domain.ContinuousAssessment, *domain.ContinuousAssessment] {
	return &table[domain.ContinuousAssessment, *domain.ContinuousAssessment]{
		db:         db,
		name:       "continuous_assessments",
		collection: domain.CollectionContinuousAssessments,
		scoped:     true,
		values:     func(*domain.ContinuousAssessment) []any { return nil },
		scan: func() ([]any, func(*domain.ContinuousAssessment)) {
			return nil, func(*domain.ContinuousAssessment) {}
		},
		children: []child[domain.ContinuousAssessment]{
			scoresChild("continuous_assessment_scores", func(c *domain.ContinuousAssessment) *domain.Scores { return &c.Scores }),
		},
	}
}

func examGrades(db *DB) *table[domain.ExamGrade, *domain.ExamGrade] {
	return &table[domain.ExamGrade, *domain.ExamGrade]{
		db:         db,
		name:       "exam_grades",
		collection: domain.CollectionExamGrades,
		scoped:     true,
		columns:    []string{"grade_number", "grade_text"},
		values: func(e *domain.ExamGrade) []any {
			var number, text any
			if e.Grade.Number != nil {
				number = *e.Grade.Number
			}
			if e.Grade.Text != nil {
				text = *e.Grade.Text
			}
			return []any{number, text}
		},
		scan: func() ([]any, func(*domain.ExamGrade)) {
			var number sql.NullFloat64
			var text sql.NullString
			return []any{&number, &text}, func(out *domain.ExamGrade) {
				if number.Valid {
					value := number.Float64
					out.Grade.Number = &value
				}
				if text.Valid {
					value := text.String
					out.Grade.Text = &value
				}
			}
		},
	}
}
