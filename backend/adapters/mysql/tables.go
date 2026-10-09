package mysql

import (
	"omniscience/domain"
)

func NewStores(db *DB) *domain.Stores {
	return &domain.Stores{
		Centres:               centres(db),
		Roles:                 roles(db),
		Users:                 users(db),
		SignIns:               signIns(db),
		UserInvitations:       userInvitations(db),
		AuditEvents:           auditEvents(db),
		Courses:               courses(db),
		Rooms:                 rooms(db),
		Classes:               classes(db),
		Students:              students(db),
		Expenses:              expenses(db),
		RecurringExpenses:     recurringExpenses(db),
		StudentEnrollments:    studentEnrollments(db),
		AttendanceMarks:       attendanceMarks(db),
		GradeEntries:          gradeEntries(db),
		ContinuousAssessments: continuousAssessments(db),
		ExamGrades:            examGrades(db),
		PaidCharges:           paidCharges(db),
		ChargeReceipts:        chargeReceipts(db),
		WaivedCharges:         waivedCharges(db),
		PaymentReversals:      paymentReversals(db),
		ReceiptCounters:       receiptCounters(db),
		StudentDocuments:      &studentMediaDocuments{table: studentDocuments(db)},
		StudentMedia:          &studentMediaService{db: db},
		ClassCancellations:    classCancellations(db),
	}
}
