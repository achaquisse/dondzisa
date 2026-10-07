package insight_test

import (
	"testing"
	"time"

	"omniscience/application/insight"
	"omniscience/domain"
)

func names(students []*domain.Student) []string {
	out := make([]string, len(students))
	for i, s := range students {
		out[i] = s.Name
	}
	return out
}

func equal(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

func TestParseSort(t *testing.T) {
	keys, err := insight.ParseSort("-name,+status,phone")
	if err != nil {
		t.Fatal(err)
	}
	want := []insight.SortKey{{Key: "name", Desc: true}, {Key: "status"}, {Key: "phone"}}
	for i := range want {
		if keys[i] != want[i] {
			t.Errorf("key %d = %+v, want %+v", i, keys[i], want[i])
		}
	}
	if _, err := insight.ParseSort("na me"); domain.ErrorCode(err) != domain.EINVALID {
		t.Errorf("got %v, want EINVALID", err)
	}
}

func TestStudentsViewSortsWithPortugueseCollation(t *testing.T) {
	ix := newIndex()
	data := fixture()
	q := insight.Query{Sort: []insight.SortKey{{Key: "name"}}}
	rows, err := insight.StudentsView(ix, q).Apply(data.Students, q)
	if err != nil {
		t.Fatal(err)
	}
	if got := names(rows); !equal(got, []string{"Álvaro", "Bruno", "Zélia"}) {
		t.Errorf("got %v", got)
	}
}

func TestStudentsViewKeepsNaturalOrderWithoutSort(t *testing.T) {
	ix := newIndex()
	data := fixture()
	rows, err := insight.StudentsView(ix, insight.Query{}).Apply(data.Students, insight.Query{})
	if err != nil {
		t.Fatal(err)
	}
	if got := names(rows); !equal(got, []string{"Zélia", "Álvaro", "Bruno"}) {
		t.Errorf("got %v", got)
	}
}

func TestStudentsViewFiltersAndSearch(t *testing.T) {
	ix := newIndex()
	data := fixture()
	tests := []struct {
		name  string
		query insight.Query
		want  []string
	}{
		{"class filter", insight.Query{Filters: map[string][]string{"class_id": {"t2", "x"}}}, []string{"Bruno"}},
		{"status filter", insight.Query{Filters: map[string][]string{"status": {"ok"}}}, []string{"Zélia", "Álvaro"}},
		{"enrollment year", insight.Query{Filters: map[string][]string{"enrollment_year": {"2025"}}}, []string{"Bruno"}},
		{"search", insight.Query{Search: " omn1302 "}, []string{"Álvaro"}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			rows, err := insight.StudentsView(ix, tt.query).Apply(data.Students, tt.query)
			if err != nil {
				t.Fatal(err)
			}
			if got := names(rows); !equal(got, tt.want) {
				t.Errorf("got %v, want %v", got, tt.want)
			}
		})
	}
}

func TestViewRejectsUnknownFilterAndSort(t *testing.T) {
	view := insight.SignInsView()
	if _, err := view.Apply(nil, insight.Query{Filters: map[string][]string{"nope": {"1"}}}); domain.ErrorCode(err) != domain.EINVALID {
		t.Errorf("got %v, want EINVALID", err)
	}
	if _, err := view.Apply(nil, insight.Query{Sort: []insight.SortKey{{Key: "nope"}}}); domain.ErrorCode(err) != domain.EINVALID {
		t.Errorf("got %v, want EINVALID", err)
	}
}

func TestExpensesViewStatus(t *testing.T) {
	cal := insight.NewCalendar(time.Date(2026, 10, 7, 0, 0, 0, 0, time.UTC))
	data := fixture()
	q := insight.Query{Filters: map[string][]string{"status": {"overdue"}}}
	rows, err := insight.ExpensesView(cal).Apply(data.Expenses, q)
	if err != nil {
		t.Fatal(err)
	}
	if len(rows) != 1 || rows[0].ID != "x2" {
		t.Errorf("got %+v", rows)
	}
	q = insight.Query{Filters: map[string][]string{"amount_min": {"1000"}}, Sort: []insight.SortKey{{Key: "amount", Desc: true}}}
	rows, _ = insight.ExpensesView(cal).Apply(data.Expenses, q)
	if len(rows) != 1 || rows[0].ID != "x1" {
		t.Errorf("got %+v", rows)
	}
}

func TestTuitionChargesViewTieBreak(t *testing.T) {
	ix := newIndex()
	q := insight.Query{Sort: []insight.SortKey{{Key: "due_month"}}, Filters: map[string][]string{"due_month_to": {"7"}, "student_id": {"s1", "s2"}}}
	rows, err := insight.TuitionChargesView().Apply(ix.TuitionCharges(), q)
	if err != nil {
		t.Fatal(err)
	}
	if len(rows) != 2 || rows[0].StudentName != "Álvaro" || rows[1].StudentName != "Zélia" {
		t.Errorf("got %+v", rows)
	}
}
