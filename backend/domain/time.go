package domain

import (
	"maps"
	"slices"
	"time"
)

const (
	DateLayout      = "2006-01-02"
	LocalTimeLayout = "2006-01-02T15:04:05"
	UTCTimeLayout   = "2006-01-02T15:04:05Z"
	MonthLayout     = "2006-01"
	ClockLayout     = "15:04"
)

func FormatLocalMinute(t time.Time) string {
	return t.Truncate(time.Minute).Format(LocalTimeLayout)
}

func FormatUTC(t time.Time) string {
	return t.UTC().Format(UTCTimeLayout)
}

func ParseDate(s string) (time.Time, bool) {
	t, err := time.Parse(DateLayout, s)
	return t, err == nil
}

func sortedKeys[V any](m map[string]V) []string {
	return slices.Sorted(maps.Keys(m))
}
