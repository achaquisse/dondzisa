package insight

import (
	"fmt"
	"regexp"
	"strconv"
	"strings"
	"time"

	"omniscience/domain"
)

var monthAbbreviations = []string{"Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"}

var monthNames = []string{"Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"}

var weekdayAbbreviations = []string{"Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"}

type Calendar struct {
	now   time.Time
	today time.Time
}

func NewCalendar(now time.Time) Calendar {
	return Calendar{now: now, today: dateOf(now)}
}

func (c Calendar) Today() time.Time { return c.today }

func (c Calendar) TodayString() string { return c.today.Format(domain.DateLayout) }

func (c Calendar) Clock() string { return c.now.Format(domain.ClockLayout) }

func (c Calendar) Month() Month { return monthOf(c.today) }

func dateOf(t time.Time) time.Time {
	return time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, time.UTC)
}

func parseDate(s string) (time.Time, bool) {
	t, err := time.Parse(domain.DateLayout, s)
	return t, err == nil
}

func parseDatePtr(s *string) (time.Time, bool) {
	if s == nil {
		return time.Time{}, false
	}
	return parseDate(*s)
}

func formatDate(t time.Time) string { return t.Format(domain.DateLayout) }

func daysBetween(from, to time.Time) int {
	return int(to.Sub(from).Hours() / 24)
}

type Month struct {
	Year  int
	Value int
}

func monthOf(t time.Time) Month { return Month{Year: t.Year(), Value: int(t.Month())} }

func (m Month) Shift(delta int) Month {
	index := m.Year*12 + (m.Value - 1) + delta
	return Month{Year: index / 12, Value: index%12 + 1}
}

func (m Month) String() string { return fmt.Sprintf("%04d-%02d", m.Year, m.Value) }

func (m Month) Before(other Month) bool {
	return m.Year < other.Year || (m.Year == other.Year && m.Value < other.Value)
}

func monthWindow(last Month, count int) []Month {
	months := make([]Month, count)
	for i := range months {
		months[i] = last.Shift(i - count + 1)
	}
	return months
}

func containsMonth(months []Month, m Month) bool {
	for _, candidate := range months {
		if candidate == m {
			return true
		}
	}
	return false
}

func dueLabel(t time.Time) string {
	return fmt.Sprintf("%02d %s", t.Day(), monthAbbreviations[t.Month()-1])
}

var dateLabelPattern = regexp.MustCompile(`^(\d{1,2}) ([A-Z][a-z]{2})(?: (\d{4}))?$`)

func dateFromLabel(label string, defaultYear int) (time.Time, bool) {
	label = strings.TrimSpace(label)
	if t, ok := parseDate(label); ok {
		return t, true
	}
	match := dateLabelPattern.FindStringSubmatch(label)
	if match == nil {
		return time.Time{}, false
	}
	month := 0
	for i, abbreviation := range monthAbbreviations {
		if abbreviation == match[2] {
			month = i + 1
		}
	}
	if month == 0 {
		return time.Time{}, false
	}
	day, _ := strconv.Atoi(match[1])
	year := defaultYear
	if match[3] != "" {
		year, _ = strconv.Atoi(match[3])
	}
	t := time.Date(year, time.Month(month), day, 0, 0, 0, 0, time.UTC)
	if t.Day() != day {
		return time.Time{}, false
	}
	return t, true
}

func meetsOn(weekdays string, date time.Time) bool {
	day := weekdayAbbreviations[date.Weekday()]
	weekdays = strings.TrimSpace(weekdays)
	if from, to, ok := strings.Cut(weekdays, " a "); ok && !strings.ContainsAny(from+to, " ·") {
		start, end, at := indexOf(weekdayAbbreviations, from), indexOf(weekdayAbbreviations, to), indexOf(weekdayAbbreviations, day)
		return start >= 0 && end >= 0 && at >= start && at <= end
	}
	for _, part := range strings.Split(weekdays, "·") {
		if strings.TrimSpace(part) == day {
			return true
		}
	}
	return false
}

func slotStatus(slot, clock string) string {
	parts := strings.FieldsFunc(slot, func(r rune) bool { return r == '–' || r == '-' })
	start, end := "", ""
	if len(parts) > 0 {
		start = strings.TrimSpace(parts[0])
	}
	if len(parts) > 1 {
		end = strings.TrimSpace(parts[1])
	}
	switch {
	case end != "" && end <= clock:
		return domain.SlotDone
	case start != "" && start <= clock:
		return domain.SlotInProgress
	default:
		return domain.SlotUpcoming
	}
}

func indexOf(values []string, value string) int {
	for i, candidate := range values {
		if candidate == value {
			return i
		}
	}
	return -1
}
