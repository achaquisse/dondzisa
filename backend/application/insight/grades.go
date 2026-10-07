package insight

import (
	"encoding/json"
	"math"
	"regexp"
	"strconv"
	"strings"

	"omniscience/domain"
)

const (
	passMark       = 10
	averageWeight  = 0.4
	examWeight     = 0.6
	missingSortKey = -1
)

type gradeSummary struct {
	Average *float64
	Final   *float64
	Result  string
}

func (ix *Index) gradeSummary(classID, studentID string) gradeSummary {
	scores := ix.grades[classID+studentID]
	t1, t2, tr := scoreValue(scores["t1"]), scoreValue(scores["t2"]), scoreValue(scores["tr"])
	exam := scoreValue(scores["ex"])
	summary := gradeSummary{Result: domain.ResultAwaitingExam}
	if t1 != nil && t2 != nil && tr != nil {
		summary.Average = ptr((*t1 + *t2 + *tr) / 3)
	}
	if summary.Average != nil && exam != nil {
		final := *summary.Average*averageWeight + *exam*examWeight
		summary.Final = &final
		summary.Result = domain.ResultFailed
		if final >= passMark {
			summary.Result = domain.ResultPassed
		}
	}
	return summary
}

var leadingFloat = regexp.MustCompile(`^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?`)

func scoreValue(raw json.RawMessage) *float64 {
	if len(raw) == 0 {
		return nil
	}
	var value any
	if err := json.Unmarshal(raw, &value); err != nil {
		return nil
	}
	return numericValue(value)
}

func numericValue(value any) *float64 {
	switch v := value.(type) {
	case float64:
		return &v
	case string:
		match := leadingFloat.FindString(strings.Replace(strings.TrimSpace(v), ",", ".", 1))
		if match == "" {
			return nil
		}
		f, err := strconv.ParseFloat(match, 64)
		if err != nil || math.IsInf(f, 0) {
			return nil
		}
		return &f
	case []any:
		if len(v) == 0 {
			return nil
		}
		return numericValue(v[0])
	default:
		return nil
	}
}

func (ix *Index) ClassStudents(classID string) ([]*domain.ClassStudent, bool) {
	class, ok := ix.classes[classID]
	if !ok {
		return nil, false
	}
	students := ix.enrolledIn(class)
	items := make([]*domain.ClassStudent, len(students))
	for i, s := range students {
		grade := ix.gradeSummary(classID, s.ID)
		items[i] = &domain.ClassStudent{
			ID:             s.ID,
			Name:           s.Name,
			Code:           s.Code,
			AttendanceMark: ix.AttendanceMark(classID, s.ID),
			AttendanceRate: ix.AttendanceRate(s),
			AverageScore:   roundedPtr(grade.Average),
			FinalScore:     roundedPtr(grade.Final),
			Result:         grade.Result,
		}
	}
	return items, true
}

func roundedPtr(v *float64) *float64 {
	if v == nil {
		return nil
	}
	return ptr(round1(*v))
}

func scoreSortKey(v *float64) float64 {
	if v == nil {
		return missingSortKey
	}
	return *v
}
