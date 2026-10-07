package insight

import (
	"cmp"
	"regexp"
	"slices"
	"strings"

	"golang.org/x/text/collate"
	"golang.org/x/text/language"

	"omniscience/domain"
)

type SortKey struct {
	Key  string
	Desc bool
}

type Query struct {
	Sort    []SortKey
	Search  string
	Filters map[string][]string
}

var sortPartPattern = regexp.MustCompile(`^([+-]?)([a-z][a-z0-9_]*)$`)

func ParseSort(raw string) ([]SortKey, error) {
	if raw == "" {
		return nil, nil
	}
	var keys []SortKey
	for _, part := range strings.Split(raw, ",") {
		match := sortPartPattern.FindStringSubmatch(strings.TrimSpace(part))
		if match == nil {
			return nil, domain.Errorf(domain.EINVALID, "sort key %q is not supported.", part)
		}
		keys = append(keys, SortKey{Key: match[2], Desc: match[1] == "-"})
	}
	return keys, nil
}

func sortKeys(specs ...string) []SortKey {
	keys := make([]SortKey, len(specs))
	for i, spec := range specs {
		keys[i] = SortKey{Key: strings.TrimLeft(spec, "+-"), Desc: strings.HasPrefix(spec, "-")}
	}
	return keys
}

type Filter[T any] func(row T, values []string) bool

type View[T any] struct {
	Filters     map[string]Filter[T]
	Search      func(row T) string
	Sorts       map[string]func(row T) any
	DefaultSort []SortKey
	TieBreak    []SortKey
}

func (v View[T]) FilterNames() []string {
	names := make([]string, 0, len(v.Filters))
	for name := range v.Filters {
		names = append(names, name)
	}
	slices.Sort(names)
	return names
}

func (v View[T]) Apply(rows []T, q Query) ([]T, error) {
	for name := range q.Filters {
		if _, ok := v.Filters[name]; !ok {
			return nil, domain.Errorf(domain.EINVALID, "Query parameter %q is not supported.", name)
		}
	}
	for _, key := range q.Sort {
		if _, ok := v.Sorts[key.Key]; !ok {
			return nil, domain.Errorf(domain.EINVALID, "sort key %q is not supported.", key.Key)
		}
	}
	needle := strings.ToLower(strings.TrimSpace(q.Search))
	filtered := make([]T, 0, len(rows))
	for _, row := range rows {
		if v.matches(row, q.Filters, needle) {
			filtered = append(filtered, row)
		}
	}
	if len(q.Sort) == 0 {
		return filtered, nil
	}
	keys := append(slices.Clone(q.Sort), v.TieBreak...)
	if len(v.TieBreak) == 0 {
		keys = append(keys, v.DefaultSort...)
	}
	return v.sort(filtered, keys), nil
}

func (v View[T]) matches(row T, filters map[string][]string, needle string) bool {
	for name, values := range filters {
		if !v.Filters[name](row, values) {
			return false
		}
	}
	if needle == "" {
		return true
	}
	if v.Search == nil {
		return false
	}
	return strings.Contains(strings.ToLower(v.Search(row)), needle)
}

func (v View[T]) sort(rows []T, keys []SortKey) []T {
	collator := collate.New(language.Portuguese)
	type keyed struct {
		row    T
		values []any
	}
	items := make([]keyed, len(rows))
	for i, row := range rows {
		values := make([]any, len(keys))
		for j, key := range keys {
			values[j] = v.Sorts[key.Key](row)
		}
		items[i] = keyed{row: row, values: values}
	}
	slices.SortStableFunc(items, func(a, b keyed) int {
		for i, key := range keys {
			result := compareValues(collator, a.values[i], b.values[i])
			if result != 0 {
				if key.Desc {
					return -result
				}
				return result
			}
		}
		return 0
	})
	sorted := make([]T, len(items))
	for i, item := range items {
		sorted[i] = item.row
	}
	return sorted
}

func compareValues(collator *collate.Collator, a, b any) int {
	switch left := a.(type) {
	case string:
		if right, ok := b.(string); ok {
			return collator.CompareString(left, right)
		}
	case float64:
		if right, ok := b.(float64); ok {
			return cmp.Compare(left, right)
		}
	case int:
		if right, ok := b.(int); ok {
			return cmp.Compare(left, right)
		}
	}
	return 0
}

func oneOf(value string, values []string) bool {
	return slices.Contains(values, value)
}

func flag(values []string) bool {
	return len(values) > 0 && values[0] == "true"
}

func first(values []string) string {
	if len(values) == 0 {
		return ""
	}
	return values[0]
}
