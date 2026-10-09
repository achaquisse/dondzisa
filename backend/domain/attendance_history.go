package domain

import "context"

type AttendanceHistoryEntry struct {
	ClassID   string `json:"class_id"`
	StudentID string `json:"student_id"`
	Date      string `json:"date"`
	Status    string `json:"status"`
}

type AttendanceHistoryService interface {
	AttendanceHistory(ctx context.Context, centreID, studentID string) ([]AttendanceHistoryEntry, error)
}
