package insight

import (
	"cmp"
	"slices"
	"strings"
	"time"

	"omniscience/domain"
)

const noReason = "Sem motivo"

func (ix *Index) Report(id string) (any, bool) {
	switch id {
	case domain.ReportFinancial:
		return ix.FinancialReport(), true
	case domain.ReportEnrolments:
		return ix.EnrolmentsReport(), true
	case domain.ReportDropouts:
		return ix.DropoutsReport(), true
	case domain.ReportAcademic:
		return ix.AcademicReport(), true
	default:
		return nil, false
	}
}

func (ix *Index) FinancialReport() *domain.FinancialReport {
	period := ix.period()
	month := ix.lastClosedMonth()
	incomeNow, expenses := ix.income(period...), ix.paidExpenses(period...)
	var writtenOff, invoiced float64
	byCourse := []domain.CourseIncome{}
	for _, c := range ix.charges {
		if containsMonth(period, c.dueMonth()) {
			invoiced += c.Amount
			if c.Status == domain.ChargeCancel {
				writtenOff += c.Amount
			}
		}
		if c.PaidOn == nil || c.Course == nil || !containsMonth(period, monthOf(*c.PaidOn)) {
			continue
		}
		i := slices.IndexFunc(byCourse, func(e domain.CourseIncome) bool { return e.CourseID == c.Course.ID })
		if i < 0 {
			byCourse = append(byCourse, domain.CourseIncome{CourseID: c.Course.ID, CourseName: c.Course.Name})
			i = len(byCourse) - 1
		}
		byCourse[i].Amount.Amount += c.Amount
	}
	for i := range byCourse {
		byCourse[i].Amount = domain.NewMoney(byCourse[i].Amount.Amount)
	}
	slices.SortStableFunc(byCourse, func(a, b domain.CourseIncome) int {
		return cmp.Compare(b.Amount.Amount, a.Amount.Amount)
	})
	byClass := []domain.ClassCollection{}
	for _, class := range ix.openClasses() {
		var expected, paid float64
		for _, c := range ix.charges {
			if c.Class != class || c.Fee || c.dueMonth() != month || c.Status == domain.ChargeCancel {
				continue
			}
			expected += c.Amount
			if c.Status == domain.ChargePaid {
				paid += c.Amount
			}
		}
		byClass = append(byClass, domain.ClassCollection{
			ClassID:     class.ID,
			ClassLabel:  ClassLabel(class),
			Month:       month.String(),
			Expected:    domain.NewMoney(expected),
			Paid:        domain.NewMoney(paid),
			Outstanding: domain.NewMoney(expected - paid),
			PaidRate:    ratio(paid, expected),
		})
	}
	return &domain.FinancialReport{
		ReportPeriod:   ix.reportPeriod(domain.ReportFinancial),
		Income:         domain.NewMoney(incomeNow),
		PreviousIncome: domain.NewMoney(ix.income(ix.previousPeriod()...)),
		Expenses:       domain.NewMoney(expenses),
		Result:         domain.NewMoney(incomeNow - expenses),
		WrittenOff:     domain.NewMoney(writtenOff),
		Invoiced:       domain.NewMoney(invoiced),
		Monthly:        ix.monthlyTotals(period),
		ByCourse:       byCourse,
		ByClass:        byClass,
	}
}

func countGender(students []*domain.Student, gender string) int {
	count := 0
	for _, s := range students {
		if s.Gender == gender {
			count++
		}
	}
	return count
}

