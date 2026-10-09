package domain

import (
	"bytes"
	"encoding/json"
	"strconv"
)

const (
	EnrollmentActive    = "active"
	EnrollmentDropped   = "dropped"
	EnrollmentCancelled = "cancelled"
)

type Enrollment struct {
	ClassID              string `json:"class_id,omitempty"`
	Status               string `json:"status,omitempty"`
	StatusDateLabel      string `json:"status_date_label"`
	Reason               string `json:"reason"`
	TransferredFromLabel string `json:"transferred_from_label"`
	TransferDateLabel    string `json:"transfer_date_label"`
}

type StudentEnrollments struct {
	ID          string       `json:"id"`
	Enrollments []Enrollment `json:"enrollments"`
}

func (s *StudentEnrollments) ItemID() string      { return s.ID }
func (s *StudentEnrollments) SetItemID(id string) { s.ID = id }

const (
	AttendancePresent   = "P"
	AttendanceAbsent    = "F"
	AttendanceLate      = "A"
	AttendanceJustified = "J"
)

type AttendanceMark struct {
	ID        string `json:"id"`
	Status    string `json:"status,omitempty"`
	ClassID   string `json:"class_id,omitempty"`
	StudentID string `json:"student_id,omitempty"`
	Date      string `json:"date,omitempty"`
}

func (a *AttendanceMark) ItemID() string      { return a.ID }
func (a *AttendanceMark) SetItemID(id string) { a.ID = id }

type Scores map[string]json.RawMessage

type GradeEntry struct {
	ID     string `json:"id"`
	Scores Scores `json:"scores"`
}

func (g *GradeEntry) ItemID() string      { return g.ID }
func (g *GradeEntry) SetItemID(id string) { g.ID = id }

type ContinuousAssessment struct {
	ID     string `json:"id"`
	Scores Scores `json:"scores"`
}

func (c *ContinuousAssessment) ItemID() string      { return c.ID }
func (c *ContinuousAssessment) SetItemID(id string) { c.ID = id }

type Grade struct {
	Number *float64
	Text   *string
}

func (g Grade) MarshalJSON() ([]byte, error) {
	switch {
	case g.Number != nil:
		return json.Marshal(*g.Number)
	case g.Text != nil:
		return json.Marshal(*g.Text)
	default:
		return []byte("null"), nil
	}
}

func (g *Grade) UnmarshalJSON(data []byte) error {
	*g = Grade{}
	data = bytes.TrimSpace(data)
	switch {
	case bytes.Equal(data, []byte("null")):
		return nil
	case len(data) > 0 && data[0] == '"':
		var text string
		if err := json.Unmarshal(data, &text); err != nil {
			return err
		}
		g.Text = &text
		return nil
	default:
		number, err := strconv.ParseFloat(string(data), 64)
		if err != nil {
			return Errorf(EINVALID, "grade must be a number or a text.")
		}
		g.Number = &number
		return nil
	}
}

type ExamGrade struct {
	ID    string `json:"id"`
	Grade Grade  `json:"grade"`
}

func (e *ExamGrade) ItemID() string      { return e.ID }
func (e *ExamGrade) SetItemID(id string) { e.ID = id }

type PaidCharge struct {
	ID   string `json:"id"`
	Paid bool   `json:"paid"`
}

func (p *PaidCharge) ItemID() string      { return p.ID }
func (p *PaidCharge) SetItemID(id string) { p.ID = id }

type ChargeReceipt struct {
	ID               string `json:"id"`
	PaymentMethod    string `json:"payment_method,omitempty"`
	Reference        string `json:"reference,omitempty"`
	PaymentDateLabel string `json:"payment_date_label"`
	ReceiptNumber    string `json:"receipt_number,omitempty"`
	RegisteredByName string `json:"registered_by_name,omitempty"`
}

func (c *ChargeReceipt) ItemID() string      { return c.ID }
func (c *ChargeReceipt) SetItemID(id string) { c.ID = id }

type WaivedCharge struct {
	ID     string `json:"id"`
	Reason string `json:"reason,omitempty"`
}

func (w *WaivedCharge) ItemID() string      { return w.ID }
func (w *WaivedCharge) SetItemID(id string) { w.ID = id }

type PaymentReversal struct {
	ID     string `json:"id"`
	Reason string `json:"reason,omitempty"`
}

func (p *PaymentReversal) ItemID() string      { return p.ID }
func (p *PaymentReversal) SetItemID(id string) { p.ID = id }

type StudentDocuments struct {
	ID        string     `json:"id"`
	Documents []Document `json:"documents"`
}

func (s *StudentDocuments) ItemID() string      { return s.ID }
func (s *StudentDocuments) SetItemID(id string) { s.ID = id }

type ClassCancellation struct {
	ID        string `json:"id"`
	Cancelled bool   `json:"cancelled"`
}

func (c *ClassCancellation) ItemID() string      { return c.ID }
func (c *ClassCancellation) SetItemID(id string) { c.ID = id }

const DefaultReceiptCounter = "default"

type ReceiptCounter struct {
	ID         string `json:"id"`
	NextNumber int    `json:"next_number"`
}

func (r *ReceiptCounter) ItemID() string      { return r.ID }
func (r *ReceiptCounter) SetItemID(id string) { r.ID = id }
