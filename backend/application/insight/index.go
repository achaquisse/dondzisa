package insight

import (
	"slices"
	"strings"

	"omniscience/domain"
)

const (
	ClassActive    = "active"
	ClassSoon      = "soon"
	ClassDone      = "done"
	ClassCancelled = "cancel"
)

type Index struct {
	data        *domain.CentreData
	cal         Calendar
	classes     map[string]*domain.Class
	courses     map[string]*domain.Course
	enrollments map[string][]domain.Enrollment
	attendance  map[string]string
	grades      map[string]domain.Scores
	paid        map[string]bool
	receipts    map[string]*domain.ChargeReceipt
	waived      map[string]bool
	cancelled   map[string]bool
	charges     []*charge
}

func NewIndex(data *domain.CentreData, cal Calendar) *Index {
	ix := &Index{
		data:        data,
		cal:         cal,
		classes:     make(map[string]*domain.Class),
		courses:     make(map[string]*domain.Course),
		enrollments: make(map[string][]domain.Enrollment),
		attendance:  make(map[string]string),
		grades:      make(map[string]domain.Scores),
		paid:        make(map[string]bool),
		receipts:    make(map[string]*domain.ChargeReceipt),
		waived:      make(map[string]bool),
		cancelled:   make(map[string]bool),
	}
	for _, c := range data.Classes {
		for _, room := range data.Rooms {
			if room.Name == c.Room && room.Capacity != nil {
				c.Capacity = room.Capacity
				break
			}
		}
		ix.classes[c.ID] = c
	}
	for _, c := range data.Courses {
		ix.courses[c.ID] = c
	}
	for _, e := range data.StudentEnrollments {
		ix.enrollments[e.ID] = e.Enrollments
	}
	for _, m := range data.AttendanceMarks {
		ix.attendance[m.ID] = m.Status
	}
	for _, g := range data.GradeEntries {
		ix.grades[g.ID] = g.Scores
	}
	for _, p := range data.PaidCharges {
		ix.paid[p.ID] = p.Paid
	}
	for _, r := range data.ChargeReceipts {
		ix.receipts[r.ID] = r
	}
	for _, w := range data.WaivedCharges {
		ix.waived[w.ID] = true
	}
	for _, c := range data.ClassCancellations {
		ix.cancelled[c.ID] = c.Cancelled
	}
	ix.charges = ix.buildCharges()
	return ix
}

func (ix *Index) Calendar() Calendar { return ix.cal }

func (ix *Index) Class(id string) (*domain.Class, bool) {
	c, ok := ix.classes[id]
	return c, ok
}

func (ix *Index) EnrollmentsOf(s *domain.Student) []domain.Enrollment {
	if stored, ok := ix.enrollments[s.ID]; ok {
		return stored
	}
	enrollments := make([]domain.Enrollment, len(s.ClassIDs))
	for i, id := range s.ClassIDs {
		status := domain.EnrollmentActive
		if s.Status == domain.StudentDropped && i == 0 {
			status = domain.EnrollmentDropped
		}
		enrollments[i] = domain.Enrollment{ClassID: id, Status: status}
	}
	return enrollments
}

func (ix *Index) mainEnrollment(s *domain.Student) (domain.Enrollment, bool) {
	enrollments := ix.EnrollmentsOf(s)
	if len(enrollments) == 0 {
		return domain.Enrollment{}, false
	}
	return enrollments[0], true
}

func (ix *Index) mainClass(s *domain.Student) *domain.Class {
	main, ok := ix.mainEnrollment(s)
	if !ok {
		return nil
	}
	return ix.classes[main.ClassID]
}

func (ix *Index) StudentStatus(s *domain.Student) string {
	active := slices.ContainsFunc(ix.EnrollmentsOf(s), func(e domain.Enrollment) bool {
		return e.Status == domain.EnrollmentActive
	})
	switch {
	case !active:
		return domain.StudentDropped
	case s.Status == domain.StudentDropped || s.Status == "":
		return domain.StudentOK
	default:
		return s.Status
	}
}

func (ix *Index) EnrollmentYear(s *domain.Student) string {
	c := ix.mainClass(s)
	if c == nil {
		return ""
	}
	if t, ok := parseDate(c.StartDate); ok {
		return t.Format("2006")
	}
	return ""
}

func (ix *Index) ClassStatus(c *domain.Class) string {
	today := ix.cal.TodayString()
	switch {
	case ix.cancelled[c.ID]:
		return ClassCancelled
	case c.EndDate != "" && c.EndDate < today:
		return ClassDone
	case c.StartDate > today:
		return ClassSoon
	default:
		return ClassActive
	}
}

func (ix *Index) currentClasses() []*domain.Class {
	var classes []*domain.Class
	for _, c := range ix.data.Classes {
		if !c.Archived && ix.ClassStatus(c) == ClassActive {
			classes = append(classes, c)
		}
	}
	return classes
}

func (ix *Index) openClasses() []*domain.Class {
	var classes []*domain.Class
	for _, c := range ix.data.Classes {
		if !c.Archived {
			classes = append(classes, c)
		}
	}
	return classes
}

func (ix *Index) enrolledIn(c *domain.Class) []*domain.Student {
	var students []*domain.Student
	for _, s := range ix.data.Students {
		if !slices.Contains(s.ClassIDs, c.ID) {
			continue
		}
		if slices.ContainsFunc(ix.EnrollmentsOf(s), func(e domain.Enrollment) bool {
			return e.ClassID == c.ID && e.Status == domain.EnrollmentActive
		}) {
			students = append(students, s)
		}
	}
	return students
}

func (ix *Index) AttendanceMark(classID, studentID string) string {
	if mark := ix.attendance[classID+studentID]; mark != "" {
		return mark
	}
	return domain.AttendancePresent
}

func (ix *Index) AttendanceRate(s *domain.Student) int {
	total, attended := 0, 0
	for _, e := range ix.EnrollmentsOf(s) {
		if e.Status != domain.EnrollmentActive {
			continue
		}
		total++
		switch ix.AttendanceMark(e.ClassID, s.ID) {
		case domain.AttendancePresent, domain.AttendanceLate:
			attended++
		}
	}
	if total == 0 {
		return 100
	}
	return int(roundHalfUp(float64(attended) * 100 / float64(total)))
}

func ClassLabel(c *domain.Class) string {
	slot := []rune(strings.TrimSpace(c.TimeSlotLabel))
	if len(slot) == 0 {
		return c.Name
	}
	return c.Name + " · " + string(slot[:min(5, len(slot))])
}

func (ix *Index) courseName(id string) string {
	if c, ok := ix.courses[id]; ok {
		return c.Name
	}
	return ""
}