func (ix *Index) EnrolmentsReport() *domain.EnrolmentsReport {
	year := ix.cal.Today().Format("2006")
	isNew := func(s *domain.Student) bool { return ix.EnrollmentYear(s) == year }
	startMonth := func(s *domain.Student) string {
		if c := ix.mainClass(s); c != nil {
			if t, ok := parseDate(c.StartDate); ok {
				return monthOf(t).String()
			}
		}
		return ""
	}
	report := &domain.EnrolmentsReport{
		ReportPeriod: ix.reportPeriod(domain.ReportEnrolments),
		Monthly:      []domain.MonthlyEnrolment{},
		ByCourse:     []domain.CourseEnrolment{},
		ByClass:      []domain.ClassEnrolment{},
	}
	for _, s := range ix.data.Students {
		if isNew(s) {
			report.NewEnrolmentCount++
		} else {
			report.ReEnrolmentCount++
		}
	}
	var fee float64
	if ix.data.Centre != nil {
		fee = ix.data.Centre.EnrolmentFee.Value()
	}
	report.EnrolmentFee = domain.NewMoney(fee)
	var feeTotal float64
	for _, c := range ix.charges {
		if c.Fee && c.Status == domain.ChargePaid {
			report.EnrolmentFeeCount++
			feeTotal += c.Amount
		}
	}
	report.EnrolmentFeeTotal = domain.NewMoney(feeTotal)
	active := ix.activeStudents()
	report.ActiveStudentCount = len(active)
	report.FemaleCount = countGender(active, "F")
	report.MaleCount = countGender(active, "M")
	for _, m := range ix.period() {
		entry := domain.MonthlyEnrolment{Month: m.String()}
		for _, s := range ix.data.Students {
			if startMonth(s) != m.String() {
				continue
			}
			if isNew(s) {
				entry.NewEnrolmentCount++
			} else {
				entry.ReEnrolmentCount++
			}
		}
		report.Monthly = append(report.Monthly, entry)
	}
	for _, s := range active {
		c := ix.mainClass(s)
		if c == nil {
			continue
		}
		course, ok := ix.courses[c.CourseID]
		if !ok {
			continue
		}
		i := slices.IndexFunc(report.ByCourse, func(e domain.CourseEnrolment) bool { return e.CourseID == course.ID })
		if i < 0 {
			report.ByCourse = append(report.ByCourse, domain.CourseEnrolment{CourseID: course.ID, CourseName: course.Name})
			i = len(report.ByCourse) - 1
		}
		report.ByCourse[i].StudentCount++
	}
	slices.SortStableFunc(report.ByCourse, func(a, b domain.CourseEnrolment) int {
		return cmp.Compare(b.StudentCount, a.StudentCount)
	})
	for _, class := range ix.openClasses() {
		enrolled := ix.enrolledIn(class)
		capacity := 0
		if class.Capacity != nil {
			capacity = *class.Capacity
		}
		report.ByClass = append(report.ByClass, domain.ClassEnrolment{
			ClassID:       class.ID,
			ClassLabel:    ClassLabel(class),
			StudentCount:  len(enrolled),
			FemaleCount:   countGender(enrolled, "F"),
			MaleCount:     countGender(enrolled, "M"),
			Capacity:      max(capacity, 1),
			OccupancyRate: ratio(float64(len(enrolled)), float64(capacity)),
		})
	}
	return report
}

type dropout struct {
	student     *domain.Student
	class       *domain.Class
	date        *time.Time
	reason      string
	outstanding float64
	lost        float64
}

func (ix *Index) dropouts() []dropout {
	var entries []dropout
	for _, s := range ix.data.Students {
		var outstanding, lost float64
		for _, c := range ix.charges {
			if c.Student != s {
				continue
			}
			switch c.Status {
			case domain.ChargeLate:
				outstanding += c.Amount
			case domain.ChargeCancel:
				lost += c.Amount
			}
		}
		for _, e := range ix.EnrollmentsOf(s) {
			if e.Status != domain.EnrollmentDropped && e.Status != domain.EnrollmentCancelled {
				continue
			}
			entry := dropout{student: s, class: ix.classes[e.ClassID], reason: strings.TrimSpace(e.Reason), outstanding: outstanding, lost: lost}
			if date, ok := dateFromLabel(e.StatusDateLabel, ix.cal.Today().Year()); ok {
				entry.date = &date
			}
			entries = append(entries, entry)
		}
	}
	return entries
}

