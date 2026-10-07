package domain

import "math"

const DefaultCurrency = "MZN"

type Money struct {
	Amount   float64 `json:"amount"`
	Currency string  `json:"currency"`
}

func NewMoney(amount float64) Money {
	return Money{Amount: math.Round(amount*100) / 100, Currency: DefaultCurrency}
}

func (m *Money) Value() float64 {
	if m == nil {
		return 0
	}
	return m.Amount
}
