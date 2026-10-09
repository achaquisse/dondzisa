package domain

type Course struct {
	ID             string `json:"id"`
	Name           string `json:"name,omitempty"`
	Price          *Money `json:"price,omitempty"`
	PriceUnitLabel string `json:"price_unit_label"`
	DurationLabel  string `json:"duration_label"`
	LevelsLabel    string `json:"levels_label"`
	Icon           string `json:"icon"`
}

func (c *Course) ItemID() string      { return c.ID }
func (c *Course) SetItemID(id string) { c.ID = id }

type Room struct {
	ID       string `json:"id"`
	Name     string `json:"name,omitempty"`
	Capacity *int   `json:"capacity,omitempty"`
}

func (r *Room) ItemID() string      { return r.ID }
func (r *Room) SetItemID(id string) { r.ID = id }

type Class struct {
	ID            string `json:"id"`
	Name          string `json:"name,omitempty"`
	CourseID      string `json:"course_id,omitempty"`
	Archived      bool   `json:"archived"`
	StartDate     string `json:"start_date,omitempty"`
	EndDate       string `json:"end_date,omitempty"`
	TimeSlotLabel string `json:"time_slot_label"`
	WeekdaysLabel string `json:"weekdays_label"`
	TeacherName   string `json:"teacher_name"`
	TeacherID     string `json:"teacher_id,omitempty"`
	Room          string `json:"room"`
	Capacity      *int   `json:"capacity,omitempty"`
	EnrolledCount *int   `json:"enrolled_count,omitempty"`
	StartLabel    string `json:"start_label"`
	EndLabel      string `json:"end_label"`
}

func (c *Class) ItemID() string      { return c.ID }
func (c *Class) SetItemID(id string) { c.ID = id }

const (
	StudentOK      = "ok"
	StudentLate    = "late"
	StudentDropped = "drop"
)

type Student struct {
	ID                     string   `json:"id"`
	Name                   string   `json:"name,omitempty"`
	Code                   string   `json:"code"`
	Gender                 string   `json:"gender,omitempty"`
	BirthDate              *string  `json:"birth_date"`
	Phone                  string   `json:"phone"`
	Email                  string   `json:"email"`
	Address                string   `json:"address"`
	IdentityDocumentNumber string   `json:"identity_document_number"`
	ClassIDs               []string `json:"class_ids"`
	Status                 string   `json:"status,omitempty"`
}

func (s *Student) ItemID() string      { return s.ID }
func (s *Student) SetItemID(id string) { s.ID = id }

type Document struct {
	ID           string   `json:"id"`
	Name         string   `json:"name,omitempty"`
	Size         string   `json:"size"`
	Meta         string   `json:"meta,omitempty"`
	Status       string   `json:"st,omitempty"`
	DocumentType string   `json:"document_type,omitempty"`
	Side         string   `json:"side,omitempty"`
	CapturedAt   string   `json:"captured_at,omitempty"`
	Confidence   *float64 `json:"confidence,omitempty"`
	ValidUntil   string   `json:"valid_until,omitempty"`
}

const (
	ExpensePaid     = "paid"
	ExpenseDue      = "due"
	ExpenseOverdue  = "overdue"
	ExpenseExpected = "expected"
	ExpenseCancel   = "cancel"
)

type Expense struct {
	ID                 string     `json:"id"`
	Title              string     `json:"title,omitempty"`
	Category           string     `json:"category,omitempty"`
	Supplier           string     `json:"supplier"`
	Amount             *Money     `json:"amount,omitempty"`
	DueDate            *string    `json:"due_date"`
	PaidDate           *string    `json:"paid_date"`
	PaymentMethod      string     `json:"payment_method"`
	Reference          string     `json:"reference"`
	RecurringExpenseID *string    `json:"recurring_expense_id"`
	Status             string     `json:"status,omitempty"`
	Reason             string     `json:"reason"`
	Note               string     `json:"note"`
	Notes              string     `json:"notes"`
	Documents          []Document `json:"documents"`
}

func (e *Expense) ItemID() string      { return e.ID }
func (e *Expense) SetItemID(id string) { e.ID = id }

type RecurringExpense struct {
	ID             string `json:"id"`
	Title          string `json:"title,omitempty"`
	Category       string `json:"category,omitempty"`
	Supplier       string `json:"supplier"`
	Amount         *Money `json:"amount,omitempty"`
	DayOfMonth     *int   `json:"day_of_month,omitempty"`
	PaymentMethod  string `json:"payment_method,omitempty"`
	VariableAmount bool   `json:"variable_amount"`
	StartMonth     *int   `json:"start_month,omitempty"`
	Active         bool   `json:"active"`
}

func (r *RecurringExpense) ItemID() string      { return r.ID }
func (r *RecurringExpense) SetItemID(id string) { r.ID = id }
