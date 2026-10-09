package mysql

import (
	"database/sql"
	"omniscience/domain"
)

func courses(db *DB) *table[domain.Course, *domain.Course] {
	return &table[domain.Course, *domain.Course]{
		db:         db,
		name:       "courses",
		collection: domain.CollectionCourses,
		scoped:     true,
		columns:    []string{"name", "price_amount", "price_currency", "price_unit_label", "duration_label", "levels_label", "icon"},
		values: func(c *domain.Course) []any {
			amount, currency := moneyValues(c.Price)
			return []any{c.Name, amount, currency, c.PriceUnitLabel, c.DurationLabel, c.LevelsLabel, c.Icon}
		},
		scan: func() ([]any, func(*domain.Course)) {
			var c domain.Course
			var price moneyScanner
			dests := append([]any{&c.Name}, price.dests()...)
			dests = append(dests, &c.PriceUnitLabel, &c.DurationLabel, &c.LevelsLabel, &c.Icon)
			return dests, func(out *domain.Course) {
				c.Price = price.money()
				*out = c
			}
		},
	}
}

func rooms(db *DB) *table[domain.Room, *domain.Room] {
	return &table[domain.Room, *domain.Room]{
		db:         db,
		name:       "rooms",
		collection: domain.CollectionRooms,
		scoped:     true,
		columns:    []string{"name", "capacity"},
		values:     func(r *domain.Room) []any { return []any{r.Name, nullInt(r.Capacity)} },
		scan: func() ([]any, func(*domain.Room)) {
			var r domain.Room
			var capacity sql.NullInt64
			return []any{&r.Name, &capacity}, func(out *domain.Room) {
				r.Capacity = fromNullInt(capacity)
				*out = r
			}
		},
	}
}

func classes(db *DB) *table[domain.Class, *domain.Class] {
	return &table[domain.Class, *domain.Class]{
		db:         db,
		name:       "classes",
		collection: domain.CollectionClasses,
		scoped:     true,
		columns: []string{"name", "course_id", "archived", "start_date", "end_date", "time_slot_label", "weekdays_label",
			"teacher_name", "teacher_id", "room", "capacity", "enrolled_count", "start_label", "end_label"},
		values: func(c *domain.Class) []any {
			return []any{c.Name, c.CourseID, c.Archived, nullString(c.StartDate), nullString(c.EndDate), c.TimeSlotLabel,
				c.WeekdaysLabel, c.TeacherName, c.TeacherID, c.Room, nullInt(c.Capacity), nullInt(c.EnrolledCount), c.StartLabel, c.EndLabel}
		},
		scan: func() ([]any, func(*domain.Class)) {
			var c domain.Class
			var start, end sql.NullString
			var capacity, enrolled sql.NullInt64
			return []any{&c.Name, &c.CourseID, &c.Archived, &start, &end, &c.TimeSlotLabel, &c.WeekdaysLabel,
					&c.TeacherName, &c.TeacherID, &c.Room, &capacity, &enrolled, &c.StartLabel, &c.EndLabel},
				func(out *domain.Class) {
					c.StartDate = fromDate(start)
					c.EndDate = fromDate(end)
					c.Capacity = fromNullInt(capacity)
					c.EnrolledCount = fromNullInt(enrolled)
					*out = c
				}
		},
	}
}

func students(db *DB) *table[domain.Student, *domain.Student] {
	return &table[domain.Student, *domain.Student]{
		db:         db,
		name:       "students",
		collection: domain.CollectionStudents,
		scoped:     true,
		columns: []string{"name", "code", "gender", "birth_date", "phone", "email", "address",
			"identity_document_number", "status"},
		values: func(s *domain.Student) []any {
			return []any{s.Name, s.Code, s.Gender, nullStringPtr(s.BirthDate), s.Phone, s.Email, s.Address,
				s.IdentityDocumentNumber, s.Status}
		},
		scan: func() ([]any, func(*domain.Student)) {
			var s domain.Student
			var birth sql.NullString
			return []any{&s.Name, &s.Code, &s.Gender, &birth, &s.Phone, &s.Email, &s.Address,
					&s.IdentityDocumentNumber, &s.Status},
				func(out *domain.Student) {
					s.BirthDate = fromDatePtr(birth)
					*out = s
				}
		},
		children: []child[domain.Student]{{
			name:    "student_classes",
			columns: []string{"class_id"},
			rows: func(s *domain.Student) [][]any {
				rows := make([][]any, len(s.ClassIDs))
				for i, id := range s.ClassIDs {
					rows[i] = []any{id}
				}
				return rows
			},
			reset: func(s *domain.Student) { s.ClassIDs = []string{} },
			scan: func() ([]any, func(*domain.Student)) {
				var id string
				return []any{&id}, func(s *domain.Student) { s.ClassIDs = append(s.ClassIDs, id) }
			},
		}},
	}
}

func studentDocuments(db *DB) *table[domain.StudentDocuments, *domain.StudentDocuments] {
	return &table[domain.StudentDocuments, *domain.StudentDocuments]{
		db:         db,
		name:       "student_documents",
		collection: domain.CollectionStudentDocuments,
		scoped:     true,
		values:     func(*domain.StudentDocuments) []any { return nil },
		scan: func() ([]any, func(*domain.StudentDocuments)) {
			return nil, func(*domain.StudentDocuments) {}
		},
		children: []child[domain.StudentDocuments]{studentDocumentFilesChild()},
	}
}

func studentDocumentFilesChild() child[domain.StudentDocuments] {
	return child[domain.StudentDocuments]{
		name: "student_document_files",
		columns: []string{"document_id", "name", "size", "meta", "status", "document_type", "side", "captured_at", "confidence", "valid_until"},
		rows: func(value *domain.StudentDocuments) [][]any {
			rows := make([][]any, len(value.Documents))
			for i, document := range value.Documents {
				rows[i] = []any{document.ID, document.Name, document.Size, document.Meta, document.Status, document.DocumentType, document.Side, document.CapturedAt, document.Confidence, document.ValidUntil}
			}
			return rows
		},
		reset: func(value *domain.StudentDocuments) { value.Documents = []domain.Document{} },
		scan: func() ([]any, func(*domain.StudentDocuments)) {
			var document domain.Document
			var confidence sql.NullFloat64
			return []any{&document.ID, &document.Name, &document.Size, &document.Meta, &document.Status, &document.DocumentType, &document.Side, &document.CapturedAt, &confidence, &document.ValidUntil}, func(value *domain.StudentDocuments) {
				if confidence.Valid {
					document.Confidence = &confidence.Float64
				}
				value.Documents = append(value.Documents, document)
			}
		},
	}
}

func classCancellations(db *DB) *table[domain.ClassCancellation, *domain.ClassCancellation] {
	return &table[domain.ClassCancellation, *domain.ClassCancellation]{
		db:         db,
		name:       "class_cancellations",
		collection: domain.CollectionClassCancellations,
		scoped:     true,
		columns:    []string{"cancelled"},
		values:     func(c *domain.ClassCancellation) []any { return []any{c.Cancelled} },
		scan: func() ([]any, func(*domain.ClassCancellation)) {
			var c domain.ClassCancellation
			return []any{&c.Cancelled}, func(out *domain.ClassCancellation) { *out = c }
		},
	}
}
