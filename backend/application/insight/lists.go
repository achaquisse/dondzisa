package insight

import (
	"slices"
	"strconv"
	"strings"

	"omniscience/domain"
)

var classStatusRank = map[string]float64{ClassActive: 0, ClassSoon: 0, ClassDone: 1, ClassCancelled: 2}

var expenseStatusRank = map[string]float64{
	domain.ExpenseOverdue:  0,
	domain.ExpenseDue:      1,
	domain.ExpenseExpected: 2,
	domain.ExpensePaid:     3,
	domain.ExpenseCancel:   4,
}

var chargeStatusRank = map[string]float64{
	domain.ChargeLate:    0,
	domain.ChargePending: 1,
	domain.ChargePaid:    2,
	domain.ChargeCancel:  3,
}

var resultRank = map[string]float64{
	domain.ResultAwaitingExam: 0,
	domain.ResultPassed:       1,
	domain.ResultFailed:       2,
}

const attendanceMarkRank = "PFJA"

const unknownRank = 9

var expenseCategoryLabels = map[string]string{
	"ren":  "Renda e instalações",
	"sal":  "Salários",
	"com":  "Comissões de professores",
	"ene":  "Electricidade e água",
	"net":  "Internet e telefone",
	"sw":   "Software e subscrições",
	"did":  "Material didáctico",
	"cons": "Consumíveis de escritório",
	"eq":   "Equipamento",
	"man":  "Manutenção e obras",
	"mkt":  "Marketing e publicidade",
	"tra":  "Transporte",
	"imp":  "Impostos e taxas",
	"lim":  "Limpeza e segurança",
	"ban":  "Encargos bancários",
	"out":  "Outros",
}

var auditActionLabels = map[string]string{
	domain.ActionCreate: "Criação",
	domain.ActionUpdate: "Alteração",
	domain.ActionDelete: "Remoção",
	domain.ActionCancel: "Anulação",
	domain.ActionPay:    "Pagamento",
	domain.ActionLogin:  "Sessão",
	domain.ActionExport: "Exportação",
	domain.ActionPerm:   "Acessos",
}

func rank(ranks map[string]float64, key string) float64 {
	if r, ok := ranks[key]; ok {
		return r
	}
	return unknownRank
}

func labelOf(labels map[string]string, key string) string {
	if label, ok := labels[key]; ok {
		return label
	}
	return key
}

func ClassesView(ix *Index) View[*domain.Class] {
	return View[*domain.Class]{
		Filters: map[string]Filter[*domain.Class]{
			"status": func(c *domain.Class, values []string) bool {
				status := ix.ClassStatus(c)
				return slices.ContainsFunc(values, func(wanted string) bool {
					switch wanted {
					case ClassActive:
						return classStatusRank[status] == 0
					case "cancelled":
						return status == ClassCancelled
					default:
						return status == wanted
					}
				})
			},
			"period_from": func(c *domain.Class, values []string) bool {
				return c.EndDate >= first(values)+"-01-01"
			},
			"period_to": func(c *domain.Class, values []string) bool {
				return c.StartDate <= first(values)+"-12-31"
			},
			"course_id":    func(c *domain.Class, values []string) bool { return oneOf(c.CourseID, values) },
			"teacher_name": func(c *domain.Class, values []string) bool { return oneOf(c.TeacherName, values) },
			"teacher_id":   func(c *domain.Class, values []string) bool { return oneOf(c.TeacherID, values) },
		},
		Search: func(c *domain.Class) string { return c.Name + " " + c.TeacherName },
		Sorts: map[string]func(*domain.Class) any{
			"name":         func(c *domain.Class) any { return c.Name },
			"time_slot":    func(c *domain.Class) any { return c.TimeSlotLabel },
			"teacher_name": func(c *domain.Class) any { return c.TeacherName },
			"start_date":   func(c *domain.Class) any { return c.StartDate },
			"occupancy":    func(c *domain.Class) any { return occupancy(c) },
			"status":       func(c *domain.Class) any { return rank(classStatusRank, ix.ClassStatus(c)) },
		},
		DefaultSort: sortKeys("+status", "-start_date"),
	}
}

func occupancy(c *domain.Class) float64 {
	if c.Capacity == nil || *c.Capacity == 0 || c.EnrolledCount == nil {
		return 0
	}
	return float64(*c.EnrolledCount) / float64(*c.Capacity)
}

func StudentsView(ix *Index, q Query) View[*domain.Student] {
	classFilter := q.Filters["class_id"]
	return View[*domain.Student]{
		Filters: map[string]Filter[*domain.Student]{
			"class_id": func(s *domain.Student, values []string) bool {
				return slices.ContainsFunc(s.ClassIDs, func(id string) bool { return oneOf(id, values) })
			},
			"status":          func(s *domain.Student, values []string) bool { return oneOf(s.Status, values) },
			"enrollment_year": func(s *domain.Student, values []string) bool { return oneOf(ix.EnrollmentYear(s), values) },
		},
		Search: func(s *domain.Student) string { return s.Name + s.Code + s.IdentityDocumentNumber },
		Sorts: map[string]func(*domain.Student) any{
			"name": func(s *domain.Student) any { return s.Name },
			"class": func(s *domain.Student) any {
				var labels []string
				for _, id := range s.ClassIDs {
					if classFilter != nil && !oneOf(id, classFilter) {
						continue
					}
					label := ""
					if c, ok := ix.Class(id); ok {
						label = ClassLabel(c)
					}
					labels = append(labels, label)
				}
				return strings.Join(labels, ", ")
			},
			"phone":  func(s *domain.Student) any { return s.Phone },
			"status": func(s *domain.Student) any { return ix.StudentStatus(s) },
		},
		DefaultSort: sortKeys("+name"),
	}
}

