package domain

const (
	CollectionCentres               = "centres"
	CollectionRoles                 = "roles"
	CollectionUsers                 = "users"
	CollectionSignIns               = "sign-ins"
	CollectionUserInvitations       = "user-invitations"
	CollectionAuditEvents           = "audit-events"
	CollectionCourses               = "courses"
	CollectionRooms                 = "rooms"
	CollectionClasses               = "classes"
	CollectionStudents              = "students"
	CollectionExpenses              = "expenses"
	CollectionRecurringExpenses     = "recurring-expenses"
	CollectionStudentEnrollments    = "student-enrollments"
	CollectionAttendanceMarks       = "attendance-marks"
	CollectionGradeEntries          = "grade-entries"
	CollectionExamGrades            = "exam-grades"
	CollectionContinuousAssessments = "continuous-assessments"
	CollectionPaidCharges           = "paid-charges"
	CollectionChargeReceipts        = "charge-receipts"
	CollectionWaivedCharges         = "waived-charges"
	CollectionPaymentReversals      = "payment-reversals"
	CollectionReceiptCounters       = "receipt-counters"
	CollectionStudentDocuments      = "student-documents"
	CollectionClassCancellations    = "class-cancellations"
	CollectionTuitionCharges        = "tuition-charges"
	CollectionClassStudents         = "class-students"
	CollectionDocumentScans         = "document-scans"
	CollectionDashboard             = "dashboard"
	CollectionReports               = "reports"
)

var idPrefixes = map[string]string{
	CollectionCourses:           "c",
	CollectionRooms:             "room",
	CollectionClasses:           "t",
	CollectionStudents:          "s",
	CollectionUsers:             "u",
	CollectionUserInvitations:   "i",
	CollectionAuditEvents:       "a",
	CollectionSignIns:           "l",
	CollectionExpenses:          "x",
	CollectionRecurringExpenses: "r",
}

func IDPrefix(collection string) (string, bool) {
	prefix, ok := idPrefixes[collection]
	return prefix, ok
}

func HasServerIDs(collection string) bool {
	_, ok := idPrefixes[collection]
	return ok
}
