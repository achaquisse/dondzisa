package domain

type Dashboard struct {
	ReferenceDate   string           `json:"reference_date"`
	Month           string           `json:"month"`
	KPIs            DashboardKPIs    `json:"kpis"`
	MonthlyTotals   []MonthlyTotal   `json:"monthly_totals"`
	TodaysClasses   []TodaysClass    `json:"todays_classes"`
	OverdueStudents []OverdueStudent `json:"overdue_students"`
	RecentPayments  []RecentPayment  `json:"recent_payments"`
	Birthdays       []Birthday       `json:"birthdays"`
	Teacher         *TeacherSummary  `json:"teacher,omitempty"`
}

type DashboardKPIs struct {
	Income              Money `json:"income"`
	PreviousIncome      Money `json:"previous_income"`
	Expenses            Money `json:"expenses"`
	Balance             Money `json:"balance"`
	Overdue             Money `json:"overdue"`
	OverdueStudentCount int   `json:"overdue_student_count"`
	ActiveStudentCount  int   `json:"active_student_count"`
	NewEnrolmentCount   int   `json:"new_enrolment_count"`
	DropoutCount        int   `json:"dropout_count"`
}

type MonthlyTotal struct {
	Month    string `json:"month"`
	Income   Money  `json:"income"`
	Expenses Money  `json:"expenses"`
}

const (
	SlotDone       = "done"
	SlotInProgress = "in_progress"
	SlotUpcoming   = "upcoming"
)

type TodaysClass struct {
	ClassID       string `json:"class_id"`
	Name          string `json:"name"`
	TimeSlotLabel string `json:"time_slot_label"`
	TeacherName   string `json:"teacher_name"`
	Room          string `json:"room"`
	EnrolledCount int    `json:"enrolled_count"`
	Status        string `json:"status"`
}

type OverdueStudent struct {
	StudentID      string   `json:"student_id"`
	Name           string   `json:"name"`
	OverdueCharges []string `json:"overdue_charges"`
	Amount         Money    `json:"amount"`
}

type RecentPayment struct {
	ChargeID         string  `json:"charge_id"`
	StudentID        string  `json:"student_id"`
	StudentName      string  `json:"student_name"`
	StudentCode      string  `json:"student_code"`
	StudentPhone     string  `json:"student_phone"`
	ClassLabel       string  `json:"class_label"`
	Description      string  `json:"description"`
	Amount           Money   `json:"amount"`
	PaymentMethod    string  `json:"payment_method"`
	Reference        string  `json:"reference"`
	PaidOn           *string `json:"paid_on"`
	PaymentDateLabel string  `json:"payment_date_label"`
	ReceiptNumber    string  `json:"receipt_number"`
	RegisteredByName string  `json:"registered_by_name"`
}

type Birthday struct {
	StudentID     string `json:"student_id"`
	Name          string `json:"name"`
	BirthDate     string `json:"birth_date"`
	Age           int    `json:"age"`
	DaysFromToday int    `json:"days_from_today"`
}

const (
	TaskGrades     = "grades"
	TaskAttendance = "attendance"
	TaskExam       = "exam"
)

type TeacherSummary struct {
	TeacherName           string        `json:"teacher_name"`
	StudentCount          int           `json:"student_count"`
	ClassCount            int           `json:"class_count"`
	CourseNames           []string      `json:"course_names"`
	AttendanceRate        *float64      `json:"attendance_rate"`
	PendingGradeCount     int           `json:"pending_grade_count"`
	PendingGradeClassName *string       `json:"pending_grade_class_name"`
	NextExamDate          *string       `json:"next_exam_date"`
	NextExamClassName     *string       `json:"next_exam_class_name"`
	TodaysClasses         []TodaysClass `json:"todays_classes"`
	Tasks                 []TeacherTask `json:"tasks"`
}

type TeacherTask struct {
	Kind         string  `json:"kind"`
	ClassID      string  `json:"class_id"`
	ClassName    string  `json:"class_name"`
	StudentCount int     `json:"student_count"`
	Date         *string `json:"date"`
}
