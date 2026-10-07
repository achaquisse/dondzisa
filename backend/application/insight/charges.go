package insight

import (
	"fmt"
	"strings"
	"time"

	"omniscience/domain"
)

const (
	maxTuitionMonths   = 24
	tuitionDueDay      = 5
	enrolmentFeeSuffix = "-i"
	enrolmentFeeLabel  = "Anual · todos os cursos"
)

type charge struct {
	Key         string
	Description string
	Amount      float64
	DueOn       time.Time
	DueLabel    string
	Status      string
	Fee         bool
	ClassLabel  string
	Student     *domain.Student
	Class       *domain.Class
	Course      *domain.Course
	Receipt     *domain.ChargeReceipt
	PaidOn      *time.Time
}

func (c *charge) dueMonth() Month { return monthOf(c.DueOn) }

func (c *charge) courseID() string {
	if c.Course == nil {
		return ""
	}
	return c.Course.ID
}

func (ix *Index) buildCharges() []*charge {
	var charges []*charge
	for _, s := range ix.data.Students {
		charges = append(charges, ix.studentCharges(s)...)
	}
	return charges
}

func (ix *Index) studentCharges(s *domain.Student) []*charge {
	main, ok := ix.mainEnrollment(s)
	if !ok {
		return nil
	}
	class, ok := ix.classes[main.ClassID]
	if !ok {
		return nil
	}
	start, ok := parseDate(class.StartDate)
	if !ok {
		return nil
	}
	course := ix.courses[class.CourseID]
	var fee float64
	if ix.data.Centre != nil {
		fee = ix.data.Centre.EnrolmentFee.Value()
	}
	charges := []*charge{{
		Key:         s.ID + enrolmentFeeSuffix,
		Description: fmt.Sprintf("Taxa de inscrição %d", start.Year()),
		Amount:      fee,
		DueOn:       start,
		DueLabel:    dueLabel(start),
		Fee:         true,
		ClassLabel:  enrolmentFeeLabel,
	}}
	end, ok := parseDate(class.EndDate)
	if !ok {
		end = start
	}
	var price float64
	if course != nil {
		price = course.Price.Value()
	}
	label := ClassLabel(class)
	first, last := monthOf(start), monthOf(end)
	for i, m := 0, first; !last.Before(m) && i < maxTuitionMonths; i, m = i+1, m.Shift(1) {
		due := time.Date(m.Year, time.Month(m.Value), tuitionDueDay, 0, 0, 0, 0, time.UTC)
		charges = append(charges, &charge{
			Key:         fmt.Sprintf("%s-%d", s.ID, i),
			Description: "Propina de " + monthNames[m.Value-1],
			Amount:      price,
			DueOn:       due,
			DueLabel:    dueLabel(due),
			ClassLabel:  label,
		})
	}
	for _, c := range charges {
		c.Student, c.Class, c.Course = s, class, course
		c.Status = ix.chargeStatus(c, main)
		if c.Status == domain.ChargePaid {
			ix.attachReceipt(c)
		}
	}
	return charges
}

func (ix *Index) chargeStatus(c *charge, main domain.Enrollment) string {
	var status string
	switch {
	case ix.paid[c.Key]:
		return domain.ChargePaid
	case ix.waived[c.Key]:
		return domain.ChargeCancel
	case c.DueOn.Before(ix.cal.Today()):
		status = domain.ChargeLate
	default:
		status = domain.ChargePending
	}
	if !c.Fee && main.Status != domain.EnrollmentActive &&
		(main.Status == domain.EnrollmentCancelled || status == domain.ChargePending) {
		return domain.ChargeCancel
	}
	return status
}

func (ix *Index) attachReceipt(c *charge) {
	receipt, ok := ix.receipts[c.Key]
	if !ok {
		return
	}
	c.Receipt = receipt
	if paidOn, ok := dateFromLabel(receipt.PaymentDateLabel, c.DueOn.Year()); ok {
		c.PaidOn = &paidOn
	}
}

func (ix *Index) TuitionCharges() []*domain.TuitionCharge {
	var items []*domain.TuitionCharge
	for _, c := range ix.charges {
		if c.Fee {
			continue
		}
		items = append(items, &domain.TuitionCharge{
			ID:          c.Key,
			StudentID:   c.Student.ID,
			StudentName: c.Student.Name,
			StudentCode: c.Student.Code,
			CourseID:    c.courseID(),
			ClassLabel:  c.ClassLabel,
			Description: c.Description,
			Amount:      domain.NewMoney(c.Amount),
			DueMonth:    int(c.DueOn.Month()),
			DueLabel:    c.DueLabel,
			Status:      c.Status,
		})
	}
	return items
}

func (ix *Index) TuitionCharge(id string) (*domain.TuitionCharge, bool) {
	for _, item := range ix.TuitionCharges() {
		if item.ID == id {
			return item, true
		}
	}
	return nil, false
}

func (ix *Index) income(months ...Month) float64 {
	total := 0.0
	for _, c := range ix.charges {
		if c.PaidOn != nil && containsMonth(months, monthOf(*c.PaidOn)) {
			total += c.Amount
		}
	}
	return total
}

func (ix *Index) paidExpenses(months ...Month) float64 {
	total := 0.0
	for _, e := range ix.data.Expenses {
		if e.Status != domain.ExpensePaid {
			continue
		}
		if paid, ok := parseDatePtr(e.PaidDate); ok && containsMonth(months, monthOf(paid)) {
			total += e.Amount.Value()
		}
	}
	return total
}

func (ix *Index) chargesWithStatus(status string) []*charge {
	var charges []*charge
	for _, c := range ix.charges {
		if c.Status == status {
			charges = append(charges, c)
		}
	}
	return charges
}

func receiptOrder(number string) int {
	_, after, _ := strings.Cut(number, "/")
	var n int
	fmt.Sscanf(after, "%d", &n)
	return n
}