func ExpenseStatus(e *domain.Expense, cal Calendar) string {
	if e.Status == domain.ExpenseDue && e.DueDate != nil && *e.DueDate < cal.TodayString() {
		return domain.ExpenseOverdue
	}
	return e.Status
}

func expenseReferenceDate(e *domain.Expense) string {
	if e.PaidDate != nil && *e.PaidDate != "" {
		return *e.PaidDate
	}
	if e.DueDate != nil {
		return *e.DueDate
	}
	return ""
}

func amountFilter(compare func(amount, limit float64) bool) Filter[*domain.Expense] {
	return func(e *domain.Expense, values []string) bool {
		limit, err := strconv.ParseFloat(first(values), 64)
		return err == nil && e.Amount != nil && compare(e.Amount.Amount, limit)
	}
}

func ExpensesView(cal Calendar) View[*domain.Expense] {
	dueDate := func(e *domain.Expense) (string, bool) {
		if e.DueDate == nil {
			return "", false
		}
		return *e.DueDate, true
	}
	return View[*domain.Expense]{
		Filters: map[string]Filter[*domain.Expense]{
			"category":       func(e *domain.Expense, values []string) bool { return oneOf(e.Category, values) },
			"payment_method": func(e *domain.Expense, values []string) bool { return oneOf(e.PaymentMethod, values) },
			"recurring_expense_id": func(e *domain.Expense, values []string) bool {
				return e.RecurringExpenseID != nil && oneOf(*e.RecurringExpenseID, values)
			},
			"status": func(e *domain.Expense, values []string) bool {
				return slices.ContainsFunc(values, func(wanted string) bool {
					if wanted == domain.ExpenseDue {
						return e.Status == domain.ExpenseDue
					}
					return ExpenseStatus(e, cal) == wanted
				})
			},
			"reference_date_from": func(e *domain.Expense, values []string) bool {
				ref := expenseReferenceDate(e)
				return ref != "" && ref >= first(values)
			},
			"reference_date_to": func(e *domain.Expense, values []string) bool {
				ref := expenseReferenceDate(e)
				return ref != "" && ref <= first(values)
			},
			"due_date_from": func(e *domain.Expense, values []string) bool {
				due, ok := dueDate(e)
				return ok && due >= first(values)
			},
			"due_date_to": func(e *domain.Expense, values []string) bool {
				due, ok := dueDate(e)
				return ok && due <= first(values)
			},
			"amount_min":    amountFilter(func(amount, limit float64) bool { return amount >= limit }),
			"amount_max":    amountFilter(func(amount, limit float64) bool { return amount <= limit }),
			"has_documents": func(e *domain.Expense, values []string) bool { return (len(e.Documents) > 0) == flag(values) },
			"recurring": func(e *domain.Expense, values []string) bool {
				return (e.RecurringExpenseID != nil && *e.RecurringExpenseID != "") == flag(values)
			},
		},
		Search: func(e *domain.Expense) string {
			return strings.Join([]string{e.Title, e.Supplier, e.Notes, e.Reference, labelOf(expenseCategoryLabels, e.Category)}, " ")
		},
		Sorts: map[string]func(*domain.Expense) any{
			"reference_date": func(e *domain.Expense) any { return expenseReferenceDate(e) },
			"paid_date": func(e *domain.Expense) any {
				if e.PaidDate == nil {
					return ""
				}
				return *e.PaidDate
			},
			"title":    func(e *domain.Expense) any { return e.Title },
			"category": func(e *domain.Expense) any { return labelOf(expenseCategoryLabels, e.Category) },
			"amount":   func(e *domain.Expense) any { return e.Amount.Value() },
			"status":   func(e *domain.Expense) any { return rank(expenseStatusRank, ExpenseStatus(e, cal)) },
		},
		DefaultSort: sortKeys("-reference_date"),
	}
}

func datePart(timestamp string) string {
	if len(timestamp) < len(domain.DateLayout) {
		return timestamp
	}
	return timestamp[:len(domain.DateLayout)]
}

