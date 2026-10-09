package insight_test

import (
	"encoding/json"
	"testing"
	"time"

	"omniscience/application/insight"
	"omniscience/domain"
)

func intPtr(v int) *int       { return &v }
func strPtr(v string) *string { return &v }
func money(v float64) *domain.Money {
	m := domain.NewMoney(v)
	return &m
}

func fixture() *domain.CentreData {
	return &domain.CentreData{
		Centre: &domain.Centre{ID: "matola", Name: "Omniscience", EnrolmentFee: money(500)},
		Courses: []*domain.Course{
			{ID: "c1", Name: "Inglês", Price: money(1500)},
		},
		Classes: []*domain.Class{
			{ID: "t1", Name: "Inglês A1", CourseID: "c1", StartDate: "2026-07-01", EndDate: "2026-10-30", TimeSlotLabel: "16:00–17:30", WeekdaysLabel: "Seg · Qua", TeacherName: "Ana", Capacity: intPtr(10), EnrolledCount: intPtr(2)},
			{ID: "t2", Name: "Inglês B1", CourseID: "c1", StartDate: "2025-01-10", EndDate: "2025-06-30", TimeSlotLabel: "08:00–09:30", WeekdaysLabel: "Seg a Sex", TeacherName: "Rui", Capacity: intPtr(5), EnrolledCount: intPtr(1)},
		},
		Students: []*domain.Student{
			{ID: "s1", Name: "Zélia", Code: "OMN1301", Gender: "F", BirthDate: strPtr("2001-10-12"), ClassIDs: []string{"t1"}, Status: domain.StudentOK},
			{ID: "s2", Name: "Álvaro", Code: "OMN1302", Gender: "M", ClassIDs: []string{"t1"}, Status: domain.StudentOK},
			{ID: "s3", Name: "Bruno", Code: "OMN1200", Gender: "M", ClassIDs: []string{"t2"}, Status: domain.StudentDropped},
		},
		Expenses: []*domain.Expense{
			{ID: "x1", Title: "Renda", Category: "ren", Amount: money(2000), Status: domain.ExpensePaid, PaidDate: strPtr("2026-09-03")},
			{ID: "x2", Title: "Internet", Category: "net", Amount: money(300), Status: domain.ExpenseDue, DueDate: strPtr("2026-09-20")},
		},
		StudentEnrollments: []*domain.StudentEnrollments{
			{ID: "s2", Enrollments: []domain.Enrollment{{ClassID: "t1", Status: domain.EnrollmentActive}}},
		},
		AttendanceMarks: []*domain.AttendanceMark{{ID: "t1s2", Status: domain.AttendanceAbsent}},
		GradeEntries: []*domain.GradeEntry{
			{ID: "t1s1", Scores: domain.Scores{"t1": json.RawMessage(`12`), "t2": json.RawMessage(`"14,5"`), "tr": json.RawMessage(`[13]`), "ex": json.RawMessage(`15`)}},
			{ID: "t1s2", Scores: domain.Scores{"t1": json.RawMessage(`8`), "t2": json.RawMessage(`9`), "tr": json.RawMessage(`10`)}},
		},
		PaidCharges:    []*domain.PaidCharge{{ID: "s1-0", Paid: true}, {ID: "s1-1", Paid: true}, {ID: "s1-i", Paid: true}},
		ChargeReceipts: []*domain.ChargeReceipt{{ID: "s1-1", PaymentMethod: "M-Pesa", Reference: "9KX1", PaymentDateLabel: "03 Set 2026", ReceiptNumber: "2026/1001", RegisteredByName: "Yolanda"}},
		WaivedCharges:  []*domain.WaivedCharge{{ID: "s2-0", Reason: "Bolsa"}},
	}
}

func newIndex() *insight.Index {
	now := time.Date(2026, 10, 7, 16, 40, 0, 0, time.UTC)
	return insight.NewIndex(fixture(), insight.NewCalendar(now))
}

