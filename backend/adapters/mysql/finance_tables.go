package mysql

import (
	"database/sql"
	"omniscience/domain"
)

func documentsChild[T any](name string, get func(*T) *[]domain.Document) child[T] {
	return child[T]{
		name:    name,
		columns: []string{"document_id", "name", "size"},
		rows: func(value *T) [][]any {
			documents := *get(value)
			rows := make([][]any, len(documents))
			for i, d := range documents {
				rows[i] = []any{d.ID, d.Name, d.Size}
			}
			return rows
		},
		reset: func(value *T) { *get(value) = []domain.Document{} },
		scan: func() ([]any, func(*T)) {
			var d domain.Document
			return []any{&d.ID, &d.Name, &d.Size}, func(value *T) {
				documents := get(value)
				*documents = append(*documents, d)
			}
		},
	}
}

func expenses(db *DB) *table[domain.Expense, *domain.Expense] {
	return &table[domain.Expense, *domain.Expense]{
		db:         db,
		name:       "expenses",
		collection: domain.CollectionExpenses,
		scoped:     true,
		columns: []string{"title", "category", "supplier", "amount_amount", "amount_currency", "due_date", "paid_date",
			"payment_method", "reference", "recurring_expense_id", "status", "reason", "note", "notes"},
		values: func(e *domain.Expense) []any {
			amount, currency := moneyValues(e.Amount)
			return []any{e.Title, e.Category, e.Supplier, amount, currency, nullStringPtr(e.DueDate), nullStringPtr(e.PaidDate),
				e.PaymentMethod, e.Reference, nullStringPtr(e.RecurringExpenseID), e.Status, e.Reason, e.Note, e.Notes}
		},
		scan: func() ([]any, func(*domain.Expense)) {
			var e domain.Expense
			var amount moneyScanner
			var due, paid, recurring sql.NullString
			dests := append([]any{&e.Title, &e.Category, &e.Supplier}, amount.dests()...)
			dests = append(dests, &due, &paid, &e.PaymentMethod, &e.Reference, &recurring, &e.Status, &e.Reason, &e.Note, &e.Notes)
			return dests, func(out *domain.Expense) {
				e.Amount = amount.money()
				e.DueDate = fromDatePtr(due)
				e.PaidDate = fromDatePtr(paid)
				e.RecurringExpenseID = fromDatePtr(recurring)
				*out = e
			}
		},
		children: []child[domain.Expense]{
			documentsChild("expense_documents", func(e *domain.Expense) *[]domain.Document { return &e.Documents }),
		},
	}
}

func recurringExpenses(db *DB) *table[domain.RecurringExpense, *domain.RecurringExpense] {
	return &table[domain.RecurringExpense, *domain.RecurringExpense]{
		db:         db,
		name:       "recurring_expenses",
		collection: domain.CollectionRecurringExpenses,
		scoped:     true,
		columns: []string{"title", "category", "supplier", "amount_amount", "amount_currency", "day_of_month",
			"payment_method", "variable_amount", "start_month", "active"},
		values: func(r *domain.RecurringExpense) []any {
			amount, currency := moneyValues(r.Amount)
			return []any{r.Title, r.Category, r.Supplier, amount, currency, nullInt(r.DayOfMonth),
				r.PaymentMethod, r.VariableAmount, nullInt(r.StartMonth), r.Active}
		},
		scan: func() ([]any, func(*domain.RecurringExpense)) {
			var r domain.RecurringExpense
			var amount moneyScanner
			var day, start sql.NullInt64
			dests := append([]any{&r.Title, &r.Category, &r.Supplier}, amount.dests()...)
			dests = append(dests, &day, &r.PaymentMethod, &r.VariableAmount, &start, &r.Active)
			return dests, func(out *domain.RecurringExpense) {
				r.Amount = amount.money()
				r.DayOfMonth = fromNullInt(day)
				r.StartMonth = fromNullInt(start)
				*out = r
			}
		},
	}
}

func paidCharges(db *DB) *table[domain.PaidCharge, *domain.PaidCharge] {
	return &table[domain.PaidCharge, *domain.PaidCharge]{
		db:         db,
		name:       "paid_charges",
		collection: domain.CollectionPaidCharges,
		scoped:     true,
		columns:    []string{"paid"},
		values:     func(p *domain.PaidCharge) []any { return []any{p.Paid} },
		scan: func() ([]any, func(*domain.PaidCharge)) {
			var p domain.PaidCharge
			return []any{&p.Paid}, func(out *domain.PaidCharge) { *out = p }
		},
	}
}

func chargeReceipts(db *DB) *table[domain.ChargeReceipt, *domain.ChargeReceipt] {
	return &table[domain.ChargeReceipt, *domain.ChargeReceipt]{
		db:         db,
		name:       "charge_receipts",
		collection: domain.CollectionChargeReceipts,
		scoped:     true,
		columns:    []string{"payment_method", "reference", "payment_date_label", "receipt_number", "registered_by_name"},
		values: func(c *domain.ChargeReceipt) []any {
			return []any{c.PaymentMethod, c.Reference, c.PaymentDateLabel, c.ReceiptNumber, c.RegisteredByName}
		},
		scan: func() ([]any, func(*domain.ChargeReceipt)) {
			var c domain.ChargeReceipt
			return []any{&c.PaymentMethod, &c.Reference, &c.PaymentDateLabel, &c.ReceiptNumber, &c.RegisteredByName},
				func(out *domain.ChargeReceipt) { *out = c }
		},
	}
}

func waivedCharges(db *DB) *table[domain.WaivedCharge, *domain.WaivedCharge] {
	return &table[domain.WaivedCharge, *domain.WaivedCharge]{
		db:         db,
		name:       "waived_charges",
		collection: domain.CollectionWaivedCharges,
		scoped:     true,
		columns:    []string{"reason"},
		values:     func(w *domain.WaivedCharge) []any { return []any{w.Reason} },
		scan: func() ([]any, func(*domain.WaivedCharge)) {
			var w domain.WaivedCharge
			return []any{&w.Reason}, func(out *domain.WaivedCharge) { *out = w }
		},
	}
}

func paymentReversals(db *DB) *table[domain.PaymentReversal, *domain.PaymentReversal] {
	return &table[domain.PaymentReversal, *domain.PaymentReversal]{
		db:         db,
		name:       "payment_reversals",
		collection: domain.CollectionPaymentReversals,
		scoped:     true,
		columns:    []string{"reason"},
		values:     func(p *domain.PaymentReversal) []any { return []any{p.Reason} },
		scan: func() ([]any, func(*domain.PaymentReversal)) {
			var p domain.PaymentReversal
			return []any{&p.Reason}, func(out *domain.PaymentReversal) { *out = p }
		},
	}
}

func receiptCounters(db *DB) *table[domain.ReceiptCounter, *domain.ReceiptCounter] {
	return &table[domain.ReceiptCounter, *domain.ReceiptCounter]{
		db:         db,
		name:       "receipt_counters",
		collection: domain.CollectionReceiptCounters,
		scoped:     true,
		columns:    []string{"next_number"},
		values:     func(r *domain.ReceiptCounter) []any { return []any{r.NextNumber} },
		scan: func() ([]any, func(*domain.ReceiptCounter)) {
			var r domain.ReceiptCounter
			return []any{&r.NextNumber}, func(out *domain.ReceiptCounter) { *out = r }
		},
	}
}
