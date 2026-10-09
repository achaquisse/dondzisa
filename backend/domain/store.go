package domain

import "context"

const Organisation = ""

type Item interface {
	ItemID() string
	SetItemID(id string)
}

type Range struct {
	Offset int
	Limit  int
}

func (r Range) Unbounded() bool {
	return r.Limit <= 0
}

var All = Range{}

type Store[T any] interface {
	Find(ctx context.Context, centreID, id string) (*T, error)
	List(ctx context.Context, centreID string, r Range) ([]*T, int, error)
	Create(ctx context.Context, centreID string, item *T) error
	Replace(ctx context.Context, centreID string, item *T) error
	Delete(ctx context.Context, centreID, id string) error
}

type Stores struct {
	Centres               Store[Centre]
	Roles                 Store[RoleDefinition]
	Users                 Store[User]
	SignIns               Store[SignIn]
	UserInvitations       Store[UserInvitation]
	AuditEvents           Store[AuditEvent]
	Courses               Store[Course]
	Rooms                 Store[Room]
	Classes               Store[Class]
	Students              Store[Student]
	Expenses              Store[Expense]
	RecurringExpenses     Store[RecurringExpense]
	StudentEnrollments    Store[StudentEnrollments]
	AttendanceMarks       Store[AttendanceMark]
	GradeEntries          Store[GradeEntry]
	ContinuousAssessments Store[ContinuousAssessment]
	ExamGrades            Store[ExamGrade]
	PaidCharges           Store[PaidCharge]
	ChargeReceipts        Store[ChargeReceipt]
	WaivedCharges         Store[WaivedCharge]
	PaymentReversals      Store[PaymentReversal]
	ReceiptCounters       Store[ReceiptCounter]
	StudentDocuments      Store[StudentDocuments]
	StudentMedia          StudentMediaService
	ClassCancellations    Store[ClassCancellation]
}

type IdempotencyRecord struct {
	Scope    string
	Key      string
	Status   int
	Location string
	Body     []byte
}

type IdempotencyService interface {
	RunIdempotent(ctx context.Context, scope, key string, create func(context.Context) (*IdempotencyRecord, error)) (*IdempotencyRecord, error)
}