func TestTeachersWithSameNameHaveDistinctSummaries(t *testing.T) {
	data := fixture()
	data.Classes[0].TeacherID = "u1"
	data.Classes = append(data.Classes, &domain.Class{
		ID: "t3", Name: "Inglês A2", CourseID: "c1", StartDate: "2026-07-01", EndDate: "2026-10-30",
		WeekdaysLabel: "Seg · Qua", TeacherName: "Ana", TeacherID: "u2",
	})
	ix := insight.NewIndex(data, insight.NewCalendar(time.Date(2026, 10, 7, 16, 40, 0, 0, time.UTC)))
	for _, tc := range []struct {
		id      string
		classID string
	}{{"u1", "t1"}, {"u2", "t3"}} {
		summary := ix.Dashboard("Ana", tc.id).Teacher
		if summary == nil || summary.ClassCount != 1 || len(summary.TodaysClasses) != 1 || summary.TodaysClasses[0].ClassID != tc.classID {
			t.Fatalf("teacher %s: %+v", tc.id, summary)
		}
	}
}

func TestTuitionCharges(t *testing.T) {
	charges := newIndex().TuitionCharges()
	byID := map[string]*domain.TuitionCharge{}
	for _, c := range charges {
		byID[c.ID] = c
	}
	if len(charges) != 14 {
		t.Fatalf("got %d charges, want 14", len(charges))
	}
	tests := map[string]string{
		"s1-0": domain.ChargePaid,
		"s1-2": domain.ChargeLate,
		"s1-3": domain.ChargeLate,
		"s2-0": domain.ChargeCancel,
		"s2-1": domain.ChargeLate,
		"s3-0": domain.ChargeLate,
	}
	for id, want := range tests {
		if got := byID[id].Status; got != want {
			t.Errorf("%s: status %q, want %q", id, got, want)
		}
	}
	c := byID["s1-2"]
	if c.Description != "Propina de Setembro" || c.DueLabel != "05 Set" || c.DueMonth != 9 || c.Amount.Amount != 1500 || c.ClassLabel != "Inglês A1 · 16:00" {
		t.Errorf("unexpected charge %+v", c)
	}
	if _, ok := byID["s1-i"]; ok {
		t.Error("enrolment fee must not be listed")
	}
}

func TestTuitionChargesPendingAndDropped(t *testing.T) {
	data := fixture()
	data.Classes[0].EndDate = "2026-11-30"
	ix := insight.NewIndex(data, insight.NewCalendar(time.Date(2026, 10, 7, 0, 0, 0, 0, time.UTC)))
	charge, ok := ix.TuitionCharge("s1-4")
	if !ok || charge.Status != domain.ChargePending {
		t.Fatalf("got %+v, want pending November charge", charge)
	}
	if dropped, _ := ix.TuitionCharge("s3-5"); dropped.Status != domain.ChargeLate || dropped.DueLabel != "05 Jun" {
		t.Fatalf("got %+v, want late June charge of the dropped student", dropped)
	}
}

func TestStudentStatusAndEnrollmentYear(t *testing.T) {
	ix := newIndex()
	data := fixture()
	if got := ix.StudentStatus(data.Students[2]); got != domain.StudentDropped {
		t.Errorf("status %q, want drop", got)
	}
	if got := ix.StudentStatus(data.Students[0]); got != domain.StudentOK {
		t.Errorf("status %q, want ok", got)
	}
	if got := ix.EnrollmentYear(data.Students[0]); got != "2026" {
		t.Errorf("enrollment year %q, want 2026", got)
	}
}

func TestClassStudents(t *testing.T) {
	items, ok := newIndex().ClassStudents("t1")
	if !ok || len(items) != 2 {
		t.Fatalf("got %d items (%v), want 2", len(items), ok)
	}
	zelia, alvaro := items[0], items[1]
	if zelia.AverageScore == nil || *zelia.AverageScore != 13.2 {
		t.Errorf("average %v, want 13.2", zelia.AverageScore)
	}
	if zelia.FinalScore == nil || *zelia.FinalScore != 14.3 || zelia.Result != domain.ResultPassed {
		t.Errorf("final %v result %q", zelia.FinalScore, zelia.Result)
	}
	if alvaro.AttendanceMark != domain.AttendanceAbsent || alvaro.AttendanceRate != 0 || alvaro.Result != domain.ResultAwaitingExam {
		t.Errorf("unexpected %+v", alvaro)
	}
	if _, ok := newIndex().ClassStudents("missing"); ok {
		t.Error("missing class must not be found")
	}
}

