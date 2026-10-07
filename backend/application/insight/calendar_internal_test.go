package insight

import (
	"testing"
	"time"
)

func TestMeetsOn(t *testing.T) {
	monday := time.Date(2026, 10, 5, 0, 0, 0, 0, time.UTC)
	saturday := time.Date(2026, 10, 10, 0, 0, 0, 0, time.UTC)
	tests := []struct {
		label string
		date  time.Time
		want  bool
	}{
		{"Seg · Qua", monday, true},
		{"Ter · Qui", monday, false},
		{"Seg a Sex", monday, true},
		{"Seg a Sex", saturday, false},
		{"Sáb", saturday, true},
		{"", monday, false},
	}
	for _, tt := range tests {
		if got := meetsOn(tt.label, tt.date); got != tt.want {
			t.Errorf("meetsOn(%q, %s) = %v, want %v", tt.label, tt.date.Weekday(), got, tt.want)
		}
	}
}

func TestSlotStatus(t *testing.T) {
	tests := []struct{ slot, clock, want string }{
		{"16:00–17:30", "15:59", "upcoming"},
		{"16:00–17:30", "16:00", "in_progress"},
		{"16:00–17:30", "17:30", "done"},
		{"16:00-17:30", "18:00", "done"},
		{"", "18:00", "upcoming"},
	}
	for _, tt := range tests {
		if got := slotStatus(tt.slot, tt.clock); got != tt.want {
			t.Errorf("slotStatus(%q, %q) = %q, want %q", tt.slot, tt.clock, got, tt.want)
		}
	}
}

func TestDateFromLabel(t *testing.T) {
	tests := []struct {
		label string
		want  string
		ok    bool
	}{
		{"03 Set 2026", "2026-09-03", true},
		{"5 Jan", "2025-01-05", true},
		{"2026-02-01", "2026-02-01", true},
		{"31 Fev 2026", "", false},
		{"03 Xyz 2026", "", false},
		{"", "", false},
	}
	for _, tt := range tests {
		got, ok := dateFromLabel(tt.label, 2025)
		if ok != tt.ok || (ok && formatDate(got) != tt.want) {
			t.Errorf("dateFromLabel(%q) = %v %v, want %s %v", tt.label, got, ok, tt.want, tt.ok)
		}
	}
}

func TestMonthShift(t *testing.T) {
	m := Month{Year: 2026, Value: 1}
	if got := m.Shift(-1).String(); got != "2025-12" {
		t.Errorf("got %s", got)
	}
	if got := m.Shift(13).String(); got != "2027-02" {
		t.Errorf("got %s", got)
	}
	window := monthWindow(Month{Year: 2026, Value: 9}, 6)
	if window[0].String() != "2026-04" || window[5].String() != "2026-09" {
		t.Errorf("got %v", window)
	}
}

func TestScoreValue(t *testing.T) {
	tests := []struct {
		raw  string
		want *float64
	}{
		{`12`, ptr(12.0)},
		{`"14,5"`, ptr(14.5)},
		{`"13abc"`, ptr(13.0)},
		{`[11, 2]`, ptr(11.0)},
		{`""`, nil},
		{`null`, nil},
		{`true`, nil},
	}
	for _, tt := range tests {
		got := scoreValue([]byte(tt.raw))
		if (got == nil) != (tt.want == nil) || (got != nil && *got != *tt.want) {
			t.Errorf("scoreValue(%s) = %v, want %v", tt.raw, got, tt.want)
		}
	}
}