func AuditEventsView() View[*domain.AuditEvent] {
	return View[*domain.AuditEvent]{
		Filters: map[string]Filter[*domain.AuditEvent]{
			"user_name":    func(e *domain.AuditEvent, values []string) bool { return oneOf(e.UserName, values) },
			"module_label": func(e *domain.AuditEvent, values []string) bool { return oneOf(e.ModuleLabel, values) },
			"action":       func(e *domain.AuditEvent, values []string) bool { return oneOf(e.Action, values) },
			"centre_id":    func(e *domain.AuditEvent, values []string) bool { return oneOf(e.CentreID, values) },
			"occurred_from": func(e *domain.AuditEvent, values []string) bool {
				return datePart(e.OccurredAt) >= first(values)
			},
			"occurred_to": func(e *domain.AuditEvent, values []string) bool {
				return datePart(e.OccurredAt) <= first(values)
			},
		},
		Search: func(e *domain.AuditEvent) string {
			return strings.Join([]string{e.Description, e.UserName, e.ValueBefore, e.ValueAfter, e.IPAddress}, " ")
		},
		Sorts: map[string]func(*domain.AuditEvent) any{
			"occurred_at":  func(e *domain.AuditEvent) any { return e.OccurredAt },
			"user_name":    func(e *domain.AuditEvent) any { return e.UserName },
			"module_label": func(e *domain.AuditEvent) any { return e.ModuleLabel },
			"action":       func(e *domain.AuditEvent) any { return labelOf(auditActionLabels, e.Action) },
		},
		DefaultSort: sortKeys("-occurred_at"),
	}
}

func SignInsView() View[*domain.SignIn] {
	return View[*domain.SignIn]{
		Filters: map[string]Filter[*domain.SignIn]{
			"user_id": func(s *domain.SignIn, values []string) bool { return oneOf(s.UserID, values) },
			"signed_in_from": func(s *domain.SignIn, values []string) bool {
				return datePart(s.SignedInAt) >= first(values)
			},
			"signed_in_to": func(s *domain.SignIn, values []string) bool {
				return datePart(s.SignedInAt) <= first(values)
			},
		},
		Search: func(s *domain.SignIn) string { return s.UserName + " " + s.Email },
		Sorts: map[string]func(*domain.SignIn) any{
			"signed_in_at":     func(s *domain.SignIn) any { return s.SignedInAt },
			"user_name":        func(s *domain.SignIn) any { return s.UserName },
			"token_expires_at": func(s *domain.SignIn) any { return s.TokenExpiresAt },
		},
		DefaultSort: sortKeys("-signed_in_at"),
		TieBreak:    sortKeys("-signed_in_at"),
	}
}

func intFilter(compare func(value, limit int) bool) Filter[*domain.TuitionCharge] {
	return func(t *domain.TuitionCharge, values []string) bool {
		limit, err := strconv.Atoi(first(values))
		return err == nil && compare(t.DueMonth, limit)
	}
}

func TuitionChargesView() View[*domain.TuitionCharge] {
	return View[*domain.TuitionCharge]{
		Filters: map[string]Filter[*domain.TuitionCharge]{
			"due_month_from": intFilter(func(value, limit int) bool { return value >= limit }),
			"due_month_to":   intFilter(func(value, limit int) bool { return value <= limit }),
			"course_id":      func(t *domain.TuitionCharge, values []string) bool { return oneOf(t.CourseID, values) },
			"status":         func(t *domain.TuitionCharge, values []string) bool { return oneOf(t.Status, values) },
			"student_id":     func(t *domain.TuitionCharge, values []string) bool { return oneOf(t.StudentID, values) },
		},
		Search: func(t *domain.TuitionCharge) string {
			return t.StudentName + "\n" + t.StudentCode + "\n" + t.Description
		},
		Sorts: map[string]func(*domain.TuitionCharge) any{
			"due_month":    func(t *domain.TuitionCharge) any { return t.DueMonth },
			"student_name": func(t *domain.TuitionCharge) any { return t.StudentName },
			"amount":       func(t *domain.TuitionCharge) any { return t.Amount.Amount },
			"status":       func(t *domain.TuitionCharge) any { return rank(chargeStatusRank, t.Status) },
		},
		DefaultSort: sortKeys("+due_month"),
		TieBreak:    sortKeys("+student_name"),
	}
}

func ClassStudentsView() View[*domain.ClassStudent] {
	return View[*domain.ClassStudent]{
		Filters: map[string]Filter[*domain.ClassStudent]{
			"attendance_mark": func(c *domain.ClassStudent, values []string) bool { return oneOf(c.AttendanceMark, values) },
			"result":          func(c *domain.ClassStudent, values []string) bool { return oneOf(c.Result, values) },
		},
		Search: func(c *domain.ClassStudent) string { return c.Name + " " + c.Code },
		Sorts: map[string]func(*domain.ClassStudent) any{
			"name":            func(c *domain.ClassStudent) any { return c.Name },
			"attendance_rate": func(c *domain.ClassStudent) any { return c.AttendanceRate },
			"attendance_mark": func(c *domain.ClassStudent) any {
				return float64(strings.Index(attendanceMarkRank, c.AttendanceMark))
			},
			"average_score": func(c *domain.ClassStudent) any { return scoreSortKey(c.AverageScore) },
			"final_score":   func(c *domain.ClassStudent) any { return scoreSortKey(c.FinalScore) },
			"result":        func(c *domain.ClassStudent) any { return rank(resultRank, c.Result) },
		},
		DefaultSort: sortKeys("+name"),
	}
}