func TestDashboard(t *testing.T) {
	d := newIndex().Dashboard("Ana")
	if d.ReferenceDate != "2026-10-07" || d.Month != "2026-09" {
		t.Fatalf("reference %s month %s", d.ReferenceDate, d.Month)
	}
	if d.KPIs.Income.Amount != 1500 || d.KPIs.Expenses.Amount != 2000 || d.KPIs.Balance.Amount != -500 {
		t.Errorf("unexpected kpis %+v", d.KPIs)
	}
	if d.KPIs.ActiveStudentCount != 2 || d.KPIs.DropoutCount != 1 || d.KPIs.NewEnrolmentCount != 2 {
		t.Errorf("unexpected student kpis %+v", d.KPIs)
	}
	if d.KPIs.OverdueStudentCount != 3 || d.KPIs.Overdue.Amount != 17500 {
		t.Errorf("unexpected overdue kpis %+v", d.KPIs)
	}
	if len(d.MonthlyTotals) != 6 || d.MonthlyTotals[0].Month != "2026-04" {
		t.Errorf("unexpected monthly totals %+v", d.MonthlyTotals)
	}
	if len(d.TodaysClasses) != 1 || d.TodaysClasses[0].Status != domain.SlotInProgress || d.TodaysClasses[0].EnrolledCount != 2 {
		t.Errorf("unexpected todays classes %+v", d.TodaysClasses)
	}
	if len(d.RecentPayments) != 1 || *d.RecentPayments[0].PaidOn != "2026-09-03" {
		t.Errorf("unexpected recent payments %+v", d.RecentPayments)
	}
	if len(d.Birthdays) != 1 || d.Birthdays[0].DaysFromToday != 5 || d.Birthdays[0].Age != 25 {
		t.Errorf("unexpected birthdays %+v", d.Birthdays)
	}
	if d.Teacher == nil || d.Teacher.StudentCount != 2 || d.Teacher.PendingGradeCount != 1 || len(d.Teacher.Tasks) != 2 {
		t.Errorf("unexpected teacher summary %+v", d.Teacher)
	}
}

func TestReports(t *testing.T) {
	ix := newIndex()
	for _, id := range domain.ReportIDs {
		if _, ok := ix.Report(id); !ok {
			t.Errorf("report %s not built", id)
		}
	}
	if _, ok := ix.Report("unknown"); ok {
		t.Error("unknown report must not be built")
	}
	financial := ix.FinancialReport()
	if financial.PeriodFrom != "2026-04" || financial.PeriodTo != "2026-09" || financial.Income.Amount != 1500 {
		t.Errorf("unexpected financial report %+v", financial)
	}
	if len(financial.ByClass) != 2 || financial.ByClass[0].Expected.Amount != 3000 || *financial.ByClass[0].PaidRate != 0 {
		t.Errorf("unexpected by class %+v", financial.ByClass)
	}
	enrolments := ix.EnrolmentsReport()
	if enrolments.NewEnrolmentCount != 2 || enrolments.ReEnrolmentCount != 1 || enrolments.EnrolmentFeeCount != 1 || enrolments.EnrolmentFeeTotal.Amount != 500 {
		t.Errorf("unexpected enrolments report %+v", enrolments)
	}
	dropouts := ix.DropoutsReport()
	if dropouts.DropoutCount != 1 || dropouts.ByReason[0].Reason != "Sem motivo" || *dropouts.DropoutRate != 33.3 {
		t.Errorf("unexpected dropouts report %+v", dropouts)
	}
	academic := ix.AcademicReport()
	if academic.ByClass[0].AssessedCount != 1 || *academic.PassRate != 100 || academic.UpcomingExamCount != 1 {
		t.Errorf("unexpected academic report %+v", academic)
	}
}
