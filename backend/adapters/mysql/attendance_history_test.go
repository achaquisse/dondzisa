package mysql

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	gormMysql "gorm.io/driver/mysql"
	"gorm.io/gorm"
	"omniscience/domain"
)

func attendanceTestDB(t *testing.T) (*DB, sqlmock.Sqlmock) {
	t.Helper()
	connection, mock, err := sqlmock.New()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = connection.Close() })
	orm, err := gorm.Open(gormMysql.New(gormMysql.Config{Conn: connection, SkipInitializeWithVersion: true}), &gorm.Config{DisableAutomaticPing: true})
	if err != nil {
		t.Fatal(err)
	}
	return &DB{db: connection, orm: orm, Now: func() time.Time { return time.Date(2026, 10, 7, 23, 30, 0, 0, time.UTC) }}, mock
}

func TestAttendanceWritePersistsDateAtomically(t *testing.T) {
	for _, replace := range []bool{false, true} {
		for _, explicitDate := range []string{"", "2025-09-01"} {
			t.Run(time.DateOnly+explicitDate+map[bool]string{true: "replace", false: "create"}[replace], func(t *testing.T) {
				db, mock := attendanceTestDB(t)
				store := attendanceMarks(db)
				mark := &domain.AttendanceMark{ID: "t1s1", Status: domain.AttendanceLate, Date: explicitDate}
				date := explicitDate
				if date == "" {
					date = "2026-10-08"
				}
				mock.ExpectBegin()
				mock.ExpectQuery("SELECT c.id, s.id FROM classes.*LIMIT 2").WithArgs("alpha", "t1s1").WillReturnRows(sqlmock.NewRows([]string{"class_id", "student_id"}).AddRow("t1", "s1"))
				if replace {
					mock.ExpectQuery("SELECT id, status FROM `attendance_marks`.*FOR UPDATE").WithArgs("alpha", "t1s1").WillReturnRows(sqlmock.NewRows([]string{"id", "status"}).AddRow("t1s1", domain.AttendancePresent))
					mock.ExpectExec("UPDATE `attendance_marks`").WithArgs(domain.AttendanceLate, "alpha", "t1s1").WillReturnResult(sqlmock.NewResult(0, 1))
				} else {
					mock.ExpectExec("INSERT INTO `attendance_marks`").WithArgs("alpha", "t1s1", domain.AttendanceLate).WillReturnResult(sqlmock.NewResult(1, 1))
				}
				mock.ExpectExec("INSERT INTO attendance_history.*ON DUPLICATE KEY UPDATE").WithArgs("alpha", "s1", "t1", date, domain.AttendanceLate).WillReturnResult(sqlmock.NewResult(1, 1))
				mock.ExpectCommit()
				persist := store.Create
				if replace {
					persist = store.Replace
				}
				if err := persist(context.Background(), "alpha", mark); err != nil {
					t.Fatal(err)
				}
				if mark.ClassID != "t1" || mark.StudentID != "s1" || mark.Date != date {
					t.Fatalf("write metadata: %+v", mark)
				}
				if err := mock.ExpectationsWereMet(); err != nil {
					t.Fatal(err)
				}
			})
		}
	}
}

