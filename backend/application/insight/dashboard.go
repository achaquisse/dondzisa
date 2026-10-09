package insight

import (
	"cmp"
	"slices"
	"time"

	"omniscience/domain"
)

const (
	periodMonths          = 6
	dashboardListSize     = 5
	birthdayWindowBefore  = -7
	birthdayWindowAfter   = 30
	upcomingExamHorizon   = 30
	overdueChargesPerItem = 24
)

func (ix *Index) lastClosedMonth() Month { return ix.cal.Month().Shift(-1) }

func (ix *Index) period() []Month { return monthWindow(ix.lastClosedMonth(), periodMonths) }

func (ix *Index) previousPeriod() []Month {
	return monthWindow(ix.period()[0].Shift(-1), periodMonths)
}

func (ix *Index) reportPeriod(id string) domain.ReportPeriod {
	period := ix.period()
	return domain.ReportPeriod{ID: id, PeriodFrom: period[0].String(), PeriodTo: period[len(period)-1].String()}
}

func (ix *Index) activeStudents() []*domain.Student {
	var students []*domain.Student
	for _, s := range ix.data.Students {
		if ix.StudentStatus(s) != domain.StudentDropped {
			students = append(students, s)
		}
	}
	return students
}

func (ix *Index) monthlyTotals(months []Month) []domain.MonthlyTotal {
	totals := make([]domain.MonthlyTotal, len(months))
	for i, m := range months {
		totals[i] = domain.MonthlyTotal{
			Month:    m.String(),
			Income:   domain.NewMoney(ix.income(m)),
			Expenses: domain.NewMoney(ix.paidExpenses(m)),
		}
	}
	return totals
}

func (ix *Index) Dashboard(teacherName string, teacherIDs ...string) *domain.Dashboard {
	teacherID := ""
	if len(teacherIDs) > 0 {
		teacherID = teacherIDs[0]
	}
	month := ix.lastClosedMonth()
	late := ix.chargesWithStatus(domain.ChargeLate)
	lateStudents := distinctStudents(late)
	incomeNow, expensesNow := ix.income(month), ix.paidExpenses(month)
	active := ix.activeStudents()
	year := ix.cal.Today().Format("2006")
	newCount := 0
	for _, s := range ix.data.Students {
		if ix.EnrollmentYear(s) == year {
			newCount++
		}
	}
	dashboard := &domain.Dashboard{
		ReferenceDate: ix.cal.TodayString(),
		Month:         month.String(),
		KPIs: domain.DashboardKPIs{
			Income:              domain.NewMoney(incomeNow),
			PreviousIncome:      domain.NewMoney(ix.income(month.Shift(-1))),
			Expenses:            domain.NewMoney(expensesNow),
			Balance:             domain.NewMoney(incomeNow - expensesNow),
			Overdue:             domain.NewMoney(chargeTotal(late)),
			OverdueStudentCount: len(lateStudents),
			ActiveStudentCount:  len(active),
			NewEnrolmentCount:   newCount,
			DropoutCount:        len(ix.data.Students) - len(active),
		},
		MonthlyTotals:   ix.monthlyTotals(ix.period()),
		TodaysClasses:   ix.todaysClasses("", ""),
		OverdueStudents: overdueStudents(late, lateStudents),
		RecentPayments:  ix.recentPayments(),
		Birthdays:       ix.birthdays(),
	}
	if teacherName != "" || teacherID != "" {
		dashboard.Teacher = ix.teacherSummary(teacherName, teacherID)
	}
	return dashboard
}

func distinctStudents(charges []*charge) []*domain.Student {
	var students []*domain.Student
	for _, c := range charges {
		if !slices.Contains(students, c.Student) {
			students = append(students, c.Student)
		}
	}
	return students
}

func chargeTotal(charges []*charge) float64 {
	total := 0.0
	for _, c := range charges {
		total += c.Amount
	}
	return total
}

