package domain

type AcademicHistoryEntry struct {
	ClassID              string      `json:"class_id"`
	ClassName            *string     `json:"class_name"`
	CourseID             *string     `json:"course_id"`
	CourseName           *string     `json:"course_name"`
	StartDate            *string     `json:"start_date"`
	EndDate              *string     `json:"end_date"`
	Enrollment           *Enrollment `json:"enrollment"`
	Scores               Scores      `json:"scores"`
	ContinuousAssessment Scores      `json:"continuous_assessment"`
	ExamGrade            Grade       `json:"exam_grade"`
	Average              *float64    `json:"average"`
	FinalAverage         *float64    `json:"final_average"`
	Passed               *bool       `json:"passed"`
}
