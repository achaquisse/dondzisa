package mysql

import (
	"context"
	"database/sql"
	"time"

	"omniscience/domain"
)

type attendanceStore struct {
	*table[domain.AttendanceMark, *domain.AttendanceMark]
}

var _ domain.AttendanceHistoryService = (*attendanceStore)(nil)

func (s *attendanceStore) Create(ctx context.Context, centreID string, mark *domain.AttendanceMark) error {
	return s.write(ctx, centreID, mark, s.table.Create)
}

func (s *attendanceStore) Replace(ctx context.Context, centreID string, mark *domain.AttendanceMark) error {
	return s.write(ctx, centreID, mark, s.table.Replace)
}

func (s *attendanceStore) write(ctx context.Context, centreID string, mark *domain.AttendanceMark, persist func(context.Context, string, *domain.AttendanceMark) error) error {
	value := *mark
	switch value.Status {
	case domain.AttendancePresent, domain.AttendanceAbsent, domain.AttendanceLate, domain.AttendanceJustified:
	default:
		return domain.Errorf(domain.EINVALID, "status must be P, F, A or J.")
	}
	if value.ID == "" {
		return domain.Errorf(domain.EINVALID, "id is required.")
	}
	if value.ClassID != "" && value.StudentID != "" && value.ID != value.ClassID+value.StudentID {
		return domain.Errorf(domain.EINVALID, "id must be class_id followed by student_id.")
	}
	if value.Date == "" {
		value.Date = s.db.Now().In(time.FixedZone("Africa/Maputo", 2*60*60)).Format(time.DateOnly)
	}
	date, err := time.Parse(time.DateOnly, value.Date)
	if err != nil || len(value.Date) != 10 || date.Year() < 1000 {
		return domain.Errorf(domain.EINVALID, "date must be a valid YYYY-MM-DD date from year 1000 onwards.")
	}
	err = s.db.inTx(ctx, func(tx *sql.Tx) error {
		if err := s.resolve(ctx, tx, centreID, &value); err != nil {
			return err
		}
		txCtx := context.WithValue(ctx, transactionKey{}, tx)
		if err := persist(txCtx, centreID, &value); err != nil {
			return err
		}
		_, err := tx.ExecContext(ctx, `INSERT INTO attendance_history (centre_id, student_id, class_id, date, status) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status)`, centreID, value.StudentID, value.ClassID, value.Date, value.Status)
		return translate(err)
	})
	if err == nil {
		*mark = value
	}
	return err
}

func (s *attendanceStore) resolve(ctx context.Context, tx *sql.Tx, centreID string, mark *domain.AttendanceMark) error {
	query := `SELECT c.id, s.id FROM classes c JOIN students s ON s.centre_id = c.centre_id WHERE c.centre_id = ? AND CONCAT(c.id, s.id) = ?`
	args := []any{centreID, mark.ID}
	if mark.ClassID != "" {
		query += " AND c.id = ?"
		args = append(args, mark.ClassID)
	}
	if mark.StudentID != "" {
		query += " AND s.id = ?"
		args = append(args, mark.StudentID)
	}
	rows, err := tx.QueryContext(ctx, query+" LIMIT 2", args...)
	if err != nil {
		return err
	}
	defer rows.Close()
	var classID, studentID string
	count := 0
	for rows.Next() {
		if err := rows.Scan(&classID, &studentID); err != nil {
			return err
		}
		count++
	}
	if err := rows.Err(); err != nil {
		return err
	}
	if count == 0 {
		return domain.Errorf(domain.ENOTFOUND, "Attendance class and student were not found in this learning centre.")
	}
	if count != 1 {
		return domain.Errorf(domain.EINVALID, "Attendance id is ambiguous; provide class_id and student_id.")
	}
	if mark.ID != classID+studentID {
		return domain.Errorf(domain.EINVALID, "id must exactly match class_id followed by student_id.")
	}
	mark.ClassID = classID
	mark.StudentID = studentID
	return nil
}

func (s *attendanceStore) AttendanceHistory(ctx context.Context, centreID, studentID string) ([]domain.AttendanceHistoryEntry, error) {
	rows, err := s.db.model(ctx, "attendance_history").Select("class_id, student_id, date, status").Where("centre_id = ? AND student_id = ?", centreID, studentID).Order("date DESC, class_id ASC").Rows()
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	entries := []domain.AttendanceHistoryEntry{}
	for rows.Next() {
		var entry domain.AttendanceHistoryEntry
		if err := rows.Scan(&entry.ClassID, &entry.StudentID, &entry.Date, &entry.Status); err != nil {
			return nil, err
		}
		entries = append(entries, entry)
	}
	return entries, rows.Err()
}
