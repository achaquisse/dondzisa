package domain

import "context"

const (
	ChargeLate    = "late"
	ChargePending = "pending"
	ChargePaid    = "paid"
	ChargeCancel  = "cancel"
)

type TuitionCharge struct {
	ID          string `json:"id"`
	StudentID   string `json:"student_id"`
	StudentName string `json:"student_name"`
	StudentCode string `json:"student_code"`
	CourseID    string `json:"course_id,omitempty"`
	ClassLabel  string `json:"class_label"`
	Description string `json:"description"`
	Amount      Money  `json:"amount"`
	DueMonth    int    `json:"due_month"`
	DueLabel    string `json:"due_label"`
	Status      string `json:"status"`
}

func (t *TuitionCharge) ItemID() string      { return t.ID }
func (t *TuitionCharge) SetItemID(id string) { t.ID = id }

const (
	ResultAwaitingExam = "awaiting_exam"
	ResultPassed       = "passed"
	ResultFailed       = "failed"
)

type ClassStudent struct {
	ID             string   `json:"id"`
	Name           string   `json:"name"`
	Code           string   `json:"code"`
	AttendanceMark string   `json:"attendance_mark"`
	AttendanceRate int      `json:"attendance_rate"`
	AverageScore   *float64 `json:"average_score"`
	FinalScore     *float64 `json:"final_score"`
	Result         string   `json:"result"`
}

func (c *ClassStudent) ItemID() string      { return c.ID }
func (c *ClassStudent) SetItemID(id string) { c.ID = id }

type CentreData struct {
	Centre             *Centre
	Courses            []*Course
	Rooms              []*Room
	Classes            []*Class
	Students           []*Student
	Expenses           []*Expense
	StudentEnrollments []*StudentEnrollments
	AttendanceMarks    []*AttendanceMark
	GradeEntries       []*GradeEntry
	PaidCharges        []*PaidCharge
	ChargeReceipts     []*ChargeReceipt
	WaivedCharges      []*WaivedCharge
	PaymentReversals   []*PaymentReversal
	ClassCancellations []*ClassCancellation
}

type CentreDataService interface {
	FindCentreData(ctx context.Context, centreID string) (*CentreData, error)
}