func TestAttendanceHistoryFailureRollsBackCurrentMark(t *testing.T) {
	db, mock := attendanceTestDB(t)
	store := attendanceMarks(db)
	mark := &domain.AttendanceMark{ID: "t1s1", Status: domain.AttendanceAbsent, ClassID: "t1", StudentID: "s1", Date: "2026-10-01"}
	failure := errors.New("history unavailable")
	mock.ExpectBegin()
	mock.ExpectQuery("SELECT c.id, s.id FROM classes").WithArgs("alpha", "t1s1", "t1", "s1").WillReturnRows(sqlmock.NewRows([]string{"class_id", "student_id"}).AddRow("t1", "s1"))
	mock.ExpectExec("INSERT INTO `attendance_marks`").WillReturnResult(sqlmock.NewResult(1, 1))
	mock.ExpectExec("INSERT INTO attendance_history").WillReturnError(failure)
	mock.ExpectRollback()
	if err := store.Create(context.Background(), "alpha", mark); !errors.Is(err, failure) {
		t.Fatalf("error=%v", err)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

func TestAttendanceValidationAndCentreIsolation(t *testing.T) {
	db, mock := attendanceTestDB(t)
	store := attendanceMarks(db)
	for _, mark := range []*domain.AttendanceMark{
		{ID: "t1s1", Status: "X"},
		{Status: domain.AttendancePresent},
		{ID: "different", Status: domain.AttendancePresent, ClassID: "t1", StudentID: "s1"},
		{ID: "t1s1", Status: domain.AttendancePresent, Date: "2026-02-30"},
		{ID: "t1s1", Status: domain.AttendancePresent, Date: "0999-01-01"},
	} {
		if err := store.Create(context.Background(), "alpha", mark); domain.ErrorCode(err) != domain.EINVALID {
			t.Errorf("invalid mark %+v: %v", mark, err)
		}
	}
	for _, test := range []struct {
		centre string
		rows   *sqlmock.Rows
		code   string
	}{
		{"beta", sqlmock.NewRows([]string{"class_id", "student_id"}), domain.ENOTFOUND},
		{"alpha", sqlmock.NewRows([]string{"class_id", "student_id"}).AddRow("t1", "s1").AddRow("t", "1s1"), domain.EINVALID},
	} {
		mock.ExpectBegin()
		mock.ExpectQuery("SELECT c.id, s.id FROM classes").WithArgs(test.centre, "t1s1").WillReturnRows(test.rows)
		mock.ExpectRollback()
		if err := store.Create(context.Background(), test.centre, &domain.AttendanceMark{ID: "t1s1", Status: domain.AttendancePresent}); domain.ErrorCode(err) != test.code {
			t.Fatalf("scoped resolution error=%v", err)
		}
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

func TestAttendanceHistoryReadsOnlyPersistedScopedDates(t *testing.T) {
	db, mock := attendanceTestDB(t)
	store := attendanceMarks(db)
	mock.ExpectQuery("SELECT class_id, student_id, date, status FROM `attendance_history`.*ORDER BY date DESC, class_id ASC").WithArgs("alpha", "s1").WillReturnRows(sqlmock.NewRows([]string{"class_id", "student_id", "date", "status"}).AddRow("t1", "s1", "2026-10-02", "F").AddRow("t1", "s1", "2026-10-01", "P"))
	items, err := store.AttendanceHistory(context.Background(), "alpha", "s1")
	if err != nil || len(items) != 2 || items[0].Date != "2026-10-02" || items[0].Status != "F" {
		t.Fatalf("items=%+v err=%v", items, err)
	}
	mock.ExpectQuery("SELECT class_id, student_id, date, status FROM `attendance_history`").WithArgs("beta", "s1").WillReturnRows(sqlmock.NewRows([]string{"class_id", "student_id", "date", "status"}))
	items, err = store.AttendanceHistory(context.Background(), "beta", "s1")
	if err != nil || items == nil || len(items) != 0 {
		t.Fatalf("empty history=%+v err=%v", items, err)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatal(err)
	}
}

func TestDatedAttendanceIntegration(t *testing.T) {
	db := testDB(t)
	stores := NewStores(db)
	ctx := context.Background()
	for _, centreID := range []string{"alpha", "beta"} {
		if err := stores.Centres.Create(ctx, "", &domain.Centre{ID: centreID}); err != nil {
			t.Fatal(err)
		}
	}
	student := &domain.Student{Name: "Ana"}
	class := &domain.Class{Name: "English"}
	if err := stores.Students.Create(ctx, "alpha", student); err != nil {
		t.Fatal(err)
	}
	if err := stores.Classes.Create(ctx, "alpha", class); err != nil {
		t.Fatal(err)
	}
	mark := &domain.AttendanceMark{ID: class.ID + student.ID, Date: "2026-10-01", Status: domain.AttendancePresent}
	if err := stores.AttendanceMarks.Create(ctx, "alpha", mark); err != nil {
		t.Fatal(err)
	}
	mark.Date, mark.Status = "2026-10-02", domain.AttendanceAbsent
	if err := stores.AttendanceMarks.Replace(ctx, "alpha", mark); err != nil {
		t.Fatal(err)
	}
	mark.Status = domain.AttendanceJustified
	if err := stores.AttendanceMarks.Replace(ctx, "alpha", mark); err != nil {
		t.Fatal(err)
	}
	service := stores.AttendanceMarks.(domain.AttendanceHistoryService)
	items, err := service.AttendanceHistory(ctx, "alpha", student.ID)
	if err != nil || len(items) != 2 || items[0].Status != domain.AttendanceJustified || items[1].Status != domain.AttendancePresent {
		t.Fatalf("history=%+v err=%v", items, err)
	}
	if err := stores.AttendanceMarks.Delete(ctx, "alpha", mark.ID); err != nil {
		t.Fatal(err)
	}
	items, err = service.AttendanceHistory(ctx, "alpha", student.ID)
	if err != nil || len(items) != 2 {
		t.Fatalf("historical facts removed: %+v err=%v", items, err)
	}
	items, err = service.AttendanceHistory(ctx, "beta", student.ID)
	if err != nil || len(items) != 0 {
		t.Fatalf("cross-centre history=%+v err=%v", items, err)
	}
	if err := stores.Students.Delete(ctx, "alpha", student.ID); err != nil {
		t.Fatal(err)
	}
	items, err = service.AttendanceHistory(ctx, "alpha", student.ID)
	if err != nil || len(items) != 0 {
		t.Fatalf("student cascade=%+v err=%v", items, err)
	}
}