func overdueStudents(late []*charge, students []*domain.Student) []domain.OverdueStudent {
	items := []domain.OverdueStudent{}
	for _, s := range students[:min(dashboardListSize, len(students))] {
		var own []*charge
		descriptions := []string{}
		for _, c := range late {
			if c.Student == s {
				own = append(own, c)
				if len(descriptions) < overdueChargesPerItem {
					descriptions = append(descriptions, c.Description)
				}
			}
		}
		items = append(items, domain.OverdueStudent{
			StudentID:      s.ID,
			Name:           s.Name,
			OverdueCharges: descriptions,
			Amount:         domain.NewMoney(chargeTotal(own)),
		})
	}
	return items
}

func matchesTeacher(c *domain.Class, teacher, teacherID string) bool {
	if teacherID != "" {
		return c.TeacherID == teacherID
	}
	return teacher == "" || c.TeacherName == teacher
}

func (ix *Index) todaysClasses(teacher, teacherID string) []domain.TodaysClass {
	today := ix.cal.Today()
	var classes []*domain.Class
	for _, c := range ix.currentClasses() {
		if matchesTeacher(c, teacher, teacherID) && c.StartDate <= ix.cal.TodayString() && meetsOn(c.WeekdaysLabel, today) {
			classes = append(classes, c)
		}
	}
	slices.SortStableFunc(classes, func(a, b *domain.Class) int {
		return cmp.Compare(a.TimeSlotLabel, b.TimeSlotLabel)
	})
	items := []domain.TodaysClass{}
	for _, c := range classes {
		items = append(items, domain.TodaysClass{
			ClassID:       c.ID,
			Name:          c.Name,
			TimeSlotLabel: c.TimeSlotLabel,
			TeacherName:   c.TeacherName,
			Room:          c.Room,
			EnrolledCount: len(ix.enrolledIn(c)),
			Status:        slotStatus(c.TimeSlotLabel, ix.cal.Clock()),
		})
	}
	return items
}

func completeReceipt(r *domain.ChargeReceipt) bool {
	return r != nil && r.PaymentMethod != "" && r.Reference != "" && r.ReceiptNumber != "" && r.RegisteredByName != ""
}

func (ix *Index) recentPayments() []domain.RecentPayment {
	var paid []*charge
	for _, c := range ix.charges {
		if c.PaidOn != nil && completeReceipt(c.Receipt) {
			paid = append(paid, c)
		}
	}
	slices.SortStableFunc(paid, func(a, b *charge) int {
		if result := b.PaidOn.Compare(*a.PaidOn); result != 0 {
			return result
		}
		return cmp.Compare(receiptOrder(b.Receipt.ReceiptNumber), receiptOrder(a.Receipt.ReceiptNumber))
	})
	items := []domain.RecentPayment{}
	for _, c := range paid[:min(dashboardListSize, len(paid))] {
		items = append(items, domain.RecentPayment{
			ChargeID:         c.Key,
			StudentID:        c.Student.ID,
			StudentName:      c.Student.Name,
			StudentCode:      c.Student.Code,
			StudentPhone:     c.Student.Phone,
			ClassLabel:       ClassLabel(c.Class),
			Description:      c.Description,
			Amount:           domain.NewMoney(c.Amount),
			PaymentMethod:    c.Receipt.PaymentMethod,
			Reference:        c.Receipt.Reference,
			PaidOn:           ptr(formatDate(*c.PaidOn)),
			PaymentDateLabel: c.Receipt.PaymentDateLabel,
			ReceiptNumber:    c.Receipt.ReceiptNumber,
			RegisteredByName: c.Receipt.RegisteredByName,
		})
	}
	return items
}

func (ix *Index) birthdays() []domain.Birthday {
	today := ix.cal.Today()
	items := []domain.Birthday{}
	for _, s := range ix.activeStudents() {
		birth, ok := parseDatePtr(s.BirthDate)
		if !ok {
			continue
		}
		for _, year := range []int{today.Year() - 1, today.Year(), today.Year() + 1} {
			anniversary := time.Date(year, birth.Month(), birth.Day(), 0, 0, 0, 0, time.UTC)
			days := daysBetween(today, anniversary)
			if days >= birthdayWindowBefore && days <= birthdayWindowAfter {
				items = append(items, domain.Birthday{
					StudentID:     s.ID,
					Name:          s.Name,
					BirthDate:     formatDate(birth),
					Age:           year - birth.Year(),
					DaysFromToday: days,
				})
				break
			}
		}
	}
	slices.SortStableFunc(items, func(a, b domain.Birthday) int {
		if result := cmp.Compare(abs(a.DaysFromToday), abs(b.DaysFromToday)); result != 0 {
			return result
		}
		return cmp.Compare(a.DaysFromToday, b.DaysFromToday)
	})
	return items
}

