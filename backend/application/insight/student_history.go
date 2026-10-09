package insight

import (
	"context"
	"encoding/json"
	"math"
	"slices"
	"strconv"
	"strings"

	"omniscience/domain"
)

func AcademicHistory(ctx context.Context, stores *domain.Stores, centreID string, student *domain.Student) ([]domain.AcademicHistoryEntry, error) {
	classes, _, err := stores.Classes.List(ctx, centreID, domain.All)
	if err != nil {
		return nil, err
	}
	courses, _, err := stores.Courses.List(ctx, centreID, domain.All)
	if err != nil {
		return nil, err
	}
	enrollments, err := stores.StudentEnrollments.Find(ctx, centreID, student.ID)
	if err != nil && domain.ErrorCode(err) != domain.ENOTFOUND {
		return nil, err
	}
	grades, _, err := stores.GradeEntries.List(ctx, centreID, domain.All)
	if err != nil {
		return nil, err
	}
	assessments, _, err := stores.ContinuousAssessments.List(ctx, centreID, domain.All)
	if err != nil {
		return nil, err
	}
	exams, _, err := stores.ExamGrades.List(ctx, centreID, domain.All)
	if err != nil {
		return nil, err
	}
	byClass := make(map[string]*domain.AcademicHistoryEntry)
	entry := func(classID string) *domain.AcademicHistoryEntry {
		if byClass[classID] == nil {
			byClass[classID] = &domain.AcademicHistoryEntry{ClassID: classID, Scores: domain.Scores{}, ContinuousAssessment: domain.Scores{}}
		}
		return byClass[classID]
	}
	for _, classID := range student.ClassIDs {
		if classID != "" {
			entry(classID)
		}
	}
	if enrollments != nil {
		for _, enrollment := range enrollments.Enrollments {
			if enrollment.ClassID != "" {
				copy := enrollment
				entry(enrollment.ClassID).Enrollment = &copy
			}
		}
	}
	gradeByID := make(map[string]domain.Scores)
	for _, grade := range grades {
		gradeByID[grade.ID] = grade.Scores
		if classID, ok := strings.CutSuffix(grade.ID, student.ID); ok && classID != "" {
			entry(classID)
		}
	}
	assessmentByID := make(map[string]domain.Scores)
	for _, assessment := range assessments {
		assessmentByID[assessment.ID] = assessment.Scores
		if classID, ok := strings.CutPrefix(assessment.ID, student.ID); ok && classID != "" {
			entry(classID)
		}
	}
	examByID := make(map[string]domain.Grade)
	for _, exam := range exams {
		examByID[exam.ID] = exam.Grade
		if classID, ok := strings.CutPrefix(exam.ID, student.ID); ok && classID != "" {
			entry(classID)
		}
	}
	courseByID := make(map[string]*domain.Course)
	for _, course := range courses {
		courseByID[course.ID] = course
	}
	for _, class := range classes {
		key := class.ID + student.ID
		_, hasGrades := gradeByID[key]
		profileKey := student.ID + class.ID
		_, hasAssessment := assessmentByID[profileKey]
		_, hasExam := examByID[profileKey]
		if byClass[class.ID] == nil && !hasGrades && !hasAssessment && !hasExam {
			continue
		}
		row := entry(class.ID)
		row.ClassName = nonempty(class.Name)
		row.CourseID = nonempty(class.CourseID)
		row.StartDate = nonempty(class.StartDate)
		row.EndDate = nonempty(class.EndDate)
		if course := courseByID[class.CourseID]; course != nil {
			row.CourseName = nonempty(course.Name)
		}
	}
	items := make([]domain.AcademicHistoryEntry, 0, len(byClass))
	for _, row := range byClass {
		if scores := gradeByID[row.ClassID+student.ID]; scores != nil {
			row.Scores = scores
		}
		if assessment := assessmentByID[student.ID+row.ClassID]; assessment != nil {
			row.ContinuousAssessment = assessment
		}
		row.ExamGrade = examByID[student.ID+row.ClassID]
		applyAcademicResult(row)
		items = append(items, *row)
	}
	slices.SortFunc(items, func(a, b domain.AcademicHistoryEntry) int {
		date := func(value *string) string {
			if value == nil {
				return ""
			}
			return *value
		}
		if order := strings.Compare(date(b.StartDate), date(a.StartDate)); order != 0 {
			return order
		}
		return strings.Compare(a.ClassID, b.ClassID)
	})
	return items, nil
}

func nonempty(value string) *string {
	if value == "" {
		return nil
	}
	return &value
}

func applyAcademicResult(row *domain.AcademicHistoryEntry) {
	t1, t2, tr := historyScore(row.Scores["t1"]), historyScore(row.Scores["t2"]), historyScore(row.Scores["tr"])
	if t1 == nil {
		t1 = historyCategoryAverage(row.ContinuousAssessment["teste"])
	}
	if t2 == nil {
		t2 = historyCategoryAverage(row.ContinuousAssessment["oral"])
	}
	if tr == nil {
		tr = historyCategoryAverage(row.ContinuousAssessment["tpc"])
	}
	if t1 == nil || t2 == nil || tr == nil {
		return
	}
	average := (*t1 + *t2 + *tr) / 3
	row.Average = roundedPtr(&average)
	exam := historyScore(row.Scores["ex"])
	if exam == nil {
		if row.ExamGrade.Number != nil {
			exam = validHistoryScore(*row.ExamGrade.Number)
		} else if row.ExamGrade.Text != nil {
			raw, _ := json.Marshal(*row.ExamGrade.Text)
			exam = historyScore(raw)
		}
	}
	if exam == nil {
		return
	}
	final := average*averageWeight + *exam*examWeight
	row.FinalAverage = roundedPtr(&final)
	passed := final >= passMark
	row.Passed = &passed
}

func historyScore(raw json.RawMessage) *float64 {
	var value any
	if len(raw) == 0 || json.Unmarshal(raw, &value) != nil {
		return nil
	}
	if values, ok := value.([]any); ok {
		if len(values) == 0 {
			return nil
		}
		value = values[0]
	}
	switch value := value.(type) {
	case float64:
		return validHistoryScore(value)
	case string:
		number, err := strconv.ParseFloat(strings.Replace(strings.TrimSpace(value), ",", ".", 1), 64)
		if err == nil {
			return validHistoryScore(number)
		}
	}
	return nil
}

func historyCategoryAverage(raw json.RawMessage) *float64 {
	var values []json.RawMessage
	if json.Unmarshal(raw, &values) != nil || len(values) == 0 {
		return nil
	}
	total, count := 0.0, 0
	for _, value := range values {
		if score := historyScore(value); score != nil {
			total += *score
			count++
		}
	}
	if count == 0 {
		return nil
	}
	average := total / float64(count)
	return &average
}

func validHistoryScore(value float64) *float64 {
	if math.IsNaN(value) || math.IsInf(value, 0) || value < 0 || value > 20 {
		return nil
	}
	return &value
}
