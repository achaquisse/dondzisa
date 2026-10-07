package mysql

import (
	"database/sql"
	"strconv"
	"strings"

	"omniscience/domain"
)

func nullString(s string) any {
	if s == "" {
		return nil
	}
	return s
}

func nullStringPtr(s *string) any {
	if s == nil || *s == "" {
		return nil
	}
	return *s
}

func nullInt(i *int) any {
	if i == nil {
		return nil
	}
	return *i
}

func moneyValues(m *domain.Money) (any, any) {
	if m == nil {
		return nil, nil
	}
	currency := m.Currency
	if currency == "" {
		currency = domain.DefaultCurrency
	}
	return strconv.FormatFloat(m.Amount, 'f', 2, 64), currency
}

type moneyScanner struct {
	amount   sql.NullString
	currency sql.NullString
}

func (m *moneyScanner) dests() []any {
	return []any{&m.amount, &m.currency}
}

func (m *moneyScanner) money() *domain.Money {
	if !m.amount.Valid {
		return nil
	}
	amount, _ := strconv.ParseFloat(m.amount.String, 64)
	currency := m.currency.String
	if currency == "" {
		currency = domain.DefaultCurrency
	}
	return &domain.Money{Amount: amount, Currency: currency}
}

func toDateTime(s string) any {
	if s == "" {
		return nil
	}
	s = strings.TrimSuffix(s, "Z")
	return strings.Replace(s, "T", " ", 1)
}

func fromLocalDateTime(s sql.NullString) string {
	if !s.Valid {
		return ""
	}
	return strings.Replace(s.String, " ", "T", 1)
}

func fromUTCDateTime(s sql.NullString) string {
	if !s.Valid {
		return ""
	}
	return fromLocalDateTime(s) + "Z"
}

func fromDate(s sql.NullString) string {
	if !s.Valid {
		return ""
	}
	return s.String
}

func fromDatePtr(s sql.NullString) *string {
	if !s.Valid {
		return nil
	}
	value := s.String
	return &value
}

func fromNullInt(n sql.NullInt64) *int {
	if !n.Valid {
		return nil
	}
	value := int(n.Int64)
	return &value
}
