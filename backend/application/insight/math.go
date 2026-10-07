package insight

import "math"

func roundHalfUp(v float64) float64 {
	return math.Floor(v + 0.5)
}

func round1(v float64) float64 {
	return roundHalfUp(v*10) / 10
}

func ratio(part, whole float64) *float64 {
	if whole == 0 {
		return nil
	}
	v := round1(part / whole * 100)
	return &v
}

func average(values []float64) *float64 {
	if len(values) == 0 {
		return nil
	}
	v := round1(sum(values) / float64(len(values)))
	return &v
}

func sum(values []float64) float64 {
	total := 0.0
	for _, v := range values {
		total += v
	}
	return total
}

func ptr[T any](v T) *T { return &v }
