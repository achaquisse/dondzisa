package domain

const (
	ReportFinancial  = "financial"
	ReportEnrolments = "enrolments"
	ReportDropouts   = "dropouts"
	ReportAcademic   = "academic"
)

var ReportIDs = []string{ReportFinancial, ReportEnrolments, ReportDropouts, ReportAcademic}

type ReportPeriod struct {
	ID         string `json:"id"`
	PeriodFrom string `json:"period_from"`
	PeriodTo   string `json:"period_to"`
}

type FinancialReport struct {
	ReportPeriod
	Income         Money             `json:"income"`
	PreviousIncome Money             `json:"previous_income"`
	Expenses       Money             `json:"expenses"`
	Result         Money             `json:"result"`
	WrittenOff     Money             `json:"written_off"`
	Invoiced       Money             `json:"invoiced"`
	Monthly        []MonthlyTotal    `json:"monthly"`
	ByCourse       []CourseIncome    `json:"by_course"`
	ByClass        []ClassCollection `json:"by_class"`
}

type CourseIncome struct {
	CourseID   string `json:"course_id"`
	CourseName string `json:"course_name"`
	Amount     Money  `json:"amount"`
}

type ClassCollection struct {
	ClassID     string   `json:"class_id"`
	ClassLabel  string   `json:"class_label"`
	Month       string   `json:"month"`
	Expected    Money    `json:"expected"`
	Paid        Money    `json:"paid"`
	Outstanding Money    `json:"outstanding"`
	PaidRate    *float64 `json:"paid_rate"`
}

type EnrolmentsReport struct {
	ReportPeriod
	NewEnrolmentCount  int                `json:"new_enrolment_count"`
	ReEnrolmentCount   int                `json:"re_enrolment_count"`
	EnrolmentFee       Money              `json:"enrolment_fee"`
	EnrolmentFeeCount  int                `json:"enrolment_fee_count"`
	EnrolmentFeeTotal  Money              `json:"enrolment_fee_total"`
	ActiveStudentCount int                `json:"active_student_count"`
	FemaleCount        int                `json:"female_count"`
	MaleCount          int                `json:"male_count"`
	Monthly            []MonthlyEnrolment `json:"monthly"`
	ByCourse           []CourseEnrolment  `json:"by_course"`
	ByClass            []ClassEnrolment   `json:"by_class"`
}

type MonthlyEnrolment struct {
	Month             string `json:"month"`
	NewEnrolmentCount int    `json:"new_enrolment_count"`
	ReEnrolmentCount  int    `json:"re_enrolment_count"`
}

type CourseEnrolment struct {
	CourseID     string `json:"course_id"`
	CourseName   string `json:"course_name"`
	StudentCount int    `json:"student_count"`
}

type ClassEnrolment struct {
	ClassID       string   `json:"class_id"`
	ClassLabel    string   `json:"class_label"`
	StudentCount  int      `json:"student_count"`
	FemaleCount   int      `json:"female_count"`
	MaleCount     int      `json:"male_count"`
	Capacity      int      `json:"capacity"`
	OccupancyRate *float64 `json:"occupancy_rate"`
}

type DropoutsReport struct {
	ReportPeriod
	DropoutCount          int              `json:"dropout_count"`
	DropoutRate           *float64         `json:"dropout_rate"`
	LostRevenue           Money            `json:"lost_revenue"`
	AverageWeeksToDropout *int             `json:"average_weeks_to_dropout"`
	AtRiskStudentCount    int              `json:"at_risk_student_count"`
	Monthly               []MonthlyDropout `json:"monthly"`
	ByReason              []DropoutReason  `json:"by_reason"`
	Entries               []DropoutEntry   `json:"entries"`
}

type MonthlyDropout struct {
	Month        string `json:"month"`
	DropoutCount int    `json:"dropout_count"`
	AtRiskCount  int    `json:"at_risk_count"`
}

type DropoutReason struct {
	Reason string `json:"reason"`
	Count  int    `json:"count"`
}

type DropoutEntry struct {
	StudentID   string  `json:"student_id"`
	StudentName string  `json:"student_name"`
	ClassID     string  `json:"class_id"`
	ClassLabel  string  `json:"class_label"`
	Date        *string `json:"date"`
	Reason      string  `json:"reason"`
	Outstanding Money   `json:"outstanding"`
}

type AcademicReport struct {
	ReportPeriod
	AttendanceRate    *float64        `json:"attendance_rate"`
	PassRate          *float64        `json:"pass_rate"`
	AverageScore      *float64        `json:"average_score"`
	UpcomingExamCount int             `json:"upcoming_exam_count"`
	ByClass           []ClassAcademic `json:"by_class"`
}

type ClassAcademic struct {
	ClassID        string   `json:"class_id"`
	ClassLabel     string   `json:"class_label"`
	StudentCount   int      `json:"student_count"`
	AttendanceRate *float64 `json:"attendance_rate"`
	PresentCount   int      `json:"present_count"`
	AssessedCount  int      `json:"assessed_count"`
	AverageScore   *float64 `json:"average_score"`
	PassedCount    int      `json:"passed_count"`
	PassRate       *float64 `json:"pass_rate"`
}
