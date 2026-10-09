package httpapi

import (
	"context"
	"fmt"
	"omniscience/application/insight"
	"omniscience/domain"
)

func listParams(name string) map[string]bool {
	allowed := map[string]bool{}
	switch name {
	case "classes", "students", "expenses", "audit-events", "sign-ins":
		allowed["q"], allowed["sort"] = true, true
	}
	switch name {
	case "classes":
		for _, field := range []string{"status", "period_from", "period_to", "course_id", "teacher_name", "teacher_id"} {
			allowed[field] = true
		}
	case "students":
		for _, field := range []string{"class_id", "status", "enrollment_year"} {
			allowed[field] = true
		}
	case "expenses":
		for _, field := range []string{"status", "category", "payment_method", "recurring_expense_id", "reference_date_from", "reference_date_to", "due_date_from", "due_date_to", "amount_min", "amount_max", "has_documents", "recurring"} {
			allowed[field] = true
		}
	case "audit-events":
		for _, field := range []string{"action", "module_label", "occurred_from", "occurred_to", "user_name", "centre_id"} {
			allowed[field] = true
		}
	case "sign-ins":
		for _, field := range []string{"user_id", "signed_in_from", "signed_in_to"} {
			allowed[field] = true
		}
	}
	return allowed
}

func filterItems[T any](s *Server, ctx context.Context, name, centreID string, items []*T, q insight.Query) ([]*T, error) {
	if len(q.Filters) == 0 && q.Search == "" && len(q.Sort) == 0 {
		return items, nil
	}
	var view any
	switch name {
	case "classes", "students":
		if s.Data == nil {
			return nil, fmt.Errorf("centre data service required")
		}
		data, err := s.Data.FindCentreData(ctx, centreID)
		if err != nil {
			return nil, err
		}
		ix := insight.NewIndex(data, insight.NewCalendar(s.Now()))
		if name == "classes" {
			view = insight.ClassesView(ix)
		} else {
			view = insight.StudentsView(ix, q)
		}
	case "expenses":
		view = insight.ExpensesView(insight.NewCalendar(s.Now()))
	case "audit-events":
		view = insight.AuditEventsView()
	case "sign-ins":
		view = insight.SignInsView()
	}
	if v, ok := view.(insight.View[*T]); ok {
		return v.Apply(items, q)
	}
	return nil, domain.Errorf(domain.EINVALID, "Query parameters are not supported.")
}