func (ix *Index) DropoutsReport() *domain.DropoutsReport {
	entries := ix.dropouts()
	report := &domain.DropoutsReport{
		ReportPeriod: ix.reportPeriod(domain.ReportDropouts),
		DropoutCount: len(entries),
		Monthly:      []domain.MonthlyDropout{},
		ByReason:     []domain.DropoutReason{},
		Entries:      []domain.DropoutEntry{},
	}
	dropped := map[string]bool{}
	var lost float64
	var weeks []float64
	for _, entry := range entries {
		dropped[entry.student.ID] = true
		lost += entry.lost
		reason := entry.reason
		if reason == "" {
			reason = noReason
		}
		i := slices.IndexFunc(report.ByReason, func(r domain.DropoutReason) bool { return r.Reason == reason })
		if i < 0 {
			report.ByReason = append(report.ByReason, domain.DropoutReason{Reason: reason})
			i = len(report.ByReason) - 1
		}
		report.ByReason[i].Count++
		if entry.date != nil && entry.class != nil {
			if start, ok := parseDate(entry.class.StartDate); ok {
				if w := float64(daysBetween(start, *entry.date)) / 7; w >= 0 {
					weeks = append(weeks, w)
				}
			}
		}
	}
	slices.SortStableFunc(report.ByReason, func(a, b domain.DropoutReason) int { return cmp.Compare(b.Count, a.Count) })
	report.DropoutRate = ratio(float64(len(dropped)), float64(len(ix.data.Students)))
	report.LostRevenue = domain.NewMoney(lost)
	if len(weeks) > 0 {
		report.AverageWeeksToDropout = ptr(int(roundHalfUp(sum(weeks) / float64(len(weeks)))))
	}
	late := ix.chargesWithStatus(domain.ChargeLate)
	for _, s := range ix.data.Students {
		if dropped[s.ID] {
			continue
		}
		count := 0
		for _, c := range late {
			if c.Student == s {
				count++
			}
		}
		if count >= 2 {
			report.AtRiskStudentCount++
		}
	}
	for _, m := range ix.period() {
		entry := domain.MonthlyDropout{Month: m.String()}
		for _, d := range entries {
			if d.date != nil && monthOf(*d.date) == m {
				entry.DropoutCount++
			}
		}
		atRisk := map[string]bool{}
		for _, c := range late {
			if c.dueMonth() == m {
				atRisk[c.Student.ID] = true
			}
		}
		entry.AtRiskCount = len(atRisk)
		report.Monthly = append(report.Monthly, entry)
	}
	slices.SortStableFunc(entries, func(a, b dropout) int {
		return cmp.Compare(dateKey(b.date), dateKey(a.date))
	})
	for _, d := range entries {
		item := domain.DropoutEntry{
			StudentID:   d.student.ID,
			StudentName: d.student.Name,
			Reason:      d.reason,
			Outstanding: domain.NewMoney(d.outstanding),
		}
		if d.class != nil {
			item.ClassID, item.ClassLabel = d.class.ID, ClassLabel(d.class)
		}
		if d.date != nil {
			item.Date = ptr(formatDate(*d.date))
		}
		report.Entries = append(report.Entries, item)
	}
	return report
}

func dateKey(t *time.Time) string {
	if t == nil {
		return ""
	}
	return formatDate(*t)
}

func (ix *Index) AcademicReport() *domain.AcademicReport {
	report := &domain.AcademicReport{
		ReportPeriod: ix.reportPeriod(domain.ReportAcademic),
		ByClass:      []domain.ClassAcademic{},
	}
	var passed, assessed int
	var scored []float64
	for _, class := range ix.openClasses() {
		enrolled := ix.enrolledIn(class)
		row := domain.ClassAcademic{ClassID: class.ID, ClassLabel: ClassLabel(class), StudentCount: len(enrolled)}
		var rates, averages []float64
		for _, s := range enrolled {
			grade := ix.gradeSummary(class.ID, s.ID)
			if grade.Final != nil {
				row.AssessedCount++
				if grade.Result == domain.ResultPassed {
					row.PassedCount++
				}
			}
			if grade.Average != nil {
				averages = append(averages, *grade.Average)
			}
			rates = append(rates, float64(ix.AttendanceRate(s)))
			if ix.AttendanceMark(class.ID, s.ID) == domain.AttendancePresent {
				row.PresentCount++
			}
		}
		row.AttendanceRate = average(rates)
		row.AverageScore = average(averages)
		row.PassRate = ratio(float64(row.PassedCount), float64(row.AssessedCount))
		passed += row.PassedCount
		assessed += row.AssessedCount
		if row.AverageScore != nil {
			scored = append(scored, *row.AverageScore)
		}
		report.ByClass = append(report.ByClass, row)
	}
	var allRates []float64
	today := ix.cal.Today()
	horizon := today.AddDate(0, 0, upcomingExamHorizon)
	for _, class := range ix.currentClasses() {
		for _, s := range ix.enrolledIn(class) {
			allRates = append(allRates, float64(ix.AttendanceRate(s)))
		}
		if end, ok := parseDate(class.EndDate); ok && !end.Before(today) && !end.After(horizon) {
			report.UpcomingExamCount++
		}
	}
	report.AttendanceRate = average(allRates)
	report.PassRate = ratio(float64(passed), float64(assessed))
	report.AverageScore = average(scored)
	return report
}