func abs(v int) int {
	if v < 0 {
		return -v
	}
	return v
}

func (ix *Index) teacherSummary(teacher, teacherID string) *domain.TeacherSummary {
	var classes []*domain.Class
	for _, c := range ix.currentClasses() {
		if matchesTeacher(c, teacher, teacherID) {
			classes = append(classes, c)
		}
	}
	if teacherID != "" && len(classes) > 0 {
		teacher = classes[0].TeacherName
	}
	type pendingClass struct {
		class *domain.Class
		count int
	}
	var pending []pendingClass
	var rates []float64
	studentIDs := map[string]bool{}
	courseNames := []string{}
	for _, c := range classes {
		count := 0
		for _, s := range ix.enrolledIn(c) {
			studentIDs[s.ID] = true
			rates = append(rates, float64(ix.AttendanceRate(s)))
			if ix.gradeSummary(c.ID, s.ID).Result == domain.ResultAwaitingExam {
				count++
			}
		}
		if count > 0 {
			pending = append(pending, pendingClass{class: c, count: count})
		}
		if name := ix.courseName(c.CourseID); name != "" && !slices.Contains(courseNames, name) {
			courseNames = append(courseNames, name)
		}
	}
	slices.SortStableFunc(pending, func(a, b pendingClass) int { return cmp.Compare(b.count, a.count) })
	today := ix.cal.TodayString()
	var nextExam *domain.Class
	for _, c := range classes {
		if c.EndDate >= today && (nextExam == nil || c.EndDate < nextExam.EndDate) {
			nextExam = c
		}
	}
	todays := ix.todaysClasses(teacher, teacherID)
	tasks := []domain.TeacherTask{}
	if len(pending) > 0 {
		tasks = append(tasks, domain.TeacherTask{
			Kind:         domain.TaskGrades,
			ClassID:      pending[0].class.ID,
			ClassName:    pending[0].class.Name,
			StudentCount: pending[0].count,
		})
	}
	for _, entry := range todays {
		if !ix.hasAttendance(entry.ClassID) {
			tasks = append(tasks, domain.TeacherTask{
				Kind:         domain.TaskAttendance,
				ClassID:      entry.ClassID,
				ClassName:    entry.Name,
				StudentCount: entry.EnrolledCount,
				Date:         ptr(today),
			})
		}
	}
	summary := &domain.TeacherSummary{
		TeacherName:    teacher,
		StudentCount:   len(studentIDs),
		ClassCount:     len(classes),
		CourseNames:    courseNames,
		AttendanceRate: average(rates),
		TodaysClasses:  todays,
	}
	for _, p := range pending {
		summary.PendingGradeCount += p.count
	}
	if len(pending) > 0 {
		summary.PendingGradeClassName = ptr(pending[0].class.Name)
	}
	if nextExam != nil {
		summary.NextExamDate = ptr(nextExam.EndDate)
		summary.NextExamClassName = ptr(nextExam.Name)
		tasks = append(tasks, domain.TeacherTask{
			Kind:         domain.TaskExam,
			ClassID:      nextExam.ID,
			ClassName:    nextExam.Name,
			StudentCount: len(ix.enrolledIn(nextExam)),
			Date:         ptr(nextExam.EndDate),
		})
	}
	summary.Tasks = tasks
	return summary
}

func (ix *Index) hasAttendance(classID string) bool {
	class, ok := ix.classes[classID]
	if !ok {
		return false
	}
	for _, s := range ix.enrolledIn(class) {
		if ix.attendance[classID+s.ID] != "" {
			return true
		}
	}
	return false
}
